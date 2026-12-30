//! The window of the installer, the same in every app (`#[path]` in its main.rs). The Setup.exe (installer/wavyn.nsi of
//! the app) opened by the user runs a copy of the app with `--setup <Setup.exe>`: it asks the folder, the shortcut and
//! the language, runs that same Setup.exe silently with them, shows its log and offers to open the app. If this window
//! can't be shown (there is no WebView2), the installer goes on with its own pages.
//!
//! It is also the window of the updates (updater.rs of the app): it goes straight to the installation, with the folder and
//! the shortcut there were, and opens the new version when it ends. It needs of the app: app::PORT, i18n, updater, window
//! and winsys.

use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::Duration;

use base64::Engine;
use serde::{Deserialize, Serialize};
use tao::dpi::LogicalSize;
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoop, EventLoopBuilder};
use tao::platform::windows::{WindowBuilderExtWindows, WindowExtWindows};
use tao::window::{Window, WindowBuilder};
use windows::Win32::Foundation::HWND;
use windows::Win32::Graphics::Dwm::{
    DWMWA_WINDOW_CORNER_PREFERENCE, DWMWCP_ROUND, DwmSetWindowAttribute,
};
use windows::Win32::System::Com::{
    CLSCTX_INPROC_SERVER, COINIT_APARTMENTTHREADED, CoCreateInstance, CoInitializeEx, CoTaskMemFree,
};
use windows::Win32::UI::Shell::{
    FOS_FORCEFILESYSTEM, FOS_PICKFOLDERS, FileOpenDialog, IFileOpenDialog, IShellItem,
    SHCreateItemFromParsingName, SIGDN_FILESYSPATH,
};
use windows::core::HSTRING;
use winreg::RegKey;
use winreg::enums::HKEY_CURRENT_USER;
use wry::{WebContext, WebView, WebViewBuilder};

use crate::i18n::{self, tr};
use crate::{updater, window, winsys};

const VERSION: &str = env!("WAVYN_VERSION");
const SETUP_PAGE: &str = include_str!("setup.html");
const SIZE: LogicalSize<f64> = LogicalSize::new(820.0, 520.0);
/// The background of the page, until it is drawn.
const COLOR: (u8, u8, u8, u8) = (0x0e, 0x16, 0x23, 0xff);
/// What the installer reads: it goes on with its own pages.
const NOT_SHOWN: i32 = 2;

#[derive(Clone, Copy, Serialize, PartialEq)]
#[serde(rename_all = "lowercase")]
enum View {
    Options,
    Progress,
    Failed,
    Done,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct State {
    view: View,
    version: String,
    /// The version there is now.
    installed: Option<String>,
    folder: PathBuf,
    shortcut: bool,
    folder_error: Option<&'static str>,
    log: Vec<String>,
    error: Option<String>,
    /// The app updates itself, and is not installed by the user.
    update: bool,
    /// Updated: the new version is opening.
    opening: bool,
}

#[derive(Deserialize)]
struct Message {
    #[serde(rename = "type")]
    kind: String,
    #[serde(default)]
    value: serde_json::Value,
}

enum UiEvent {
    Loaded,
    Message(Message),
    Log(Vec<String>),
    Finished(Result<(), String>),
    /// The window of the new version is on screen.
    Opened,
}

fn page(state: &State) -> String {
    let icon = base64::engine::general_purpose::STANDARD.encode(updater::ICON);
    i18n::page(SETUP_PAGE)
        .replace("__NAME__", winsys::APP_NAME)
        .replace("__ICON__", &format!("data:image/png;base64,{icon}"))
        .replace("__STATE__", &script_json(state))
}

/// JSON that can go inside a <script>.
fn script_json(value: &impl Serialize) -> String {
    serde_json::to_string(value)
        .unwrap_or_default()
        .replace('<', "\\u003c")
}

fn registry_value(key: &str, name: &str) -> Option<String> {
    RegKey::predef(HKEY_CURRENT_USER)
        .open_subkey(key)
        .and_then(|key| key.get_value(name))
        .ok()
        .filter(|value: &String| !value.is_empty())
}

/// The path chosen, ending with the folder of the app: the installer deletes what there is in it.
fn app_folder(chosen: &Path) -> PathBuf {
    let is_app = chosen
        .file_name()
        .is_some_and(|name| name.eq_ignore_ascii_case(winsys::APP_NAME));
    if is_app {
        chosen.to_path_buf()
    } else {
        chosen.join(winsys::APP_NAME)
    }
}

fn initial_state() -> State {
    let guid = updater::INSTALL_REGISTRY_KEY.trim_start_matches(r"Software\");
    let uninstall = format!(r"Software\Microsoft\Windows\CurrentVersion\Uninstall\{guid}");
    let programs = std::env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .unwrap_or_default()
        .join("Programs");
    State {
        view: View::Options,
        version: VERSION.to_string(),
        installed: registry_value(&uninstall, "DisplayVersion"),
        folder: app_folder(
            &registry_value(updater::INSTALL_REGISTRY_KEY, "InstallLocation")
                .map_or(programs, PathBuf::from),
        ),
        shortcut: registry_value(updater::INSTALL_REGISTRY_KEY, "WavynDesktopShortcut").as_deref()
            != Some("0"),
        folder_error: None,
        log: Vec::new(),
        error: None,
        update: false,
        opening: false,
    }
}

fn exe_in(folder: &Path) -> PathBuf {
    folder.join(format!("{}.exe", winsys::APP_NAME))
}

/// Whether the app can be installed there. It leaves nothing behind.
fn is_writable(folder: &Path) -> bool {
    let existing = folder.ancestors().find(|path| path.is_dir());
    let Some(existing) = existing else {
        return false;
    };
    let probe = existing.join(format!(".wavyn-setup-{}", std::process::id()));
    let written = std::fs::write(&probe, "").is_ok();
    let _ = std::fs::remove_file(&probe);
    written
}

fn choose_folder(owner: &Window, current: &Path) -> Option<PathBuf> {
    let start = current.ancestors().skip(1).find(|path| path.is_dir());
    // SAFETY: COM calls on the thread of the window; the string is freed after copying it
    unsafe {
        let _ = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
        let dialog: IFileOpenDialog =
            CoCreateInstance(&FileOpenDialog, None, CLSCTX_INPROC_SERVER).ok()?;
        let options = dialog.GetOptions().ok()?;
        dialog
            .SetOptions(options | FOS_PICKFOLDERS | FOS_FORCEFILESYSTEM)
            .ok()?;
        let title = tr!("desktop.setup.selectFolder", name = winsys::APP_NAME);
        let _ = dialog.SetTitle(&HSTRING::from(title));
        if let Some(start) = start
            && let Ok(item) =
                SHCreateItemFromParsingName::<_, _, IShellItem>(&HSTRING::from(start), None)
        {
            let _ = dialog.SetFolder(&item);
        }
        // An error is also closing it without choosing
        dialog.Show(Some(HWND(owner.hwnd() as _))).ok()?;
        let path = dialog
            .GetResult()
            .ok()?
            .GetDisplayName(SIGDN_FILESYSPATH)
            .ok()?;
        let chosen = path.to_string().ok();
        CoTaskMemFree(Some(path.0 as _));
        chosen.map(PathBuf::from)
    }
}

/// What to install, in the thread that does it.
struct Job {
    installer: PathBuf,
    folder: PathBuf,
    shortcut: bool,
    update: bool,
}

impl Job {
    /// Runs the installer silently, telling its log, until it ends.
    fn run(&self, on_log: impl Fn(Vec<String>)) -> Result<(), String> {
        let directory = updater::directory();
        let arguments = if self.update {
            wait_for_port();
            "/S --updated --log".to_string()
        } else {
            updater::forget_last_install(&directory);
            // /D goes last and without quotes, also with spaces
            format!(
                "/S --log --language={} --shortcut={} /D={}",
                i18n::language(),
                u8::from(self.shortcut),
                self.folder.display()
            )
        };
        tracing::info!("Ejecutando el instalador: {}", self.installer.display());
        let result = Command::new(&self.installer)
            .raw_arg(arguments)
            .spawn()
            .and_then(|mut child| {
                loop {
                    let status = child.try_wait()?;
                    on_log(updater::read_log(&directory));
                    if let Some(status) = status {
                        return Ok(status);
                    }
                    std::thread::sleep(Duration::from_millis(120));
                }
            });
        let result = match result {
            Ok(status) if status.success() && self.is_copied() => Ok(()),
            Ok(status) if status.success() => Err(tr!("desktop.setup.notCopied").to_string()),
            Ok(status) => Err(tr!(
                "desktop.app.theInstallerFinishedWithCode",
                code = status.code().unwrap_or(-1)
            )),
            Err(e) => Err(tr!("desktop.app.couldntRunTheInstaller", error = e)),
        };
        match &result {
            Ok(()) => tracing::info!("Instalación completada."),
            Err(error) => tracing::error!("{error}"),
        }
        if self.update {
            updater::finish(&directory, result.as_ref().err());
        }
        result
    }

    /// Silent, the installer says nothing about what it couldn't copy. Installed by the user, the app is this same exe;
    /// in an update this one is the previous version.
    fn is_copied(&self) -> bool {
        let size = |exe: &Path| std::fs::metadata(exe).map(|file| file.len()).ok();
        let exe = exe_in(&self.folder);
        exe.is_file()
            && (self.update
                || std::env::current_exe().is_ok_and(|current| size(&exe) == size(&current)))
    }
}

/// The app that is being updated closes once this window is on screen, and frees its port then.
fn wait_for_port() {
    for _ in 0..120 {
        if std::net::TcpListener::bind(("127.0.0.1", crate::app::PORT)).is_ok() {
            return;
        }
        std::thread::sleep(Duration::from_millis(250));
    }
    tracing::warn!(
        "El puerto {} sigue ocupado: se instala igualmente.",
        crate::app::PORT
    );
}

/// Opens the app after an update (or the previous version, if it failed) and waits for its window: it knows that it has to
/// show it by the mark the previous version left.
fn open_updated(folder: &Path) {
    let _ = std::fs::remove_file(updater::shown_mark());
    if let Err(e) = winsys::spawn_detached(&exe_in(folder), &[]) {
        tracing::error!("No se pudo abrir la aplicación: {e}");
        return;
    }
    if !updater::wait_until_shown(Duration::from_secs(30)) {
        tracing::warn!("La aplicación instalada no ha abierto su ventana a tiempo.");
    }
}

fn open_window(
    event_loop: &EventLoop<UiEvent>,
    context: &mut WebContext,
    state: &State,
) -> anyhow::Result<(Window, WebView)> {
    let window = WindowBuilder::new()
        .with_title(winsys::APP_NAME)
        .with_window_icon(window::icon())
        .with_inner_size(SIZE)
        .with_resizable(false)
        .with_decorations(false)
        .with_undecorated_shadow(true)
        .with_background_color(COLOR)
        .with_visible(false)
        .build(event_loop)?;
    window::center(&window);
    let corners = DWMWCP_ROUND;
    // SAFETY: the window is alive and the value is of the size given. Windows 10 doesn't know it: its corners are square
    let _ = unsafe {
        DwmSetWindowAttribute(
            HWND(window.hwnd() as _),
            DWMWA_WINDOW_CORNER_PREFERENCE,
            std::ptr::from_ref(&corners).cast(),
            size_of_val(&corners) as u32,
        )
    };
    let messages = event_loop.create_proxy();
    let loaded = event_loop.create_proxy();
    let webview = WebViewBuilder::new_with_web_context(context)
        .with_background_color(COLOR)
        .with_html(page(state))
        .with_on_page_load_handler(window::on_first_load(move || {
            let _ = loaded.send_event(UiEvent::Loaded);
        }))
        .with_ipc_handler(move |request| {
            if let Ok(message) = serde_json::from_str(request.body()) {
                let _ = messages.send_event(UiEvent::Message(message));
            }
        })
        .build(&window)?;
    Ok((window, webview))
}

/// `--setup <Setup.exe>`. The process ends with 0, or with NOT_SHOWN if there was no window.
pub fn install(installer: PathBuf) -> ! {
    run(installer, initial_state())
}

/// `--update <Setup.exe>`, from the app (updater::start). It installs even if there is no window.
pub fn update(installer: PathBuf) -> ! {
    let state = initial_state();
    run(
        installer,
        State {
            view: View::Progress,
            version: updater::version_to_install().unwrap_or(state.version),
            update: true,
            ..state
        },
    )
}

fn run(installer: PathBuf, mut state: State) -> ! {
    let event_loop = EventLoopBuilder::<UiEvent>::with_user_event().build();
    let proxy = event_loop.create_proxy();
    let job = move |state: &State| Job {
        installer: installer.clone(),
        folder: state.folder.clone(),
        shortcut: state.shortcut,
        update: state.update,
    };
    let start = {
        let proxy = proxy.clone();
        move |job: Job| {
            let proxy = proxy.clone();
            std::thread::spawn(move || {
                let result = job.run(|log| {
                    let _ = proxy.send_event(UiEvent::Log(log));
                });
                let _ = proxy.send_event(UiEvent::Finished(result));
            });
        }
    };
    // Next to this copy of the exe, in a temporary folder
    let data = std::env::current_exe()
        .ok()
        .and_then(|exe| Some(exe.parent()?.join("WebView2")));
    let mut context = WebContext::new(data);
    let (window, webview) = match open_window(&event_loop, &mut context, &state) {
        Ok(open) => open,
        Err(e) => {
            tracing::warn!("No se pudo abrir la ventana de la instalación: {e}");
            if !state.update {
                std::process::exit(NOT_SHOWN);
            }
            // The app doesn't wait for it any longer
            window::mark_shown(&updater::shown_mark());
            let _ = job(&state).run(|_| {});
            open_updated(&state.folder);
            std::process::exit(0);
        }
    };
    let mut first = state.update.then(|| job(&state));
    let mut open = Some((window, webview));
    // If the page doesn't say that it has loaded, the window is shown anyway
    let late = proxy.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(10));
        let _ = late.send_event(UiEvent::Loaded);
    });
    let mut shown = false;

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        let Some((window, webview)) = &open else {
            return;
        };
        let mut close = false;
        match event {
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => close = true,
            Event::UserEvent(UiEvent::Loaded) if !shown => {
                shown = true;
                window.set_visible(true);
                window.set_focus();
                let _ = webview.focus();
                // An update: the app closes now, and it is installed
                if let Some(job) = first.take() {
                    window::mark_shown(&updater::shown_mark());
                    start(job);
                }
            }
            Event::UserEvent(UiEvent::Log(log)) => {
                if log == state.log {
                    return;
                }
                state.log = log;
            }
            Event::UserEvent(UiEvent::Finished(result)) => {
                state.view = match &result {
                    Ok(()) if state.update => View::Progress,
                    Ok(()) => View::Done,
                    Err(_) => View::Failed,
                };
                state.opening = state.update && result.is_ok();
                state.error = result.err();
                if state.opening {
                    let (folder, proxy) = (state.folder.clone(), proxy.clone());
                    std::thread::spawn(move || {
                        open_updated(&folder);
                        let _ = proxy.send_event(UiEvent::Opened);
                    });
                }
            }
            Event::UserEvent(UiEvent::Opened) => {
                open.take();
                *control_flow = ControlFlow::Exit;
                return;
            }
            Event::UserEvent(UiEvent::Message(message)) => match message.kind.as_str() {
                "drag" => {
                    let _ = window.drag_window();
                    return;
                }
                "minimize" => {
                    window.set_minimized(true);
                    return;
                }
                "close" => close = true,
                // The texts are in the page: it is loaded again in the other language
                "language" => {
                    if message.value.as_str().is_some_and(i18n::select) {
                        let _ = webview.load_html(&page(&state));
                    }
                    return;
                }
                "shortcut" => state.shortcut = message.value.as_bool().unwrap_or(true),
                "browse" => {
                    if let Some(chosen) = choose_folder(window, &state.folder) {
                        state.folder = app_folder(&chosen);
                        state.folder_error = None;
                    }
                }
                "install" if matches!(state.view, View::Options | View::Failed) => {
                    if state.update || is_writable(&state.folder) {
                        state.view = View::Progress;
                        state.log.clear();
                        state.folder_error = None;
                        start(job(&state));
                    } else {
                        state.view = View::Options;
                        state.folder_error = Some(tr!("desktop.setup.folderNotWritable"));
                    }
                }
                "open" if matches!(state.view, View::Done | View::Failed) => {
                    // With this it opens its window, and not only its icon in the tray
                    let page = format!("{}://notification/open", winsys::NOTIFICATION_PROTOCOL);
                    if let Err(e) = winsys::spawn_detached(&exe_in(&state.folder), &[&page]) {
                        tracing::error!("No se pudo abrir la aplicación: {e}");
                    }
                    close = true;
                }
                _ => return,
            },
            _ => return,
        }
        // Closing it halfway would leave the installer working on its own
        if close && state.view != View::Progress {
            open.take();
            *control_flow = ControlFlow::Exit;
            return;
        }
        let _ = webview.evaluate_script(&format!("update({})", script_json(&state)));
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_folder_is_always_the_one_of_the_app() {
        let app = Path::new(r"D:\Apps").join(winsys::APP_NAME);
        assert_eq!(app_folder(Path::new(r"D:\Apps")), app);
        assert_eq!(app_folder(&app), app);
        assert_eq!(
            app_folder(Path::new(r"D:\")),
            Path::new(r"D:\").join(winsys::APP_NAME)
        );
    }

    #[test]
    fn a_folder_that_does_not_exist_yet_can_be_writable() {
        assert!(is_writable(&std::env::temp_dir().join("wavyn").join("new")));
        assert!(!is_writable(Path::new(r"?:\nothing")));
    }

    #[test]
    fn the_page_has_nothing_left_to_fill() {
        let state = State {
            folder: PathBuf::from("</script>"),
            ..initial_state()
        };
        let html = page(&state);
        for left in ["{{", "__NAME__", "__ICON__", "__STATE__"] {
            assert!(!html.contains(left), "{left}");
        }
        assert_eq!(html.matches("</script>").count(), 1);
    }
}
