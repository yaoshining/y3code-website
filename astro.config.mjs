import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const site = process.env.SITE_URL;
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
  integrations: site ? [sitemap()] : [],
  devToolbar: { enabled: false },
});
