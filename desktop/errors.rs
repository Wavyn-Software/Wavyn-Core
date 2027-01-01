//! Whether the errors of the app are sent to Sentry, the same in every app (`#[path]` in its main.rs). The installer asks
//! it (setup.rs) and it can be changed in the settings. The one that counts is the one of the registry, as the language
//! (i18n.rs): the installer writes it, and the page (lib/errorReports.ts) asks for it before sending anything.

use std::sync::LazyLock;
use std::sync::atomic::{AtomicBool, Ordering};

use winreg::RegKey;
use winreg::enums::HKEY_CURRENT_USER;

use crate::updater::INSTALL_REGISTRY_KEY;

/// The setting of the page, a copy of the one of the registry.
pub const SETTING: &str = "application.send_errors";
const REGISTRY_VALUE: &str = "WavynSendErrors";

static ALLOWED: LazyLock<AtomicBool> = LazyLock::new(|| AtomicBool::new(saved()));
/// Only the installed app sends them: not the one in development, with the errors of what is being changed.
static INSTALLED: AtomicBool = AtomicBool::new(false);

/// They are sent unless the user has said no.
fn saved() -> bool {
    RegKey::predef(HKEY_CURRENT_USER)
        .open_subkey(INSTALL_REGISTRY_KEY)
        .and_then(|key| key.get_value::<String, _>(REGISTRY_VALUE))
        .map_or(true, |value| value != "0")
}

pub fn start(dev: bool) {
    INSTALLED.store(!dev, Ordering::Relaxed);
}

/// What the user has chosen.
pub fn allowed() -> bool {
    ALLOWED.load(Ordering::Relaxed)
}

/// Whether they are being sent.
pub fn sending() -> bool {
    INSTALLED.load(Ordering::Relaxed) && allowed()
}

/// From now on, and kept for the next time.
pub fn change(allowed: bool) {
    ALLOWED.store(allowed, Ordering::Relaxed);
    let saved = RegKey::predef(HKEY_CURRENT_USER)
        .create_subkey(INSTALL_REGISTRY_KEY)
        .and_then(|(key, _)| key.set_value(REGISTRY_VALUE, &if allowed { "1" } else { "0" }));
    if let Err(e) = saved {
        tracing::error!("No se pudo guardar si se envían los errores: {e}");
    }
}

/// For Sentry, the last step before sending an event.
pub fn filter(event: sentry::protocol::Event<'static>) -> Option<sentry::protocol::Event<'static>> {
    sending().then_some(event)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn in_development_nothing_is_sent() {
        start(true);
        assert!(!sending());
        assert!(filter(Default::default()).is_none());
        start(false);
        assert_eq!(sending(), allowed());
        start(true);
    }
}
