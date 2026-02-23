use std::fs;
use std::path::PathBuf;
use serde::Serialize;
use tauri::{
    image::Image,
    menu::{MenuBuilder, MenuItemBuilder},
    tray::TrayIconBuilder,
    Manager, State,
};

// Shared HTTP client — created once in setup(), reused across all commands.
struct HttpClient(reqwest::Client);

// Structured error type that Tauri v2 serializes as JSON to the frontend.
// Produces { "kind": "unauthorized", "message": "..." } — matches the TS ApiError interface.
#[derive(Debug, thiserror::Error, Serialize)]
#[serde(tag = "kind", content = "message")]
pub enum CommandError {
    #[error("{0}")]
    #[serde(rename = "network")]
    Network(String),

    #[error("{0}")]
    #[serde(rename = "unauthorized")]
    Unauthorized(String),

    #[error("{0}")]
    #[serde(rename = "rate_limited")]
    RateLimited(String),

    #[error("{0}")]
    #[serde(rename = "unknown")]
    Unknown(String),
}

fn default_credential_path() -> PathBuf {
    let home = std::env::var("USERPROFILE")
        .or_else(|_| std::env::var("HOME"))
        .unwrap_or_default();
    PathBuf::from(home).join(".claude").join(".credentials.json")
}

#[tauri::command]
fn read_credential_file(custom_path: Option<String>) -> Result<String, String> {
    let path = match custom_path {
        Some(p) if !p.is_empty() => PathBuf::from(p),
        _ => default_credential_path(),
    };

    if !path.exists() {
        return Err(format!("Credentials file not found at {}", path.display()));
    }

    fs::read_to_string(&path).map_err(|e| e.to_string())
}

#[tauri::command]
async fn fetch_usage(
    token: String,
    client: State<'_, HttpClient>,
) -> Result<String, CommandError> {
    let res = client
        .0
        .get("https://api.anthropic.com/api/oauth/usage")
        .header("Authorization", format!("Bearer {}", token))
        .header("Content-Type", "application/json")
        .header("anthropic-beta", "oauth-2025-04-20")
        .send()
        .await
        .map_err(|e| CommandError::Network(e.to_string()))?;

    let status = res.status().as_u16();
    if status == 401 || status == 403 {
        return Err(CommandError::Unauthorized(format!(
            "OAuth token expired or invalid ({})",
            status
        )));
    }
    if status == 429 {
        return Err(CommandError::RateLimited(
            "Rate limited — will retry in 60s".to_string(),
        ));
    }
    if !res.status().is_success() {
        return Err(CommandError::Unknown(format!("API error: {}", status)));
    }

    res.text()
        .await
        .map_err(|e| CommandError::Network(e.to_string()))
}

#[tauri::command]
fn update_tray_tooltip(
    app_handle: tauri::AppHandle,
    tooltip: String,
) -> Result<(), CommandError> {
    if let Some(tray) = app_handle.tray_by_id("main-tray") {
        tray.set_tooltip(Some(&tooltip))
            .map_err(|e| CommandError::Unknown(e.to_string()))?;
    }
    Ok(())
}

fn show_and_focus_main_window(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .setup(|app| {
            // Share a single reqwest client across all commands
            app.manage(HttpClient(reqwest::Client::new()));

            // Build tray context menu
            let show = MenuItemBuilder::with_id("show", "Show").build(app)?;
            let quit = MenuItemBuilder::with_id("quit", "Quit").build(app)?;
            let menu = MenuBuilder::new(app)
                .item(&show)
                .separator()
                .item(&quit)
                .build()?;

            // Embed the icon at compile time so it always works
            let icon = Image::from_bytes(include_bytes!("../icons/32x32.png"))
                .expect("embedded tray icon");

            let _tray = TrayIconBuilder::with_id("main-tray")
                .icon(icon)
                .tooltip("Headroom")
                .menu(&menu)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "show" => show_and_focus_main_window(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let tauri::tray::TrayIconEvent::Click {
                        button: tauri::tray::MouseButton::Left,
                        ..
                    } = event
                    {
                        show_and_focus_main_window(tray.app_handle());
                    }
                })
                .build(app)?;

            // Intercept window close — hide to tray instead of quitting
            if let Some(window) = app.get_webview_window("main") {
                let window_clone = window.clone();
                window.on_window_event(move |event| {
                    if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                        let _ = window_clone.hide();
                    }
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            read_credential_file,
            fetch_usage,
            update_tray_tooltip
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_credential_path_ends_correctly() {
        let path = default_credential_path();
        assert!(path.ends_with(".claude/.credentials.json"));
    }
}
