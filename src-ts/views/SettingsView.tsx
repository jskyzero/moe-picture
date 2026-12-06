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
import { api } from "../services/api";
import { useAppStore } from "../stores/useAppStore";
import type { BackdropMode, ThemeMode } from "../models";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

const BACKDROP_OPTIONS: {
  id: BackdropMode;
  label: string;
  desc: string;
}[] = [
  { id: "Acrylic", label: "Acrylic 亚克力", desc: "Win11 原生磨砂，实时模糊底层窗口" },
  { id: "Blur", label: "Blur 高透毛玻璃", desc: "更高通透度的实时底层窗口模糊" },
  { id: "Mica", label: "Mica 云母", desc: "仅渗透桌面壁纸色调（不透底层窗口）" },
  { id: "Tabbed", label: "Mica Alt", desc: "更深沉的桌面壁纸取色（不透底层窗口）" },
  { id: "Solid", label: "Solid 纯色", desc: "关闭半透，纯色高对比界面" },
];

export function SettingsView() {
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

  const handlePickSaveFolder = async () => {
    const picked = await api.pickFolder("选择默认图片保存目录", config.save_folder);
    if (picked) {
      await updateConfig({ save_folder: picked });
      pushToast("已更新保存路径", "success");
    }
  };

  const handlePickCacheFolder = async () => {
    const picked = await api.pickFolder("选择缩略图缓存目录", config.cache_folder);
    if (picked) {
      await updateConfig({ cache_folder: picked });
      pushToast("已更新缓存路径", "success");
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
    pushToast("网络与图源认证配置已保存", "success");
  };

  const opacityPercent = Math.round((config.acrylic_opacity / 255) * 100);

  return (
    <div className="h-full overflow-y-auto px-7 py-6">
      <div className="mx-auto max-w-3xl space-y-5 pb-12">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
            设置
          </h1>
          <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
            自定义视窗亚克力半透质感、内容评级、瀑布流密度、存储路径与代理认证
          </p>
        </div>

        {/* 1. Acrylic & Window Vibrancy */}
        <section className="acrylic-card rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2 text-[14.5px] font-semibold text-[var(--text-primary)]">
            <Sparkles className="h-4.5 w-4.5 text-[var(--accent-text)]" />
            <span>视窗材质与亚克力半透细节</span>
          </div>

          <div className="space-y-4">
            {/* Backdrop Material Picker */}
            <div>
              <label className="mb-2 block text-[12.5px] font-medium text-[var(--text-secondary)]">
                窗口背景材质（Windows 原生 DWM 渲染）
              </label>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {BACKDROP_OPTIONS.map((opt) => {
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

            {/* Theme Switch */}
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
              <div>
                <div className="text-[13px] font-medium text-[var(--text-primary)]">
                  色彩主题
                </div>
                <div className="text-[11.5px] text-[var(--text-muted)]">
                  联动窗口亚克力染色与界面文字对比度
                </div>
              </div>
              <div className="flex rounded-xl border border-[var(--border-subtle)] bg-[var(--well-bg)] p-1">
                {(["Dark", "Light"] as ThemeMode[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => void updateConfig({ theme: t })}
                    className={`rounded-lg px-3.5 py-1 text-[12px] font-medium transition ${
                      config.theme === t
                        ? "bg-pink-500/80 text-white shadow"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {t === "Dark" ? "深色" : "浅色"}
                  </button>
                ))}
              </div>
            </div>

            {/* Acrylic Opacity Slider */}
            <div className="border-t border-[var(--border-subtle)] pt-3.5">
              <div className="mb-1.5 flex items-center justify-between">
                <div>
                  <div className="text-[13px] font-medium text-[var(--text-primary)]">
                    亚克力蒙版浓度（通透度调节）
                  </div>
                  <div className="text-[11.5px] text-[var(--text-muted)]">
                    数值越低越通透，实时同步更新 Windows DWM 亚克力染色层与面板蒙版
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

            {/* Acrylic Noise Grain */}
            <ToggleRow
              title="Fluent 物理磨砂噪点纹理"
              desc="还原 UWP 原生亚克力的细腻微颗粒质感，防止渐变色带"
              checked={config.acrylic_noise}
              onChange={(checked) => void updateConfig({ acrylic_noise: checked })}
            />
          </div>
        </section>

        {/* 2. Content & Layout */}
        <section className="acrylic-card rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2 text-[14.5px] font-semibold text-[var(--text-primary)]">
            <ShieldAlert className="h-4.5 w-4.5 text-[var(--accent-text)]" />
            <span>浏览与瀑布流布局</span>
          </div>

          <div className="space-y-4">
            <ToggleRow
              title="加载全部图片（包含 NSFW / 敏感评级）"
              desc="关闭时仅展示 Safe / General 安全评级图片"
              checked={config.rating === "All"}
              onChange={(checked) =>
                void updateConfig({ rating: checked ? "All" : "Safe" })
              }
            />

            <div className="border-t border-[var(--border-subtle)] pt-3.5">
              <div className="mb-1.5 flex items-center justify-between">
                <div>
                  <div className="text-[13px] font-medium text-[var(--text-primary)]">
                    图片墙单张图片目标宽度
                  </div>
                  <div className="text-[11.5px] text-[var(--text-muted)]">
                    动态控制瀑布流列数与密度；大于 380px 时自动加载更高清预览图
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
              title="点击大图浏览时自动保存到本地目录"
              desc="延续原 UWP 习惯；关闭后仅缓存大图，需手动点击保存按钮才写入保存目录"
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
            <span>存储路径与缓存管理</span>
          </div>

          <div className="space-y-3.5">
            <PathRow
              label="默认图片保存路径"
              path={config.save_folder}
              onPick={handlePickSaveFolder}
              onOpen={() => void api.openFolderInExplorer(config.save_folder)}
            />

            <PathRow
              label="缩略图缓存路径"
              path={config.cache_folder}
              onPick={handlePickCacheFolder}
              onOpen={() => void api.openFolderInExplorer(config.cache_folder)}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3.5">
              <div className="text-[12px] text-[var(--text-secondary)]">
                {cacheStats ? (
                  <>
                    缓存占用：
                    <span className="font-semibold text-[var(--text-primary)]">
                      {formatBytes(cacheStats.preview_bytes)}
                    </span>{" "}
                    （{cacheStats.preview_files} 个文件） · 已保存：
                    <span className="font-semibold text-[var(--text-primary)]">
                      {formatBytes(cacheStats.saved_bytes)}
                    </span>{" "}
                    （{cacheStats.saved_files} 个文件）
                  </>
                ) : (
                  "正在统计缓存空间..."
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => void clearCache()}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] transition hover:bg-red-500/20 hover:border-red-400/50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  清空缓存
                </button>
                <button
                  onClick={() => void resetPaths()}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--hover-bg)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  重置所有路径
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Network Proxy & Booru API Auth */}
        <section className="acrylic-card rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2 text-[14.5px] font-semibold text-[var(--text-primary)]">
            <Network className="h-4.5 w-4.5 text-[var(--accent-text)]" />
            <span>代理设置与图源认证（可选）</span>
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  HTTP / SOCKS5 代理地址（留空则直连）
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
                placeholder="例如：http://127.0.0.1:8080 或 socks5://127.0.0.1:1080"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-3 py-2 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-400/60 focus:bg-[var(--input-focus-bg)] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center gap-1 text-[12px] font-medium text-[var(--text-secondary)]">
                  <KeyRound className="h-3 w-3" /> Gelbooru User ID
                </label>
                <input
                  type="text"
                  value={gelUid}
                  onChange={(e) => setGelUid(e.target.value)}
                  placeholder="可选，Gelbooru 账户页获取"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-3 py-1.5 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-400/60 focus:bg-[var(--input-focus-bg)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                  Gelbooru API Key
                </label>
                <input
                  type="password"
                  value={gelKey}
                  onChange={(e) => setGelKey(e.target.value)}
                  placeholder="可选"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-3 py-1.5 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-400/60 focus:bg-[var(--input-focus-bg)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                  Danbooru Login (用户名)
                </label>
                <input
                  type="text"
                  value={danLogin}
                  onChange={(e) => setDanLogin(e.target.value)}
                  placeholder="可选，解锁多标签搜索"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-3 py-1.5 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-400/60 focus:bg-[var(--input-focus-bg)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                  Danbooru API Key
                </label>
                <input
                  type="password"
                  value={danKey}
                  onChange={(e) => setDanKey(e.target.value)}
                  placeholder="可选"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] px-3 py-1.5 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-400/60 focus:bg-[var(--input-focus-bg)] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => void handleSaveNetworkAndAuth()}
                className="rounded-lg bg-pink-500/85 px-4 py-1.5 text-[12.5px] font-medium text-white shadow transition hover:bg-pink-500"
              >
                保存网络与认证配置
              </button>
            </div>
          </div>
        </section>

        {/* 5. Diagnostics */}
        <section className="acrylic-card flex items-center justify-between rounded-2xl p-5">
          <div>
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
              <Activity className="h-4.5 w-4.5 text-[var(--accent-text)]" />
              <span>性能与资源监控</span>
            </div>
            <div className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
              实时查看 MoePicture 的内存、CPU、磁盘读写与并发下载队列
            </div>
          </div>
          <button
            onClick={() => setPerfModalOpen(true)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] px-4 py-2 text-[12.5px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--hover-bg)]"
          >
            打开性能监控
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
  onPick,
  onOpen,
}: {
  label: string;
  path: string;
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
          {path || "默认路径"}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          onClick={onPick}
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--hover-bg)]"
        >
          修改路径
        </button>
        <button
          onClick={onOpen}
          title="在资源管理器中打开"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
        >
          <FolderOpen className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
