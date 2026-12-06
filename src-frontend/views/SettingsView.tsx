import { useState } from "react";
import {
  Activity,
  FolderOpen,
  HardDrive,
  KeyRound,
  Network,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useI18n } from "../i18n";
import { api } from "../services/api";
import { useAppStore } from "../stores/useAppStore";
import type { BackdropMode, LanguageMode, ThemeMode } from "../models";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function SettingsView() {
  const { t } = useI18n();
  const {
    config,
    cacheStats,
    updateConfig,
    resetPaths,
    clearCache,
    setPerfModalOpen,
    pushToast,
  } = useAppStore();

  const [proxyDraft, setProxyDraft] = useState(config.proxy_url);
  const [gelKey, setGelKey] = useState(config.gelbooru_api_key);
  const [gelUid, setGelUid] = useState(config.gelbooru_user_id);
  const [danLogin, setDanLogin] = useState(config.danbooru_login);
  const [danKey, setDanKey] = useState(config.danbooru_api_key);

  const backdropOptions: { id: BackdropMode; label: string; desc: string }[] = [
    { id: "Acrylic", label: t.backdropAcrylic, desc: t.backdropAcrylicDesc },
    { id: "Mica", label: t.backdropMica, desc: t.backdropMicaDesc },
    { id: "Solid", label: t.backdropSolid, desc: t.backdropSolidDesc },
  ];

  const languageOptions: { id: LanguageMode; label: string }[] = [
    { id: "Auto", label: t.languageAuto },
    { id: "ZhCn", label: "简体中文" },
    { id: "ZhTw", label: "繁體中文" },
    { id: "En", label: "English" },
  ];

  const handlePickSaveFolder = async () => {
    const picked = await api.pickFolder(t.pickSaveFolder, config.save_folder);
    if (picked) {
      await updateConfig({ save_folder: picked });
      pushToast(t.toastSavePathUpdated, "success");
    }
  };

  const handlePickCacheFolder = async () => {
    const picked = await api.pickFolder(t.pickCacheFolder, config.cache_folder);
    if (picked) {
      await updateConfig({ cache_folder: picked });
      pushToast(t.toastCachePathUpdated, "success");
    }
  };

  const handleSaveNetworkAndAuth = async () => {
    await updateConfig({
      proxy_url: proxyDraft.trim(),
      gelbooru_api_key: gelKey.trim(),
      gelbooru_user_id: gelUid.trim(),
      danbooru_login: danLogin.trim(),
      danbooru_api_key: danKey.trim(),
    });
    pushToast(t.toastNetworkSaved, "success");
  };

  const opacityPercent = Math.round((config.acrylic_opacity / 255) * 100);
  const supportsTranslucency = config.backdrop_mode !== "Solid";

  return (
    <div className="h-full overflow-y-auto px-7 py-6">
      <div className="mx-auto max-w-3xl space-y-5 pb-12">
        <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
          {t.settings}
        </h1>

        {/* 1. Appearance & Language */}
        <section className="acrylic-card rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2 text-[14.5px] font-semibold text-[var(--text-primary)]">
            <Sparkles className="h-4.5 w-4.5 text-[var(--accent-text)]" />
            <span>{t.appearanceSection}</span>
          </div>

          <div className="space-y-4">
            {/* Language Switch */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-[13px] font-medium text-[var(--text-primary)]">
                {t.languageLabel}
              </div>
              <div className="flex flex-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--well-bg)] p-1">
                {languageOptions.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => void updateConfig({ language: opt.id })}
                    className={`rounded-lg px-3 py-1 text-[12px] font-medium transition ${
                      config.language === opt.id
                        ? "bg-pink-500/85 text-white shadow"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Theme Switch */}
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
              <div className="text-[13px] font-medium text-[var(--text-primary)]">
                {t.themeLabel}
              </div>
              <div className="flex rounded-xl border border-[var(--border-subtle)] bg-[var(--well-bg)] p-1">
                {(["Auto", "Dark", "Light"] as ThemeMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => void updateConfig({ theme: mode })}
                    className={`rounded-lg px-3.5 py-1 text-[12px] font-medium transition ${
                      config.theme === mode
                        ? "bg-pink-500/85 text-white shadow"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {mode === "Auto"
                      ? t.themeAuto
                      : mode === "Dark"
                        ? t.themeDark
                        : t.themeLight}
                  </button>
                ))}
              </div>
            </div>

            {/* Backdrop Material Picker */}
            <div className="border-t border-[var(--border-subtle)] pt-3.5">
              <label className="mb-2 block text-[12.5px] font-medium text-[var(--text-secondary)]">
                {t.backdropLabel}
              </label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {backdropOptions.map((opt) => {
                  const selected = config.backdrop_mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => void updateConfig({ backdrop_mode: opt.id })}
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${
                        selected
                          ? "border-pink-400/70 bg-pink-500/18 text-[var(--text-primary)] shadow-[0_0_16px_rgba(244,114,182,0.18)]"
                          : "border-[var(--border-subtle)] bg-[var(--well-bg)] text-[var(--text-secondary)] hover:bg-[var(--hover-bg)]"
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold">{opt.label}</div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        {opt.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Translucency Controls — hidden when Solid */}
            {supportsTranslucency && (
              <>
                <div className="border-t border-[var(--border-subtle)] pt-3.5">
                  <div className="mb-1.5 flex items-center justify-between">
                    <div>
                      <div className="text-[13px] font-medium text-[var(--text-primary)]">
                        {t.opacityLabel}
                      </div>
                      <div className="text-[11.5px] text-[var(--text-muted)]">
                        {t.opacityDesc}
                      </div>
                    </div>
                    <span className="rounded-md bg-[var(--badge-bg)] px-2 py-0.5 font-mono text-[12px] text-[var(--accent-text)]">
                      {opacityPercent}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={230}
                    step={5}
                    value={config.acrylic_opacity}
                    onChange={(e) =>
                      void updateConfig({ acrylic_opacity: Number(e.target.value) })
                    }
                    className="w-full accent-pink-400"
                  />
                </div>

                <ToggleRow
                  title={t.noiseLabel}
                  desc={t.noiseDesc}
                  checked={config.acrylic_noise}
                  onChange={(checked) => void updateConfig({ acrylic_noise: checked })}
                />
              </>
            )}
          </div>
        </section>

        {/* 2. Browsing & Layout */}
        <section className="acrylic-card rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2 text-[14.5px] font-semibold text-[var(--text-primary)]">
            <ShieldAlert className="h-4.5 w-4.5 text-[var(--accent-text)]" />
            <span>{t.browsingSection}</span>
          </div>

          <div className="space-y-4">
            <ToggleRow
              title={t.nsfwLabel}
              desc={t.nsfwDesc}
              checked={config.rating === "All"}
              onChange={(checked) =>
                void updateConfig({ rating: checked ? "All" : "Safe" })
              }
            />

            <div className="border-t border-[var(--border-subtle)] pt-3.5">
              <div className="mb-1.5 flex items-center justify-between">
                <div>
                  <div className="text-[13px] font-medium text-[var(--text-primary)]">
                    {t.cardWidthLabel}
                  </div>
                  <div className="text-[11.5px] text-[var(--text-muted)]">
                    {t.cardWidthDesc}
                  </div>
                </div>
                <span className="rounded-md bg-[var(--badge-bg)] px-2 py-0.5 font-mono text-[12px] text-[var(--accent-text)]">
                  {config.picture_item_size} px
                </span>
              </div>
              <input
                type="range"
                min={150}
                max={480}
                step={10}
                value={config.picture_item_size}
                onChange={(e) =>
                  void updateConfig({ picture_item_size: Number(e.target.value) })
                }
                className="w-full accent-pink-400"
              />
            </div>

            <ToggleRow
              title={t.autoSaveLabel}
              desc={t.autoSaveDesc}
              checked={config.auto_save_on_view}
              onChange={(checked) =>
                void updateConfig({ auto_save_on_view: checked })
              }
            />
          </div>
        </section>

        {/* 3. Storage & Cache */}
        <section className="acrylic-card rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2 text-[14.5px] font-semibold text-[var(--text-primary)]">
            <HardDrive className="h-4.5 w-4.5 text-[var(--accent-text)]" />
            <span>{t.storageSection}</span>
          </div>

          <div className="space-y-3.5">
            <PathRow
              label={t.savePathLabel}
              path={config.save_folder || t.defaultPath}
              changeLabel={t.changePath}
              openTitle={t.openInExplorer}
              onPick={handlePickSaveFolder}
              onOpen={() => void api.openFolderInExplorer(config.save_folder)}
            />

            <PathRow
              label={t.cachePathLabel}
              path={config.cache_folder || t.defaultPath}
              changeLabel={t.changePath}
              openTitle={t.openInExplorer}
              onPick={handlePickCacheFolder}
              onOpen={() => void api.openFolderInExplorer(config.cache_folder)}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3.5">
              <div className="text-[12px] text-[var(--text-secondary)]">
                {cacheStats
                  ? t.cacheUsage(
                      formatBytes(cacheStats.preview_bytes),
                      cacheStats.preview_files,
                      formatBytes(cacheStats.saved_bytes),
                      cacheStats.saved_files,
                    )
                  : t.calculatingCache}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => void clearCache()}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] transition hover:border-red-400/50 hover:bg-red-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.clearCache}
                </button>
                <button
                  onClick={() => void resetPaths()}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--hover-bg)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.resetPaths}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Network & Auth */}
        <section className="acrylic-card rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2 text-[14.5px] font-semibold text-[var(--text-primary)]">
            <Network className="h-4.5 w-4.5 text-[var(--accent-text)]" />
            <span>{t.networkSection}</span>
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  {t.proxyLabel}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setProxyDraft("http://127.0.0.1:8080")}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--well-bg)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
                  >
                    HTTP :8080
                  </button>
                  <button
                    type="button"
                    onClick={() => setProxyDraft("socks5://127.0.0.1:1080")}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--well-bg)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
                  >
                    SOCKS5 :1080
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={proxyDraft}
                onChange={(e) => setProxyDraft(e.target.value)}
                placeholder={t.proxyPlaceholder}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-3 py-2 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-400/60 focus:bg-[var(--input-focus-bg)] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center gap-1 text-[12px] font-medium text-[var(--text-secondary)]">
                  <KeyRound className="h-3 w-3" /> {t.gelbooruUidLabel}
                </label>
                <input
                  type="text"
                  value={gelUid}
                  onChange={(e) => setGelUid(e.target.value)}
                  placeholder={t.gelbooruUidPlaceholder}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-3 py-1.5 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-400/60 focus:bg-[var(--input-focus-bg)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                  {t.gelbooruKeyLabel}
                </label>
                <input
                  type="password"
                  value={gelKey}
                  onChange={(e) => setGelKey(e.target.value)}
                  placeholder={t.optionalPlaceholder}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-3 py-1.5 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-400/60 focus:bg-[var(--input-focus-bg)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                  {t.danbooruLoginLabel}
                </label>
                <input
                  type="text"
                  value={danLogin}
                  onChange={(e) => setDanLogin(e.target.value)}
                  placeholder={t.danbooruLoginPlaceholder}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-3 py-1.5 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-400/60 focus:bg-[var(--input-focus-bg)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                  {t.danbooruKeyLabel}
                </label>
                <input
                  type="password"
                  value={danKey}
                  onChange={(e) => setDanKey(e.target.value)}
                  placeholder={t.optionalPlaceholder}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-3 py-1.5 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-400/60 focus:bg-[var(--input-focus-bg)] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => void handleSaveNetworkAndAuth()}
                className="rounded-lg bg-pink-500/85 px-4 py-1.5 text-[12.5px] font-medium text-white shadow transition hover:bg-pink-500"
              >
                {t.saveNetwork}
              </button>
            </div>
          </div>
        </section>

        {/* 5. Diagnostics */}
        <section className="acrylic-card flex items-center justify-between rounded-2xl p-5">
          <div>
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
              <Activity className="h-4.5 w-4.5 text-[var(--accent-text)]" />
              <span>{t.diagnosticsSection}</span>
            </div>
            <div className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
              {t.diagnosticsDesc}
            </div>
          </div>
          <button
            onClick={() => setPerfModalOpen(true)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] px-4 py-2 text-[12.5px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--hover-bg)]"
          >
            {t.openPerformance}
          </button>
        </section>
      </div>
    </div>
  );
}

function ToggleRow({
  title,
  desc,
  checked,
  onChange,
}: {
  title: string;
  desc: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-3.5 first:border-t-0 first:pt-0">
      <div>
        <div className="text-[13px] font-medium text-[var(--text-primary)]">
          {title}
        </div>
        <div className="text-[11.5px] text-[var(--text-muted)]">{desc}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
          checked
            ? "border-pink-400/70 bg-pink-500/80"
            : "border-[var(--border-strong)] bg-[var(--switch-off-bg)]"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

function PathRow({
  label,
  path,
  changeLabel,
  openTitle,
  onPick,
  onOpen,
}: {
  label: string;
  path: string;
  changeLabel: string;
  openTitle: string;
  onPick: () => void;
  onOpen: () => void;
}) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <div className="text-[12.5px] font-medium text-[var(--text-primary)]">
          {label}
        </div>
        <div className="truncate font-mono text-[11.5px] text-[var(--text-muted)]">
          {path}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          onClick={onPick}
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--hover-bg)]"
        >
          {changeLabel}
        </button>
        <button
          onClick={onOpen}
          title={openTitle}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
        >
          <FolderOpen className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
