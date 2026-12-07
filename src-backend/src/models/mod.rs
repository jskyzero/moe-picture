use serde::{Deserialize, Serialize};
use std::fmt;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum WebsiteType {
    Yande,
    Konachan,
    Danbooru,
    Gelbooru,
    Safebooru,
}

impl WebsiteType {
    pub fn as_str(&self) -> &'static str {
        match self {
            WebsiteType::Yande => "Yande",
            WebsiteType::Konachan => "Konachan",
            WebsiteType::Danbooru => "Danbooru",
            WebsiteType::Gelbooru => "Gelbooru",
            WebsiteType::Safebooru => "Safebooru",
        }
    }

    pub fn from_str_opt(s: &str) -> Option<Self> {
        match s.to_ascii_lowercase().as_str() {
            "yande" => Some(WebsiteType::Yande),
            "konachan" => Some(WebsiteType::Konachan),
            "danbooru" => Some(WebsiteType::Danbooru),
            "gelbooru" => Some(WebsiteType::Gelbooru),
            "safebooru" => Some(WebsiteType::Safebooru),
            _ => None,
        }
    }

    pub fn referer(&self) -> &'static str {
        match self {
            WebsiteType::Yande => "https://yande.re/",
            WebsiteType::Konachan => "https://konachan.com/",
            WebsiteType::Danbooru => "https://danbooru.donmai.us/",
            WebsiteType::Gelbooru => "https://gelbooru.com/",
            WebsiteType::Safebooru => "https://safebooru.org/",
        }
    }

    pub fn post_page_url(&self, id: &str) -> String {
        match self {
            WebsiteType::Yande => format!("https://yande.re/post/show/{}", id),
            WebsiteType::Konachan => format!("https://konachan.com/post/show/{}", id),
            WebsiteType::Danbooru => format!("https://danbooru.donmai.us/posts/{}", id),
            WebsiteType::Gelbooru => {
                format!("https://gelbooru.com/index.php?page=post&s=view&id={}", id)
            }
            WebsiteType::Safebooru => {
                format!("https://safebooru.org/index.php?page=post&s=view&id={}", id)
            }
        }
    }
}

impl fmt::Display for WebsiteType {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}", self.as_str())
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum RatingType {
    Safe,
    All,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum BackdropMode {
    Mica,
    Solid,
    #[serde(other)]
    Acrylic,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ThemeMode {
    Dark,
    Light,
    #[serde(other)]
    Auto,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LanguageMode {
    ZhCn,
    ZhTw,
    En,
    #[serde(other)]
    Auto,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct UserConfig {
    pub rating: RatingType,
    pub picture_item_size: u32,
    pub save_folder: String,
    pub cache_folder: String,
    pub auto_save_on_view: bool,
    pub backdrop_mode: BackdropMode,
    pub theme: ThemeMode,
    pub language: LanguageMode,
    /// Translucent veil opacity (0..=230)
    pub acrylic_opacity: u8,
    /// Subtle frosted noise texture
    pub acrylic_noise: bool,
    pub proxy_url: String,
    pub gelbooru_api_key: String,
    pub gelbooru_user_id: String,
    pub danbooru_login: String,
    pub danbooru_api_key: String,
    pub max_concurrent_downloads: usize,
}

impl Default for UserConfig {
    fn default() -> Self {
        let (save_folder, cache_folder) = default_folders();
        Self {
            rating: RatingType::Safe,
            picture_item_size: 240,
            save_folder,
            cache_folder,
            auto_save_on_view: true,
            backdrop_mode: BackdropMode::Acrylic,
            theme: ThemeMode::Auto,
            language: LanguageMode::Auto,
            acrylic_opacity: 155,
            acrylic_noise: true,
            proxy_url: String::new(),
            gelbooru_api_key: String::new(),
            gelbooru_user_id: String::new(),
            danbooru_login: String::new(),
            danbooru_api_key: String::new(),
            max_concurrent_downloads: 6,
        }
    }
}

pub fn default_folders() -> (String, String) {
    let pictures = directories::UserDirs::new()
        .and_then(|u| u.picture_dir().map(|p| p.to_path_buf()))
        .or_else(|| {
            directories::BaseDirs::new().map(|b| b.home_dir().join("Pictures"))
        })
        .unwrap_or_else(|| std::env::temp_dir().join("moe-picture"));

    let save = pictures.join("moe-picture");
    let cache = directories::ProjectDirs::from("com", "jskyzero", "moe-picture")
        .map(|p| p.cache_dir().to_path_buf())
        .unwrap_or_else(|| save.join(".Cache"));

    (
        save.to_string_lossy().to_string(),
        cache.to_string_lossy().to_string(),
    )
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PictureItem {
    pub id: String,
    pub site: WebsiteType,
    pub title: String,
    pub file_name: String,
    pub tags: Vec<String>,
    pub preview_url: String,
    pub sample_url: String,
    pub source_url: String,
    pub preview_width: u32,
    pub preview_height: u32,
    pub width: u32,
    pub height: u32,
    pub rating: String,
    pub is_safe: bool,
    pub score: i32,
    pub author: String,
    pub source_page: String,
    pub file_size: u64,
    /// Protocol URLs served via `moepic` custom protocol (disk-cached + proxy-aware)
    pub preview_src: String,
    pub sample_src: String,
    pub source_src: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FetchPageResult {
    pub items: Vec<PictureItem>,
    pub has_more: bool,
    pub raw_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavedPictureEntry {
    pub item: PictureItem,
    pub saved_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct UserLibrary {
    pub favorites: Vec<SavedPictureEntry>,
    pub history: Vec<SavedPictureEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CacheStats {
    pub preview_files: u64,
    pub preview_bytes: u64,
    pub saved_files: u64,
    pub saved_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerfSnapshot {
    pub memory_mb: f64,
    pub cpu_percent: f32,
    pub disk_read_delta_kb: f64,
    pub disk_write_delta_kb: f64,
    pub disk_read_total_mb: f64,
    pub disk_write_total_mb: f64,
    pub active_downloads: usize,
    pub timestamp_ms: i64,
}
