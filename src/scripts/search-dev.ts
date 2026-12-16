import type { Hit } from './search';

let index: Promise<Hit[][]> | undefined;
async function loadGuide(url: string): Promise<Hit[]> {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to load guide: ' + url);
  const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
  const main = doc.querySelector('main[data-pagefind-body]');
  const h1 = main?.querySelector('h1');
  if (!main || !h1) return [];
  const title = h1.textContent!.trim();
  const group = h1.dataset.group ?? (doc.documentElement.lang === 'en' ? 'Getting started' : '快速开始');
  const intro = main.querySelector('.note')?.textContent ?? '';
  const hits = [{ url, title, trail: group, excerpt: (h1.dataset.summary ?? '') + intro }];
  for (const heading of main.querySelectorAll('h2[id], h3[id]')) {
    let excerpt = '';
    for (let node = heading.nextElementSibling; node && !node.matches('h2, h3'); node = node.nextElementSibling) {
      if (!node.hasAttribute('data-pagefind-ignore')) excerpt += ' ' + node.textContent;
    }
    hits.push({ url: url + '#' + heading.id, title: heading.textContent!.trim(), trail: group + ' / ' + title, excerpt: excerpt.trim() });
  }
  return hits;
}

export async function searchDev(query: string) {
  const urls = [...document.querySelectorAll<HTMLAnchorElement>('#doc-menu details a')].map(a => a.pathname);
  index ??= Promise.all([...new Set(urls)].map(loadGuide));
  try {
    return (await index).flat().filter(hit => (hit.title + ' ' + hit.excerpt).toLowerCase().includes(query));
  } catch (error) {
    index = undefined;
    throw error;
  }
}
