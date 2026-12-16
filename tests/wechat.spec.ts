import { test, expect, type Page, type Request } from '@playwright/test';

const site = 'https://y3code.softeehub.com';
const preview = 'https://preview.example';
const signer = 'https://wx-api.softeehub.com/v1/jssdk/signature';
const signature = { appId: 'wx-test', timestamp: 1800000000, nonceStr: 'b'.repeat(32), signature: 'a'.repeat(40) };
const sdk = `
  window.share = {};
  window.wx = {
    config(options) { share.config = options; },
    error(fn) { share.fail = fn; },
    ready(fn) { share.ready = fn; },
    updateAppMessageShareData(card) { share.friend = card; },
    updateTimelineShareData(card) { share.timeline = card; }
  };
`;

// 原样提供本地构建的页面和资源，禁止测试请求真实签名服务或微信。
async function serve(page: Page, baseURL: string, status = 200) {
  const signed: Request[] = [];
  const scripts: string[] = [];
  await page.route('**/*', async route => {
    const request = route.request();
    const { origin, pathname } = new URL(request.url());
    if (origin === site || origin === preview) {
      return route.fulfill({ response: await page.request.get(baseURL + pathname) });
    }
    if (request.url() === signer) {
      signed.push(request);
      return route.fulfill({
        status, headers: { 'Access-Control-Allow-Origin': site },
        json: status === 200 ? signature : { error: 'wechat_unavailable' },
      });
    }
    if (origin.endsWith('.wx.qq.com')) {
      scripts.push(request.url());
      return route.fulfill({ contentType: 'text/javascript', body: sdk });
    }
    return route.abort();
  });
  return { signed, scripts };
}

test.describe('微信内置浏览器', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone) MicroMessenger/8.0.50' });
  for (const path of ['/', '/en/', '/install/', '/en/install/', '/docs/', '/en/docs/', '/docs/providers/codey/', '/en/docs/providers/codey/']) {
    test('跨域签名保留原查询串，ready 后按当前语言分享规范链接：' + path, async ({ page, baseURL }) => {
      const { signed, scripts } = await serve(page, baseURL!);
      const url = site + path + '?from=groupmessage&x=%2f+%23&x=1';
      await page.goto(url + '#download');
      await page.waitForFunction('window.share?.ready');
      expect(signed).toHaveLength(1);
      const request = signed[0]!;
      expect(request.method()).toBe('POST');
      expect(request.headers()).toMatchObject({ origin: site, 'content-type': 'application/json' });
      expect(request.postDataJSON()).toEqual({ url });
      expect(scripts).toEqual(['https://res.wx.qq.com/open/js/jweixin-1.6.0.js']);
      expect(await page.evaluate('share.config')).toEqual({
        ...signature, debug: false, jsApiList: ['updateAppMessageShareData', 'updateTimelineShareData'],
      });
      expect(await page.evaluate('share.friend')).toBeUndefined();
      await page.evaluate('share.ready()');
      const imgUrl = new URL((await page.locator('[data-wechat-image]').getAttribute('data-wechat-image'))!, site);
      expect(imgUrl.origin).toBe(site);
      const image = await page.request.get(baseURL + imgUrl.pathname);
      expect(image.headers()['content-type']).toContain('image/jpeg');
      const card = { title: await page.title(), link: site + path, imgUrl: imgUrl.href };
      const desc = await page.locator('meta[name=description]').getAttribute('content');
      expect(await page.evaluate('share.friend')).toEqual({ ...card, desc });
      expect(await page.evaluate('share.timeline')).toEqual(card);
    });
  }

  test('预览域名或含预览令牌的地址不会发送给签名服务', async ({ page, baseURL }) => {
    const { signed, scripts } = await serve(page, baseURL!);
    await page.goto(preview + '/');
    await page.waitForLoadState('networkidle');
    await page.goto(site + '/?eo_token=test');
    await page.waitForLoadState('networkidle');
    expect(signed).toHaveLength(0);
    expect(scripts).toHaveLength(0);
  });

  test('签名服务不可用时不加载 SDK，仍可使用下载菜单', async ({ page, baseURL }) => {
    const { signed, scripts } = await serve(page, baseURL!, 503);
    await page.goto(site + '/');
    await page.waitForLoadState('networkidle');
    expect(signed).toHaveLength(1);
    expect(scripts).toHaveLength(0);
    await page.locator('.primary').click();
    await expect(page.locator('#picker')).toBeVisible();
  });

  test('微信拒绝配置后，即使触发 ready 也不覆盖原生分享', async ({ page, baseURL }) => {
    await serve(page, baseURL!);
    await page.goto(site + '/');
    await page.waitForFunction('window.share?.ready');
    await page.evaluate('share.fail(); share.ready()');
    expect(await page.evaluate('share.friend')).toBeUndefined();
    expect(await page.evaluate('share.timeline')).toBeUndefined();
  });
});

test('普通浏览器不请求微信签名或 SDK', async ({ page, baseURL }) => {
  const { signed, scripts } = await serve(page, baseURL!);
  await page.goto(site + '/');
  await page.waitForLoadState('networkidle');
  expect(signed).toHaveLength(0);
  expect(scripts).toHaveLength(0);
});
