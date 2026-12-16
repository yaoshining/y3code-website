import type { StarlightRouteData } from '@astrojs/starlight/route-data';
import { Bot, MonitorSmartphone, PanelsTopLeft, SlidersHorizontal, Smartphone, SquareTerminal } from '@lucide/astro';
import { docs, home, labels, type Lang } from './site';

const icons = {
  providers: Bot, workspace: PanelsTopLeft, connect: MonitorSmartphone,
  devices: Smartphone, tools: SquareTerminal, settings: SlidersHorizontal,
};

export function docPage(route: StarlightRouteData) {
  const en = route.lang === 'en';
  const lang: Lang = en ? 'en' : 'zh-CN';
  const path = route.id.replace(/^en\//, '') + '/';
  return {
    en, lang, path, overview: !route.hasSidebar, root: docs(lang),
    install: home(lang) + 'install/', t: labels[lang],
    docsHome: en ? 'Docs home' : '文档首页',
    search: en ? 'Search docs' : '搜索文档',
    report: en ? 'Report an issue' : '反馈文档问题',
    outline: en ? 'On this page' : '本页目录',
  };
}

// 侧栏由 Starlight 解析：统一提供翻译、部署前缀、当前页和下一篇顺序。
export function docSections(route: StarlightRouteData) {
  const { root } = docPage(route);
  return route.sidebar.filter(group => group.type === 'group').map(group => {
    const entries = group.entries.filter(item => item.type === 'link');
    const key = entries[0]?.href.slice(root.length).split('/')[0];
    if (!key || !(key in icons)) throw new Error('Unknown docs section: ' + key);
    return {
      key, Icon: icons[key as keyof typeof icons], label: group.label,
      current: entries.find(item => item.isCurrent),
      entries,
    };
  });
}

export function providerIcon(href: string) {
  return href.match(/\/providers\/(codey|claude|codex)\/$/)?.[1];
}
