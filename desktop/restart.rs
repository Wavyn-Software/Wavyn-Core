//! Restarting the app from the tray: the process closes and opens another one, which waits for it to end and shows the
//! window as it was: on the same page, minimized, maximized, in its place, or only in the tray. The place and whether it
//! is maximized are the ones window.rs keeps when closing it; the rest goes in the arguments.

use std::time::Duration;

use windows::Win32::Foundation::CloseHandle;
use windows::Win32::System::Threading::{OpenProcess, PROCESS_SYNCHRONIZE, WaitForSingleObject};

use crate::winsys;

const RESTARTED_ARG: &str = "--restarted";
const PID_ARG: &str = "--pid";
const URL_ARG: &str = "--url";
/// Everything is already closed when the new process opens: only the end of the process is left.
const PREVIOUS_TIMEOUT: Duration = Duration::from_secs(15);

/// How the window was, with its page.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum WindowState {
    /// Only the icon of the tray.
    Closed,
    Minimized(Option<String>),
    /// In its place, or maximized.
    Open(Option<String>),
}

#[derive(Debug, PartialEq, Eq)]
pub struct Reopen {
    pub window: WindowState,
    /// The process that closes.
    previous: u32,
}

impl Reopen {
    /// From this process, which is closing.
    pub fn new(window: WindowState) -> Self {
        Self {
            window,
            previous: std::process::id(),
        }
    }

    fn to_args(&self) -> Vec<String> {
        let (name, url) = match &self.window {
            WindowState::Closed => ("closed", None),
            WindowState::Minimized(url) => ("minimized", url.as_deref()),
            WindowState::Open(url) => ("open", url.as_deref()),
        };
        let previous = self.previous.to_string();
        let mut args = vec![RESTARTED_ARG, name, PID_ARG, &previous];
        if let Some(url) = url {
            args.extend([URL_ARG, url]);
        }
        args.into_iter().map(String::from).collect()
    }

    /// None if the app wasn't opened by restarting it.
    pub fn from_args(argv: &[String]) -> Option<Self> {
        let value = |name: &str| {
            let index = argv.iter().position(|arg| arg == name)?;
            argv.get(index + 1).cloned()
        };
        let url = value(URL_ARG);
        Some(Self {
            window: match value(RESTARTED_ARG)?.as_str() {
                "minimized" => WindowState::Minimized(url),
                "open" => WindowState::Open(url),
                _ => WindowState::Closed,
            },
            previous: value(PID_ARG)?.parse().ok()?,
        })
    }

    pub fn open(&self, dev: bool, vite: bool) -> anyhow::Result<()> {
        let mut args = self.to_args();
        for (name, on) in [("--dev", dev), ("--vite", vite)] {
            if on {
                args.push(name.into());
            }
        }
        let args: Vec<&str> = args.iter().map(String::as_str).collect();
        winsys::spawn_detached(&std::env::current_exe()?, &args)
    }

    pub fn wait_for_previous(&self) {
        // SAFETY: the handle is closed after waiting for it. Without a process there is nothing to wait for
        unsafe {
            if let Ok(process) = OpenProcess(PROCESS_SYNCHRONIZE, false, self.previous) {
                WaitForSingleObject(process, PREVIOUS_TIMEOUT.as_millis() as u32);
                let _ = CloseHandle(process);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_window_goes_in_the_arguments() {
        let url = || Some("http://localhost:5180/config/event?a=1".to_string());
        for window in [
            WindowState::Closed,
            WindowState::Minimized(url()),
            WindowState::Minimized(None),
            WindowState::Open(url()),
            WindowState::Open(None),
        ] {
            let reopen = Reopen::new(window);
            assert_eq!(Reopen::from_args(&reopen.to_args()), Some(reopen));
        }
    }

    #[test]
    fn a_normal_start_is_not_a_restart() {
        for argv in [
            vec![],
            vec!["--startup"],
            vec!["--restarted"],
            vec!["--restarted", "open"],
        ] {
            let argv: Vec<String> = argv.into_iter().map(String::from).collect();
            assert_eq!(Reopen::from_args(&argv), None);
        }
    }
}
