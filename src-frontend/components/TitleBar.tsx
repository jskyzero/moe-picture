import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  ArrowLeft,
  Copy,
  Minus,
  Monitor,
  Moon,
  PanelLeft,
  Sparkles,
  Square,
  Sun,
  X,
} from "lucide-react";
import { useI18n } from "../i18n";
import { useAppStore } from "../stores/useAppStore";

export function TitleBar() {
  const [maximized, setMaximized] = useState(false);
  const { t } = useI18n();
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
        ? t.favorites
        : activeView === "history"
          ? t.history
          : t.settings;

  const cycleBackdrop = () => {
    const order = ["Acrylic", "Mica", "Solid"] as const;
    const idx = order.indexOf(config.backdrop_mode);
    const next = order[(idx + 1) % order.length];
    void updateConfig({ backdrop_mode: next });
  };

  const cycleTheme = () => {
    const order = ["Auto", "Dark", "Light"] as const;
    const idx = order.indexOf(config.theme);
    const next = order[(idx + 1) % order.length];
    void updateConfig({ theme: next });
  };

  const themeDisplayName =
    config.theme === "Auto"
      ? t.themeAuto
      : config.theme === "Dark"
        ? t.themeDark
        : t.themeLight;

  return (
    <header
      data-tauri-drag-region
      className="acrylic-titlebar relative z-40 flex h-[38px] shrink-0 items-center justify-between pl-2 select-none"
    >
      {/* Left: Nav & Brand */}
      <div className="flex items-center gap-1.5" data-tauri-drag-region>
        <button
          onClick={toggleSidebar}
          title={t.toggleSidebar}
          className="flex h-7 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        {showBack && (
          <button
            onClick={handleBack}
            title={t.back}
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

      {/* Right: Quick Backdrop/Theme toggles + Window Controls */}
      <div className="flex h-full items-center">
        <button
          onClick={cycleBackdrop}
          title={t.backdropTooltip(config.backdrop_mode)}
          className="mr-1 flex h-6 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--well-bg)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
        >
          <Sparkles className="h-3 w-3 text-[var(--accent-text)]" />
          <span>{config.backdrop_mode}</span>
        </button>

        <button
          onClick={cycleTheme}
          title={t.themeTooltip(themeDisplayName)}
          className="mr-2 flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
        >
          {config.theme === "Auto" ? (
            <Monitor className="h-3.5 w-3.5" />
          ) : config.theme === "Dark" ? (
            <Moon className="h-3.5 w-3.5" />
          ) : (
            <Sun className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          onClick={handleMinimize}
          title={t.minimize}
          className="flex h-full w-11 items-center justify-center text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <button
          onClick={handleMaximize}
          title={maximized ? t.restore : t.maximize}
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
          title={t.close}
          className="flex h-full w-11 items-center justify-center text-[var(--text-secondary)] transition hover:bg-[#c42b1c] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
