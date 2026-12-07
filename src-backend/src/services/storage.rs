use crate::models::{default_folders, PictureItem, SavedPictureEntry, UserConfig, UserLibrary};
use chrono::Utc;
use std::fs;
use std::path::PathBuf;

fn app_config_dir() -> PathBuf {
    let dir = directories::ProjectDirs::from("com", "jskyzero", "moe-picture")
        .map(|p| p.config_dir().to_path_buf())
        .unwrap_or_else(|| std::env::temp_dir().join("moe-picture-config"));
    let _ = fs::create_dir_all(&dir);

    // One-time seamless migration from legacy "MoePicture" config directory if present
    if let Some(legacy) = directories::ProjectDirs::from("com", "jskyzero", "MoePicture") {
        let legacy_dir = legacy.config_dir();
        for name in ["config.json", "library.json"] {
            let dst = dir.join(name);
            let src = legacy_dir.join(name);
            if !dst.exists() && src.exists() {
                let _ = fs::copy(&src, &dst);
            }
        }
    }

    dir
}

fn config_file_path() -> PathBuf {
    app_config_dir().join("config.json")
}

fn library_file_path() -> PathBuf {
    app_config_dir().join("library.json")
}

pub fn load_config() -> UserConfig {
    let path = config_file_path();
    let mut cfg = fs::read_to_string(&path)
        .ok()
        .and_then(|s| serde_json::from_str::<UserConfig>(&s).ok())
        .unwrap_or_default();

    let (def_save, def_cache) = default_folders();
    if cfg.save_folder.trim().is_empty() {
        cfg.save_folder = def_save;
    }
    if cfg.cache_folder.trim().is_empty() {
        cfg.cache_folder = def_cache;
    }
    if cfg.picture_item_size < 140 || cfg.picture_item_size > 520 {
        cfg.picture_item_size = 240;
    }
    if cfg.max_concurrent_downloads == 0 || cfg.max_concurrent_downloads > 16 {
        cfg.max_concurrent_downloads = 6;
    }

    let _ = fs::create_dir_all(&cfg.save_folder);
    let _ = fs::create_dir_all(&cfg.cache_folder);
    cfg
}

pub fn save_config(cfg: &UserConfig) -> Result<(), String> {
    let _ = fs::create_dir_all(&cfg.save_folder);
    let _ = fs::create_dir_all(&cfg.cache_folder);
    let data = serde_json::to_string_pretty(cfg).map_err(|e| e.to_string())?;
    fs::write(config_file_path(), data).map_err(|e| e.to_string())
}

pub fn reset_paths(cfg: &mut UserConfig) {
    let (def_save, def_cache) = default_folders();
    cfg.save_folder = def_save;
    cfg.cache_folder = def_cache;
}

pub fn load_library() -> UserLibrary {
    fs::read_to_string(library_file_path())
        .ok()
        .and_then(|s| serde_json::from_str::<UserLibrary>(&s).ok())
        .unwrap_or_default()
}

pub fn save_library(lib: &UserLibrary) -> Result<(), String> {
    let data = serde_json::to_string_pretty(lib).map_err(|e| e.to_string())?;
    fs::write(library_file_path(), data).map_err(|e| e.to_string())
}

pub fn toggle_favorite(lib: &mut UserLibrary, item: PictureItem) -> bool {
    if let Some(idx) = lib
        .favorites
        .iter()
        .position(|e| e.item.site == item.site && e.item.id == item.id)
    {
        lib.favorites.remove(idx);
        false
    } else {
        lib.favorites.insert(
            0,
            SavedPictureEntry {
                item,
                saved_at: Utc::now().to_rfc3339(),
            },
        );
        true
    }
}

pub fn record_history(lib: &mut UserLibrary, item: PictureItem) {
    lib.history
        .retain(|e| !(e.item.site == item.site && e.item.id == item.id));
    lib.history.insert(
        0,
        SavedPictureEntry {
            item,
            saved_at: Utc::now().to_rfc3339(),
        },
    );
    if lib.history.len() > 200 {
        lib.history.truncate(200);
    }
}
