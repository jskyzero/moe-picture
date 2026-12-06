use crate::models::{
    CacheStats, FetchPageResult, PerfSnapshot, PictureItem, UserConfig, UserLibrary, WebsiteType,
};
use crate::services::booru::{self, build_http_client};
use crate::services::cache::{clear_cache_dir, compute_cache_stats};
use crate::services::storage;
use crate::services::vibrancy::apply_window_backdrop;
use crate::AppState;
use std::path::PathBuf;
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub async fn fetch_pictures(
    site: WebsiteType,
    tag: String,
    page: u32,
    state: State<'_, Arc<AppState>>,
) -> Result<FetchPageResult, String> {
    let cfg = state.current_config();
    let client = state.current_client();
    booru::fetch_page(&client, site, &tag, page, &cfg).await
}

#[tauri::command]
pub fn get_config(state: State<'_, Arc<AppState>>) -> UserConfig {
    state.current_config()
}

#[tauri::command]
pub fn update_config(
    window: tauri::WebviewWindow,
    new_config: UserConfig,
    state: State<'_, Arc<AppState>>,
) -> Result<UserConfig, String> {
    let prev_cfg = state.current_config();
    if prev_cfg.proxy_url != new_config.proxy_url {
        let new_client = build_http_client(&new_config.proxy_url)?;
        if let Ok(mut guard) = state.http_client.write() {
            *guard = new_client;
        }
    }

    storage::save_config(&new_config)?;
    if let Ok(mut guard) = state.config.write() {
        *guard = new_config.clone();
    }

    let theme_changed = prev_cfg.theme != new_config.theme;
    let backdrop_changed = prev_cfg.backdrop_mode != new_config.backdrop_mode;
    if theme_changed || backdrop_changed {
        let _ = apply_window_backdrop(&window, &new_config, theme_changed);
    }
    Ok(new_config)
}

#[tauri::command]
pub fn reset_config_paths(state: State<'_, Arc<AppState>>) -> Result<UserConfig, String> {
    let mut cfg = state.current_config();
    storage::reset_paths(&mut cfg);
    storage::save_config(&cfg)?;
    if let Ok(mut guard) = state.config.write() {
        *guard = cfg.clone();
    }
    Ok(cfg)
}

#[tauri::command]
pub fn get_library(state: State<'_, Arc<AppState>>) -> UserLibrary {
    state
        .library
        .lock()
        .map(|g| g.clone())
        .unwrap_or_default()
}

#[tauri::command]
pub fn toggle_favorite(
    item: PictureItem,
    state: State<'_, Arc<AppState>>,
) -> Result<UserLibrary, String> {
    let mut guard = state.library.lock().map_err(|e| e.to_string())?;
    storage::toggle_favorite(&mut guard, item);
    storage::save_library(&guard)?;
    Ok(guard.clone())
}

#[tauri::command]
pub fn record_history(
    item: PictureItem,
    state: State<'_, Arc<AppState>>,
) -> Result<UserLibrary, String> {
    let mut guard = state.library.lock().map_err(|e| e.to_string())?;
    storage::record_history(&mut guard, item);
    storage::save_library(&guard)?;
    Ok(guard.clone())
}

#[tauri::command]
pub fn clear_history(state: State<'_, Arc<AppState>>) -> Result<UserLibrary, String> {
    let mut guard = state.library.lock().map_err(|e| e.to_string())?;
    guard.history.clear();
    storage::save_library(&guard)?;
    Ok(guard.clone())
}

#[tauri::command]
pub async fn save_picture_to_path(
    site: WebsiteType,
    source_url: String,
    dest_path: String,
    state: State<'_, Arc<AppState>>,
) -> Result<String, String> {
    let client = state.current_client();
    let dest = PathBuf::from(&dest_path);
    state
        .image_cache
        .download_to_custom_path(&client, site, &source_url, &dest)
        .await?;
    Ok(dest_path)
}

#[tauri::command]
pub async fn reveal_cached_picture(
    site: WebsiteType,
    kind: String,
    id: String,
    image_url: String,
    state: State<'_, Arc<AppState>>,
) -> Result<String, String> {
    let cfg = state.current_config();
    let client = state.current_client();
    let canonical_name = format!("{}_{}", id, booru::safe_file_name(&image_url));
    let (_, path) = state
        .image_cache
        .get_or_download(&client, &cfg, site, &kind, &canonical_name, &image_url)
        .await?;

    open_in_file_explorer(&path)?;
    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
pub fn open_folder_in_explorer(path: String) -> Result<(), String> {
    let p = PathBuf::from(&path);
    let _ = std::fs::create_dir_all(&p);
    open_folder(&p)
}

#[tauri::command]
pub fn get_cache_stats(state: State<'_, Arc<AppState>>) -> CacheStats {
    let cfg = state.current_config();
    compute_cache_stats(&cfg)
}

#[tauri::command]
pub fn clear_cache(state: State<'_, Arc<AppState>>) -> Result<CacheStats, String> {
    let cfg = state.current_config();
    clear_cache_dir(&cfg)?;
    Ok(compute_cache_stats(&cfg))
}

#[tauri::command]
pub fn get_perf_snapshot(state: State<'_, Arc<AppState>>) -> PerfSnapshot {
    let active = state.image_cache.active_downloads();
    state
        .perf_monitor
        .lock()
        .map(|mut m| m.snapshot(active))
        .unwrap_or(PerfSnapshot {
            memory_mb: 0.0,
            cpu_percent: 0.0,
            disk_read_delta_kb: 0.0,
            disk_write_delta_kb: 0.0,
            disk_read_total_mb: 0.0,
            disk_write_total_mb: 0.0,
            active_downloads: active,
            timestamp_ms: 0,
        })
}

#[cfg(target_os = "windows")]
fn normalize_windows_path(path: &std::path::Path) -> String {
    let resolved = std::fs::canonicalize(path).unwrap_or_else(|_| path.to_path_buf());
    resolved
        .to_string_lossy()
        .trim_start_matches(r"\\?\")
        .replace('/', "\\")
        .replace('"', "")
}

fn open_in_file_explorer(path: &std::path::Path) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        let norm = normalize_windows_path(path);
        std::process::Command::new("explorer.exe")
            .raw_arg(format!("/select,\"{}\"", norm))
            .spawn()
            .map_err(|e| e.to_string())?;
        return Ok(());
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .args(["-R", &path.to_string_lossy()])
            .spawn()
            .map_err(|e| e.to_string())?;
        return Ok(());
    }
    #[cfg(target_os = "linux")]
    {
        if let Some(parent) = path.parent() {
            std::process::Command::new("xdg-open")
                .arg(parent)
                .spawn()
                .map_err(|e| e.to_string())?;
        }
        Ok(())
    }
}

fn open_folder(path: &std::path::Path) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let norm = normalize_windows_path(path);
        std::process::Command::new("explorer.exe")
            .arg(norm)
            .spawn()
            .map_err(|e| e.to_string())?;
        return Ok(());
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(path)
            .spawn()
            .map_err(|e| e.to_string())?;
        return Ok(());
    }
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(path)
            .spawn()
            .map_err(|e| e.to_string())?;
        Ok(())
    }
}
