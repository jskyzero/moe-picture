export type WebsiteType =
  | "Yande"
  | "Konachan"
  | "Danbooru"
  | "Gelbooru"
  | "Safebooru";

export const ALL_SITES: {
  id: WebsiteType;
  label: string;
  initial: string;
  desc: string;
}[] = [
  { id: "Yande", label: "Yande.re", initial: "Y", desc: "高清插画与画册扫描" },
  { id: "Konachan", label: "Konachan", initial: "K", desc: "高分辨率二次元壁纸" },
  { id: "Safebooru", label: "Safebooru", initial: "S", desc: "全年龄安全向图库" },
  { id: "Danbooru", label: "Danbooru", initial: "D", desc: "最丰富的标签图库（多标签可配 Key）" },
  { id: "Gelbooru", label: "Gelbooru", initial: "G", desc: "海量综合动漫图站（需在设置配 Key）" },
];

export type RatingType = "Safe" | "All";
export type BackdropMode = "Acrylic" | "Blur" | "Mica" | "Tabbed" | "Solid";
export type ThemeMode = "Dark" | "Light";
export type ActiveView = "gallery" | "favorites" | "history" | "settings";

export interface UserConfig {
  rating: RatingType;
  picture_item_size: number;
  save_folder: string;
  cache_folder: string;
  auto_save_on_view: boolean;
  backdrop_mode: BackdropMode;
  theme: ThemeMode;
  acrylic_opacity: number;
  acrylic_noise: boolean;
  proxy_url: string;
  gelbooru_api_key: string;
  gelbooru_user_id: string;
  danbooru_login: string;
  danbooru_api_key: string;
  max_concurrent_downloads: number;
}

export interface PictureItem {
  id: string;
  site: WebsiteType;
  title: string;
  file_name: string;
  tags: string[];
  preview_url: string;
  sample_url: string;
  source_url: string;
  preview_width: number;
  preview_height: number;
  width: number;
  height: number;
  rating: string;
  is_safe: boolean;
  score: number;
  author: string;
  source_page: string;
  file_size: number;
  preview_src: string;
  sample_src: string;
  source_src: string;
}

export interface FetchPageResult {
  items: PictureItem[];
  has_more: boolean;
  raw_count: number;
}

export interface SavedPictureEntry {
  item: PictureItem;
  saved_at: string;
}

export interface UserLibrary {
  favorites: SavedPictureEntry[];
  history: SavedPictureEntry[];
}

export interface CacheStats {
  preview_files: number;
  preview_bytes: number;
  saved_files: number;
  saved_bytes: number;
}

export interface PerfSnapshot {
  memory_mb: number;
  cpu_percent: number;
  disk_read_delta_kb: number;
  disk_write_delta_kb: number;
  disk_read_total_mb: number;
  disk_write_total_mb: number;
  active_downloads: number;
  timestamp_ms: number;
}
