mod commands;
mod models;
mod services;

use crate::models::{UserConfig, UserLibrary, WebsiteType};
use crate::services::booru::build_http_client;
use crate::services::cache::{mime_from_path, ImageCache};
use crate::services::monitor::PerfMonitor;
use crate::services::storage;
use crate::services::vibrancy::apply_window_backdrop;
use std::collections::HashMap;
use std::sync::{Arc, Mutex, RwLock};
use tauri::http::{Response, StatusCode};
use tauri::Manager;
use url::Url;

pub struct AppState {
    pub config: RwLock<UserConfig>,
    pub library: Mutex<UserLibrary>,
    pub http_client: RwLock<reqwest::Client>,
    pub image_cache: Arc<ImageCache>,
    pub perf_monitor: Mutex<PerfMonitor>,
}

impl AppState {
    fn new() -> Self {
        let cfg = storage::load_config();
        let lib = storage::load_library();
        let client = build_http_client(&cfg.proxy_url).unwrap_or_else(|_| reqwest::Client::new());
        let cache = Arc::new(ImageCache::new(cfg.max_concurrent_downloads));
        Self {
            config: RwLock::new(cfg),
            library: Mutex::new(lib),
            http_client: RwLock::new(client),
            image_cache: cache,
            perf_monitor: Mutex::new(PerfMonitor::new()),
        }
    }

    pub fn current_config(&self) -> UserConfig {
        self.config.read().map(|g| g.clone()).unwrap_or_default()
    }

    pub fn current_client(&self) -> reqwest::Client {
        self.http_client
            .read()
            .map(|g| g.clone())
            .unwrap_or_else(|_| reqwest::Client::new())
    }
}

pub fn run() {
    let shared_state = Arc::new(AppState::new());
    let protocol_state = shared_state.clone();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(shared_state.clone())
        .register_asynchronous_uri_scheme_protocol("moepic", move |_ctx, request, responder| {
            let state = protocol_state.clone();
            let uri_str = request.uri().to_string();

            tauri::async_runtime::spawn(async move {
                let response = handle_moepic_request(&state, &uri_str).await;
                responder.respond(response);
            });
        })
        .setup(move |app| {
            if let Some(window) = app.get_webview_window("main") {
                let cfg = shared_state.current_config();
                let _ = apply_window_backdrop(&window, &cfg, true);

                let win_clone = window.clone();
                let state_clone = shared_state.clone();
                window.on_window_event(move |event| {
                    if let tauri::WindowEvent::ThemeChanged(_) = event {
                        let current_cfg = state_clone.current_config();
                        if current_cfg.theme == crate::models::ThemeMode::Auto {
                            let _ = apply_window_backdrop(&win_clone, &current_cfg, false);
                        }
                    }
                });
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::fetch_pictures,
            commands::get_config,
            commands::update_config,
            commands::reset_config_paths,
            commands::get_library,
            commands::toggle_favorite,
            commands::record_history,
            commands::clear_history,
            commands::save_picture_to_path,
            commands::copy_picture_to_clipboard,
            commands::reveal_cached_picture,
            commands::open_folder_in_explorer,
            commands::get_cache_stats,
            commands::clear_cache,
            commands::get_perf_snapshot,
        ])
        .run(tauri::generate_context!())
        .expect("error while running MoePicture");
}

async fn handle_moepic_request(state: &AppState, uri_str: &str) -> Response<Vec<u8>> {
    let parsed = match Url::parse(uri_str) {
        Ok(u) => u,
        Err(_) => {
            return Response::builder()
                .status(StatusCode::BAD_REQUEST)
                .body(b"Invalid URI".to_vec())
                .unwrap();
        }
    };

    let params: HashMap<String, String> = parsed
        .query_pairs()
        .map(|(k, v)| (k.into_owned(), v.into_owned()))
        .collect();

    let site = params
        .get("site")
        .and_then(|s| WebsiteType::from_str_opt(s))
        .unwrap_or(WebsiteType::Yande);
    let kind = params
        .get("kind")
        .map(|s| s.as_str())
        .unwrap_or("preview");
    let file_name = params
        .get("file")
        .map(|s| s.as_str())
        .unwrap_or("image.jpg");
    let remote_url = match params.get("url") {
        Some(u) if !u.is_empty() => u.as_str(),
        _ => {
            return Response::builder()
                .status(StatusCode::BAD_REQUEST)
                .body(b"Missing url".to_vec())
                .unwrap();
        }
    };

    let cfg = state.current_config();
    let client = state.current_client();

    match state
        .image_cache
        .get_or_download(&client, &cfg, site, kind, file_name, remote_url)
        .await
    {
        Ok((bytes, path)) => Response::builder()
            .status(StatusCode::OK)
            .header("Content-Type", mime_from_path(&path))
            .header("Cache-Control", "public, max-age=31536000")
            .header("Access-Control-Allow-Origin", "*")
            .body(bytes)
            .unwrap(),
        Err(err) => Response::builder()
            .status(StatusCode::BAD_GATEWAY)
            .header("Content-Type", "text/plain; charset=utf-8")
            .body(err.into_bytes())
            .unwrap(),
    }
}
