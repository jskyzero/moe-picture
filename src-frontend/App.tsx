import { useEffect, useMemo, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Trash2 } from "lucide-react";
import { ErrorOverlay } from "./components/ErrorOverlay";
import { FloatingHud } from "./components/FloatingHud";
import { Lightbox } from "./components/Lightbox";
import { MasonryWall } from "./components/MasonryWall";
import { PerformanceModal } from "./components/PerformanceModal";
import { SettingsView } from "./views/SettingsView";
import { Sidebar } from "./components/Sidebar";
import { TitleBar } from "./components/TitleBar";
import { useI18n } from "./i18n";
import { useAppStore } from "./stores/useAppStore";

export default function App() {
  const {
    config,
    activeView,
    items,
    filteredOutCount,
    loading,
    hasMore,
    library,
    toasts,
    init,
    loadMore,
    updateConfig,
    clearHistory,
  } = useAppStore();
  const { locale, t } = useI18n();
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : true,
  );

  const galleryScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    void init();
  }, [init]);

  // Listen to OS dark/light theme changes for Auto theme mode
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onMediaChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onMediaChange);

    const win = getCurrentWindow();
    win
      .theme()
      .then((th) => {
        if (th === "dark" || th === "light") setSystemDark(th === "dark");
      })
      .catch(() => {});

    const unlistenPromise = win.onThemeChanged(({ payload }) => {
      if (payload === "dark" || payload === "light") {
        setSystemDark(payload === "dark");
      }
    });

    return () => {
      mq.removeEventListener("change", onMediaChange);
      unlistenPromise.then((fn) => fn()).catch(() => {});
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // Synchronize live acrylic CSS variables & theme attributes
  useEffect(() => {
    const root = document.documentElement;
    const isLight =
      config.theme === "Light" || (config.theme === "Auto" && !systemDark);
    root.setAttribute("data-theme", isLight ? "light" : "dark");

    // Single-layer veil alpha per non-overlapping zone (0% -> raw native DWM backdrop)
    const norm = Math.max(0, Math.min(0.92, config.acrylic_opacity / 255));
    const isSolid = config.backdrop_mode === "Solid";
    const isMica = config.backdrop_mode === "Mica";

    const canvasAlpha = isSolid
      ? 1
      : isMica
        ? +(norm * 0.22).toFixed(3)
        : +(norm * 0.56).toFixed(3);

    const paneAlpha = isSolid
      ? 1
      : isMica
        ? +(0.04 + norm * 0.26).toFixed(3)
        : +(0.04 + norm * 0.58).toFixed(3);

    const titlebarAlpha = isSolid
      ? 1
      : isMica
        ? +(0.02 + norm * 0.24).toFixed(3)
        : +(0.02 + norm * 0.54).toFixed(3);

    // Keep Settings cards & floating HUD pills readable even when window veil is dialed to 0%
    const cardAlpha = isSolid
      ? 1
      : isLight
        ? +(0.68 + norm * 0.26).toFixed(3)
        : +(0.42 + norm * 0.36).toFixed(3);

    const elevatedAlpha = isSolid
      ? 0.98
      : isLight
        ? +(0.82 + norm * 0.14).toFixed(3)
        : +(0.64 + norm * 0.26).toFixed(3);

    root.style.setProperty("--acrylic-canvas-alpha", String(canvasAlpha));
    root.style.setProperty("--acrylic-tint-alpha", String(paneAlpha));
    root.style.setProperty("--acrylic-titlebar-alpha", String(titlebarAlpha));
    root.style.setProperty("--acrylic-card-alpha", String(cardAlpha));
    root.style.setProperty("--acrylic-elevated-alpha", String(elevatedAlpha));
  }, [config.theme, systemDark, config.backdrop_mode, config.acrylic_opacity]);

  const favoriteItems = useMemo(
    () => library.favorites.map((e) => e.item),
    [library.favorites],
  );
  const historyItems = useMemo(
    () => library.history.map((e) => e.item),
    [library.history],
  );

  const handleScrollTop = () => {
    galleryScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div
      data-solid={config.backdrop_mode === "Solid" ? "true" : "false"}
      className={`acrylic-shell flex flex-col overflow-hidden ${
        config.acrylic_noise && config.backdrop_mode !== "Solid"
          ? "acrylic-noise"
          : ""
      }`}
    >
      <TitleBar />

      <div className="relative z-10 flex min-h-0 flex-1 overflow-hidden">
        <Sidebar />

        <main className="acrylic-main relative min-w-0 flex-1 overflow-hidden">
          {activeView === "gallery" && (
            <>
              <MasonryWall
                items={items}
                loading={loading}
                hasMore={hasMore}
                filteredOutCount={filteredOutCount}
                onShowAllRatings={() => void updateConfig({ rating: "All" })}
                onLoadMore={() => void loadMore()}
                scrollContainerRef={galleryScrollRef}
              />
              <FloatingHud onScrollTop={handleScrollTop} />
              <ErrorOverlay />
            </>
          )}

          {activeView === "favorites" && (
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
                <div>
                  <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                    {t.favorites}
                  </h2>
                  <p className="text-[12px] text-[var(--text-muted)]">
                    {t.favoritesCount(favoriteItems.length)}
                  </p>
                </div>
              </div>
              <div className="min-h-0 flex-1">
                <MasonryWall
                  items={favoriteItems}
                  emptyTitle={t.favoritesEmptyTitle}
                  emptySubtitle={t.favoritesEmptySubtitle}
                />
              </div>
            </div>
          )}

          {activeView === "history" && (
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
                <div>
                  <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                    {t.history}
                  </h2>
                  <p className="text-[12px] text-[var(--text-muted)]">
                    {t.historyCount(historyItems.length)}
                  </p>
                </div>
                {historyItems.length > 0 && (
                  <button
                    onClick={() => void clearHistory()}
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] px-3 py-1.5 text-[12px] text-[var(--text-secondary)] transition hover:bg-red-500/20 hover:text-[var(--text-primary)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t.clearHistory}
                  </button>
                )}
              </div>
              <div className="min-h-0 flex-1">
                <MasonryWall
                  items={historyItems}
                  emptyTitle={t.historyEmptyTitle}
                  emptySubtitle={t.historyEmptySubtitle}
                />
              </div>
            </div>
          )}

          {activeView === "settings" && <SettingsView />}
        </main>
      </div>

      <Lightbox />
      <PerformanceModal />

      {/* Frosted Toast Notifications */}
      {toasts.length > 0 && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`acrylic-pill rounded-full px-4 py-1.5 text-[12.5px] font-medium ${
                t.tone === "error"
                  ? "border-rose-400/50 text-[var(--toast-error-text)]"
                  : t.tone === "success"
                    ? "border-emerald-400/45 text-[var(--toast-success-text)]"
                    : "text-[var(--text-primary)]"
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
