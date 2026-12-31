import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

export const productionOrigin = 'https://y3code.softeehub.com';

// Unset SITE_URL is intentionally a preview. A platform preview prefix must
// never acquire the production site's indexability, even with a leaked value.
export function productionSite(env) {
  if (env.EDGEONE_PREVIEW_ASSET_PREFIX || !env.SITE_URL) return undefined;
  const parsed = new URL(env.SITE_URL);
  if (parsed.href !== `${productionOrigin}/`) {
    throw new Error(`SITE_URL must be ${productionOrigin}/ for the public build.`);
  }
  return productionOrigin;
}

async function* indexPages(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* indexPages(path);
    else if (entry.name === 'index.html') yield path;
  }
}

// Starlight already generates the sitemap when site is configured. Verify its
// output against the emitted canonical pages instead of maintaining a second map.
export async function verifySitemap(dist, site) {
  const files = (await readdir(dist)).filter(name => /^sitemap(?:-index|-\d+)?\.xml$/.test(name));
  if (!site) {
    if (files.length) throw new Error('Preview unexpectedly emitted a sitemap.');
    return [];
  }
  if (!files.includes('sitemap-index.xml')) throw new Error('Missing production sitemap index.');
  const urls = new Set();
  for await (const filename of indexPages(dist)) {
    const source = await readFile(filename, 'utf8');
    const head = source.split(/<\/head>/i, 1)[0];
    if (/<meta\b[^>]*name=["'](?:robots|googlebot)["'][^>]*content=["'][^"']*\bnoindex\b/i.test(head)) continue;
    const canonical = [...head.matchAll(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/gi)];
    if (canonical.length === 0) continue;
    const path = relative(dist, filename).split(sep).map(encodeURIComponent).join('/').replace(/index\.html$/, '');
    const expected = new URL(path, `${site}/`).href;
    if (canonical.length !== 1 || canonical[0][1] !== expected) throw new Error(`Unexpected canonical URL for ${path}`);
    urls.add(expected);
  }
  if (!urls.has(`${site}/`) || !urls.has(`${site}/en/`)) throw new Error('Missing canonical bilingual home pages.');
  const index = await readFile(join(dist, 'sitemap-index.xml'), 'utf8');
  const locs = (source) => [...source.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1].replaceAll('&amp;', '&'));
  const declared = locs(index);
  if (!declared.length) throw new Error('Empty production sitemap index.');
  const listed = new Set();
  for (const url of declared) {
    const part = new URL(url);
    const name = part.pathname.slice(1);
    if (part.origin !== site || !/^sitemap-\d+\.xml$/.test(name) || !files.includes(name)) throw new Error(`Invalid sitemap member: ${url}`);
    for (const loc of locs(await readFile(join(dist, name), 'utf8'))) {
      if (listed.has(loc)) throw new Error(`Duplicate sitemap URL: ${loc}`);
      listed.add(loc);
    }
  }
  if (listed.size !== urls.size || [...urls].some(url => !listed.has(url))) throw new Error('Sitemap differs from emitted canonical pages.');
  return [...urls].sort();
}
