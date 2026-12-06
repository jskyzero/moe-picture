use crate::models::{BackdropMode, ThemeMode, UserConfig};
use tauri::{Theme, WebviewWindow};

#[cfg(target_os = "windows")]
pub fn apply_window_backdrop(window: &WebviewWindow, cfg: &UserConfig) -> Result<(), String> {
    use window_vibrancy::{
        apply_acrylic, apply_mica, clear_acrylic, clear_blur, clear_mica, clear_tabbed,
    };

    let is_dark = cfg.theme == ThemeMode::Dark;

    // Sync native Windows DWM immersive dark/light mode & WebView2 color scheme FIRST.
    let _ = window.set_theme(Some(if is_dark { Theme::Dark } else { Theme::Light }));
    let _ = clear_blur(window);

    let alpha = cfg.acrylic_opacity.min(230);

    match cfg.backdrop_mode {
        BackdropMode::Acrylic => {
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
        BackdropMode::Mica => NSVisualEffectMaterial::Sidebar,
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
