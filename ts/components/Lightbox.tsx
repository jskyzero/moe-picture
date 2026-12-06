import { useEffect, useRef, useState } from "react";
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
import { api } from "../services/api";
import { useAppStore } from "../stores/useAppStore";

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function Lightbox() {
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
  const [imgLoaded, setImgLoaded] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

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

  // Reset zoom & image state when switching picture
  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setImgLoaded(false);
    setUseOriginal(false);
  }, [lightboxIndex]);

  // Keyboard navigation: Esc, Left, Right, +/-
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

  if (!item || lightboxIndex === null) return null;

  const favored = isFavorite(item);
  const displaySrc = useOriginal ? item.source_src : item.sample_src;
  const hasPrev = lightboxIndex > 0;
  const hasNext = lightboxIndex < lightboxItems.length - 1;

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

  const handleDownload = async () => {
    try {
      const dest = await api.pickSaveFile(item.title || `${item.id}.png`);
      if (!dest) return;
      setBusyAction("download");
      await api.savePictureToPath(item.site, item.source_url, dest);
      pushToast("原图保存成功", "success");
    } catch (e) {
      pushToast(
        `保存失败: ${e instanceof Error ? e.message : String(e)}`,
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
      pushToast("已复制图片到剪贴板", "success");
    } catch (e) {
      pushToast(
        `复制失败: ${e instanceof Error ? e.message : String(e)}`,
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
        `定位文件失败: ${e instanceof Error ? e.message : String(e)}`,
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
        className="acrylic-pill absolute top-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-1.5 text-[12px] text-white/90"
      >
        <span className="font-semibold text-pink-400">{item.site}</span>
        <span className="text-white/40">#{item.id}</span>
        <span className="h-3 w-[1px] bg-white/15" />
        <span>
          {item.width} × {item.height}
        </span>
        {item.file_size > 0 && (
          <>
            <span className="h-3 w-[1px] bg-white/15" />
            <span className="text-white/70">{formatBytes(item.file_size)}</span>
          </>
        )}
        <span className="h-3 w-[1px] bg-white/15" />
        <button
          onClick={() => {
            setImgLoaded(false);
            setUseOriginal((v) => !v);
          }}
          className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition ${
            useOriginal
              ? "bg-pink-500/30 text-pink-200 ring-1 ring-pink-400/50"
              : "bg-white/10 text-white/80 hover:bg-white/20"
          }`}
          title="切换预览大图 / 无损原图"
        >
          <Sparkles className="h-3 w-3" />
          {useOriginal ? "原图" : "高清预览"}
        </button>
        <span className="h-3 w-[1px] bg-white/15" />
        <span className="text-white/60">
          {lightboxIndex + 1} / {lightboxItems.length}
        </span>
      </div>

      {/* Close Button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          closeLightbox();
        }}
        title="关闭 (Esc)"
        className="acrylic-pill absolute top-4 right-5 z-40 flex h-9 w-9 items-center justify-center rounded-full text-white/85 transition hover:bg-white/20 hover:text-white"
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
          title="上一张 (←)"
          className="acrylic-pill absolute left-5 z-30 flex h-11 w-11 items-center justify-center rounded-full text-white/85 transition hover:scale-105 hover:text-white"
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
          title="下一张 (→)"
          className="acrylic-pill absolute right-20 z-30 flex h-11 w-11 items-center justify-center rounded-full text-white/85 transition hover:scale-105 hover:text-white"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      )}

      {/* Center Image Stage */}
      <div
        className="relative flex h-full w-full items-center justify-center p-10"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        {!imgLoaded && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3">
            <img
              src={item.preview_src}
              alt=""
              className="max-h-[78vh] max-w-[78vw] rounded-xl object-contain opacity-45 blur-md"
            />
            <div className="acrylic-pill absolute flex items-center gap-2 rounded-full px-4 py-2 text-[12.5px] text-white/90">
              <Loader2 className="h-4 w-4 animate-spin text-pink-400" />
              <span>{useOriginal ? "正在加载无损原图…" : "正在加载大图…"}</span>
            </div>
          </div>
        )}

        <img
          src={displaySrc}
          alt={item.title}
          draggable={false}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (scale > 1) {
              setScale(1);
              setOffset({ x: 0, y: 0 });
            } else {
              setScale(2.2);
            }
          }}
          onLoad={() => setImgLoaded(true)}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            cursor: scale > 1 ? "grab" : "zoom-in",
          }}
          className={`max-h-[calc(100vh-110px)] max-w-[calc(100vw-160px)] rounded-xl object-contain shadow-[0_24px_64px_rgba(0,0,0,0.55)] transition-opacity duration-300 ${
            imgLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>

      {/* Right-side Floating Acrylic Action Dock (faithful to PictureSingle.xaml) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="acrylic-pill absolute right-4 z-40 flex flex-col items-center gap-1 rounded-2xl p-1.5"
      >
        <DockButton
          active={showTags}
          title="查看标签与详情"
          onClick={() => setShowTags((v) => !v)}
        >
          <Tag className="h-4.5 w-4.5" />
        </DockButton>

        <DockButton
          active={favored}
          title={favored ? "取消收藏" : "加入收藏"}
          onClick={() => void toggleFavorite(item)}
        >
          <Heart
            className={`h-4.5 w-4.5 ${
              favored ? "fill-pink-400 text-pink-400" : ""
            }`}
          />
        </DockButton>

        <DockButton
          title="另存为原图"
          loading={busyAction === "download"}
          onClick={() => void handleDownload()}
        >
          <Download className="h-4.5 w-4.5" />
        </DockButton>

        <DockButton
          title="复制图片到剪贴板"
          loading={busyAction === "copy"}
          onClick={() => void handleCopyImage()}
        >
          <ClipboardCopy className="h-4.5 w-4.5" />
        </DockButton>

        <DockButton
          title="在文件夹中定位"
          loading={busyAction === "reveal"}
          onClick={() => void handleRevealFile()}
        >
          <FolderOpen className="h-4.5 w-4.5" />
        </DockButton>

        <DockButton
          title="在浏览器中打开原站页面"
          onClick={() => void api.openExternalUrl(item.source_page)}
        >
          <ExternalLink className="h-4.5 w-4.5" />
        </DockButton>

        <div className="my-0.5 h-[1px] w-6 bg-white/15" />

        <DockButton
          title="放大 (+)"
          onClick={() => setScale((s) => Math.min(5, +(s + 0.35).toFixed(2)))}
        >
          <ZoomIn className="h-4 w-4" />
        </DockButton>
        <DockButton
          title="缩小 (-)"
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
            title="重置缩放 (0)"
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
          className="acrylic-pill absolute right-4 bottom-4 left-4 z-40 max-h-[38vh] overflow-y-auto rounded-2xl p-4 text-white"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold text-white">
                {item.title}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[11.5px] text-white/65">
                <span>站点：{item.site}</span>
                <span>评级：{item.rating || "unknown"}</span>
                {item.score !== 0 && <span>评分：{item.score}</span>}
                {item.author && <span>作者：{item.author}</span>}
              </div>
            </div>
            <button
              onClick={() => setShowTags(false)}
              className="rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {item.tags.map((tag) => (
              <button
                key={tag}
                onClick={() => void searchByTag(tag)}
                className="rounded-lg border border-white/12 bg-white/8 px-2.5 py-1 text-[12px] text-white/90 transition hover:border-pink-400/50 hover:bg-pink-500/25 hover:text-white"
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
          ? "bg-pink-500/25 text-pink-200 ring-1 ring-pink-400/40"
          : "text-white/85 hover:bg-white/15 hover:text-white"
      }`}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : children}
    </button>
  );
}
