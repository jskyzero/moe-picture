import { useEffect, useMemo, useRef } from "react";
import { Trash2 } from "lucide-react";
import { ErrorOverlay } from "./components/ErrorOverlay";
import { FloatingHud } from "./components/FloatingHud";
import { Lightbox } from "./components/Lightbox";
import { MasonryWall } from "./components/MasonryWall";
import { PerformanceModal } from "./components/PerformanceModal";
import { SettingsView } from "./views/SettingsView";
import { Sidebar } from "./components/Sidebar";
import { TitleBar } from "./components/TitleBar";
import { useAppStore } from "./stores/useAppStore";

export default function App() {
  const {
    config,
    activeView,
    items,
    loading,
    hasMore,
    library,
    toasts,
    init,
    loadMore,
    clearHistory,
  } = useAppStore();

  const galleryScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    void init();
  }, [init]);

  // Synchronize live acrylic CSS variables & theme attributes
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", config.theme === "Light" ? "light" : "dark");

    // Map native DWM alpha (35..235) cleanly to layered CSS acrylic veil alphas
    const norm = Math.max(0.14, Math.min(0.92, config.acrylic_opacity / 255));
    const isLight = config.theme === "Light";
    const isSolid = config.backdrop_mode === "Solid";
    const isMica =
      config.backdrop_mode === "Mica" || config.backdrop_mode === "Tabbed";

    // In Light mode, boost snowy-white luminosity cleanly while preserving real DWM translucency;
    // in Dark mode, keep subtle dark obsidian glass veils.
    const canvasAlpha = isSolid
      ? 1
      : isLight
        ? isMica
          ? 0.28
          : +(0.24 + norm * 0.34).toFixed(3)
        : isMica
          ? 0.08
          : +(norm * 0.28).toFixed(3);

    const paneAlpha = isSolid
      ? 0.98
      : isLight
        ? isMica
          ? 0.52
          : +(0.48 + norm * 0.34).toFixed(3)
        : isMica
          ? 0.24
          : +(norm * 0.56).toFixed(3);

    const elevatedAlpha = isSolid
      ? 0.99
      : isLight
        ? +(0.74 + norm * 0.18).toFixed(3)
        : +(0.46 + norm * 0.34).toFixed(3);

    root.style.setProperty("--acrylic-canvas-alpha", String(canvasAlpha));
    root.style.setProperty("--acrylic-tint-alpha", String(paneAlpha));
    root.style.setProperty("--acrylic-elevated-alpha", String(elevatedAlpha));
  }, [config.theme, config.backdrop_mode, config.acrylic_opacity]);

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

        <main className="relative min-w-0 flex-1 overflow-hidden">
          {activeView === "gallery" && (
            <>
              <MasonryWall
                items={items}
                loading={loading}
                hasMore={hasMore}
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
                    收藏夹
                  </h2>
                  <p className="text-[12px] text-[var(--text-muted)]">
                    共收藏 {favoriteItems.length} 张图片
                  </p>
                </div>
              </div>
              <div className="min-h-0 flex-1">
                <MasonryWall
                  items={favoriteItems}
                  emptyTitle="收藏夹还是空的"
                  emptySubtitle="悬停在任意图片卡片上点击爱心，或在大图预览右侧收藏"
                />
              </div>
            </div>
          )}

          {activeView === "history" && (
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
                <div>
                  <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                    浏览历史
                  </h2>
                  <p className="text-[12px] text-[var(--text-muted)]">
                    最近查看的 {historyItems.length} 张图片（最多保留 200 条）
                  </p>
                </div>
                {historyItems.length > 0 && (
                  <button
                    onClick={() => void clearHistory()}
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white/8 px-3 py-1.5 text-[12px] text-[var(--text-secondary)] transition hover:bg-red-500/20 hover:text-[var(--text-primary)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    清空历史
                  </button>
                )}
              </div>
              <div className="min-h-0 flex-1">
                <MasonryWall
                  items={historyItems}
                  emptyTitle="暂无浏览记录"
                  emptySubtitle="点击任意图片查看大图后，会自动记录到这里"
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
                  ? "border-rose-400/50 text-rose-200"
                  : t.tone === "success"
                    ? "border-emerald-400/45 text-emerald-100"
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
