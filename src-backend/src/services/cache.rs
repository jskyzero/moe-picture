use crate::models::{CacheStats, UserConfig, WebsiteType};
use crate::services::booru::safe_file_name;
use reqwest::header::REFERER;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use tokio::sync::Semaphore;

pub struct ImageCache {
    preview_sem: Arc<Semaphore>,
    active_downloads: Arc<AtomicUsize>,
}

impl ImageCache {
    pub fn new(max_concurrent: usize) -> Self {
        Self {
            preview_sem: Arc::new(Semaphore::new(max_concurrent.clamp(1, 16))),
            active_downloads: Arc::new(AtomicUsize::new(0)),
        }
    }

    pub fn active_downloads(&self) -> usize {
        self.active_downloads.load(Ordering::Relaxed)
    }

    pub fn resolve_local_path(
        &self,
        cfg: &UserConfig,
        site: WebsiteType,
        kind: &str,
        file_name: &str,
    ) -> PathBuf {
        let clean_name = safe_file_name(file_name);
        match kind {
            "preview" => PathBuf::from(&cfg.cache_folder)
                .join(site.as_str())
                .join(clean_name),
            "sample" if cfg.auto_save_on_view => PathBuf::from(&cfg.save_folder)
                .join(site.as_str())
                .join(clean_name),
            "sample" => PathBuf::from(&cfg.cache_folder)
                .join(site.as_str())
                .join("samples")
                .join(clean_name),
            _ => PathBuf::from(&cfg.save_folder)
                .join(site.as_str())
                .join("originals")
                .join(clean_name),
        }
    }

    pub async fn get_or_download(
        &self,
        client: &reqwest::Client,
        cfg: &UserConfig,
        site: WebsiteType,
        kind: &str,
        file_name: &str,
        remote_url: &str,
    ) -> Result<(Vec<u8>, PathBuf), String> {
        let target = self.resolve_local_path(cfg, site, kind, file_name);

        if let Ok(meta) = tokio::fs::metadata(&target).await {
            if meta.len() > 0 {
                if let Ok(bytes) = tokio::fs::read(&target).await {
                    return Ok((bytes, target));
                }
            }
        }

        let _permit = if kind == "preview" {
            Some(
                self.preview_sem
                    .clone()
                    .acquire_owned()
                    .await
                    .map_err(|e| e.to_string())?,
            )
        } else {
            None
        };

        // Re-check cache after waiting for permit
        if let Ok(meta) = tokio::fs::metadata(&target).await {
            if meta.len() > 0 {
                if let Ok(bytes) = tokio::fs::read(&target).await {
                    return Ok((bytes, target));
                }
            }
        }

        self.active_downloads.fetch_add(1, Ordering::Relaxed);
        let result = download_and_write(client, site, remote_url, &target).await;
        self.active_downloads.fetch_sub(1, Ordering::Relaxed);

        let bytes = result?;
        Ok((bytes, target))
    }

    pub async fn download_to_custom_path(
        &self,
        client: &reqwest::Client,
        site: WebsiteType,
        remote_url: &str,
        dest: &Path,
    ) -> Result<(), String> {
        self.active_downloads.fetch_add(1, Ordering::Relaxed);
        let result = download_and_write(client, site, remote_url, dest).await;
        self.active_downloads.fetch_sub(1, Ordering::Relaxed);
        result.map(|_| ())
    }
}

async fn download_and_write(
    client: &reqwest::Client,
    site: WebsiteType,
    remote_url: &str,
    dest: &Path,
) -> Result<Vec<u8>, String> {
    if let Some(parent) = dest.parent() {
        tokio::fs::create_dir_all(parent)
            .await
            .map_err(|e| format!("创建目录失败: {}", e))?;
    }

    let resp = client
        .get(remote_url)
        .header(REFERER, site.referer())
        .send()
        .await
        .map_err(|e| format!("下载图片失败: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("图片下载返回 HTTP {}", resp.status()));
    }

    let bytes = resp
        .bytes()
        .await
        .map_err(|e| format!("读取图片流失败: {}", e))?
        .to_vec();

    if bytes.is_empty() {
        return Err("图片响应为空".to_string());
    }

    let tmp_name = format!(
        ".{}.{}.part",
        dest.file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("img"),
        chrono::Utc::now().timestamp_nanos_opt().unwrap_or(0)
    );
    let tmp_path = dest.with_file_name(tmp_name);

    tokio::fs::write(&tmp_path, &bytes)
        .await
        .map_err(|e| format!("写入临时缓存失败: {}", e))?;
    if tokio::fs::rename(&tmp_path, dest).await.is_err() {
        // Fallback if destination exists or cross-device
        let _ = tokio::fs::write(dest, &bytes).await;
        let _ = tokio::fs::remove_file(&tmp_path).await;
    }

    Ok(bytes)
}

pub fn mime_from_path(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .as_deref()
    {
        Some("png") => "image/png",
        Some("webp") => "image/webp",
        Some("gif") => "image/gif",
        Some("bmp") => "image/bmp",
        Some("avif") => "image/avif",
        _ => "image/jpeg",
    }
}

fn dir_stats(dir: &Path) -> (u64, u64) {
    let mut files = 0u64;
    let mut bytes = 0u64;
    let mut stack = vec![dir.to_path_buf()];
    while let Some(cur) = stack.pop() {
        if let Ok(entries) = fs::read_dir(cur) {
            for entry in entries.flatten() {
                let p = entry.path();
                if p.is_dir() {
                    stack.push(p);
                } else if let Ok(meta) = entry.metadata() {
                    files += 1;
                    bytes += meta.len();
                }
            }
        }
    }
    (files, bytes)
}

pub fn compute_cache_stats(cfg: &UserConfig) -> CacheStats {
    let (preview_files, preview_bytes) = dir_stats(Path::new(&cfg.cache_folder));
    let (saved_files, saved_bytes) = dir_stats(Path::new(&cfg.save_folder));
    CacheStats {
        preview_files,
        preview_bytes,
        saved_files,
        saved_bytes,
    }
}

pub fn clear_cache_dir(cfg: &UserConfig) -> Result<(), String> {
    let cache_dir = Path::new(&cfg.cache_folder);
    if cache_dir.exists() {
        for entry in fs::read_dir(cache_dir).map_err(|e| e.to_string())?.flatten() {
            let path = entry.path();
            if path.is_dir() {
                let _ = fs::remove_dir_all(&path);
            } else {
                let _ = fs::remove_file(&path);
            }
        }
    }
    let _ = fs::create_dir_all(cache_dir);
    Ok(())
}
