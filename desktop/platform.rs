//! The windows of the pages of Twitch and Kick where something is done that they don't allow from other apps (the points,
//! the chat of Kick, the rewards, the dashboards). They have the icon and the name of the app, and they share the session
//! of its window (the same WebContext). One per page: asking again for an open one brings it to the front.

use std::rc::Rc;

use tao::dpi::{LogicalSize, PhysicalPosition};
use tao::event::WindowEvent;
use tao::event_loop::EventLoopWindowTarget;
use tao::window::{Window, WindowBuilder, WindowId};
use wry::{NewWindowResponse, WebContext, WebView};

use crate::window::{bring_to_front, center, icon, open_outside, webview_builder};

/// A chat or a queue, and a dashboard (the sizes of lib/platformPages.ts of @wavyn/core).
const POPOUT_SIZE: LogicalSize<f64> = LogicalSize::new(460.0, 760.0);
const DASHBOARD_SIZE: LogicalSize<f64> = LogicalSize::new(1200.0, 800.0);
const MIN_SIZE: LogicalSize<f64> = LogicalSize::new(340.0, 400.0);
/// How far each new window is from the previous one, to see them all.
const CASCADE: i32 = 32;

/// Whether an address is one of these pages. The same ones as in lib/platformPages.ts of @wavyn/core.
pub fn is_platform_page(url: &str) -> bool {
    reqwest::Url::parse(url).is_ok_and(|url| {
        url.scheme() == "https"
            && match url.host_str() {
                Some("dashboard.twitch.tv" | "dashboard.kick.com") => true,
                Some("www.twitch.tv" | "kick.com") => url.path().starts_with("/popout/"),
                _ => false,
            }
    })
}

/// Whether what one of these pages opens is its login (also with Google or Apple): it needs the page that opened it, so
/// WebView2 opens it. The rest (the links of the chat) goes to the browser.
fn is_sign_in(url: &str) -> bool {
    reqwest::Url::parse(url).is_ok_and(|url| {
        url.scheme() == "https"
            && match url.host_str() {
                Some(
                    "passport.twitch.tv"
                    | "id.twitch.tv"
                    | "id.kick.com"
                    | "accounts.google.com"
                    | "appleid.apple.com",
                ) => true,
                Some("www.twitch.tv" | "kick.com") => {
                    matches!(
                        url.path().trim_end_matches('/'),
                        "/login" | "/signup" | "/passport-callback"
                    )
                }
                _ => false,
            }
    })
}

fn size(url: &str) -> LogicalSize<f64> {
    if url.contains("/popout/") {
        POPOUT_SIZE
    } else {
        DASHBOARD_SIZE
    }
}

/// The name of the app first: it is what the taskbar shows.
fn title(app: &str, page: &str) -> String {
    match page.trim() {
        "" => app.to_string(),
        page => format!("{app} · {page}"),
    }
}

struct Page {
    url: String,
    /// Before the window: it is freed first.
    webview: WebView,
    window: Rc<Window>,
}

#[derive(Default)]
pub struct PlatformWindows {
    open: Vec<Page>,
}

impl PlatformWindows {
    /// `app`, the name of the app; `open_page`, what opens another of these pages from one of them.
    pub fn show<T>(
        &mut self,
        target: &EventLoopWindowTarget<T>,
        context: &mut WebContext,
        app: &str,
        url: &str,
        open_page: Rc<dyn Fn(String)>,
    ) -> anyhow::Result<()> {
        if let Some(page) = self.open.iter().find(|page| page.url == url) {
            bring_to_front(&page.window);
            let _ = page.webview.focus();
            return Ok(());
        }
        let window = Rc::new(
            WindowBuilder::new()
                .with_title(app)
                .with_window_icon(icon())
                .with_min_inner_size(MIN_SIZE)
                .with_inner_size(size(url))
                .with_visible(false)
                .build(target)?,
        );
        center(&window);
        if let Ok(at) = window.outer_position() {
            let offset = CASCADE * (self.open.len() % 6) as i32;
            window.set_outer_position(PhysicalPosition::new(at.x + offset, at.y + offset));
        }

        let (titled, app) = (Rc::downgrade(&window), app.to_string());
        let webview = webview_builder(context, url)
            .with_new_window_req_handler(move |url, _| {
                if is_sign_in(&url) {
                    return NewWindowResponse::Allow;
                }
                if is_platform_page(&url) {
                    open_page(url);
                } else {
                    open_outside(&url);
                }
                NewWindowResponse::Deny
            })
            .with_document_title_changed_handler(move |page| {
                if let Some(window) = titled.upgrade() {
                    window.set_title(&title(&app, &page));
                }
            })
            .build(window.as_ref())?;
        bring_to_front(&window);
        let _ = webview.focus();
        self.open.push(Page {
            url: url.to_string(),
            webview,
            window,
        });
        Ok(())
    }

    pub fn on_event(&mut self, id: WindowId, event: &WindowEvent) {
        if matches!(event, WindowEvent::CloseRequested) {
            self.open.retain(|page| page.window.id() != id);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pages_of_the_platforms() {
        for page in [
            "https://www.twitch.tv/popout/x/chat?popout=",
            "https://kick.com/popout/x/chat",
            "https://dashboard.kick.com/popout/x/reward-request-queue",
            "https://dashboard.twitch.tv/stream-manager",
        ] {
            assert!(is_platform_page(page), "{page}");
        }
        for page in [
            "https://www.twitch.tv/x",
            "https://kick.com/x",
            "https://evil.tv/popout/x/chat",
            "http://kick.com/popout/x/chat",
        ] {
            assert!(!is_platform_page(page), "{page}");
        }
    }

    #[test]
    fn only_their_logins_stay_in_the_app() {
        assert!(is_sign_in("https://www.twitch.tv/login?popup=true"));
        assert!(is_sign_in("https://accounts.google.com/o/oauth2/auth"));
        assert!(!is_sign_in("https://www.twitch.tv/x"));
        assert!(!is_sign_in("https://evil.example/login"));
        assert!(!is_sign_in("https://accounts.google.com.evil.example/"));
    }

    #[test]
    fn size_and_title() {
        assert_eq!(size("https://kick.com/popout/x/chat"), POPOUT_SIZE);
        assert_eq!(size("https://dashboard.kick.com"), DASHBOARD_SIZE);
        assert_eq!(title("Wavyn", "Twitch"), "Wavyn · Twitch");
        assert_eq!(title("Wavyn", " "), "Wavyn");
    }
}
