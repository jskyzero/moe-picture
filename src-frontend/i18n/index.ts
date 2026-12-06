import { useAppStore } from "../stores/useAppStore";
import type { LanguageMode, WebsiteType } from "../models";

export type ResolvedLocale = "zh-CN" | "zh-TW" | "en";

export function detectSystemLocale(): ResolvedLocale {
  const candidates =
    typeof navigator !== "undefined"
      ? [...(navigator.languages ?? []), navigator.language].filter(Boolean)
      : [];

  for (const raw of candidates) {
    const lang = raw.toLowerCase();
    if (
      lang.startsWith("zh-tw") ||
      lang.startsWith("zh-hk") ||
      lang.startsWith("zh-mo") ||
      lang.includes("hant")
    ) {
      return "zh-TW";
    }
    if (lang.startsWith("zh")) {
      return "zh-CN";
    }
    if (lang.startsWith("en")) {
      return "en";
    }
  }
  return "en";
}

export function resolveLocale(mode: LanguageMode): ResolvedLocale {
  if (mode === "ZhCn") return "zh-CN";
  if (mode === "ZhTw") return "zh-TW";
  if (mode === "En") return "en";
  return detectSystemLocale();
}

export interface Messages {
  // Navigation & Views
  favorites: string;
  history: string;
  settings: string;
  performance: string;
  sources: string;
  library: string;
  searchPlaceholder: string;
  searchTooltip: string;
  clearSearch: string;
  allTags: string;

  // TitleBar
  toggleSidebar: string;
  back: string;
  themeTooltip: (mode: string) => string;
  backdropTooltip: (mode: string) => string;
  minimize: string;
  maximize: string;
  restore: string;
  close: string;

  // Site tooltips
  siteDesc: Record<WebsiteType, string>;

  // Gallery / Masonry / HUD
  loading: string;
  loadingMore: string;
  endOfList: (count: number) => string;
  clearTagFilter: string;
  scrollTop: string;
  refresh: string;
  emptyTitle: string;
  emptySubtitle: string;
  filteredTitle: string;
  filteredSubtitle: (count: number) => string;
  showAllRatings: string;
  favoritesCount: (count: number) => string;
  favoritesEmptyTitle: string;
  favoritesEmptySubtitle: string;
  historyCount: (count: number) => string;
  historyEmptyTitle: string;
  historyEmptySubtitle: string;
  clearHistory: string;
  addFavorite: string;
  removeFavorite: string;

  // Lightbox
  original: string;
  sample: string;
  toggleQuality: string;
  loadingOriginal: string;
  loadingSample: string;
  closeEsc: string;
  prevImage: string;
  nextImage: string;
  tagsAndInfo: string;
  saveOriginal: string;
  copyImage: string;
  revealFile: string;
  openSourcePage: string;
  zoomIn: string;
  zoomOut: string;
  resetZoom: string;
  metaSite: string;
  metaRating: string;
  metaScore: string;
  metaAuthor: string;

  // Settings
  appearanceSection: string;
  languageLabel: string;
  languageAuto: string;
  backdropLabel: string;
  backdropAcrylic: string;
  backdropAcrylicDesc: string;
  backdropMica: string;
  backdropMicaDesc: string;
  backdropSolid: string;
  backdropSolidDesc: string;
  themeLabel: string;
  themeAuto: string;
  themeDark: string;
  themeLight: string;
  opacityLabel: string;
  opacityDesc: string;
  noiseLabel: string;
  noiseDesc: string;

  browsingSection: string;
  nsfwLabel: string;
  nsfwDesc: string;
  cardWidthLabel: string;
  cardWidthDesc: string;
  autoSaveLabel: string;
  autoSaveDesc: string;

  storageSection: string;
  savePathLabel: string;
  cachePathLabel: string;
  defaultPath: string;
  changePath: string;
  openInExplorer: string;
  pickSaveFolder: string;
  pickCacheFolder: string;
  cacheUsage: (cacheSize: string, cacheFiles: number, savedSize: string, savedFiles: number) => string;
  calculatingCache: string;
  clearCache: string;
  resetPaths: string;

  networkSection: string;
  proxyLabel: string;
  proxyPlaceholder: string;
  gelbooruUidLabel: string;
  gelbooruUidPlaceholder: string;
  gelbooruKeyLabel: string;
  danbooruLoginLabel: string;
  danbooruLoginPlaceholder: string;
  danbooruKeyLabel: string;
  optionalPlaceholder: string;
  saveNetwork: string;

  diagnosticsSection: string;
  diagnosticsDesc: string;
  openPerformance: string;

  // Performance Modal
  perfMemory: string;
  perfMemoryDelta: (delta: string) => string;
  perfSampling: string;
  perfCpu: string;
  perfRealtime: string;
  perfDiskRead: string;
  perfDiskWrite: string;
  perfTotal: (mb: string) => string;
  perfDownloads: string;
  perfTrend: (seconds: number) => string;
  perfUnitMb: string;

  // Error Overlay
  errorTitle: string;
  errorHint: string;
  goSettings: string;
  retry: string;

  // Toasts
  toastSavePathUpdated: string;
  toastCachePathUpdated: string;
  toastNetworkSaved: string;
  toastConfigSaveFailed: (err: string) => string;
  toastPathsReset: string;
  toastPathsResetFailed: (err: string) => string;
  toastCacheCleared: string;
  toastCacheClearFailed: (err: string) => string;
  toastFavorited: string;
  toastUnfavorited: string;
  toastFavoriteFailed: (err: string) => string;
  toastHistoryCleared: string;
  toastImageSaved: string;
  toastImageSaveFailed: (err: string) => string;
  toastImageCopied: string;
  toastImageCopyFailed: (err: string) => string;
  toastRevealFailed: (err: string) => string;
}

const ZH_CN: Messages = {
  favorites: "收藏夹",
  history: "浏览历史",
  settings: "设置",
  performance: "性能监控",
  sources: "图源",
  library: "图库",
  searchPlaceholder: "搜索标签",
  searchTooltip: "搜索标签",
  clearSearch: "清空搜索",
  allTags: "全部",

  toggleSidebar: "展开/折叠侧边栏",
  back: "返回",
  themeTooltip: (mode) => `主题：${mode}（点击切换）`,
  backdropTooltip: (mode) => `窗口材质：${mode}（点击切换）`,
  minimize: "最小化",
  maximize: "最大化",
  restore: "向下还原",
  close: "关闭",

  siteDesc: {
    Yande: "高清插画与画册扫描",
    Konachan: "高分辨率动漫壁纸",
    Safebooru: "全年龄安全向图库",
    Danbooru: "丰富标签图库",
    Gelbooru: "综合动漫图站（可配 API Key）",
  },

  loading: "加载中…",
  loadingMore: "加载更多…",
  endOfList: (count) => `已加载全部 ${count} 张`,
  clearTagFilter: "清除标签",
  scrollTop: "回到顶部",
  refresh: "刷新",
  emptyTitle: "暂无图片",
  emptySubtitle: "尝试更换图源或调整筛选条件",
  filteredTitle: "当前页图片已被安全评级过滤",
  filteredSubtitle: (count) => `拉取到 ${count} 张图片，但均被「仅安全评级」隐藏。`,
  showAllRatings: "加载全部评级",
  favoritesCount: (count) => `共 ${count} 张`,
  favoritesEmptyTitle: "收藏夹为空",
  favoritesEmptySubtitle: "悬停卡片或在大图页点击爱心即可收藏",
  historyCount: (count) => `最近 ${count} 张`,
  historyEmptyTitle: "暂无浏览历史",
  historyEmptySubtitle: "点击图片查看大图后将自动记录",
  clearHistory: "清空历史",
  addFavorite: "加入收藏",
  removeFavorite: "取消收藏",

  original: "原图",
  sample: "高清",
  toggleQuality: "切换高清 / 原图",
  loadingOriginal: "加载原图…",
  loadingSample: "加载高清…",
  closeEsc: "关闭 (Esc)",
  prevImage: "上一张 (←)",
  nextImage: "下一张 (→)",
  tagsAndInfo: "标签与详情",
  saveOriginal: "另存为原图",
  copyImage: "复制图片",
  revealFile: "在文件夹中显示",
  openSourcePage: "打开原站页面",
  zoomIn: "放大 (+)",
  zoomOut: "缩小 (-)",
  resetZoom: "重置缩放 (0)",
  metaSite: "站点",
  metaRating: "评级",
  metaScore: "评分",
  metaAuthor: "作者",

  appearanceSection: "外观与语言",
  languageLabel: "界面语言",
  languageAuto: "跟随系统",
  backdropLabel: "窗口材质",
  backdropAcrylic: "Acrylic 亚克力",
  backdropAcrylicDesc: "实时模糊底层窗口与桌面",
  backdropMica: "Mica 云母",
  backdropMicaDesc: "渗透桌面壁纸色调",
  backdropSolid: "Solid 纯色",
  backdropSolidDesc: "关闭半透，纯色背景",
  themeLabel: "色彩主题",
  themeAuto: "跟随系统",
  themeDark: "深色",
  themeLight: "浅色",
  opacityLabel: "半透蒙版浓度",
  opacityDesc: "数值越低越通透",
  noiseLabel: "磨砂颗粒纹理",
  noiseDesc: "叠加细腻微噪点质感",

  browsingSection: "浏览与布局",
  nsfwLabel: "显示全部评级（含 NSFW）",
  nsfwDesc: "关闭时仅显示安全评级图片",
  cardWidthLabel: "卡片目标宽度",
  cardWidthDesc: "控制瀑布流列数与卡片尺寸",
  autoSaveLabel: "查看大图时自动保存",
  autoSaveDesc: "同步保存至本地目录",

  storageSection: "存储与缓存",
  savePathLabel: "图片保存路径",
  cachePathLabel: "缓存路径",
  defaultPath: "默认路径",
  changePath: "修改",
  openInExplorer: "打开目录",
  pickSaveFolder: "选择图片保存目录",
  pickCacheFolder: "选择缓存目录",
  cacheUsage: (cs, cf, ss, sf) => `缓存 ${cs}（${cf} 文件） · 已保存 ${ss}（${sf} 文件）`,
  calculatingCache: "统计中…",
  clearCache: "清空缓存",
  resetPaths: "重置路径",

  networkSection: "网络与认证",
  proxyLabel: "HTTP / SOCKS5 代理（留空直连）",
  proxyPlaceholder: "例如：http://127.0.0.1:8080 或 socks5://127.0.0.1:1080",
  gelbooruUidLabel: "Gelbooru User ID",
  gelbooruUidPlaceholder: "Gelbooru 账户页获取",
  gelbooruKeyLabel: "Gelbooru API Key",
  danbooruLoginLabel: "Danbooru 用户名",
  danbooruLoginPlaceholder: "解锁多标签搜索",
  danbooruKeyLabel: "Danbooru API Key",
  optionalPlaceholder: "可选",
  saveNetwork: "保存配置",

  diagnosticsSection: "性能监控",
  diagnosticsDesc: "查看进程内存、CPU、磁盘读写与并发下载",
  openPerformance: "打开监控",

  perfMemory: "进程内存",
  perfMemoryDelta: (delta) => `变化 ${delta} MB/s`,
  perfSampling: "采样中",
  perfCpu: "CPU 占用",
  perfRealtime: "每秒采样",
  perfDiskRead: "磁盘读取",
  perfDiskWrite: "磁盘写入",
  perfTotal: (mb) => `累计 ${mb} MB`,
  perfDownloads: "并发下载任务",
  perfTrend: (s) => `内存走势（近 ${s} 秒）`,
  perfUnitMb: "MB",

  errorTitle: "加载失败",
  errorHint: "请重试；如当前网络受限，可在设置中配置代理或 API Key。",
  goSettings: "前往设置",
  retry: "重试",

  toastSavePathUpdated: "已更新保存路径",
  toastCachePathUpdated: "已更新缓存路径",
  toastNetworkSaved: "网络与认证配置已保存",
  toastConfigSaveFailed: (err) => `保存失败: ${err}`,
  toastPathsReset: "已重置为默认路径",
  toastPathsResetFailed: (err) => `重置失败: ${err}`,
  toastCacheCleared: "缓存已清空",
  toastCacheClearFailed: (err) => `清空失败: ${err}`,
  toastFavorited: "已加入收藏夹",
  toastUnfavorited: "已取消收藏",
  toastFavoriteFailed: (err) => `操作失败: ${err}`,
  toastHistoryCleared: "浏览历史已清空",
  toastImageSaved: "原图已保存",
  toastImageSaveFailed: (err) => `保存失败: ${err}`,
  toastImageCopied: "已复制到剪贴板",
  toastImageCopyFailed: (err) => `复制失败: ${err}`,
  toastRevealFailed: (err) => `打开失败: ${err}`,
};

const ZH_TW: Messages = {
  favorites: "收藏夾",
  history: "瀏覽歷史",
  settings: "設定",
  performance: "效能監控",
  sources: "圖源",
  library: "圖庫",
  searchPlaceholder: "搜尋標籤",
  searchTooltip: "搜尋標籤",
  clearSearch: "清除搜尋",
  allTags: "全部",

  toggleSidebar: "展開/折疊側邊欄",
  back: "返回",
  themeTooltip: (mode) => `主題：${mode}（點擊切換）`,
  backdropTooltip: (mode) => `視窗材質：${mode}（點擊切換）`,
  minimize: "最小化",
  maximize: "最大化",
  restore: "還原",
  close: "關閉",

  siteDesc: {
    Yande: "高畫質插畫與畫冊掃描",
    Konachan: "高解析度動漫桌布",
    Safebooru: "全年齡安全向圖庫",
    Danbooru: "豐富標籤圖庫",
    Gelbooru: "綜合動漫圖站（可配 API Key）",
  },

  loading: "載入中…",
  loadingMore: "載入更多…",
  endOfList: (count) => `已載入全部 ${count} 張`,
  clearTagFilter: "清除標籤",
  scrollTop: "回到頂部",
  refresh: "重新整理",
  emptyTitle: "暫無圖片",
  emptySubtitle: "請嘗試切換圖源或調整篩選條件",
  filteredTitle: "目前頁面圖片已被安全分級過濾",
  filteredSubtitle: (count) => `已取得 ${count} 張圖片，但皆被「僅安全分級」隱藏。`,
  showAllRatings: "載入全部分級",
  favoritesCount: (count) => `共 ${count} 張`,
  favoritesEmptyTitle: "收藏夾為空",
  favoritesEmptySubtitle: "游標移至卡片或於大圖頁點擊愛心即可收藏",
  historyCount: (count) => `最近 ${count} 張`,
  historyEmptyTitle: "暫無瀏覽歷史",
  historyEmptySubtitle: "點擊圖片檢視大圖後將自動記錄",
  clearHistory: "清除歷史",
  addFavorite: "加入收藏",
  removeFavorite: "取消收藏",

  original: "原圖",
  sample: "高畫質",
  toggleQuality: "切換高畫質 / 原圖",
  loadingOriginal: "載入原圖…",
  loadingSample: "載入高畫質…",
  closeEsc: "關閉 (Esc)",
  prevImage: "上一張 (←)",
  nextImage: "下一張 (→)",
  tagsAndInfo: "標籤與詳情",
  saveOriginal: "另存原圖",
  copyImage: "複製圖片",
  revealFile: "於資料夾中顯示",
  openSourcePage: "開啟原站頁面",
  zoomIn: "放大 (+)",
  zoomOut: "縮小 (-)",
  resetZoom: "重設縮放 (0)",
  metaSite: "站點",
  metaRating: "分級",
  metaScore: "評分",
  metaAuthor: "作者",

  appearanceSection: "外觀與語言",
  languageLabel: "介面語言",
  languageAuto: "跟隨系統",
  backdropLabel: "視窗材質",
  backdropAcrylic: "Acrylic 壓克力",
  backdropAcrylicDesc: "即時模糊底層視窗與桌面",
  backdropMica: "Mica 雲母",
  backdropMicaDesc: "滲透桌面桌布色調",
  backdropSolid: "Solid 純色",
  backdropSolidDesc: "關閉半透，純色背景",
  themeLabel: "色彩主題",
  themeAuto: "跟隨系統",
  themeDark: "深色",
  themeLight: "淺色",
  opacityLabel: "半透遮罩濃度",
  opacityDesc: "數值越低越通透",
  noiseLabel: "磨砂顆粒紋理",
  noiseDesc: "疊加細膩微噪點質感",

  browsingSection: "瀏覽與版面",
  nsfwLabel: "顯示全部分級（含 NSFW）",
  nsfwDesc: "關閉時僅顯示安全分級圖片",
  cardWidthLabel: "卡片目標寬度",
  cardWidthDesc: "控制瀑布流欄數與卡片尺寸",
  autoSaveLabel: "檢視大圖時自動儲存",
  autoSaveDesc: "同步儲存至本機目錄",

  storageSection: "儲存與快取",
  savePathLabel: "圖片儲存路徑",
  cachePathLabel: "快取路徑",
  defaultPath: "預設路徑",
  changePath: "變更",
  openInExplorer: "開啟資料夾",
  pickSaveFolder: "選擇圖片儲存資料夾",
  pickCacheFolder: "選擇快取資料夾",
  cacheUsage: (cs, cf, ss, sf) => `快取 ${cs}（${cf} 檔案） · 已儲存 ${ss}（${sf} 檔案）`,
  calculatingCache: "統計中…",
  clearCache: "清除快取",
  resetPaths: "重設路徑",

  networkSection: "網路與驗證",
  proxyLabel: "HTTP / SOCKS5 代理（留空直連）",
  proxyPlaceholder: "例如：http://127.0.0.1:8080 或 socks5://127.0.0.1:1080",
  gelbooruUidLabel: "Gelbooru User ID",
  gelbooruUidPlaceholder: "於 Gelbooru 帳戶頁取得",
  gelbooruKeyLabel: "Gelbooru API Key",
  danbooruLoginLabel: "Danbooru 使用者名稱",
  danbooruLoginPlaceholder: "解鎖多標籤搜尋",
  danbooruKeyLabel: "Danbooru API Key",
  optionalPlaceholder: "選填",
  saveNetwork: "儲存設定",

  diagnosticsSection: "效能監控",
  diagnosticsDesc: "檢視程序記憶體、CPU、磁碟讀寫與並行下載",
  openPerformance: "開啟監控",

  perfMemory: "程序記憶體",
  perfMemoryDelta: (delta) => `變化 ${delta} MB/s`,
  perfSampling: "採樣中",
  perfCpu: "CPU 使用率",
  perfRealtime: "每秒採樣",
  perfDiskRead: "磁碟讀取",
  perfDiskWrite: "磁碟寫入",
  perfTotal: (mb) => `累計 ${mb} MB`,
  perfDownloads: "並行下載任務",
  perfTrend: (s) => `記憶體趨勢（近 ${s} 秒）`,
  perfUnitMb: "MB",

  errorTitle: "載入失敗",
  errorHint: "請重試；若目前網路受限，可於設定中配置代理或 API Key。",
  goSettings: "前往設定",
  retry: "重試",

  toastSavePathUpdated: "已更新儲存路徑",
  toastCachePathUpdated: "已更新快取路徑",
  toastNetworkSaved: "網路與驗證設定已儲存",
  toastConfigSaveFailed: (err) => `儲存失敗: ${err}`,
  toastPathsReset: "已重設為預設路徑",
  toastPathsResetFailed: (err) => `重設失敗: ${err}`,
  toastCacheCleared: "快取已清除",
  toastCacheClearFailed: (err) => `清除失敗: ${err}`,
  toastFavorited: "已加入收藏夾",
  toastUnfavorited: "已取消收藏",
  toastFavoriteFailed: (err) => `操作失敗: ${err}`,
  toastHistoryCleared: "瀏覽歷史已清除",
  toastImageSaved: "原圖已儲存",
  toastImageSaveFailed: (err) => `儲存失敗: ${err}`,
  toastImageCopied: "已複製至剪貼簿",
  toastImageCopyFailed: (err) => `複製失敗: ${err}`,
  toastRevealFailed: (err) => `開啟失敗: ${err}`,
};

const EN: Messages = {
  favorites: "Favorites",
  history: "History",
  settings: "Settings",
  performance: "Performance",
  sources: "Sources",
  library: "Library",
  searchPlaceholder: "Search tags",
  searchTooltip: "Search tags",
  clearSearch: "Clear search",
  allTags: "All",

  toggleSidebar: "Toggle sidebar",
  back: "Back",
  themeTooltip: (mode) => `Theme: ${mode} (click to cycle)`,
  backdropTooltip: (mode) => `Backdrop: ${mode} (click to cycle)`,
  minimize: "Minimize",
  maximize: "Maximize",
  restore: "Restore",
  close: "Close",

  siteDesc: {
    Yande: "High-res illustrations & scans",
    Konachan: "High-resolution anime wallpapers",
    Safebooru: "Safe-for-work anime gallery",
    Danbooru: "Richly tagged anime imageboard",
    Gelbooru: "Large anime imageboard (API Key optional)",
  },

  loading: "Loading…",
  loadingMore: "Loading more…",
  endOfList: (count) => `${count} images loaded`,
  clearTagFilter: "Clear tag",
  scrollTop: "Back to top",
  refresh: "Refresh",
  emptyTitle: "No images found",
  emptySubtitle: "Try another source or adjust your search filter",
  filteredTitle: "All images on this page were filtered",
  filteredSubtitle: (count) =>
    `${count} images were fetched, but all were hidden by Safe rating filter.`,
  showAllRatings: "Show all ratings",
  favoritesCount: (count) => `${count} items`,
  favoritesEmptyTitle: "No favorites yet",
  favoritesEmptySubtitle: "Click the heart on any card or in the viewer to save it",
  historyCount: (count) => `Recent ${count} items`,
  historyEmptyTitle: "No viewing history",
  historyEmptySubtitle: "Images you inspect will appear here automatically",
  clearHistory: "Clear history",
  addFavorite: "Add to favorites",
  removeFavorite: "Remove from favorites",

  original: "Original",
  sample: "HD",
  toggleQuality: "Toggle HD / Original",
  loadingOriginal: "Loading original…",
  loadingSample: "Loading HD…",
  closeEsc: "Close (Esc)",
  prevImage: "Previous (←)",
  nextImage: "Next (→)",
  tagsAndInfo: "Tags & Info",
  saveOriginal: "Save original",
  copyImage: "Copy image",
  revealFile: "Show in folder",
  openSourcePage: "Open source page",
  zoomIn: "Zoom in (+)",
  zoomOut: "Zoom out (-)",
  resetZoom: "Reset zoom (0)",
  metaSite: "Site",
  metaRating: "Rating",
  metaScore: "Score",
  metaAuthor: "Author",

  appearanceSection: "Appearance & Language",
  languageLabel: "Language",
  languageAuto: "Auto",
  backdropLabel: "Window Material",
  backdropAcrylic: "Acrylic",
  backdropAcrylicDesc: "Live blur of windows behind",
  backdropMica: "Mica",
  backdropMicaDesc: "Subtle desktop wallpaper tint",
  backdropSolid: "Solid",
  backdropSolidDesc: "Opaque high-contrast surface",
  themeLabel: "Theme",
  themeAuto: "Auto",
  themeDark: "Dark",
  themeLight: "Light",
  opacityLabel: "Backdrop Veil Opacity",
  opacityDesc: "Lower values are more translucent",
  noiseLabel: "Frosted Grain",
  noiseDesc: "Subtle tactile noise overlay",

  browsingSection: "Browsing & Layout",
  nsfwLabel: "Show all ratings (including NSFW)",
  nsfwDesc: "When off, only Safe images are shown",
  cardWidthLabel: "Target Card Width",
  cardWidthDesc: "Controls card size and column count",
  autoSaveLabel: "Auto-save on open",
  autoSaveDesc: "Save images to your local folder when viewed",

  storageSection: "Storage & Cache",
  savePathLabel: "Save Directory",
  cachePathLabel: "Cache Directory",
  defaultPath: "Default path",
  changePath: "Change",
  openInExplorer: "Open folder",
  pickSaveFolder: "Select save directory",
  pickCacheFolder: "Select cache directory",
  cacheUsage: (cs, cf, ss, sf) => `Cache ${cs} (${cf} files) · Saved ${ss} (${sf} files)`,
  calculatingCache: "Calculating…",
  clearCache: "Clear cache",
  resetPaths: "Reset paths",

  networkSection: "Network & Auth",
  proxyLabel: "HTTP / SOCKS5 Proxy (leave blank for direct)",
  proxyPlaceholder: "e.g. http://127.0.0.1:8080 or socks5://127.0.0.1:1080",
  gelbooruUidLabel: "Gelbooru User ID",
  gelbooruUidPlaceholder: "From Gelbooru account page",
  gelbooruKeyLabel: "Gelbooru API Key",
  danbooruLoginLabel: "Danbooru Username",
  danbooruLoginPlaceholder: "Unlock multi-tag search",
  danbooruKeyLabel: "Danbooru API Key",
  optionalPlaceholder: "Optional",
  saveNetwork: "Save settings",

  diagnosticsSection: "Performance",
  diagnosticsDesc: "Inspect process memory, CPU, disk I/O, and active downloads",
  openPerformance: "Open monitor",

  perfMemory: "Process Memory",
  perfMemoryDelta: (delta) => `Delta ${delta} MB/s`,
  perfSampling: "Sampling",
  perfCpu: "CPU Usage",
  perfRealtime: "1s interval",
  perfDiskRead: "Disk Read",
  perfDiskWrite: "Disk Write",
  perfTotal: (mb) => `Total ${mb} MB`,
  perfDownloads: "Active Downloads",
  perfTrend: (s) => `Memory trend (last ${s}s)`,
  perfUnitMb: "MB",

  errorTitle: "Failed to load",
  errorHint: "Please retry, or configure a proxy / API key in Settings.",
  goSettings: "Open Settings",
  retry: "Retry",

  toastSavePathUpdated: "Save directory updated",
  toastCachePathUpdated: "Cache directory updated",
  toastNetworkSaved: "Network & auth settings saved",
  toastConfigSaveFailed: (err) => `Failed to save: ${err}`,
  toastPathsReset: "Paths reset to default",
  toastPathsResetFailed: (err) => `Reset failed: ${err}`,
  toastCacheCleared: "Cache cleared",
  toastCacheClearFailed: (err) => `Clear failed: ${err}`,
  toastFavorited: "Added to favorites",
  toastUnfavorited: "Removed from favorites",
  toastFavoriteFailed: (err) => `Action failed: ${err}`,
  toastHistoryCleared: "History cleared",
  toastImageSaved: "Original image saved",
  toastImageSaveFailed: (err) => `Save failed: ${err}`,
  toastImageCopied: "Copied to clipboard",
  toastImageCopyFailed: (err) => `Copy failed: ${err}`,
  toastRevealFailed: (err) => `Open failed: ${err}`,
};

const BUNDLES: Record<ResolvedLocale, Messages> = {
  "zh-CN": ZH_CN,
  "zh-TW": ZH_TW,
  en: EN,
};

export function getMessages(mode: LanguageMode): Messages {
  return BUNDLES[resolveLocale(mode)];
}

export function useI18n(): { locale: ResolvedLocale; t: Messages } {
  const language = useAppStore((s) => s.config.language);
  const locale = resolveLocale(language);
  return { locale, t: BUNDLES[locale] };
}

export interface RatingInfo {
  code: string;
  label: string;
  desc: string;
  tone: "safe" | "warn" | "nsfw" | "neutral";
}

export function formatRatingInfo(
  site: WebsiteType,
  rawRating: string,
  locale: ResolvedLocale,
): RatingInfo {
  const r = rawRating.trim().toLowerCase();

  // Danbooru v2 uses g (General), s (Sensitive), q (Questionable), e (Explicit)
  if (site === "Danbooru" && (r === "s" || r === "sensitive")) {
    return locale === "en"
      ? { code: "S", label: "Sensitive", desc: "Mildly suggestive (not all-ages)", tone: "warn" }
      : locale === "zh-TW"
        ? { code: "S", label: "敏感", desc: "輕度擦邊（非全年齡）", tone: "warn" }
        : { code: "S", label: "敏感", desc: "轻度擦边（非全年龄）", tone: "warn" };
  }

  if (site === "Safebooru" && (r === "q" || r === "questionable")) {
    return locale === "en"
      ? { code: "Q", label: "Safe", desc: "Safebooru all-ages board (upstream tag)", tone: "safe" }
      : locale === "zh-TW"
        ? { code: "Q", label: "安全向", desc: "Safebooru 全年齡站點（上游同步標註）", tone: "safe" }
        : { code: "Q", label: "安全向", desc: "Safebooru 全年龄站点（上游同步标注）", tone: "safe" };
  }

  if (r === "g" || r === "general") {
    return locale === "en"
      ? { code: "G", label: "General", desc: "Safe for all ages", tone: "safe" }
      : locale === "zh-TW"
        ? { code: "G", label: "全年齡", desc: "安全向，無敏感內容", tone: "safe" }
        : { code: "G", label: "全年龄", desc: "安全向，无敏感内容", tone: "safe" };
  }

  if (r === "s" || r === "safe") {
    return locale === "en"
      ? { code: "S", label: "Safe", desc: "Safe for general viewing", tone: "safe" }
      : locale === "zh-TW"
        ? { code: "S", label: "安全向", desc: "適合一般瀏覽", tone: "safe" }
        : { code: "S", label: "安全向", desc: "适合常规浏览", tone: "safe" };
  }

  if (r === "q" || r === "questionable") {
    return locale === "en"
      ? { code: "Q", label: "Questionable", desc: "Suggestive or mildly NSFW", tone: "warn" }
      : locale === "zh-TW"
        ? { code: "Q", label: "擦邊 / 存疑", desc: "可能含較暴露或性感內容", tone: "warn" }
        : { code: "Q", label: "擦边 / 存疑", desc: "可能含较暴露或性感内容", tone: "warn" };
  }

  if (r === "e" || r === "explicit") {
    return locale === "en"
      ? { code: "E", label: "Explicit", desc: "Adult / R-18 NSFW content", tone: "nsfw" }
      : locale === "zh-TW"
        ? { code: "E", label: "限制級 / R-18", desc: "含成人向內容", tone: "nsfw" }
        : { code: "E", label: "限制级 / R-18", desc: "含成人向内容", tone: "nsfw" };
  }

  return locale === "en"
    ? { code: "?", label: "Unknown", desc: "No rating metadata provided", tone: "neutral" }
    : locale === "zh-TW"
      ? { code: "?", label: "未標註", desc: "圖源未提供分級資訊", tone: "neutral" }
      : { code: "?", label: "未标注", desc: "图源未提供评级信息", tone: "neutral" };
}
