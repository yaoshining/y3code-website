export type Lang = 'zh-CN' | 'en';
// Both switches are resolved when Astro renders the static pages.
export const christmas = (import.meta.env.PUBLIC_CHRISTMAS ?? 'true') === 'true';
export const snowfall = christmas && (import.meta.env.PUBLIC_SNOWFALL ?? 'true') === 'true';

export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const home = (lang: Lang) => lang === 'en' ? base + 'en/' : base;
export const docs = (lang: Lang, slug = '') => home(lang) + 'docs/' + (slug ? slug + '/' : '');
export const repository = 'https://github.com/yaoshining/y3code';
const guide = repository + '/blob/main/docs/user/';

function optionalLink(value?: string) {
  if (!value) return;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('External project links must use HTTPS without credentials');
  }
  return url.href;
}

const codey = optionalLink(import.meta.env.PUBLIC_CODEY_URL?.trim()) ?? 'https://codey.softeehub.com/';

export const links = {
  github: repository,
  source: repository + '#run-from-source',
  issues: repository + '/issues',
  license: repository + '/blob/main/LICENSE',
  privacy: guide + 'y3-privacy.md',
  wechat: base + 'support/wechat.png',
  afdian: 'https://ifdian.net/a/yaoshining',
  kofi: 'https://ko-fi.com/yaoshining',
  codey,
  codeyInstall: new URL('install/', codey).href,
};

export const labels = {
  'zh-CN': {
    title: 'Y3 Code · 开源 AI 编程工作台',
    description: '在一个开源工作台里管理 Codey、Claude Code 和 Codex 的会话与代码变更。通过 Y3 Connect 在电脑、手机和 MateTV 上接力开发。',
    nav: '主导航', menu: '打开菜单', close: '关闭', language: '切换语言', skip: '跳到主要内容',
    work: '工作台', compare: '对比 T3', download: '下载', docs: '文档', sponsor: '赞助项目',
    codey: 'Codey 官网', source: '查看源码', all: '全部平台',
    desktop: '下载桌面版', get: '下载 Y3 Code', install: '安装指南', run: '从源码运行',
    development: '以下为开发构建。请先登录 GitHub，再下载并解压对应平台的安装包。',
    stable: '正式版', unavailable: '暂无有效安装包，请从源码运行，或稍后再试。',
    partial: '部分构建暂不可用，可改为从源码运行。',
    support: '支持 Y3 Code',
    issues: '反馈问题', privacy: '隐私说明', top: '回到顶部',
    usage: '上下文', quota: '剩余额度', preview: '开发者预览',
    fork: 'Y3 Code 是 T3 Code 的独立开源分支，与 T3 Tools, Inc. 无隶属关系，亦未获其背书。',
  },
  en: {
    title: 'Y3 Code · Open-source AI coding workspace',
    description: 'Manage Codey, Claude Code and Codex sessions and review diffs in one open-source workspace. Continue on desktop, mobile and MateTV with Y3 Connect.',
    nav: 'Main navigation', menu: 'Open menu', close: 'Close', language: 'Change language', skip: 'Skip to content',
    work: 'Workspace', compare: 'vs. T3', download: 'Download', docs: 'Docs', sponsor: 'Sponsor',
    codey: 'Codey site', source: 'Source', all: 'All platforms',
    desktop: 'Get desktop app', get: 'Download Y3 Code', install: 'Install guide', run: 'Run from source',
    development: 'Development builds. Sign in to GitHub, then download and unzip the installer for your computer.',
    stable: 'Stable release', unavailable: 'No installers are available right now. Run from source or check back later.',
    partial: 'Some builds are unavailable. You can still run from source.',
    support: 'Support Y3 Code',
    issues: 'Issues', privacy: 'Privacy', top: 'Back to top',
    usage: 'Context', quota: 'Quota left', preview: 'Developer preview',
    fork: 'Y3 Code is an independent fork of T3 Code. It is not affiliated with or endorsed by T3 Tools, Inc.',
  },
} satisfies Record<Lang, Record<string, string>>;
