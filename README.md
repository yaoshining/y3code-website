# Y3 Code 官网

Y3 Code 的中英文官网与文档站，使用 Astro、Starlight、TypeScript 和原生 CSS。官网、安装指南和文档共用一次静态构建、一个域名和一个 EdgeOne 项目。首页工作台是本地交互示例，不会执行命令或连接真实 Agent。

设计主稿位于 OpenPencil Cloud → Y3 Code → **Y3 Code · Website & Docs**。`design/` 下的独立设计稿和离线交互原型是历史快照，不参与构建；其中的官网项目图标用于生成微信分享图。

## 本地开发

使用 Node.js 24（见 `.nvmrc`）和 pnpm 10.34.10。在项目根目录运行：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| 页面 | 简体中文 | English |
| --- | --- | --- |
| 官网 | `/` | `/en/` |
| 文档 | `/docs/` | `/en/docs/` |
| Codey 指南 | `/docs/providers/codey/` | `/en/docs/providers/codey/` |
| 安装指南 | `/install/` | `/en/install/` |

切换语言时保留当前文章，并在浏览器保存 `y3.locale`。无参数、无锚点的根路径会应用英语偏好。

## 检查与构建

```sh
pnpm check
pnpm test
pnpm build
pnpm exec playwright install chromium  # 首次运行浏览器测试前
pnpm test:e2e
pnpm preview
```

浏览器测试在独立端口启动预览，使用最近一次构建的 `dist/`。生产构建前，先在构建进程的环境中设置 `SITE_URL`。

| 环境变量 | 用途 |
| --- | --- |
| `SITE_URL` | 正式站点的完整源地址，含协议。由 Astro 配置在构建时从进程环境读取，生成 canonical、双语 hreflang、分享图绝对地址与站点地图。仅在 EdgeOne Production 环境设置为 `https://y3code.softeehub.com`，Preview 留空，页面标记为 noindex。平台子路径预览即使误传 SITE_URL 也仍为 noindex。Starlight 正式构建输出 `/sitemap-index.xml`，构建门禁检查该站点地图与真实 canonical 页面一致，预览不得输出站点地图。 |
| `PUBLIC_CHRISTMAS` | 默认为 `true`。设为 `false` 恢复常规官网和文档，工作台回到首屏。 |
| `PUBLIC_SNOWFALL` | 默认为 `true`。设为 `false` 只关闭圣诞首屏飘雪和雪花按钮。 |
| `PUBLIC_CODEY_URL` | Codey 官网的 HTTPS 根地址，默认 `https://codey.softeehub.com/`。配置指南中的安装链接指向官网的 `install/` 页面。 |
| `EDGEONE_PREVIEW_ASSET_PREFIX` | 由平台在需要子路径预览时注入。普通根域部署不设置。 |

`PUBLIC_*` 变量会进前端，不能存放密钥。以上配置修改后均需重新构建。

## 圣诞主题

节后在发布环境设置 `PUBLIC_CHRISTMAS=false`，重新构建并发布即可。无需删素材或单独调整文档。只想本地检查常规版时，在项目根目录运行：

```sh
PUBLIC_CHRISTMAS=false pnpm build
PUBLIC_CHRISTMAS=false pnpm test:e2e
```

主题开关在 `src/lib/site.ts`。首屏、短片和四层飘雪在 `src/components/Christmas.astro`、`Snowfall.astro`；其余页面的节日样式在 `src/styles/christmas.css`。素材位于 `src/assets/christmas/`，对应设计稿为 `design/Y3-Code-Christmas.fig`。

飘雪遵循系统的「减少动态效果」设置。访客可点击首屏右下角的雪花，浏览器会记住选择。首屏离开视口、页面隐藏或弹窗打开时暂停飘雪。短片点击后才加载，禁用 JavaScript 时链接直接打开 MP4。

## 维护文档

Starlight 从 `src/content/docs/` 生成路由。当前有 6 个栏目，每种语言 19 篇文章。文章在仓库内维护，不需要单独的文档服务，也没有在线编辑后台。

1. 在 `src/content/docs/docs/<栏目>/` 和 `src/content/docs/en/docs/<栏目>/` 中添加同名文件，例如 `workspace/git.md`。保留两层 `docs`：第一层是集合根目录，第二层对应网址中的 `/docs/`。
2. 用 Markdown 写正文，前置数据填写 `title` 和 `description`。需要缩短侧栏标题时设置 `sidebar.label`。不要在正文重复写一级标题；二级标题会自动进入本页目录。文章互链使用带尾斜杠的相对网址，例如 `[Codex](../codex/)`，以兼容英文路径和子路径预览。
3. 在 `astro.config.mjs` 的 `sidebar` 中登记文章名（不含扩展名）。顺序决定侧栏和上一篇、下一篇。新增栏目还需配置中英文栏目名和 `src/lib/docs.ts` 中的图标。
4. 只有嵌入组件时才用 MDX，可参考 `providers/codey.mdx` 和 `src/components/docs/CodeyExample.astro`。发布前对照产品界面和主仓库核实命令、支持平台与限制。
5. 两种语言的 `index.md` 使用 `template: splash`，首页推荐内容在 `src/components/docs/Overview.astro`。阅读布局和搜索界面在同一组件目录，公共样式在 `src/styles/docs.css`。

### 搜索与验收

点击搜索框或按 ⌘K / Ctrl+K，使用方向键和回车直达文章或章节。搜索只访问本站文件。

- `pnpm dev` 首次查询时读取当前语言的本地页面，在内存中匹配正文。无需预先构建，分词和排序可能与正式索引不同。
- `pnpm build` 由 Starlight 生成 `dist/pagefind/`。英文和中文分别索引文章及原有安装指南，不索引首页、导航或装饰性示例。部署时保留整个目录。
- 修改后执行 `pnpm check`、`pnpm build`、`pnpm test:e2e`。`tests/docs.spec.ts` 会核对双语页面、章节锚点、翻页、真实 Pagefind 检索和移动端交互。可用 `pnpm preview` 验证构建结果。

## 赞助入口

官网和文档的赞助入口共用 `src/components/Support.astro`。中文版优先显示微信赞赏，英文版优先显示 Ko-fi。爱发电和 Ko-fi 直接链接到维护者主页，地址与微信赞赏码路径统一在 `src/lib/site.ts` 维护。官网不接收支付信息。

更换 `public/support/wechat.png` 时保留完整码面和四周白边，使用无损 PNG。上线前用微信核对收款人，并检查两个外链的目标账号。微信赞赏与下方的微信分享签名服务相互独立。

## 微信分享

中英文首页、安装指南和文档页仅在微信内置浏览器访问 `https://y3code.softeehub.com` 时启用自定义分享。好友卡片和朋友圈使用当前页面标题、规范链接和 320 × 320 的官网图标，好友卡片另带页面简介。预览域名、带 `eo_token` 的链接和普通浏览器不会请求签名或微信 SDK。

`src/scripts/wechat.ts` 通过跨域 JSON POST 调用共享接口 `https://wx-api.softeehub.com/v1/jssdk/signature`，不带凭据。请求体只有 `url`：当前页面地址去掉锚点，保留查询参数的顺序和编码。签名服务返回 `appId`、`timestamp`（秒）、`nonceStr` 和 `signature`，供微信 JS-SDK 1.6.0 使用。官网不需要公众号密钥或云函数。签名失败时保留原生菜单，不影响页面功能。

更换域名时，同步更新脚本中的站点地址、构建变量 `SITE_URL`、签名服务的 Origin 白名单及微信公众平台的「JS 接口安全域名」。本地测试模拟签名服务和微信 SDK；上线后需用微信真机检查右上角菜单的「分享给朋友」和「分享到朋友圈」，确认分享链接不带原页面的查询参数或锚点。

## 日常维护

- 首页文案和外链：`src/lib/site.ts` 与 `src/components/`。工作台数据：`src/lib/demo.ts`。
- 安装指南：`src/content/install/{zh,en}.md`，通过 Astro Content Collections 生成页面。
- 下载目录：`src/lib/downloads.ts` 只识别 `yaoshining/y3code` 的桌面安装包。优先使用非草稿、非预发布的 Release；没有匹配的正式版时才读取两个 Y3 Actions 工作流的成功构建。开发包需登录 GitHub，通常只保留 7 天。
- `src/lib/snapshot.ts` 在构建时获取可用安装包，将最近的结果缓存在本地 `.astro/`。访问下载区或打开选择器时，浏览器会按需刷新过期的目录，使用 GitHub 公共 API，不带登录凭据。缺少对应构建时改为源码入口。
- 视觉素材：`src/assets/` 由 Astro 与 Sharp 生成多个尺寸的 WebP；品牌图标和分享图位于 `public/`。赞助入口使用[微信图标（Simple Icons）](https://simpleicons.org/?q=wechat)、[爱发电图标](https://static1.afdiancdn.com/static/img/icons/apple-touch-icon-152x152.png)和 [Ko-fi 标志](https://storage.ko-fi.com/cdn/logomarkLogo.png)。

## EdgeOne Makers

`edgeone.json` 指定安装和构建命令，输出目录为 `dist/`。只部署静态构建产物，不上传设计稿或源码目录。使用已经关联正确工作空间和项目的 EdgeOne CLI 运行预览部署：

```sh
edgeone makers deploy -e preview --skip-ai-gateway-sync --json
```

预览链接可能带访问参数，分享验收链接时需保留完整 URL。正式发布前需确认域名、配置 `SITE_URL` 并重新构建。不要将本地 `.edgeone/` 或登录凭据提交到仓库。

## Official release synchronization

`repository_dispatch` type `y3-release-published`, payload `{ "tag": "v0.1.0" }`, reads the actual public `yaoshining/y3code` Release and its `version.json`. Drafts, prereleases, missing checksums and incomplete six-desktop-target or canonical Android APK releases are rejected. Only `public/version.json` and `public/CHANGELOG.md` are committed. Before the first release, public/version.json contains JSON null (not a version); development downloads retain their existing resolver. Downloads consume the committed catalog during static build; the client requests `/version.json` with `cache: no-store`.

The source repository uses a dedicated GitHub App/fine-grained credential restricted to this website repository's Contents write for dispatch. Main branch policy must allow the narrowly scoped release-data commit. No existing Codey credential is copied. Receiver uses this repository's GITHUB_TOKEN. EdgeOne Git integration on `main` is preferred; `EDGEONE_BUILD_HOOK` is not required. If explicitly configured for this exact project as a fallback, the hook is called only after a successful push, including retries on unchanged data. An absent hook is a successful no-op. No secret value is printed intentionally. Older semantic versions and same-version revision replacement are rejected.

Browser no-store does not override CDN policy. The browser uses Astro’s configured base path for metadata and changelog. Verify EdgeOne response Cache-Control and deployed `/version.json` against the committed tag after activation; production cache/DNS configuration is not changed by this PR. The normal website main merge has been observed to deploy automatically; verify the GitHub Actions bot-pushed release data reaches EdgeOne on the first actual formal release. Changelog entries are prepended newest-first and exact release replay is idempotent. The changelog is available as a plain static `/CHANGELOG.md`; no paid functions/KV are used.

Test: `node --test scripts/receive-release.test.mjs scripts/optional-build-hook.test.mjs`.
