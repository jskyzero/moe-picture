use crate::models::{FetchPageResult, PictureItem, RatingType, UserConfig, WebsiteType};
use quick_xml::events::Event;
use quick_xml::Reader;
use reqwest::header::{HeaderMap, HeaderValue, ACCEPT, REFERER, USER_AGENT};
use serde_json::Value;
use std::time::Duration;
use url::form_urlencoded;

const DEFAULT_USER_AGENT: &str =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36 MoePicture/2.0";

const PAGE_LIMIT: usize = 60;

pub fn build_http_client(proxy_url: &str) -> Result<reqwest::Client, String> {
    let mut headers = HeaderMap::new();
    headers.insert(USER_AGENT, HeaderValue::from_static(DEFAULT_USER_AGENT));
    headers.insert(ACCEPT, HeaderValue::from_static("*/*"));

    let mut builder = reqwest::Client::builder()
        .default_headers(headers)
        .connect_timeout(Duration::from_secs(15))
        .timeout(Duration::from_secs(45))
        .pool_max_idle_per_host(8);

    let trimmed = proxy_url.trim();
    if !trimmed.is_empty() {
        let proxy = reqwest::Proxy::all(trimmed).map_err(|e| format!("代理地址无效: {}", e))?;
        builder = builder.proxy(proxy);
    }

    builder
        .build()
        .map_err(|e| format!("初始化网络客户端失败: {}", e))
}

pub fn normalize_url(raw: &str) -> String {
    let s = raw.trim();
    if s.is_empty() {
        return String::new();
    }
    if s.starts_with("//") {
        format!("https:{}", s)
    } else if s.starts_with("http://") {
        s.replacen("http://", "https://", 1)
    } else {
        s.to_string()
    }
}

pub fn safe_file_name(raw: &str) -> String {
    let decoded = url::Url::parse(raw)
        .ok()
        .and_then(|u| {
            u.path_segments()
                .and_then(|mut segs| segs.next_back().map(|s| s.to_string()))
        })
        .unwrap_or_else(|| raw.rsplit('/').next().unwrap_or("image.jpg").to_string());

    let unescaped = percent_decode(&decoded);
    let cleaned: String = unescaped
        .chars()
        .map(|c| match c {
            '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*' => '_',
            c if c.is_control() => '_',
            _ => c,
        })
        .collect();

    let trimmed = cleaned.trim().trim_matches('.');
    if trimmed.is_empty() {
        "image.jpg".to_string()
    } else if trimmed.len() > 140 {
        // Keep extension when truncating long filenames
        if let Some(dot) = trimmed.rfind('.') {
            let ext = &trimmed[dot..];
            let stem_len = 136usize.saturating_sub(ext.len());
            let stem: String = trimmed.chars().take(stem_len).collect();
            format!("{}{}", stem, ext)
        } else {
            trimmed.chars().take(140).collect()
        }
    } else {
        trimmed.to_string()
    }
}

fn percent_decode(input: &str) -> String {
    form_urlencoded::parse(format!("k={}", input).as_bytes())
        .next()
        .map(|(_, v)| v.into_owned())
        .unwrap_or_else(|| input.to_string())
}

pub fn build_protocol_src(site: WebsiteType, kind: &str, file_name: &str, remote_url: &str) -> String {
    if remote_url.is_empty() {
        return String::new();
    }
    let query: String = form_urlencoded::Serializer::new(String::new())
        .append_pair("site", site.as_str())
        .append_pair("kind", kind)
        .append_pair("file", file_name)
        .append_pair("url", remote_url)
        .finish();

    if cfg!(target_os = "windows") {
        format!("http://moepic.localhost/img?{}", query)
    } else {
        format!("moepic://localhost/img?{}", query)
    }
}

fn build_tags(raw: &str) -> Vec<String> {
    let mut tags: Vec<String> = raw
        .split_whitespace()
        .filter(|t| !t.is_empty())
        .map(|t| t.to_string())
        .collect();
    tags.sort_by(|a, b| b.len().cmp(&a.len()).then_with(|| a.cmp(b)));
    tags.dedup();
    tags
}

fn build_request_url(site: WebsiteType, tag: &str, page: u32, cfg: &UserConfig) -> String {
    let page = page.max(1);
    let clean_tag = tag.trim();
    let mut qs = form_urlencoded::Serializer::new(String::new());

    match site {
        WebsiteType::Yande => {
            qs.append_pair("limit", &PAGE_LIMIT.to_string());
            qs.append_pair("page", &page.to_string());
            if !clean_tag.is_empty() {
                qs.append_pair("tags", clean_tag);
            }
            format!("https://yande.re/post.json?{}", qs.finish())
        }
        WebsiteType::Konachan => {
            qs.append_pair("limit", &PAGE_LIMIT.to_string());
            qs.append_pair("page", &page.to_string());
            if !clean_tag.is_empty() {
                qs.append_pair("tags", clean_tag);
            }
            format!("https://konachan.com/post.json?{}", qs.finish())
        }
        WebsiteType::Danbooru => {
            qs.append_pair("limit", &PAGE_LIMIT.to_string());
            qs.append_pair("page", &page.to_string());
            if !clean_tag.is_empty() {
                qs.append_pair("tags", clean_tag);
            }
            if !cfg.danbooru_login.trim().is_empty() && !cfg.danbooru_api_key.trim().is_empty() {
                qs.append_pair("login", cfg.danbooru_login.trim());
                qs.append_pair("api_key", cfg.danbooru_api_key.trim());
            }
            format!("https://danbooru.donmai.us/posts.json?{}", qs.finish())
        }
        WebsiteType::Gelbooru => {
            qs.append_pair("page", "dapi");
            qs.append_pair("s", "post");
            qs.append_pair("q", "index");
            qs.append_pair("json", "1");
            qs.append_pair("limit", &PAGE_LIMIT.to_string());
            // Gelbooru pid is 0-indexed
            qs.append_pair("pid", &(page - 1).to_string());
            if !clean_tag.is_empty() {
                qs.append_pair("tags", clean_tag);
            }
            if !cfg.gelbooru_api_key.trim().is_empty() && !cfg.gelbooru_user_id.trim().is_empty() {
                qs.append_pair("api_key", cfg.gelbooru_api_key.trim());
                qs.append_pair("user_id", cfg.gelbooru_user_id.trim());
            }
            format!("https://gelbooru.com/index.php?{}", qs.finish())
        }
        WebsiteType::Safebooru => {
            qs.append_pair("page", "dapi");
            qs.append_pair("s", "post");
            qs.append_pair("q", "index");
            qs.append_pair("limit", &PAGE_LIMIT.to_string());
            // Safebooru pid is 0-indexed
            qs.append_pair("pid", &(page - 1).to_string());
            if !clean_tag.is_empty() {
                qs.append_pair("tags", clean_tag);
            }
            format!("https://safebooru.org/index.php?{}", qs.finish())
        }
    }
}

pub async fn fetch_page(
    client: &reqwest::Client,
    site: WebsiteType,
    tag: &str,
    page: u32,
    cfg: &UserConfig,
) -> Result<FetchPageResult, String> {
    let url = build_request_url(site, tag, page, cfg);

    let resp = client
        .get(&url)
        .header(REFERER, site.referer())
        .send()
        .await
        .map_err(|e| format!("请求 {} 失败: {}", site, e))?;

    let status = resp.status();
    if !status.is_success() {
        let hint = if site == WebsiteType::Gelbooru && (status.as_u16() == 401 || status.as_u16() == 403) {
            "（Gelbooru 现行接口可能需要填写 API Key 与 User ID，可在「设置 → 图源认证」中配置）"
        } else if site == WebsiteType::Danbooru && status.as_u16() == 422 {
            "（Danbooru 游客账号单次搜索最多支持 2 个标签，更多标签请在「设置」配置账号 API Key）"
        } else {
            ""
        };
        return Err(format!("{} 返回 HTTP {}{}", site, status, hint));
    }

    let body = resp
        .text()
        .await
        .map_err(|e| format!("读取 {} 响应失败: {}", site, e))?;

    let all_items = match site {
        WebsiteType::Yande | WebsiteType::Konachan => parse_moebooru_json(site, &body)?,
        WebsiteType::Danbooru => parse_danbooru_json(&body)?,
        WebsiteType::Gelbooru => parse_gelbooru_json(&body)?,
        WebsiteType::Safebooru => parse_safebooru_xml(&body)?,
    };

    let raw_count = all_items.len();
    let load_all = cfg.rating == RatingType::All;

    let items: Vec<PictureItem> = all_items
        .into_iter()
        .filter(|item| load_all || item.is_safe)
        .collect();

    Ok(FetchPageResult {
        has_more: raw_count >= 10,
        raw_count,
        items,
    })
}

fn finalize_item(
    site: WebsiteType,
    id: String,
    tags_raw: &str,
    preview_url: String,
    sample_url: String,
    source_url: String,
    preview_width: u32,
    preview_height: u32,
    width: u32,
    height: u32,
    rating: String,
    is_safe: bool,
    score: i32,
    author: String,
    file_size: u64,
) -> Option<PictureItem> {
    let preview_url = normalize_url(&preview_url);
    let source_url = normalize_url(&source_url);
    let sample_url = {
        let s = normalize_url(&sample_url);
        if s.is_empty() {
            source_url.clone()
        } else {
            s
        }
    };
    let source_url = if source_url.is_empty() {
        sample_url.clone()
    } else {
        source_url
    };

    if id.is_empty() || preview_url.is_empty() {
        return None;
    }

    let preview_w = if preview_width > 0 {
        preview_width
    } else if width > 0 {
        width
    } else {
        300
    };
    let preview_h = if preview_height > 0 {
        preview_height
    } else if height > 0 {
        height
    } else {
        300
    };

    let title = safe_file_name(&source_url);
    let file_name = format!("{}_{}", id, safe_file_name(&preview_url));
    let sample_file_name = format!("{}_{}", id, safe_file_name(&sample_url));
    let source_file_name = format!("{}_{}", id, safe_file_name(&source_url));

    let preview_src = build_protocol_src(site, "preview", &file_name, &preview_url);
    let sample_src = build_protocol_src(site, "sample", &sample_file_name, &sample_url);
    let source_src = build_protocol_src(site, "source", &source_file_name, &source_url);
    let source_page = site.post_page_url(&id);

    Some(PictureItem {
        id,
        site,
        title,
        file_name,
        tags: build_tags(tags_raw),
        preview_url,
        sample_url,
        source_url,
        preview_width: preview_w,
        preview_height: preview_h,
        width: if width > 0 { width } else { preview_w },
        height: if height > 0 { height } else { preview_h },
        rating,
        is_safe,
        score,
        author,
        source_page,
        file_size,
        preview_src,
        sample_src,
        source_src,
    })
}

fn json_str(v: &Value, key: &str) -> String {
    v.get(key)
        .and_then(|x| match x {
            Value::String(s) => Some(s.clone()),
            Value::Number(n) => Some(n.to_string()),
            _ => None,
        })
        .unwrap_or_default()
}

fn json_u32(v: &Value, key: &str) -> u32 {
    v.get(key)
        .and_then(|x| {
            x.as_u64()
                .or_else(|| x.as_str().and_then(|s| s.parse::<u64>().ok()))
        })
        .unwrap_or(0) as u32
}

fn json_u64(v: &Value, key: &str) -> u64 {
    v.get(key)
        .and_then(|x| {
            x.as_u64()
                .or_else(|| x.as_str().and_then(|s| s.parse::<u64>().ok()))
        })
        .unwrap_or(0)
}

fn json_i32(v: &Value, key: &str) -> i32 {
    v.get(key)
        .and_then(|x| {
            x.as_i64()
                .or_else(|| x.as_str().and_then(|s| s.parse::<i64>().ok()))
        })
        .unwrap_or(0) as i32
}

pub fn parse_moebooru_json(site: WebsiteType, body: &str) -> Result<Vec<PictureItem>, String> {
    let val: Value = serde_json::from_str(body).map_err(|e| format!("解析 {} JSON 失败: {}", site, e))?;
    let arr = val.as_array().ok_or_else(|| format!("{} 返回格式异常", site))?;

    let mut out = Vec::with_capacity(arr.len());
    for post in arr {
        let id = json_str(post, "id");
        let tags = json_str(post, "tags");
        let preview_url = json_str(post, "preview_url");
        let sample_url = json_str(post, "sample_url");
        let jpeg_url = json_str(post, "jpeg_url");
        let file_url = json_str(post, "file_url");
        let source_url = if !file_url.is_empty() {
            file_url
        } else {
            jpeg_url
        };
        let rating = json_str(post, "rating");
        let is_safe = rating.eq_ignore_ascii_case("s") || rating.eq_ignore_ascii_case("safe");
        let author = json_str(post, "author");

        if let Some(item) = finalize_item(
            site,
            id,
            &tags,
            preview_url,
            sample_url,
            source_url,
            json_u32(post, "preview_width"),
            json_u32(post, "preview_height"),
            json_u32(post, "width"),
            json_u32(post, "height"),
            rating,
            is_safe,
            json_i32(post, "score"),
            author,
            json_u64(post, "file_size"),
        ) {
            out.push(item);
        }
    }
    Ok(out)
}

pub fn parse_danbooru_json(body: &str) -> Result<Vec<PictureItem>, String> {
    let val: Value =
        serde_json::from_str(body).map_err(|e| format!("解析 Danbooru JSON 失败: {}", e))?;
    let arr = val
        .as_array()
        .ok_or_else(|| "Danbooru 返回格式异常".to_string())?;

    let mut out = Vec::with_capacity(arr.len());
    for post in arr {
        let id = json_str(post, "id");
        let tags = {
            let general = json_str(post, "tag_string_general");
            let all = json_str(post, "tag_string");
            if !all.is_empty() {
                all
            } else {
                general
            }
        };
        let preview_url = json_str(post, "preview_file_url");
        let sample_url = json_str(post, "large_file_url");
        let source_url = json_str(post, "file_url");
        let rating = json_str(post, "rating");
        // Danbooru v2 ratings: g (general), s (sensitive), q (questionable), e (explicit)
        let is_safe = rating.eq_ignore_ascii_case("g");
        let author = json_str(post, "tag_string_artist");

        if let Some(item) = finalize_item(
            WebsiteType::Danbooru,
            id,
            &tags,
            preview_url,
            sample_url,
            source_url,
            json_u32(post, "image_width"),
            json_u32(post, "image_height"),
            json_u32(post, "image_width"),
            json_u32(post, "image_height"),
            rating,
            is_safe,
            json_i32(post, "score"),
            author,
            json_u64(post, "file_size"),
        ) {
            out.push(item);
        }
    }
    Ok(out)
}

pub fn parse_gelbooru_json(body: &str) -> Result<Vec<PictureItem>, String> {
    let trimmed = body.trim();
    if trimmed.is_empty() {
        return Ok(Vec::new());
    }
    let val: Value =
        serde_json::from_str(trimmed).map_err(|e| format!("解析 Gelbooru JSON 失败: {}", e))?;

    let posts = match val.get("post").and_then(|p| p.as_array()) {
        Some(arr) => arr,
        None => {
            if let Some(arr) = val.as_array() {
                arr
            } else {
                return Ok(Vec::new());
            }
        }
    };

    let mut out = Vec::with_capacity(posts.len());
    for post in posts {
        let id = json_str(post, "id");
        let tags = json_str(post, "tags");
        let preview_url = json_str(post, "preview_url");
        let sample_url = json_str(post, "sample_url");
        let source_url = json_str(post, "file_url");
        let rating = json_str(post, "rating");
        let is_safe = rating.eq_ignore_ascii_case("general")
            || rating.eq_ignore_ascii_case("safe")
            || rating.eq_ignore_ascii_case("g")
            || rating.eq_ignore_ascii_case("s");
        let author = json_str(post, "owner");

        if let Some(item) = finalize_item(
            WebsiteType::Gelbooru,
            id,
            &tags,
            preview_url,
            sample_url,
            source_url,
            json_u32(post, "preview_width"),
            json_u32(post, "preview_height"),
            json_u32(post, "width"),
            json_u32(post, "height"),
            rating,
            is_safe,
            json_i32(post, "score"),
            author,
            0,
        ) {
            out.push(item);
        }
    }
    Ok(out)
}

pub fn parse_safebooru_xml(body: &str) -> Result<Vec<PictureItem>, String> {
    let mut reader = Reader::from_str(body);
    reader.config_mut().trim_text(true);
    let mut out = Vec::new();

    loop {
        match reader.read_event() {
            Ok(Event::Empty(ref e)) | Ok(Event::Start(ref e)) if e.name().as_ref() == b"post" => {
                let mut id = String::new();
                let mut tags = String::new();
                let mut preview_url = String::new();
                let mut sample_url = String::new();
                let mut file_url = String::new();
                let mut rating = String::new();
                let mut preview_width = 0u32;
                let mut preview_height = 0u32;
                let mut width = 0u32;
                let mut height = 0u32;
                let mut score = 0i32;

                for attr in e.attributes().flatten() {
                    let key = std::str::from_utf8(attr.key.as_ref()).unwrap_or_default();
                    let val = attr
                        .unescape_value()
                        .map(|v| v.into_owned())
                        .unwrap_or_default();

                    match key {
                        "id" => id = val,
                        "tags" => tags = val,
                        "preview_url" => preview_url = val,
                        "sample_url" => sample_url = val,
                        "file_url" => file_url = val,
                        "rating" => rating = val,
                        "preview_width" => preview_width = val.parse().unwrap_or(0),
                        "preview_height" => preview_height = val.parse().unwrap_or(0),
                        "width" => width = val.parse().unwrap_or(0),
                        "height" => height = val.parse().unwrap_or(0),
                        "score" => score = val.parse().unwrap_or(0),
                        _ => {}
                    }
                }

                // Safebooru is strictly an all-ages SFW board, though its Gelbooru-0.2 XML
                // frequently tags synced posts with rating="q". Treat Safebooru entries as safe.
                let is_safe = true;

                if let Some(item) = finalize_item(
                    WebsiteType::Safebooru,
                    id,
                    &tags,
                    preview_url,
                    sample_url,
                    file_url,
                    preview_width,
                    preview_height,
                    width,
                    height,
                    rating,
                    is_safe,
                    score,
                    String::new(),
                    0,
                ) {
                    out.push(item);
                }
            }
            Ok(Event::Eof) => break,
            Err(e) => return Err(format!("解析 Safebooru XML 失败: {}", e)),
            _ => {}
        }
    }

    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_yande_json() {
        let json = r#"[{
            "id": 123456,
            "tags": "landscape sky blue_hair",
            "preview_url": "https://assets.yande.re/data/preview/123456.jpg",
            "sample_url": "https://files.yande.re/sample/123456.jpg",
            "jpeg_url": "https://files.yande.re/jpeg/123456.jpg",
            "file_url": "https://files.yande.re/image/123456.png",
            "rating": "s",
            "preview_width": 300,
            "preview_height": 200,
            "width": 1920,
            "height": 1080,
            "score": 42,
            "author": "alice",
            "file_size": 1048576
        }]"#;
        let items = parse_moebooru_json(WebsiteType::Yande, json).unwrap();
        assert_eq!(items.len(), 1);
        assert_eq!(items[0].id, "123456");
        assert!(items[0].is_safe);
        assert_eq!(items[0].width, 1920);
        assert_eq!(items[0].tags.len(), 3);
    }

    #[test]
    fn test_parse_danbooru_json() {
        let json = r#"[{
            "id": 999,
            "tag_string": "1girl solo",
            "preview_file_url": "https://cdn.donmai.us/180x180/999.jpg",
            "large_file_url": "https://cdn.donmai.us/sample/999.jpg",
            "file_url": "https://cdn.donmai.us/original/999.png",
            "rating": "g",
            "image_width": 1200,
            "image_height": 1600,
            "score": 10
        }]"#;
        let items = parse_danbooru_json(json).unwrap();
        assert_eq!(items.len(), 1);
        assert!(items[0].is_safe);
        assert_eq!(items[0].id, "999");
    }

    #[test]
    fn test_parse_safebooru_xml_fixes_id_bug() {
        let xml = r#"<posts count="2" offset="0">
            <post id="555123" tags="1girl smile" preview_url="//safebooru.org/thumbnails/1/thumbnail_a.jpg"
                  sample_url="//safebooru.org/samples/1/sample_a.jpg" file_url="//safebooru.org/images/1/a.png"
                  rating="s" preview_width="150" preview_height="200" width="800" height="1000" score="5" />
            <post id="555124" tags="1girl dress" preview_url="https://safebooru.org/thumbnails/1/thumbnail_b.jpg"
                  sample_url="https://safebooru.org/samples/1/sample_b.jpg" file_url="https://safebooru.org/images/1/b.png"
                  rating="q" preview_width="150" preview_height="200" width="800" height="1000" score="" />
        </posts>"#;
        let items = parse_safebooru_xml(xml).unwrap();
        assert_eq!(items.len(), 2);
        assert_eq!(items[0].id, "555123");
        assert!(items[0].preview_url.starts_with("https://"));
        assert!(items[0].is_safe);
        assert_eq!(items[1].id, "555124");
        assert!(items[1].is_safe);
    }
}
