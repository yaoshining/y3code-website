import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { fileURLToPath } from 'node:url';
import { productionSite, verifySitemap } from './scripts/sitemap.mjs';

const section = (folder, label, en, pages) => ({
  label, translations: { en },
  items: pages.map(page => 'docs/' + folder + '/' + page),
});

const site = productionSite(process.env);
const base = process.env.EDGEONE_PREVIEW_ASSET_PREFIX;

export default defineConfig({
  output: 'static',
  site,
  ...(base && { base }),
  trailingSlash: 'always',
  i18n: {
    locales: ['zh-CN', 'en'],
    defaultLocale: 'zh-CN',
    routing: { prefixDefaultLocale: false },
  },
  markdown: { processor: unified() },
  prefetch: false,
  integrations: [
    starlight({
      title: 'Y3 Code Docs',
      disable404Route: true,
      expressiveCode: false,
      markdown: { headingLinks: false },
      tableOfContents: { maxHeadingLevel: 2 },
      sidebar: [
        section('providers', '智能体提供方', 'Providers', ['codey', 'claude', 'codex', 'acp']),
        section('workspace', '工作台', 'Workspace', ['threads', 'git', 'diffs']),
        section('connect', '跨设备开发', 'Cross-device development', ['remote', 'gateway', 'matetv']),
        section('tools', '工具与自动化', 'Tools and automation', ['terminal', 'subagents', 'workflows']),
        section('devices', '设备调试', 'Device testing', ['browser', 'mobile', 'harmonyos']),
        section('settings', '设置与排查', 'Settings and support', ['shortcuts', 'usage', 'faq']),
      ],
      customCss: ['./src/styles/global.css', './src/styles/docs.css'],
      components: {
        Head: './src/components/docs/Head.astro',
        PageFrame: './src/components/docs/Frame.astro',
        Header: './src/components/docs/Header.astro',
        Sidebar: './src/components/docs/Sidebar.astro',
        PageTitle: './src/components/docs/Title.astro',
        Footer: './src/components/docs/Footer.astro',
        // 布局和深色主题由官网统一控制，只保留文章内容。
        ThemeProvider: './src/components/docs/PassThrough.astro',
        TwoColumnContent: './src/components/docs/PassThrough.astro',
        PageSidebar: './src/components/docs/PassThrough.astro',
        ContentPanel: './src/components/docs/PassThrough.astro',
        MarkdownContent: './src/components/docs/PassThrough.astro',
      },
    }),
    { name: 'public-sitemap-check', hooks: { 'astro:build:done': async ({ dir }) => { await verifySitemap(fileURLToPath(dir), site); } } },
  ],
  devToolbar: { enabled: false },
});
