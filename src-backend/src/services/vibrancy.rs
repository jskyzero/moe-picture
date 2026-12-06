use crate::models::{BackdropMode, ThemeMode, UserConfig};
use tauri::{Theme, WebviewWindow};

fn resolve_is_dark(window: &WebviewWindow, theme: ThemeMode) -> bool {
    match theme {
        ThemeMode::Dark => true,
        ThemeMode::Light => false,
        ThemeMode::Auto => matches!(window.theme().unwrap_or(Theme::Dark), Theme::Dark),
    }
}

/// Apply native window backdrop and (optionally) sync window theme.
/// Passing `sync_theme = false` when only `backdrop_mode` changed avoids redundant
/// WebView2/DWM theme resets and eliminates flicker while switching materials.
#[cfg(target_os = "windows")]
pub fn apply_window_backdrop(
    window: &WebviewWindow,
    cfg: &UserConfig,
    sync_theme: bool,
) -> Result<(), String> {
    use window_vibrancy::{apply_acrylic, apply_mica, clear_acrylic};

    if sync_theme {
        let target_theme = match cfg.theme {
            ThemeMode::Dark => Some(Theme::Dark),
            ThemeMode::Light => Some(Theme::Light),
            ThemeMode::Auto => None,
        };
        let _ = window.set_theme(target_theme);
    }

    let is_dark = resolve_is_dark(window, cfg.theme);
    let alpha = cfg.acrylic_opacity.min(230);

    match cfg.backdrop_mode {
        BackdropMode::Acrylic => {
            // Atomically sets DWMSBT_TRANSIENTWINDOW on Win11 (no intermediate clear -> zero flash).
            let tint = if is_dark {
                (16, 18, 24, alpha.max(10))
            } else {
                (255, 255, 255, alpha.max(10))
            };
            apply_acrylic(window, Some(tint)).map_err(|e| e.to_string())?;
        }
        BackdropMode::Mica => {
            if apply_mica(window, Some(is_dark)).is_err() {
                let tint = if is_dark {
                    (16, 18, 24, alpha.max(10))
                } else {
                    (255, 255, 255, alpha.max(10))
                };
                let _ = apply_acrylic(window, Some(tint));
            }
        }
        BackdropMode::Solid => {
            // Single DWMSBT_DISABLE call (avoid redundant triple-clear flicker).
            let _ = clear_acrylic(window);
        }
    }

    Ok(())
}

#[cfg(target_os = "macos")]
pub fn apply_window_backdrop(
    window: &WebviewWindow,
    cfg: &UserConfig,
    sync_theme: bool,
) -> Result<(), String> {
    use window_vibrancy::{apply_vibrancy, NSVisualEffectMaterial};
    if sync_theme {
        let target_theme = match cfg.theme {
            ThemeMode::Dark => Some(Theme::Dark),
            ThemeMode::Light => Some(Theme::Light),
            ThemeMode::Auto => None,
        };
        let _ = window.set_theme(target_theme);
    }
    let material = match cfg.backdrop_mode {
        BackdropMode::Acrylic => NSVisualEffectMaterial::HudWindow,
        BackdropMode::Mica => NSVisualEffectMaterial::Sidebar,
        BackdropMode::Solid => return Ok(()),
    };
    apply_vibrancy(window, material, None, Some(12.0)).map_err(|e| e.to_string())
}

#[cfg(not(any(target_os = "windows", target_os = "macos")))]
pub fn apply_window_backdrop(
    window: &WebviewWindow,
    cfg: &UserConfig,
    sync_theme: bool,
) -> Result<(), String> {
    if sync_theme {
        let target_theme = match cfg.theme {
            ThemeMode::Dark => Some(Theme::Dark),
            ThemeMode::Light => Some(Theme::Light),
            ThemeMode::Auto => None,
        };
        let _ = window.set_theme(target_theme);
    }
    Ok(())
}
