import { create } from "zustand";
import { api } from "../services/api";
import { getMessages } from "../i18n";
import type {
  ActiveView,
  CacheStats,
  PictureItem,
  UserConfig,
  UserLibrary,
  WebsiteType,
} from "../models";

export interface ToastMessage {
  id: number;
  text: string;
  tone: "info" | "success" | "error";
}

const DEFAULT_CONFIG: UserConfig = {
  rating: "Safe",
  picture_item_size: 240,
  save_folder: "",
  cache_folder: "",
  auto_save_on_view: true,
  backdrop_mode: "Acrylic",
  theme: "Auto",
  language: "Auto",
  acrylic_opacity: 155,
  acrylic_noise: true,
  proxy_url: "",
  gelbooru_api_key: "",
  gelbooru_user_id: "",
  danbooru_login: "",
  danbooru_api_key: "",
  max_concurrent_downloads: 6,
};

interface AppStore {
  initialized: boolean;
  config: UserConfig;
  library: UserLibrary;
  cacheStats: CacheStats | null;

  activeView: ActiveView;
  site: WebsiteType;
  searchTag: string;
  sidebarCollapsed: boolean;
  perfModalOpen: boolean;

  items: PictureItem[];
  filteredOutCount: number;
  page: number;
  hasMore: boolean;
  loading: boolean;
  error: string | null;
  requestSeq: number;

  lightboxIndex: number | null;
  lightboxItems: PictureItem[];

  toasts: ToastMessage[];

  init: () => Promise<void>;
  setActiveView: (view: ActiveView) => void;
  toggleSidebar: () => void;
  setPerfModalOpen: (open: boolean) => void;

  selectSite: (site: WebsiteType) => Promise<void>;
  searchByTag: (tag: string) => Promise<void>;
  refreshGallery: () => Promise<void>;
  loadMore: () => Promise<void>;

  openLightbox: (items: PictureItem[], index: number) => void;
  closeLightbox: () => void;
  navigateLightbox: (delta: number) => void;

  updateConfig: (patch: Partial<UserConfig>) => Promise<void>;
  resetPaths: () => Promise<void>;
  refreshCacheStats: () => Promise<void>;
  clearCache: () => Promise<void>;

  toggleFavorite: (item: PictureItem) => Promise<void>;
  clearHistory: () => Promise<void>;
  isFavorite: (item: PictureItem) => boolean;

  pushToast: (text: string, tone?: ToastMessage["tone"]) => void;
}

let toastIdCounter = 1;

export const useAppStore = create<AppStore>((set, get) => ({
  initialized: false,
  config: DEFAULT_CONFIG,
  library: { favorites: [], history: [] },
  cacheStats: null,

  activeView: "gallery",
  site: "Yande",
  searchTag: "",
  sidebarCollapsed: false,
  perfModalOpen: false,

  items: [],
  filteredOutCount: 0,
  page: 0,
  hasMore: true,
  loading: false,
  error: null,
  requestSeq: 0,

  lightboxIndex: null,
  lightboxItems: [],

  toasts: [],

  init: async () => {
    if (get().initialized) return;
    try {
      const [config, library] = await Promise.all([
        api.getConfig(),
        api.getLibrary(),
      ]);
      set({ config, library, initialized: true });
      await get().refreshGallery();
    } catch (e) {
      set({
        initialized: true,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  },

  setActiveView: (view) => {
    set({ activeView: view, error: null });
    if (view === "settings") {
      void get().refreshCacheStats();
    }
  },

  toggleSidebar: () =>
    set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  setPerfModalOpen: (open) => set({ perfModalOpen: open }),

  selectSite: async (site) => {
    set({ site, activeView: "gallery", error: null });
    await get().refreshGallery();
  },

  searchByTag: async (tag) => {
    set({
      searchTag: tag.trim(),
      activeView: "gallery",
      lightboxIndex: null,
      error: null,
    });
    await get().refreshGallery();
  },

  refreshGallery: async () => {
    const seq = get().requestSeq + 1;
    const { site, searchTag } = get();
    set({
      requestSeq: seq,
      items: [],
      filteredOutCount: 0,
      page: 0,
      hasMore: true,
      loading: true,
      error: null,
    });

    try {
      const res = await api.fetchPictures(site, searchTag, 1);
      if (get().requestSeq !== seq) return;
      const hidden =
        res.items.length === 0 && res.raw_count > 0 && get().config.rating === "Safe"
          ? res.raw_count
          : 0;
      set({
        items: res.items,
        filteredOutCount: hidden,
        page: 1,
        hasMore: res.has_more,
        loading: false,
      });
    } catch (e) {
      if (get().requestSeq !== seq) return;
      set({
        loading: false,
        hasMore: false,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  },

  loadMore: async () => {
    const { loading, hasMore, page, site, searchTag, requestSeq } = get();
    if (loading || !hasMore) return;

    const nextPage = page + 1;
    set({ loading: true, error: null });
    try {
      const res = await api.fetchPictures(site, searchTag, nextPage);
      if (get().requestSeq !== requestSeq) return;
      set((s) => {
        const seen = new Set(s.items.map((x) => `${x.site}:${x.id}`));
        const deduped = res.items.filter(
          (x) => !seen.has(`${x.site}:${x.id}`),
        );
        return {
          items: [...s.items, ...deduped],
          page: nextPage,
          hasMore: res.has_more && (deduped.length > 0 || res.raw_count >= 10),
          loading: false,
        };
      });
    } catch (e) {
      if (get().requestSeq !== requestSeq) return;
      set({
        loading: false,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  },

  openLightbox: (items, index) => {
    set({ lightboxItems: items, lightboxIndex: index });
    const current = items[index];
    if (current) {
      api
        .recordHistory(current)
        .then((library) => set({ library }))
        .catch(() => {});
    }
  },

  closeLightbox: () => set({ lightboxIndex: null }),

  navigateLightbox: (delta) => {
    const { lightboxIndex, lightboxItems } = get();
    if (lightboxIndex === null || lightboxItems.length === 0) return;
    const next = lightboxIndex + delta;
    if (next < 0 || next >= lightboxItems.length) return;
    set({ lightboxIndex: next });
    const current = lightboxItems[next];
    if (current) {
      api
        .recordHistory(current)
        .then((library) => set({ library }))
        .catch(() => {});
    }
  },

  updateConfig: async (patch) => {
    const prev = get().config;
    const merged: UserConfig = { ...prev, ...patch };
    set({ config: merged });
    try {
      const saved = await api.updateConfig(merged);
      set({ config: saved });
      if (
        patch.rating !== undefined &&
        patch.rating !== prev.rating &&
        get().activeView === "gallery"
      ) {
        void get().refreshGallery();
      }
    } catch (e) {
      set({ config: prev });
      const t = getMessages(prev.language);
      get().pushToast(
        t.toastConfigSaveFailed(e instanceof Error ? e.message : String(e)),
        "error",
      );
    }
  },

  resetPaths: async () => {
    const t = getMessages(get().config.language);
    try {
      const cfg = await api.resetConfigPaths();
      set({ config: cfg });
      get().pushToast(t.toastPathsReset, "success");
      void get().refreshCacheStats();
    } catch (e) {
      get().pushToast(
        t.toastPathsResetFailed(e instanceof Error ? e.message : String(e)),
        "error",
      );
    }
  },

  refreshCacheStats: async () => {
    try {
      const stats = await api.getCacheStats();
      set({ cacheStats: stats });
    } catch {
      // ignore
    }
  },

  clearCache: async () => {
    const t = getMessages(get().config.language);
    try {
      const stats = await api.clearCache();
      set({ cacheStats: stats });
      get().pushToast(t.toastCacheCleared, "success");
    } catch (e) {
      get().pushToast(
        t.toastCacheClearFailed(e instanceof Error ? e.message : String(e)),
        "error",
      );
    }
  },

  toggleFavorite: async (item) => {
    const t = getMessages(get().config.language);
    const wasFav = get().isFavorite(item);
    try {
      const library = await api.toggleFavorite(item);
      set({ library });
      get().pushToast(wasFav ? t.toastUnfavorited : t.toastFavorited, "success");
    } catch (e) {
      get().pushToast(
        t.toastFavoriteFailed(e instanceof Error ? e.message : String(e)),
        "error",
      );
    }
  },

  clearHistory: async () => {
    const t = getMessages(get().config.language);
    try {
      const library = await api.clearHistory();
      set({ library });
      get().pushToast(t.toastHistoryCleared, "info");
    } catch {
      // ignore
    }
  },

  isFavorite: (item) =>
    get().library.favorites.some(
      (e) => e.item.site === item.site && e.item.id === item.id,
    ),

  pushToast: (text, tone = "info") => {
    const id = toastIdCounter++;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 2800);
  },
}));
