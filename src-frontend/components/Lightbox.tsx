import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Download,
  ExternalLink,
  FolderOpen,
  Heart,
  Loader2,
  RotateCcw,
  Sparkles,
  Tag,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { formatRatingInfo, useI18n } from "../i18n";
import { api } from "../services/api";
import { useAppStore } from "../stores/useAppStore";

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function Lightbox() {
  const { locale, t } = useI18n();
  const {
    lightboxIndex,
    lightboxItems,
    closeLightbox,
    navigateLightbox,
    searchByTag,
    toggleFavorite,
    isFavorite,
    pushToast,
  } = useAppStore();

  const [showTags, setShowTags] = useState(false);
  const [useOriginal, setUseOriginal] = useState(false);
  // Tracks the highest-resolution decoded URL for the current image (preview -> sample -> source)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ w: 1080, h: 720 });

  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const item =
    lightboxIndex !== null ? lightboxItems[lightboxIndex] ?? null : null;

  // Measure available stage size so preview is scaled to the exact final full-image box
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [lightboxIndex]);

  // Reset zoom & progressive state when switching image
  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setLoadedSrc(null);
    setUseOriginal(false);
  }, [lightboxIndex]);

  // Keyboard navigation: Esc, Left, Right, +/-, 0
  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        navigateLightbox(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        navigateLightbox(1);
      } else if (e.key === "+" || e.key === "=") {
        setScale((s) => Math.min(5, +(s + 0.35).toFixed(2)));
      } else if (e.key === "-") {
        setScale((s) => {
          const next = Math.max(1, +(s - 0.35).toFixed(2));
          if (next === 1) setOffset({ x: 0, y: 0 });
          return next;
        });
      } else if (e.key === "0") {
        setScale(1);
        setOffset({ x: 0, y: 0 });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, closeLightbox, navigateLightbox]);

  // Compute exact final pixel dimensions fitted inside the stage
  const fittedBox = useMemo(() => {
    if (!item) return { width: 0, height: 0 };
    const imgW = Math.max(1, item.width || item.preview_width || 800);
    const imgH = Math.max(1, item.height || item.preview_height || 600);
    const availW = Math.max(240, stageSize.w - 148);
    const availH = Math.max(200, stageSize.h - 104);
    const containRatio = Math.min(availW / imgW, availH / imgH);
    const finalRatio = Number.isFinite(containRatio) && containRatio > 0 ? containRatio : 1;
    return {
      width: Math.max(120, Math.round(imgW * finalRatio)),
      height: Math.max(120, Math.round(imgH * finalRatio)),
    };
  }, [item, stageSize]);

  if (!item || lightboxIndex === null) return null;

  const favored = isFavorite(item);
  const ratingInfo = formatRatingInfo(item.site, item.rating, locale);
  const ratingBadgeClass =
    ratingInfo.tone === "safe"
      ? "border-emerald-500/35 bg-emerald-500/12 text-[var(--rating-safe-text)]"
      : ratingInfo.tone === "warn"
        ? "border-amber-500/35 bg-amber-500/12 text-[var(--rating-warn-text)]"
        : ratingInfo.tone === "nsfw"
          ? "border-rose-500/35 bg-rose-500/12 text-[var(--rating-nsfw-text)]"
          : "border-[var(--border-subtle)] bg-[var(--well-bg)] text-[var(--text-secondary)]";
  const targetSrc = useOriginal ? item.source_src : item.sample_src;
  const targetReady = loadedSrc === targetSrc;
  const baseSrc = loadedSrc ?? item.preview_src;
  const hasPrev = lightboxIndex > 0;
  const hasNext = lightboxIndex < lightboxItems.length - 1;

  // Apply gentle Gaussian blur ONLY while showing an upscaled low-res thumbnail (not when sample is already crisp)
  const previewBaseW = Math.max(1, item.preview_width || 180);
  const showingUpscaledPreview = !loadedSrc && fittedBox.width > previewBaseW * 1.35;

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.22 : -0.22;
    setScale((prev) => {
      const next = Math.max(1, Math.min(5, +(prev + delta).toFixed(2)));
      if (next === 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (scale <= 1) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.dragging) return;
    setOffset({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  const handleToggleZoom = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (scale > 1) {
      setScale(1);
      setOffset({ x: 0, y: 0 });
    } else {
      setScale(2.2);
    }
  };

  const handleDownload = async () => {
    try {
      const dest = await api.pickSaveFile(item.title || `${item.id}.png`);
      if (!dest) return;
      setBusyAction("download");
      await api.savePictureToPath(item.site, item.source_url, dest);
      pushToast(t.toastImageSaved, "success");
    } catch (e) {
      pushToast(
        t.toastImageSaveFailed(e instanceof Error ? e.message : String(e)),
        "error",
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyImage = async () => {
    try {
      setBusyAction("copy");
      await api.copyPictureToClipboard(
        item.site,
        `${item.id}_${item.title}`,
        item.sample_url,
      );
      pushToast(t.toastImageCopied, "success");
    } catch (e) {
      pushToast(
        t.toastImageCopyFailed(e instanceof Error ? e.message : String(e)),
        "error",
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleRevealFile = async () => {
    try {
      setBusyAction("reveal");
      await api.revealCachedPicture(
        item.site,
        "sample",
        `${item.id}_${item.title}`,
        item.sample_url,
      );
    } catch (e) {
      pushToast(
        t.toastRevealFailed(e instanceof Error ? e.message : String(e)),
        "error",
      );
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="acrylic-lightbox-veil fixed inset-x-0 top-[38px] bottom-0 z-30 flex items-center justify-center overflow-hidden"
      onClick={closeLightbox}
      onWheel={handleWheel}
    >
      {/* Top Floating Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="acrylic-pill absolute top-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-1.5 text-[12px] text-[var(--text-primary)]"
      >
        <span className="font-semibold text-[var(--accent-text)]">
          {item.site}
        </span>
        <span className="text-[var(--text-muted)]">#{item.id}</span>
        <span className="h-3 w-[1px] bg-[var(--border-strong)]" />
        <span>
          {item.width} × {item.height}
        </span>
        {item.file_size > 0 && (
          <>
            <span className="h-3 w-[1px] bg-[var(--border-strong)]" />
            <span className="text-[var(--text-secondary)]">
              {formatBytes(item.file_size)}
            </span>
          </>
        )}
        <span className="h-3 w-[1px] bg-[var(--border-strong)]" />
        <button
          onClick={() => setUseOriginal((v) => !v)}
          className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
            useOriginal
              ? "bg-[var(--accent-pill-bg)] text-[var(--accent-text)] ring-1 ring-[var(--accent-pill-ring)]"
              : "bg-[var(--well-bg)] text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
          }`}
          title={t.toggleQuality}
        >
          <Sparkles className="h-3 w-3" />
          {useOriginal ? t.original : t.sample}
        </button>

        {!targetReady && (
          <>
            <span className="h-3 w-[1px] bg-[var(--border-strong)]" />
            <span className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
              <Loader2 className="h-3 w-3 animate-spin text-[var(--accent-text)]" />
              {useOriginal ? t.loadingOriginal : t.loadingSample}
            </span>
          </>
        )}

        <span className="h-3 w-[1px] bg-[var(--border-strong)]" />
        <span className="text-[var(--text-muted)]">
          {lightboxIndex + 1} / {lightboxItems.length}
        </span>
      </div>

      {/* Close Button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          closeLightbox();
        }}
        title={t.closeEsc}
        className="acrylic-pill absolute top-4 right-5 z-40 flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
      >
        <X className="h-4.5 w-4.5" />
      </button>

      {/* Prev / Next Controls */}
      {hasPrev && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            navigateLightbox(-1);
          }}
          title={t.prevImage}
          className="acrylic-pill absolute left-5 z-30 flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:scale-105 hover:text-[var(--text-primary)]"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}
      {hasNext && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            navigateLightbox(1);
          }}
          title={t.nextImage}
          className="acrylic-pill absolute right-20 z-30 flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:scale-105 hover:text-[var(--text-primary)]"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      )}

      {/* Center Progressive Image Stage: pixel-locked final box -> soft-blurred scaled preview -> seamless hi-res crossfade */}
      <div
        ref={stageRef}
        className="relative flex h-full w-full items-center justify-center"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={handleToggleZoom}
          style={{
            width: `${fittedBox.width}px`,
            height: `${fittedBox.height}px`,
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            cursor: scale > 1 ? "grab" : "zoom-in",
          }}
          className="relative overflow-hidden rounded-xl bg-[var(--well-bg)] shadow-[0_24px_64px_rgba(0,0,0,0.42)]"
        >
          {/* Base layer: scaled proportionally to exact final image size, gently Gaussian-blurred if low-res */}
          <img
            src={baseSrc}
            alt={item.title}
            draggable={false}
            className={`h-full w-full object-cover transition-[filter,transform] duration-300 ease-out ${
              showingUpscaledPreview
                ? "scale-[1.03] blur-[7px]"
                : "scale-100 blur-0"
            }`}
          />

          {/* Progressive high-res layer: decodes in background and smoothly replaces the blurred placeholder in-place */}
          {targetSrc && targetSrc !== baseSrc && (
            <img
              key={targetSrc}
              src={targetSrc}
              alt={item.title}
              draggable={false}
              onLoad={() => setLoadedSrc(targetSrc)}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ease-out ${
                targetReady ? "opacity-100" : "opacity-0"
              }`}
            />
          )}

          {/* Subtle top loading shimmer while upgrading resolution */}
          {!targetReady && (
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] overflow-hidden bg-black/15">
              <div className="skeleton-glass h-full w-full bg-pink-400/75" />
            </div>
          )}
        </div>
      </div>

      {/* Right-side Floating Action Dock */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="acrylic-pill absolute right-4 z-40 flex flex-col items-center gap-1 rounded-2xl p-1.5"
      >
        <DockButton
          active={showTags}
          title={t.tagsAndInfo}
          onClick={() => setShowTags((v) => !v)}
        >
          <Tag className="h-4.5 w-4.5" />
        </DockButton>

        <DockButton
          active={favored}
          title={favored ? t.removeFavorite : t.addFavorite}
          onClick={() => void toggleFavorite(item)}
        >
          <Heart
            className={`h-4.5 w-4.5 ${
              favored ? "fill-current text-[var(--accent-text)]" : ""
            }`}
          />
        </DockButton>

        <DockButton
          title={t.saveOriginal}
          loading={busyAction === "download"}
          onClick={() => void handleDownload()}
        >
          <Download className="h-4.5 w-4.5" />
        </DockButton>

        <DockButton
          title={t.copyImage}
          loading={busyAction === "copy"}
          onClick={() => void handleCopyImage()}
        >
          <ClipboardCopy className="h-4.5 w-4.5" />
        </DockButton>

        <DockButton
          title={t.revealFile}
          loading={busyAction === "reveal"}
          onClick={() => void handleRevealFile()}
        >
          <FolderOpen className="h-4.5 w-4.5" />
        </DockButton>

        <DockButton
          title={t.openSourcePage}
          onClick={() => void api.openExternalUrl(item.source_page)}
        >
          <ExternalLink className="h-4.5 w-4.5" />
        </DockButton>

        <div className="my-0.5 h-[1px] w-6 bg-[var(--border-subtle)]" />

        <DockButton
          title={t.zoomIn}
          onClick={() => setScale((s) => Math.min(5, +(s + 0.35).toFixed(2)))}
        >
          <ZoomIn className="h-4 w-4" />
        </DockButton>
        <DockButton
          title={t.zoomOut}
          onClick={() =>
            setScale((s) => {
              const next = Math.max(1, +(s - 0.35).toFixed(2));
              if (next === 1) setOffset({ x: 0, y: 0 });
              return next;
            })
          }
        >
          <ZoomOut className="h-4 w-4" />
        </DockButton>
        {scale > 1 && (
          <DockButton
            title={t.resetZoom}
            onClick={() => {
              setScale(1);
              setOffset({ x: 0, y: 0 });
            }}
          >
            <RotateCcw className="h-4 w-4" />
          </DockButton>
        )}
      </div>

      {/* Bottom Frosted Tags Drawer */}
      {showTags && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="acrylic-pill absolute right-4 bottom-4 left-4 z-40 max-h-[38vh] overflow-y-auto rounded-2xl p-4 text-[var(--text-primary)]"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold text-[var(--text-primary)]">
                {item.title}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11.5px] text-[var(--text-secondary)]">
                <span>
                  {t.metaSite}: {item.site}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${ratingBadgeClass}`}
                >
                  <span className="font-mono font-bold">{ratingInfo.code}</span>
                  <span>{ratingInfo.label}</span>
                  <span className="opacity-75">· {ratingInfo.desc}</span>
                </span>
                {item.score !== 0 && (
                  <span>
                    {t.metaScore}: {item.score}
                  </span>
                )}
                {item.author && (
                  <span>
                    {t.metaAuthor}: {item.author}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={() => setShowTags(false)}
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {item.tags.map((tag) => (
              <button
                key={tag}
                onClick={() => void searchByTag(tag)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] px-2.5 py-1 text-[12px] text-[var(--text-primary)] transition hover:border-[var(--accent-pill-ring)] hover:bg-[var(--accent-pill-bg)] hover:text-[var(--accent-text)]"
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function DockButton({
  children,
  title,
  onClick,
  active = false,
  loading = false,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  active?: boolean;
  loading?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      title={title}
      className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
        active
          ? "bg-[var(--accent-pill-bg)] text-[var(--accent-text)] ring-1 ring-[var(--accent-pill-ring)]"
          : "text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
      }`}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : children}
    </button>
  );
}
