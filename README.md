# Y3 Code 官网

Y3 Code 的中英文静态网站，采用 Astro、TypeScript 和原生 CSS。首页工作台是可交互的本地示例，不会执行命令或连接真实 Agent。设计依据见 [OpenPencil 设计稿](design/Y3-Code-Website.fig) 和 [离线交互原型](design/Y3-Code-Preview.html)，这两个文件不参与构建。

## 本地开发

使用 Node.js 24（见 `.nvmrc`）和 pnpm 10.34.10。在项目根目录运行：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

中文首页为 `/`，英文首页为 `/en/`；安装指南为 `/install/` 和 `/en/install/`。显式切换语言时会在浏览器保存 `y3.locale`。无参数、无锚点的根路径会应用英语偏好。

## 检查与构建

```sh
pnpm check
pnpm test
pnpm build
pnpm exec playwright install chromium  # 首次运行浏览器测试前
pnpm test:e2e
pnpm preview
```

浏览器测试在独立端口启动预览，使用最近一次构建的 `dist/`。默认用未配置 Codey 官网的预览环境测试。生产构建前，先在构建进程的环境中设置正式站点地址。

| 环境变量 | 用途 |
| --- | --- |
| `SITE_URL` | 正式站点的完整源地址，含协议。由 Astro 配置在构建时从进程环境读取，生成 canonical、双语 hreflang、分享图绝对地址与站点地图。预览环境留空，页面标记为 noindex。 |
| `PUBLIC_CODEY_URL` | Codey 官网的 HTTPS 地址。留空时显示「即将上线」，不影响使用文档。 |
| `EDGEONE_PREVIEW_ASSET_PREFIX` | 由平台在需要子路径预览时注入。普通根域部署不设置。 |

`PUBLIC_*` 变量会进前端，不能存放密钥。以上配置修改后均需重新构建。

## 赞助入口

中英文首页、导航与页尾共用 `src/components/Support.astro`。中文版优先显示微信赞赏，英文版优先显示 Ko-fi。爱发电和 Ko-fi 直接链接到维护者主页，地址与微信赞赏码路径统一在 `src/lib/site.ts` 维护。官网不接收支付信息。

更换 `public/support/wechat.png` 时保留完整码面和四周白边，使用无损 PNG。上线前用微信核对收款人，并检查两个外链的目标账号。微信赞赏与下方的微信分享签名服务相互独立。

## 微信分享

中英文首页和安装指南仅在微信内置浏览器访问 `https://y3code.softeehub.com` 时启用自定义分享。好友卡片和朋友圈使用当前页面标题、规范链接和 320 × 320 的官网图标，好友卡片另带页面简介。预览域名、带 `eo_token` 的链接和普通浏览器不会请求签名或微信 SDK。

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
