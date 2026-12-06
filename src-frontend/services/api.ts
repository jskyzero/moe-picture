import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import { openUrl } from "@tauri-apps/plugin-opener";
import type {
  CacheStats,
  FetchPageResult,
  PerfSnapshot,
  PictureItem,
  UserConfig,
  UserLibrary,
  WebsiteType,
} from "../models";

export const api = {
  fetchPictures: (site: WebsiteType, tag: string, page: number) =>
    invoke<FetchPageResult>("fetch_pictures", { site, tag, page }),

  getConfig: () => invoke<UserConfig>("get_config"),

  updateConfig: (newConfig: UserConfig) =>
    invoke<UserConfig>("update_config", { newConfig }),

  resetConfigPaths: () => invoke<UserConfig>("reset_config_paths"),

  getLibrary: () => invoke<UserLibrary>("get_library"),

  toggleFavorite: (item: PictureItem) =>
    invoke<UserLibrary>("toggle_favorite", { item }),

  recordHistory: (item: PictureItem) =>
    invoke<UserLibrary>("record_history", { item }),

  clearHistory: () => invoke<UserLibrary>("clear_history"),

  savePictureToPath: (site: WebsiteType, sourceUrl: string, destPath: string) =>
    invoke<string>("save_picture_to_path", { site, sourceUrl, destPath }),

  copyPictureToClipboard: (
    site: WebsiteType,
    fileName: string,
    imageUrl: string,
  ) =>
    invoke<void>("copy_picture_to_clipboard", { site, fileName, imageUrl }),

  revealCachedPicture: (
    site: WebsiteType,
    kind: string,
    fileName: string,
    imageUrl: string,
  ) =>
    invoke<string>("reveal_cached_picture", {
      site,
      kind,
      fileName,
      imageUrl,
    }),

  openFolderInExplorer: (path: string) =>
    invoke<void>("open_folder_in_explorer", { path }),

  getCacheStats: () => invoke<CacheStats>("get_cache_stats"),

  clearCache: () => invoke<CacheStats>("clear_cache"),

  getPerfSnapshot: () => invoke<PerfSnapshot>("get_perf_snapshot"),

  pickFolder: async (title: string, defaultPath?: string) => {
    const selected = await open({
      directory: true,
      multiple: false,
      title,
      defaultPath,
    });
    return typeof selected === "string" ? selected : null;
  },

  pickSaveFile: async (suggestedName: string) => {
    const ext = suggestedName.includes(".")
      ? suggestedName.split(".").pop()?.toLowerCase() || "jpg"
      : "jpg";
    const selected = await save({
      defaultPath: suggestedName,
      filters: [
        { name: "Image", extensions: [ext, "png", "jpg", "jpeg", "webp"] },
      ],
    });
    return typeof selected === "string" ? selected : null;
  },

  openExternalUrl: (url: string) => openUrl(url),
};
