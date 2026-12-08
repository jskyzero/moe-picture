# moe-picture

Help you to get moe pictures more easily / 帮助您更好的获取二次元图片

![](./assets/banner.png)

> 基于 **Tauri v2 (Rust + React + TypeScript + Tailwind CSS)** 构建的现代桌面端二次元图源浏览器。

## 特性亮点

- **五大 Booru 图源支持**：`Yande.re`、`Konachan`、`Danbooru`、`Gelbooru`、`Safebooru`，全量升级 HTTPS + 现代 JSON/XML 适配，内置连接池、防盗链 `Referer` 与并发限流。
- **原生视窗亚克力半透（Windows DWM Vibrancy）**：
  - 基于 Windows WebView2 DirectComposition 合成，支持 **Acrylic（亚克力）**、**Mica（云母）** 与 **Solid（纯色）** 实时切换。
  - 支持 **跟随系统 / 深色 / 浅色** 主题、**半透蒙版浓度调节** 与 **磨砂颗粒纹理**，以及 **简体中文 / 繁體中文 / English** 自动语言检测与切换。
- **响应灵敏的瀑布流图墙**：
  - 最短列均衡瀑布流布局，支持通过滑块实时调整卡片目标宽度（动态改变列数）。
  - 无限滚动分页、悬停缩放与标题遮罩、一键收藏。
- **沉浸式大图预览（Lightbox）**：
  - 半透磨砂全屏视窗蒙版，先将缩略图等比放大至最终尺寸并柔和模糊占位，待高清图/原图加载完毕无缝替换。
  - 支持滚轮缩放 / 拖拽平移 / 双击还原、键盘 `←` / `→` / `Esc` 快捷切换、标签抽屉搜索、另存原图、定位文件与打开原站页面。
- **个人图库与实用增强**：
  - 本地收藏夹与浏览历史（自动持久化）。
  - 自定义保存路径与缓存路径、一键重置默认路径、缓存空间统计与清理。
  - 支持通用 **HTTP / SOCKS5 代理**，以及 Gelbooru / Danbooru 可选 API Key 认证。
  - 实时 **性能监控面板**（内存、CPU、磁盘 I/O 与并发下载任务）。

## 界面预览

### 深色主题 · 瀑布流图墙

![深色主题瀑布流](./docs/screenshots/gallery-dark.jpg)

### 浅色主题 · 瀑布流图墙

![浅色主题瀑布流](./docs/screenshots/gallery-light.jpg)

### 沉浸式大图预览（Lightbox）

![大图预览](./docs/screenshots/lightbox.jpg)

## 项目结构

前后端按 `src-frontend/` 与 `src-backend/` 语义命名并分层组织，静态资源统一在 `assets/`，所有编译产物统一输出到 `build/`：

```text
moe-picture/
├── .cargo/config.toml              # 统一 Cargo 输出目录至 build/rust，MSVC 静态 CRT 配置
├── .github/workflows/release.yml   # Windows MSVC 零 DLL 单文件自动发布工作流
├── assets/                         # 品牌与前端静态资源（Vite publicDir）
├── docs/screenshots/               # README 运行截图
├── src-frontend/                   # TypeScript + React 前端层
│   ├── index.html                  # Vite HTML 入口
│   ├── i18n/                       # 多语言（简体中文 / 繁體中文 / English + 自动检测）
│   ├── models/                     # 领域模型与站点元数据
│   ├── services/                   # Tauri IPC 调用封装
│   ├── stores/                     # Zustand 全局状态管理
│   ├── views/                      # 页面级视图（设置页）
│   └── components/                 # 可复用 UI 组件（标题栏、侧边栏、瀑布流、大图、监控等）
├── src-backend/                    # Rust + Tauri v2 桌面后端层
│   ├── tauri.conf.json             # Tauri 应用配置（frontendDist -> ../build/web）
│   └── src/
│       ├── models/                 # 序列化数据结构（Picture / AppConfig / Library 等）
│       ├── services/               # 核心服务（booru / cache / storage / monitor / vibrancy）
│       ├── commands/               # Tauri IPC 命令处理器
│       ├── lib.rs                  # 应用装配与自定义 moepic:// 协议
│       └── main.rs                 # 无控制台桌面入口
└── build/                          # 统一构建产物目录（Git 忽略）
    ├── web/                        # Vite 前端构建产物
    └── rust/                       # Cargo 构建产物（release/moe-picture.exe）
```

## 开发与构建

### 环境要求

- [Node.js](https://nodejs.org/) (v20+)
- [Rust Toolchain](https://rustup.rs/) (stable)
- Windows 10/11（内置 WebView2） / macOS / Linux

### 本地开发

```bash
npm install
npm run tauri dev
```

### 本地构建

```bash
# 仅构建可执行文件（产物位于 build/rust/release/moe-picture.exe）
npx tauri build --no-bundle
```

### 运行后端单元测试

```bash
cargo test --manifest-path src-backend/Cargo.toml
```

### 云端单文件发布（GitHub Actions）

推送 `v*` 标签或在 GitHub Actions 手动触发 `Release Windows Standalone`，将在 `windows-latest`（MSVC + 静态 CRT + 静态 `WebView2Loader`）自动构建无外部 DLL 依赖的单文件 `moe-picture-windows-x64.exe`。
