import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
// @ts-ignore Node's test runner loads this dependency-free module directly.
import { productionOrigin, productionSite, verifySitemap } from '../scripts/sitemap.mjs';

test('production canonical origin is opt-in and preview prefix wins', () => {
  assert.equal(productionSite({}), undefined);
  assert.equal(productionSite({ SITE_URL: productionOrigin + '/', EDGEONE_PREVIEW_ASSET_PREFIX: '/preview/' }), undefined);
  assert.equal(productionSite({ SITE_URL: productionOrigin }), productionOrigin);
  assert.throws(() => productionSite({ SITE_URL: 'https://preview.example' }));
});

test('sitemap reflects emitted public canonical pages only, excludes preview and noindex', async (t) => {
  const temp = await mkdtemp(join(tmpdir(), 'y3-sitemap-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const page = async (path: string, canonical: string, noindex = false) => {
    const dir = join(temp, path);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'index.html'), `<html><head><link rel="canonical" href="${canonical}">${noindex ? '<meta name="robots" content="noindex">' : ''}</head></html>`);
  };
  await page('', `${productionOrigin}/`);
  await page('en', `${productionOrigin}/en/`);
  await page('docs', `${productionOrigin}/docs/`);
  await page('hidden', `${productionOrigin}/hidden/`, true);
  await writeFile(join(temp, 'sitemap-index.xml'), `<sitemapindex><sitemap><loc>${productionOrigin}/sitemap-0.xml</loc></sitemap></sitemapindex>`);
  await writeFile(join(temp, 'sitemap-0.xml'), `<urlset>${['/', '/docs/', '/en/'].map(path => `<url><loc>${productionOrigin}${path}</loc></url>`).join('')}</urlset>`);
  const urls = await verifySitemap(temp, productionOrigin);
  assert.deepEqual(urls, [`${productionOrigin}/`, `${productionOrigin}/docs/`, `${productionOrigin}/en/`]);
  await page('bad', 'https://wrong.example/');
  await assert.rejects(verifySitemap(temp, productionOrigin), /Unexpected canonical/);
  await assert.rejects(verifySitemap(temp, undefined), /Preview unexpectedly emitted/);
  await rm(join(temp, 'sitemap-index.xml'));
  await rm(join(temp, 'sitemap-0.xml'));
  assert.deepEqual(await verifySitemap(temp, undefined), []);
});
