import { ArrowUp, Loader2, RefreshCw, X } from "lucide-react";
import { useI18n } from "../i18n";
import { useAppStore } from "../stores/useAppStore";

interface FloatingHudProps {
  onScrollTop: () => void;
}

export function FloatingHud({ onScrollTop }: FloatingHudProps) {
  const { t } = useI18n();
  const { searchTag, loading, refreshGallery, searchByTag, site } =
    useAppStore();

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {/* Top-right Tag & Loading Pills */}
      <div className="absolute top-[52px] right-4 flex flex-col items-end gap-2">
        <div className="acrylic-pill pointer-events-auto flex items-center gap-2 rounded-xl px-3.5 py-1.5">
          <span className="text-[11px] font-semibold tracking-wider text-[var(--accent-text)] uppercase">
            {site}
          </span>
          <span className="h-3 w-[1px] bg-[var(--border-strong)]" />
          <span className="max-w-[260px] truncate text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
            {searchTag ? `#${searchTag}` : `#${t.allTags}`}
          </span>
          {searchTag && (
            <button
              onClick={() => void searchByTag("")}
              title={t.clearTagFilter}
              className="rounded-md p-0.5 text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {loading && (
          <div className="acrylic-pill flex items-center gap-2 rounded-xl px-3 py-1.5 text-[13px] font-medium text-[var(--text-primary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-text)]" />
            <span>{t.loading}</span>
          </div>
        )}
      </div>

      {/* Bottom-right Circular Acrylic FABs */}
      <div className="pointer-events-auto absolute right-5 bottom-6 flex flex-col gap-2.5">
        <button
          onClick={onScrollTop}
          title={t.scrollTop}
          className="acrylic-pill flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:scale-105 hover:text-[var(--text-primary)] active:scale-95"
        >
          <ArrowUp className="h-4.5 w-4.5" />
        </button>

        <button
          onClick={() => void refreshGallery()}
          title={t.refresh}
          className="acrylic-pill flex h-12 w-12 items-center justify-center rounded-full text-[var(--text-primary)] transition hover:scale-105 hover:border-pink-400/50 active:scale-95"
        >
          <RefreshCw
            className={`h-5 w-5 ${loading ? "animate-spin text-[var(--accent-text)]" : ""}`}
          />
        </button>
      </div>
    </div>
  );
}
