import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  ArrowLeft,
  Copy,
  Minus,
  Moon,
  PanelLeft,
  Sparkles,
  Square,
  Sun,
  X,
} from "lucide-react";
import { useAppStore } from "../stores/useAppStore";

export function TitleBar() {
  const [maximized, setMaximized] = useState(false);
  const {
    activeView,
    site,
    searchTag,
    lightboxIndex,
    closeLightbox,
    setActiveView,
    toggleSidebar,
    config,
    updateConfig,
  } = useAppStore();

  useEffect(() => {
    const win = getCurrentWindow();
    win.isMaximized().then(setMaximized).catch(() => {});
    const unlistenPromise = win.onResized(() => {
      win.isMaximized().then(setMaximized).catch(() => {});
    });
    return () => {
      unlistenPromise.then((fn) => fn()).catch(() => {});
    };
  }, []);

  const handleMinimize = () => {
    getCurrentWindow().minimize().catch(() => {});
  };

  const handleMaximize = async () => {
    const win = getCurrentWindow();
    await win.toggleMaximize().catch(() => {});
    win.isMaximized().then(setMaximized).catch(() => {});
  };

  const handleClose = () => {
    getCurrentWindow().close().catch(() => {});
  };

  const showBack = lightboxIndex !== null || activeView !== "gallery";

  const handleBack = () => {
    if (lightboxIndex !== null) {
      closeLightbox();
    } else if (activeView !== "gallery") {
      setActiveView("gallery");
    }
  };

  const viewTitle =
    activeView === "gallery"
      ? `${site}${searchTag ? ` · #${searchTag}` : ""}`
      : activeView === "favorites"
        ? "收藏夹"
        : activeView === "history"
          ? "浏览历史"
          : "设置";

  const cycleBackdrop = () => {
    const order = ["Acrylic", "Blur", "Mica", "Tabbed", "Solid"] as const;
    const next = order[(order.indexOf(config.backdrop_mode) + 1) % order.length];
    void updateConfig({ backdrop_mode: next });
  };

  const toggleTheme = () => {
    void updateConfig({ theme: config.theme === "Dark" ? "Light" : "Dark" });
  };

  return (
    <header
      data-tauri-drag-region
      className="acrylic-titlebar relative z-40 flex h-[38px] shrink-0 items-center justify-between pl-2 select-none"
    >
      {/* Left: Nav & Brand */}
      <div className="flex items-center gap-1.5" data-tauri-drag-region>
        <button
          onClick={toggleSidebar}
          title="展开/折叠侧边栏"
          className="flex h-7 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        {showBack && (
          <button
            onClick={handleBack}
            title="返回"
            className="flex h-7 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}

        <div
          data-tauri-drag-region
          className="ml-1 flex items-center gap-2 pr-3"
        >
          <img
            src="/icon.png"
            alt="MoePicture"
            className="h-4.5 w-4.5 rounded-[5px] object-cover shadow-sm"
            draggable={false}
          />
          <span
            data-tauri-drag-region
            className="text-[12.5px] font-semibold tracking-wide text-[var(--text-primary)]"
          >
            MoePicture
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">/</span>
          <span
            data-tauri-drag-region
            className="max-w-[260px] truncate text-[12px] text-[var(--text-secondary)]"
          >
            {viewTitle}
          </span>
        </div>
      </div>

      {/* Right: Quick Acrylic/Theme toggles + Win11 Window Controls */}
      <div className="flex h-full items-center">
        <button
          onClick={cycleBackdrop}
          title={`当前视窗材质：${config.backdrop_mode}（点击切换）`}
          className="mr-1 flex h-6 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--well-bg)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
        >
          <Sparkles className="h-3 w-3 text-[var(--accent-text)]" />
          <span>{config.backdrop_mode}</span>
        </button>

        <button
          onClick={toggleTheme}
          title={config.theme === "Dark" ? "切换浅色主题" : "切换深色主题"}
          className="mr-2 flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
        >
          {config.theme === "Dark" ? (
            <Moon className="h-3.5 w-3.5" />
          ) : (
            <Sun className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          onClick={handleMinimize}
          title="最小化"
          className="flex h-full w-11 items-center justify-center text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <button
          onClick={handleMaximize}
          title={maximized ? "向下还原" : "最大化"}
          className="flex h-full w-11 items-center justify-center text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
        >
          {maximized ? (
            <Copy className="h-3 w-3 rotate-90" />
          ) : (
            <Square className="h-3 w-3" />
          )}
        </button>

        <button
          onClick={handleClose}
          title="关闭"
          className="flex h-full w-11 items-center justify-center text-[var(--text-secondary)] transition hover:bg-[#c42b1c] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
