import { AlertTriangle, RefreshCw, Settings } from "lucide-react";
import { useI18n } from "../i18n";
import { useAppStore } from "../stores/useAppStore";

export function ErrorOverlay() {
  const { t } = useI18n();
  const { error, refreshGallery, setActiveView } = useAppStore();
  if (!error) return null;

  return (
    <div className="acrylic-lightbox-veil absolute inset-0 z-25 flex items-center justify-center p-6">
      <div className="acrylic-pill max-w-lg rounded-2xl p-6 text-[var(--text-primary)]">
        <div className="flex items-center gap-2.5 text-[17px] font-semibold">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          <span>{t.errorTitle}</span>
        </div>
        <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
          {t.errorHint}
        </p>
        <div className="mt-3 max-h-32 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--well-bg)] p-3 font-mono text-[11.5px] break-all text-[var(--error-text)]">
          {error}
        </div>
        <div className="mt-4 flex justify-end gap-2.5">
          <button
            onClick={() => setActiveView("settings")}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] px-3.5 py-2 text-[12.5px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--hover-bg)]"
          >
            <Settings className="h-3.5 w-3.5" />
            {t.goSettings}
          </button>
          <button
            onClick={() => void refreshGallery()}
            className="flex items-center gap-1.5 rounded-lg bg-pink-500/90 px-4 py-2 text-[12.5px] font-medium text-white shadow transition hover:bg-pink-500"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {t.retry}
          </button>
        </div>
      </div>
    </div>
  );
}
