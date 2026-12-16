type Hit = { url: string; title: string; trail: string; excerpt: string };
interface PageResult {
  url: string;
  meta: { title: string; group?: string; description?: string };
  excerpt: string;
  sub_results: { url: string; title: string; excerpt: string }[];
}

interface Pagefind {
  options(options: { baseUrl: string; excerptLength: number }): Promise<void>;
  search(query: string): Promise<{ results: { data(): Promise<PageResult> }[] }>;
}

const modal = document.querySelector<HTMLDialogElement>('#search')!;
const input = modal.querySelector('input')!;
const clear = modal.querySelector<HTMLButtonElement>('.clear')!;
const output = modal.querySelector<HTMLElement>('#matches')!;
const suggestions = modal.querySelector<HTMLElement>('.suggestions')!;
const label = modal.querySelector<HTMLElement>('[data-label]')!;
const status = modal.querySelector<HTMLElement>('[role=status]')!;
const template = modal.querySelector('template')!;
const base = modal.dataset.base!;
const en = document.documentElement.lang === 'en';
const initialLabel = label.textContent;
let pagefind: Promise<Pagefind> | undefined;
let retries = 0;

async function loadIndex() {
  // 浏览器会记住失败的模块请求。仅在重试时更换 URL，避免要求用户刷新页面。
  const modulePath = base + 'pagefind/pagefind.js' + (retries ? '?retry=' + retries : '');
  const index: Pagefind = await import(/* @vite-ignore */ modulePath);
  await index.options({ baseUrl: base, excerptLength: en ? 24 : 40 });
  return index;
}

async function search(query: string) {
  // 开发服务器不生成 Pagefind。此时只搜索实时渲染的本地文档，不依赖旧构建。
  if (import.meta.env.DEV) {
    const { searchDev } = await import('./search-dev');
    return searchDev(query);
  }
  const index = await (pagefind ??= loadIndex());
  const { results } = await index.search(query);
  const pages = await Promise.all(results.map(result => result.data()));
  const hits: Hit[] = [];
  for (const { url, meta, excerpt, sub_results } of pages) {
    const group = meta.group || (en ? 'Getting started' : '快速开始');
    const title = meta.title;
    const sections = sub_results.filter(section => section.url.includes('#') && !section.url.endsWith('#_top'));
    const matchesTitle = title.toLowerCase().includes(query);
    if (matchesTitle || !sections.length || sub_results.some(section => section.url.endsWith('#_top'))) {
      hits.push({ url, title, trail: group, excerpt: matchesTitle && meta.description ? meta.description : snippet(excerpt, title) });
    }
    for (const section of sections) {
      hits.push({ url: section.url, title: section.title, trail: group + ' / ' + title, excerpt: snippet(section.excerpt, section.title) });
    }
  }
  return hits;
}

// Pagefind 的摘要带有转义后的代码、匹配标记和重复的章节名。只还原纯文本。
function snippet(excerpt: string, title: string) {
  const entities: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', '#39': "'", apos: "'" };
  const plain = excerpt.replace(/<\/?mark>/g, '').replace(/&(lt|gt|amp|quot|#39|apos);/g, (_, key) => entities[key]!);
  if (plain.startsWith(title)) return plain.slice(title.length).replace(/^\.?\s*/, '') || plain;
  // 英文摘要有时只保留标题的末尾几个词。
  const split = plain.indexOf('. ');
  return split > 0 && title.endsWith(plain.slice(0, split)) ? plain.slice(split + 2) : plain;
}

function highlight(target: Element, plain: string, query: string) {
  const i = plain.toLowerCase().indexOf(query);
  if (i < 0) {
    target.textContent = plain;
    return;
  }
  const mark = document.createElement('mark');
  mark.textContent = plain.slice(i, i + query.length);
  target.replaceChildren(plain.slice(0, i), mark, plain.slice(i + query.length));
}

let selected = -1;
let items: HTMLAnchorElement[] = [];
function select(index: number, reveal = false) {
  items[selected]?.setAttribute('aria-selected', 'false');
  selected = index;
  const item = items[index];
  if (!item) {
    input.removeAttribute('aria-activedescendant');
    return;
  }
  input.setAttribute('aria-activedescendant', item.id);
  item.setAttribute('aria-selected', 'true');
  if (reveal) item.scrollIntoView({ block: 'nearest', behavior: 'instant' });
}

function render(hits: Hit[], query: string) {
  function rank({ title, trail, url, excerpt }: Hit) {
    if (title.toLowerCase() === query) return 0;
    if (title.toLowerCase().includes(query) && !url.includes('#')) return 1;
    if (trail.toLowerCase().includes(query)) return 2;
    if (title.toLowerCase().includes(query)) return 3;
    return excerpt.toLowerCase().includes(query) ? 4 : 5;
  }
  hits.sort((a, b) => rank(a) - rank(b));
  items = hits.map(({ url, title, trail, excerpt }, i) => {
    const row = template.content.firstElementChild!.cloneNode(true) as HTMLAnchorElement;
    row.href = url;
    row.id = 'result-' + i;
    row.dataset.icon = url.endsWith('/providers/codey/') ? 'codey' : url.includes('#') ? 'heading' : 'page';
    row.querySelector('small')!.textContent = trail;
    highlight(row.querySelector('strong')!, title, query);
    highlight(row.querySelector('.excerpt')!, excerpt, query);
    row.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && selected !== i) select(i); });
    return row;
  });
  output.replaceChildren(...items);
  output.hidden = !query;
  suggestions.hidden = Boolean(query);
  input.setAttribute('aria-expanded', String(!!items.length));
  selected = -1;
  select(items.length ? 0 : -1);
  output.parentElement!.scrollTop = 0;
  label.textContent = query ? (en ? 'Search results' : '搜索结果') : initialLabel;
  status.textContent = !query ? '' : items.length
    ? (en ? items.length + (items.length === 1 ? ' match' : ' matches') : items.length + ' 条匹配')
    : (en ? 'No results found' : '没有匹配的结果');
}

let revision = 0;
let debounce: number;
function update() {
  clearTimeout(debounce);
  const version = ++revision;
  const query = input.value.trim().toLowerCase();
  clear.hidden = !input.value;
  output.setAttribute('aria-busy', String(!!query));
  render([], query);
  if (!query) return;
  status.textContent = en ? 'Searching…' : '搜索中…';
  debounce = window.setTimeout(async () => {
    try {
      const hits = await search(query);
      if (version === revision) render(hits, query);
    } catch {
      if (version === revision) {
        pagefind = undefined;
        retries++;
        status.textContent = en ? 'Search unavailable. Try again.' : '暂时无法搜索，请重试';
      }
    } finally {
      if (version === revision) output.setAttribute('aria-busy', 'false');
    }
  }, 100);
}
function reset() {
  input.value = '';
  update();
}
// close 事件排在下一帧，快速重开时不能清空刚输入的查询。
modal.addEventListener('close', () => { if (!modal.open) reset(); });
clear.addEventListener('click', () => { reset(); input.focus(); });
input.addEventListener('input', update);
input.addEventListener('keydown', e => {
  if (e.isComposing || !items.length) return;
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    select((selected + (e.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length, true);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    items[selected]?.click();
  }
});
document.addEventListener('keydown', e => {
  if (e.isComposing || e.altKey || e.shiftKey || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return;
  if (document.querySelector('dialog[open]:not(#search)')) return;
  e.preventDefault();
  if (!modal.open) modal.showModal();
  input.select();
});
if (!/Mac|iPhone|iPad/.test(navigator.platform)) {
  for (const el of document.querySelectorAll('[data-shortcut]')) el.textContent = 'Ctrl K';
}

export type { Hit };
