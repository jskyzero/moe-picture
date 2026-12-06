use crate::models::{BackdropMode, ThemeMode, UserConfig};
use tauri::WebviewWindow;

#[cfg(target_os = "windows")]
pub fn apply_window_backdrop(window: &WebviewWindow, cfg: &UserConfig) -> Result<(), String> {
    use window_vibrancy::{
        apply_acrylic, apply_mica, apply_tabbed, clear_acrylic, clear_mica, clear_tabbed,
    };

    let _ = clear_acrylic(window);
    let _ = clear_mica(window);
    let _ = clear_tabbed(window);

    let is_dark = cfg.theme == ThemeMode::Dark;
    let alpha = cfg.acrylic_opacity.clamp(35, 240);

    match cfg.backdrop_mode {
        BackdropMode::Acrylic => {
            // Pure snow-white (255, 255, 255) with boosted luminosity alpha in Light mode
            // so light acrylic stays crisp, clean white instead of greying out over dark wallpapers.
            let tint = if is_dark {
                (16, 18, 24, alpha)
            } else {
                let light_alpha = ((alpha as u16) + 42).min(242) as u8;
                (255, 255, 255, light_alpha)
            };
            apply_acrylic(window, Some(tint)).map_err(|e| e.to_string())?;
        }
        BackdropMode::Mica => {
            if apply_mica(window, Some(is_dark)).is_err() {
                let tint = if is_dark {
                    (16, 18, 24, alpha)
                } else {
                    (255, 255, 255, ((alpha as u16) + 42).min(242) as u8)
                };
                let _ = apply_acrylic(window, Some(tint));
            }
        }
        BackdropMode::Tabbed => {
            if apply_tabbed(window, Some(is_dark)).is_err() {
                let _ = apply_mica(window, Some(is_dark));
            }
        }
        BackdropMode::Solid => {}
    }

    Ok(())
}

#[cfg(target_os = "macos")]
pub fn apply_window_backdrop(window: &WebviewWindow, cfg: &UserConfig) -> Result<(), String> {
    use window_vibrancy::{apply_vibrancy, NSVisualEffectMaterial};
    let material = match cfg.backdrop_mode {
        BackdropMode::Acrylic => NSVisualEffectMaterial::HudWindow,
        BackdropMode::Mica | BackdropMode::Tabbed => NSVisualEffectMaterial::Sidebar,
        BackdropMode::Solid => return Ok(()),
    };
    apply_vibrancy(window, material, None, Some(12.0)).map_err(|e| e.to_string())
}

#[cfg(not(any(target_os = "windows", target_os = "macos")))]
pub fn apply_window_backdrop(_window: &WebviewWindow, _cfg: &UserConfig) -> Result<(), String> {
    Ok(())
}
