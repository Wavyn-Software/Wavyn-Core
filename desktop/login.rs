//! The login of the accounts (Twitch, Kick and YouTube) through the backend, the same in every app (`#[path]` in its
//! main.rs). The tokens never go in an address: the app makes a secret and sends only its hash (`challenge`), comes back
//! with a ticket and asks for the tokens with the ticket and the secret (server-backend, src/integrations/oauth/login.ts).
//! A return the app didn't start, with the account of somebody else, has no secret here and is refused.

use std::collections::HashMap;
use std::sync::{LazyLock, Mutex};
use std::time::{Duration, Instant};

use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use sha2::{Digest, Sha256};

/// What the backend waits for the platform, and the time to redeem the ticket.
const EXPIRES_AFTER: Duration = Duration::from_secs(12 * 60);

struct Pending {
    platform: String,
    verifier: String,
    started: Instant,
}

/// The logins started, by their challenge.
static PENDING: LazyLock<Mutex<HashMap<String, Pending>>> = LazyLock::new(Default::default);

fn challenge(verifier: &str) -> String {
    URL_SAFE_NO_PAD.encode(Sha256::digest(verifier))
}

/// Starts a login: the address of the backend to open. With the language of the app, for the pages of Twitch and Google
/// (Kick only looks at the one of the browser).
pub fn start(backend: &str, platform: &str, origin: &str) -> String {
    // Two random UUIDs: 244 bits of the generator of the system
    let verifier = format!(
        "{}{}",
        uuid::Uuid::new_v4().simple(),
        uuid::Uuid::new_v4().simple()
    );
    let challenge = challenge(&verifier);
    let mut pending = PENDING.lock().unwrap();
    pending.retain(|_, login| login.started.elapsed() < EXPIRES_AFTER);
    pending.insert(
        challenge.clone(),
        Pending {
            platform: platform.to_string(),
            verifier,
            started: Instant::now(),
        },
    );
    let lang = crate::i18n::language();
    format!(
        "{backend}/{platform}-oauth/authorize?origin={origin}&lang={lang}&challenge={challenge}"
    )
}

/// The secret of a login of this app, only once.
fn take(platform: &str, challenge: &str) -> Option<String> {
    let login = PENDING.lock().unwrap().remove(challenge)?;
    (login.platform == platform && login.started.elapsed() < EXPIRES_AFTER).then_some(login.verifier)
}

/// The tokens of the login that comes back with `?ticket=&login=`: client_id, access_token, refresh_token and expiry_date.
pub async fn tokens(
    client: &reqwest::Client,
    backend: &str,
    platform: &str,
    params: &HashMap<String, String>,
) -> anyhow::Result<HashMap<String, String>> {
    let (Some(ticket), Some(login)) = (params.get("ticket"), params.get("login")) else {
        anyhow::bail!("ha vuelto sin el ticket");
    };
    let Some(verifier) = take(platform, login) else {
        anyhow::bail!("la app no ha empezado este inicio de sesión, o ha caducado");
    };
    let response = client
        .post(format!("{backend}/oauth/token"))
        .json(&serde_json::json!({ "ticket": ticket, "verifier": verifier }))
        .timeout(Duration::from_secs(20))
        .send()
        .await?;
    let status = response.status();
    if !status.is_success() {
        let details = response.text().await.unwrap_or_default();
        anyhow::bail!("HTTP {status}: {details}");
    }
    Ok(response.json().await?)
}

/// Google asks the apps to give the permission back when the user disconnects the account. The account is disconnected
/// here anyway: without an answer, the user can still do it at myaccount.google.com/permissions.
pub async fn revoke_google(client: &reqwest::Client, token: &str) {
    let result = client
        .post("https://oauth2.googleapis.com/revoke")
        .form(&[("token", token)])
        .timeout(Duration::from_secs(15))
        .send()
        .await
        .and_then(reqwest::Response::error_for_status);
    match result {
        Ok(_) => tracing::info!("[OAuth] Permiso de YouTube retirado en Google."),
        Err(e) => tracing::warn!(
            "[OAuth] No se pudo retirar el permiso de YouTube en Google: {}",
            e.without_url()
        ),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_hash_of_the_backend() {
        // sha256 in base64url, as login.ts
        assert_eq!(
            challenge("abc"),
            "ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0"
        );
    }

    #[test]
    fn a_login_comes_back_once_and_to_its_platform() {
        let login = |platform: &str| {
            let url = start("https://backend", platform, "wavyn-app");
            assert!(url.starts_with(&format!(
                "https://backend/{platform}-oauth/authorize?origin=wavyn-app&lang={}&challenge=",
                crate::i18n::language()
            )));
            url.rsplit_once('=').unwrap().1.to_string()
        };
        let first = login("kick");
        let second = login("kick");
        assert_ne!(first, second);
        assert_eq!(challenge(&take("kick", &first).unwrap()), first);
        assert!(take("kick", &first).is_none());
        assert!(take("twitch", &second).is_none());
        assert!(take("youtube", "of somebody else").is_none());
    }
}
