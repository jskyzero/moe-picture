use crate::models::{BackdropMode, ThemeMode, UserConfig};
use tauri::{Theme, WebviewWindow};

#[cfg(target_os = "windows")]
pub fn apply_window_backdrop(window: &WebviewWindow, cfg: &UserConfig) -> Result<(), String> {
    use window_vibrancy::{
        apply_acrylic, apply_mica, apply_tabbed, clear_acrylic, clear_mica, clear_tabbed,
    };

    let is_dark = cfg.theme == ThemeMode::Dark;

    // Sync native Windows DWM immersive dark/light mode & WebView2 color scheme FIRST.
    // On Windows 11, DWMSBT_TRANSIENTWINDOW (Acrylic) reads DWMWA_USE_IMMERSIVE_DARK_MODE
    // to decide between Light luminous frost and Dark charcoal frost.
    let _ = window.set_theme(Some(if is_dark { Theme::Dark } else { Theme::Light }));

    let alpha = cfg.acrylic_opacity.clamp(35, 235);

    match cfg.backdrop_mode {
        BackdropMode::Acrylic => {
            // Note: on Win11 22H2+, apply_acrylic sets DWMSBT_TRANSIENTWINDOW atomically
            // (so avoid clearing to DWMSBT_DISABLE first, preventing flicker);
            // on Win10, it passes the explicit RGBA tint to SetWindowCompositionAttribute.
            let tint = if is_dark {
                (16, 18, 24, alpha)
            } else {
                (255, 255, 255, alpha)
            };
            apply_acrylic(window, Some(tint)).map_err(|e| e.to_string())?;
        }
        BackdropMode::Mica => {
            if apply_mica(window, Some(is_dark)).is_err() {
                let tint = if is_dark {
                    (16, 18, 24, alpha)
                } else {
                    (255, 255, 255, alpha)
                };
                let _ = apply_acrylic(window, Some(tint));
            }
        }
        BackdropMode::Tabbed => {
            if apply_tabbed(window, Some(is_dark)).is_err() {
                let _ = apply_mica(window, Some(is_dark));
            }
        }
        BackdropMode::Solid => {
            let _ = clear_acrylic(window);
            let _ = clear_mica(window);
            let _ = clear_tabbed(window);
        }
    }

    Ok(())
}

#[cfg(target_os = "macos")]
pub fn apply_window_backdrop(window: &WebviewWindow, cfg: &UserConfig) -> Result<(), String> {
    use window_vibrancy::{apply_vibrancy, NSVisualEffectMaterial};
    let is_dark = cfg.theme == ThemeMode::Dark;
    let _ = window.set_theme(Some(if is_dark { Theme::Dark } else { Theme::Light }));
    let material = match cfg.backdrop_mode {
        BackdropMode::Acrylic => NSVisualEffectMaterial::HudWindow,
        BackdropMode::Mica | BackdropMode::Tabbed => NSVisualEffectMaterial::Sidebar,
        BackdropMode::Solid => return Ok(()),
    };
    apply_vibrancy(window, material, None, Some(12.0)).map_err(|e| e.to_string())
}

#[cfg(not(any(target_os = "windows", target_os = "macos")))]
pub fn apply_window_backdrop(window: &WebviewWindow, cfg: &UserConfig) -> Result<(), String> {
    let is_dark = cfg.theme == ThemeMode::Dark;
    let _ = window.set_theme(Some(if is_dark { Theme::Dark } else { Theme::Light }));
    Ok(())
}
