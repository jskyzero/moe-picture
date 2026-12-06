import { useEffect, useMemo, useRef, useState } from "react";
import { Heart, ImageOff, Loader2, ShieldAlert } from "lucide-react";
import { useI18n } from "../i18n";
import { useAppStore } from "../stores/useAppStore";
import type { PictureItem } from "../models";

interface MasonryWallProps {
  items: PictureItem[];
  loading?: boolean;
  hasMore?: boolean;
  filteredOutCount?: number;
  onShowAllRatings?: () => void;
  onLoadMore?: () => void;
  emptyTitle?: string;
  emptySubtitle?: string;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
}

interface PositionedCard {
  item: PictureItem;
  index: number;
  aspectRatio: number;
}

export function MasonryWall({
  items,
  loading = false,
  hasMore = false,
  filteredOutCount = 0,
  onShowAllRatings,
  onLoadMore,
  emptyTitle,
  emptySubtitle,
  scrollContainerRef,
}: MasonryWallProps) {
  const { t } = useI18n();
  const internalScrollRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = scrollContainerRef ?? internalScrollRef;
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(1000);

  const { config, openLightbox, toggleFavorite, library } = useAppStore();

  const favoriteSet = useMemo(() => {
    const s = new Set<string>();
    for (const fav of library.favorites) {
      s.add(`${fav.item.site}:${fav.item.id}`);
    }
    return s;
  }, [library.favorites]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) setContainerWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [scrollRef]);

  // Infinite scroll sentinel
  useEffect(() => {
    if (!onLoadMore || !hasMore) return;
    const el = sentinelRef.current;
    const root = scrollRef.current;
    if (!el || !root) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loading && hasMore) {
          onLoadMore();
        }
      },
      { root, rootMargin: "420px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [onLoadMore, hasMore, loading, items.length, scrollRef]);

  const gap = 8;
  const targetSize = Math.max(140, Math.min(520, config.picture_item_size || 240));
  const columnCount = Math.max(
    1,
    Math.min(10, Math.floor((containerWidth - 16 + gap) / (targetSize + gap))),
  );

  // Shortest-column masonry distribution (faithful to UWP PictureWall.cs)
  const columns = useMemo(() => {
    const cols: PositionedCard[][] = Array.from({ length: columnCount }, () => []);
    const heights = new Array<number>(columnCount).fill(0);

    items.forEach((item, index) => {
      let minIdx = 0;
      for (let i = 1; i < columnCount; i++) {
        if (heights[i] < heights[minIdx]) minIdx = i;
      }
      const w = item.preview_width || item.width || 300;
      const h = item.preview_height || item.height || 300;
      const ratio = Math.max(0.45, Math.min(2.4, h / Math.max(1, w)));
      cols[minIdx].push({ item, index, aspectRatio: ratio });
      heights[minIdx] += ratio + 0.04;
    });

    return cols;
  }, [items, columnCount]);

  // Use sample image when cards are large (>380px), matching original UWP PictureItem logic
  const useHighResPreview = targetSize > 380;

  return (
    <div
      ref={scrollRef}
      className="relative h-full w-full overflow-y-auto px-2.5 pt-2.5 pb-16"
    >
      {items.length === 0 && !loading ? (
        <div className="flex h-[70vh] flex-col items-center justify-center text-center">
          <div className="acrylic-card flex max-w-md flex-col items-center rounded-2xl px-8 py-8">
            {filteredOutCount > 0 ? (
              <>
                <ShieldAlert className="mb-3 h-10 w-10 text-[var(--accent-text)]" />
                <div className="text-[15px] font-medium text-[var(--text-primary)]">
                  {t.filteredTitle}
                </div>
                <div className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                  {t.filteredSubtitle(filteredOutCount)}
                </div>
                {onShowAllRatings && (
                  <button
                    type="button"
                    onClick={onShowAllRatings}
                    className="mt-4 rounded-lg bg-pink-500/90 px-4 py-1.5 text-[12.5px] font-medium text-white shadow transition hover:bg-pink-500"
                  >
                    {t.showAllRatings}
                  </button>
                )}
              </>
            ) : (
              <>
                <ImageOff className="mb-3 h-10 w-10 text-[var(--text-muted)]" />
                <div className="text-[15px] font-medium text-[var(--text-primary)]">
                  {emptyTitle ?? t.emptyTitle}
                </div>
                <div className="mt-1.5 text-[12.5px] text-[var(--text-secondary)]">
                  {emptySubtitle ?? t.emptySubtitle}
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-start" style={{ gap: `${gap}px` }}>
          {columns.map((col, colIdx) => (
            <div
              key={colIdx}
              className="flex min-w-0 flex-1 flex-col"
              style={{ gap: `${gap}px` }}
            >
              {col.map(({ item, index, aspectRatio }) => (
                <MasonryCard
                  key={`${item.site}-${item.id}`}
                  item={item}
                  aspectRatio={aspectRatio}
                  imgSrc={
                    useHighResPreview && item.sample_src
                      ? item.sample_src
                      : item.preview_src
                  }
                  isFavorite={favoriteSet.has(`${item.site}:${item.id}`)}
                  favTitle={t.addFavorite}
                  unfavTitle={t.removeFavorite}
                  onOpen={() => openLightbox(items, index)}
                  onToggleFavorite={() => void toggleFavorite(item)}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Sentinel & Footer loader */}
      <div ref={sentinelRef} className="mt-6 flex items-center justify-center py-4">
        {loading && (
          <div className="acrylic-pill flex items-center gap-2 rounded-full px-4 py-1.5 text-[12.5px] text-[var(--text-secondary)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-text)]" />
            <span>{t.loadingMore}</span>
          </div>
        )}
        {!loading && !hasMore && items.length > 0 && onLoadMore && (
          <span className="text-[12px] text-[var(--text-muted)]">
            {t.endOfList(items.length)}
          </span>
        )}
      </div>
    </div>
  );
}

interface MasonryCardProps {
  item: PictureItem;
  aspectRatio: number;
  imgSrc: string;
  isFavorite: boolean;
  favTitle: string;
  unfavTitle: string;
  onOpen: () => void;
  onToggleFavorite: () => void;
}

function MasonryCard({
  item,
  aspectRatio,
  imgSrc,
  isFavorite,
  favTitle,
  unfavTitle,
  onOpen,
  onToggleFavorite,
}: MasonryCardProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div
      onClick={onOpen}
      style={{ aspectRatio: `${1 / aspectRatio}` }}
      className="group relative w-full cursor-pointer overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--well-bg)] shadow-[0_2px_12px_rgba(0,0,0,0.16)] transition-shadow duration-300 hover:border-[var(--border-strong)] hover:shadow-[0_10px_28px_rgba(0,0,0,0.32)]"
    >
      {!loaded && !failed && (
        <div className="skeleton-glass absolute inset-0" />
      )}

      {failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[var(--well-bg)] p-3 text-center text-[11px] text-[var(--text-muted)]">
          <ImageOff className="h-5 w-5 opacity-60" />
          <span className="line-clamp-2 break-all">{item.title}</span>
        </div>
      ) : (
        <img
          src={imgSrc}
          alt={item.title}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.08] ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* UWP-inspired frosted hover mask */}
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-black/75 via-black/15 to-black/30 opacity-0 backdrop-blur-[1.5px] transition-opacity duration-300 group-hover:opacity-100">
        <div className="flex items-start justify-between p-2">
          <span className="rounded-md bg-black/45 px-1.5 py-0.5 text-[10.5px] font-medium text-white/85 backdrop-blur-md">
            {item.width}×{item.height}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            title={isFavorite ? unfavTitle : favTitle}
            className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white/90 backdrop-blur-md transition hover:scale-110 hover:bg-black/65"
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                isFavorite ? "fill-pink-400 text-pink-400" : ""
              }`}
            />
          </button>
        </div>

        <div className="p-2.5">
          <p className="line-clamp-2 text-[11.5px] leading-snug font-medium text-white/95 drop-shadow">
            {item.title}
          </p>
        </div>
      </div>

      {/* Persistent subtle heart indicator if favorited */}
      {isFavorite && (
        <div className="pointer-events-none absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/45 backdrop-blur-md transition-opacity group-hover:opacity-0">
          <Heart className="h-3 w-3 fill-pink-400 text-pink-400" />
        </div>
      )}
    </div>
  );
}
