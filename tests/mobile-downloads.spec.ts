import { expect, test } from '@playwright/test';
import { platforms } from '../src/lib/downloads';
import { readFileSync } from 'node:fs';
const catalog = JSON.parse(readFileSync(new URL('../public/developer-downloads.json', import.meta.url), 'utf8'));

const tag = 'v0.1.0';
const revision = 'a'.repeat(40);
const prefix = 'https://github.com/yaoshining/y3code/releases/download/v0.1.0/Y3-Code-0.1.0';
const official = {
  tag, revision,
  catalog: {
    checked: 1,
    version: tag,
    revision,
    files: Object.fromEntries(platforms.flatMap(({ ext, builds }) =>
      builds.map(({ id }) => [id, { url: (ext==='AppImage'?prefix.replace(/-0\.1\.0$/, ''):prefix) + '-' + (id==='linux-x64'?'x86_64':id.split('-')[1]) + '.' + ext }]))),
    android: prefix + '-android.apk',
  },
};

test.beforeEach(async ({ page }) => {
  await page.route('https://api.github.com/**', route => route.abort());
  // Keep tests deterministic even after the generated site embeds an actual release.
  for (const url of ['/', '/en/']) {
    await page.route(url, async route => {
      const response = await route.fetch();
      const body = (await response.text()).replace(/data-catalog="[^"]+"/,
        'data-catalog="' + JSON.stringify({ checked: 0, files: {} }).replaceAll('"', '&quot;') + '"');
      await route.fulfill({ response, body });
    });
  }
});

test('developer IPA/HAP links are real while Android awaits the first official release', async ({ page }) => {
  await page.route('**/version.json', route => route.fulfill({ json: null }));
  for (const [url, pending] of [
    ['/', '待首发'],
    ['/en/', 'Awaiting first release'],
  ]) {
    await page.goto(url!);
    const download = page.locator('#download');
    await download.scrollIntoViewIfNeeded();
    await expect(download.locator('[data-mobile-platform]')).toHaveCount(3);
    await expect(download.locator('[data-android-pending]')).toHaveText(pending!);
    await expect(download.locator('[data-android-download]')).toBeHidden();
    await expect(download.locator('[data-android-download]')).not.toHaveAttribute('href', /.+/);
    await expect(download.locator('[data-ios-download]')).toHaveAttribute('href', catalog.ios.url);
    await expect(download.locator('[data-mobile-platform=ios] a').last()).toHaveAttribute('href', catalog.ios.instructions);
    await expect(download.locator('[data-tv-download]')).toHaveAttribute('href', catalog.matetv.url);
    await expect(download.locator('[data-mobile-platform=matetv] a').last()).toHaveAttribute('href', catalog.matetv.instructions);
    await expect(download.locator('a[data-target]')).toHaveCount(6);
  }
});

test('a complete verified catalog enables Android without changing developer links', async ({ page }) => {
  await page.route('**/version.json', route => route.fulfill({ json: official }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en/');
  const download = page.locator('#download');
  await download.scrollIntoViewIfNeeded();
  await expect(download.locator('[data-android-download]')).toBeVisible();
  await expect(download.locator('[data-target=linux-x64]')).toHaveAttribute('href', 'https://github.com/yaoshining/y3code/releases/download/v0.1.0/Y3-Code-x86_64.AppImage');
  await expect(download.locator('[data-target=linux-arm64]')).toHaveAttribute('href', 'https://github.com/yaoshining/y3code/releases/download/v0.1.0/Y3-Code-arm64.AppImage');
  await expect(download.locator('[data-android-download]')).toHaveAttribute('href', official.catalog.android);
  await expect(download.locator('[data-android-pending]')).toBeHidden();
  await expect(download.locator('[data-ios-download]')).toHaveAttribute('href', catalog.ios.url);
  await expect(download.locator('[data-mobile-platform=ios] a').last()).toHaveAttribute('href', catalog.ios.instructions);
  await expect(page.locator('#picker [data-android-download]')).toHaveAttribute('href', official.catalog.android);
  await expect(page.locator('#picker [data-tv-download]')).toHaveAttribute('href', catalog.matetv.url);
  await expect(page.locator('#picker [data-ios-download]')).toHaveAttribute('href', catalog.ios.url);
});
