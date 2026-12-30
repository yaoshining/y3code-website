import { expect, test as base } from '@playwright/test';

const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    const errors: string[] = [];
    // Do not depend on GitHub availability, artifact lifetime or local rate limits.
    await page.route('https://api.github.com/**', route => route.abort());
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && response.url().startsWith(baseURL!)) errors.push(response.url());
    });
    await use(page);
    expect(errors).toEqual([]);
  },
});

test('语言切换、当前语言状态和回访偏好', async ({ page }) => {
  await page.goto('/');
  const language = page.locator('.locale summary');
  await language.click();
  await expect(page.locator('.locale-panel [aria-current]')).toHaveText('简体中文');
  await page.keyboard.press('Escape');
  await expect(page.locator('.locale-panel')).toBeHidden();
  await language.click();
  await page.locator('.locale [data-lang=en]').click();
  await expect(page).toHaveURL(/\/en\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.goto('/');
  await expect(page).toHaveURL(/\/en\/$/);
  await language.click();
  await page.locator('.locale [data-lang=zh-CN]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
});

const christmas = (process.env.PUBLIC_CHRISTMAS ?? 'true') === 'true';
const snowfall = christmas && (process.env.PUBLIC_SNOWFALL ?? 'true') === 'true';

test('首页和文档共用主题开关，导航直达工作台', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveId(christmas ? 'christmas-title' : 'intro');
  await expect(page.locator('.masthead')).toHaveCount(1);
  await expect(page.locator('#film')).toHaveCount(christmas ? 1 : 0);
  await expect(page.locator('#snowfall')).toHaveCount(snowfall ? 1 : 0);
  await expect(page.locator('#support .lights')).toHaveCount(christmas ? 1 : 0);
  await page.getByRole('link', { name: '工作台', exact: true }).click();
  await expect(page.locator('#intro')).toBeInViewport();
  await expect(page.locator('#workspace')).toBeInViewport();
  await page.locator('.back').click();
  await expect(page.locator('.masthead')).toBeInViewport();
  for (const url of ['/docs/', '/en/docs/providers/codey/']) {
    await page.goto(url);
    await expect(page.locator('.docs.christmas')).toHaveCount(christmas ? 1 : 0);
    if (christmas && url === '/docs/') {
      await expect(page.locator('.overview h1 span')).toHaveCSS('color', 'rgb(255, 207, 105)');
    }
    await expect(page.locator('#snowfall')).toHaveCount(0);
  }
});

if (christmas) {
  test('圣诞短片按需加载，退出时停止并归还焦点，手机可直接跳转下载', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', request => { if (request.url().endsWith('.mp4')) requests.push(request.url()); });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/en/');
    const opener = page.getByRole('link', { name: /Watch film/ });
    const video = page.locator('#film video');
    await expect(opener).toBeInViewport();
    await expect(page.locator('[aria-controls=snowfall]')).toBeHidden();
    expect(requests).toEqual([]);
    await opener.click();
    await expect(video).toBeInViewport({ ratio: 1 });
    await expect(video.locator('track[default]')).toHaveAttribute('srclang', 'en');
    await expect.poll(() => requests.length).toBeGreaterThan(0);
    if (await video.evaluate(el => (el as HTMLVideoElement).canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"'))) {
      await expect.poll(() => video.evaluate(el => (el as HTMLVideoElement).currentTime)).toBeGreaterThan(0);
    }
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
    await expect(video).toHaveJSProperty('paused', true);
    await expect(video).toHaveJSProperty('currentTime', 0);
    await page.locator('.premiere a[href="#download"]').click();
    await expect(page.locator('#download-title')).toBeInViewport();
  });
}

if (snowfall) {
  test('飘雪跟随减少动态效果设置，记住手动开关，弹窗和离开首屏时暂停', async ({ page }) => {
    await page.goto('/');
    const flakes = page.locator('#snowfall i');
    const toggle = page.getByRole('button', { name: '首页飘雪' });
    await expect(flakes.first()).toBeHidden();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(flakes).toHaveCount(4);
    await expect(flakes.first()).toHaveCSS('animation-play-state', 'running');
    await toggle.click();
    await page.reload();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(flakes.first()).toBeHidden();
    await toggle.click();
    await page.locator('.wide [data-dialog=donate]').click();
    await expect(flakes.first()).toHaveCSS('animation-play-state', 'paused');
    await page.keyboard.press('Escape');
    await expect(flakes.first()).toHaveCSS('animation-play-state', 'running');
    await page.locator('#download').scrollIntoViewIfNeeded();
    await expect(flakes.first()).toHaveCSS('animation-play-state', 'paused');
  });
}

test('工作台切换 Agent、会话、变更和终端', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '查看 Claude Code 示例' }).click();
  await expect(page.locator('[data-current-name]')).toHaveText('补充搜索测试');
  await expect(page.locator('.review')).toContainText('search.test.ts');
  await page.getByRole('button', { name: '审查路由变更' }).click();
  await expect(page.locator('[data-current-agent]')).toHaveText('Codex');
  await page.getByRole('button', { name: '终端' }).click();
  await expect(page.locator('.output:visible')).toContainText('vp test run routes');
  await page.getByRole('button', { name: '更改' }).click();
  await expect(page.locator('.patch:visible')).toContainText('routes.ts');
  await page.getByRole('button', { name: '重构侧边栏' }).click();
  await expect(page.locator('[data-current-agent]')).toHaveText('Codey');
});

test('选择系统与架构、下载指向 Y3 或源码、Esc 返回焦点', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' });
    Object.defineProperty(navigator, 'userAgentData', { value: {
      getHighEntropyValues: async () => ({ architecture: 'arm', bitness: '64' }),
    } });
  });
  await page.goto('/');
  const button = page.locator('.primary');
  await expect(button).toHaveAccessibleName('下载 Windows 版');
  await button.click();
  const picker = page.locator('#picker');
  await expect(picker).toBeVisible();
  await expect(picker.locator('.platform.current h3')).toContainText('Windows');
  await expect(picker.locator('.package')).toHaveCount(6);
  await expect(picker.locator('.recommended')).toHaveAttribute('data-target', 'windows-arm64');
  for (const link of await picker.locator('.package').all()) {
    const href = (await link.getAttribute('href'))!;
    expect(href).toMatch(/^https:\/\/github.com\/yaoshining\/y3code(?:\/actions\/runs\/\d+\/artifacts\/\d+|#run-from-source|\/releases\/download\/.*)$/);
  }
  await page.keyboard.press('Escape');
  await expect(picker).toBeHidden();
  await expect(button).toBeFocused();
  await page.locator('.actions a[href="#download"].text-link').click();
  await expect(page).toHaveURL(/#download$/);
});

for (const invalidMetadata of [false,true]) test('过期包回退到源码，刷新后只显示真实存在的正式版文件：' + invalidMetadata, async ({ page }) => {
  await page.route('**/version.json', route=>route.fulfill({json:invalidMetadata ? {tag:'v0.1.0',catalog:{}} : null}));
  await page.route('https://api.github.com/repos/yaoshining/y3code/releases?*', route =>
    route.fulfill({ json: [{
      tag_name: 'v1.0.0', draft: false, prerelease: false,
      assets: [
        { name: 'Y3-Code-1.0.0-x64.exe', state: 'uploaded', size: 1024 },
        { name: 'Y3-Code-x86_64.AppImage', state: 'uploaded', size: 1024 },
        { name: 'Y3-Code-x64.AppImage', state: 'uploaded', size: 1024 },
      ],
    }] }));
  await page.route('/', async route => {
    const response = await route.fetch();
    const expired = {
      checked: 0,
      files: { 'mac-arm64': { url: 'https://example.invalid/expired', expires: 1 } },
    };
    const body = (await response.text()).replace(/data-catalog="[^"]+"/,
      'data-catalog="' + JSON.stringify(expired).replaceAll('"', '&quot;') + '"');
    await route.fulfill({ response, body });
  });
  await page.goto('/');
  await expect(page.locator('#download [data-target="mac-arm64"]')).toHaveAttribute('href', /#run-from-source$/);
  await page.locator('.primary').click();
  for (const scope of ['#download', '#picker']) {
    const container = page.locator(scope);
    await expect(container.locator('[data-notice]')).toContainText('正式版 · v1.0.0');
    await expect(container.locator('[data-available="no"]')).toHaveCount(4);
    await expect(container.locator('[data-available="yes"]')).toHaveCount(2);
    await expect(container.locator('[data-target=windows-x64]')).toHaveAttribute(
      'href', 'https://github.com/yaoshining/y3code/releases/download/v1.0.0/Y3-Code-1.0.0-x64.exe');
    await expect(container.locator('[data-target=linux-x64]')).toHaveAttribute(
      'href', 'https://github.com/yaoshining/y3code/releases/download/v1.0.0/Y3-Code-x86_64.AppImage');
  }
});

test('减少动态效果时禁用工作台动画，正常模式下滚动到比较区不遮挡文字', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.loader:visible')).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  await expect(page.locator('.loader:visible')).not.toHaveCSS('animation-name', 'none');
  await page.locator('nav.wide a[href="#compare"]').click();
  await expect(page.locator('#compare-title')).toBeInViewport();
  await expect(page.locator('#compare-title')).toHaveCSS('opacity', '1');
});

test('移动端菜单、赞助弹窗以及跨区块切换语言', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const menu = page.locator('#menu');
  await page.getByRole('button', { name: '打开菜单' }).click();
  await expect(menu).toBeVisible();
  await menu.locator('[data-dialog="donate"]').click();
  await expect(menu).toBeHidden();
  await expect(page.locator('#donate')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Y3 Code 微信赞赏码' })).toBeVisible();
  await page.locator('#donate [data-close]').click();
  await page.getByRole('button', { name: '打开菜单' }).click();
  await menu.getByText('Y3 Connect').click();
  await expect(page.locator('#connect-title')).toBeInViewport();
  await page.locator('footer [data-lang]').click();
  await expect(page).toHaveURL(/\/en\/#support$/);
  await expect(page.locator('#support-title')).toBeInViewport();
  await page.locator('.back').click();
  await page.locator('.switcher [data-agent=codex]').click();
  await expect(page.locator('.reply.mobile:visible')).toContainText('redirect');
});

for (const locale of ['/', '/en/']) {
  test('Codey 官网入口和配置指南的安装链接：' + locale, async ({ page }) => {
    const site = new URL(process.env.PUBLIC_CODEY_URL?.trim() || 'https://codey.softeehub.com/');
    const name = locale === '/' ? 'Codey 官网' : 'Codey site';
    await page.goto(locale);
    for (const selector of ['#compare', 'footer', '#menu']) {
      if (selector === '#menu') {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.locator('[data-dialog="menu"]').click();
      }
      const link = page.locator(selector).getByRole('link', { name, exact: true });
      await expect(link).toHaveAttribute('href', site.href);
      await link.click({ trial: true });
    }
    await page.keyboard.press('Escape');
    await page.locator('#compare h3 a').first().click();
    await expect(page).toHaveURL(locale + 'docs/providers/codey/');
    await expect(page.locator('.note a')).toHaveAttribute('href', new URL('install/', site).href);
  });

  test('首页、导航和页尾的赞助通道及原图下载：' + locale, async ({ page }) => {
    await page.goto(locale);
    const actions = page.locator('#support .actions');
    const panel = page.locator('#donate');
    const wechat = actions.locator('[data-dialog=donate]');
    const qr = '/support/wechat.png';
    const afdian = 'https://ifdian.net/a/yaoshining';
    const kofi = 'https://ko-fi.com/yaoshining';
    await expect(actions.locator('.pill')).toHaveAttribute('href', locale === '/' ? qr : kofi);
    await expect(wechat).toHaveAttribute('href', qr);
    await wechat.click();
    await expect(panel).toBeVisible();
    for (const scope of [actions, panel]) {
      for (const href of [afdian, kofi]) {
        const link = scope.locator(`a[href="${href}"]`);
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      }
    }
    await expect(panel.locator('.star')).toHaveAttribute('href', 'https://github.com/yaoshining/y3code');
    const code = panel.locator('figure img');
    await expect(code).toHaveAttribute('src', qr);
    await expect(code).toHaveJSProperty('naturalWidth', 512);
    const download = page.waitForEvent('download');
    await panel.locator('a[download]').click();
    const file = await download;
    expect(file.url()).toBe(new URL(qr, page.url()).href);
    expect(file.suggestedFilename()).toBe('Y3-Code-WeChat.png');
    expect(await file.failure()).toBeNull();
    await expect(panel).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(wechat).toBeFocused();

    await page.locator('header .wide [data-dialog=donate]').click();
    await expect(panel).toBeVisible();
    await panel.locator('[data-close]').click();
    await page.locator('footer [data-dialog=donate]').click();
    await expect(panel).toBeVisible();
    for (const [width, height] of [[320, 568], [390, 844], [621, 700], [768, 960], [1440, 900]] as const) {
      await page.setViewportSize({ width, height });
      await expect(code).toBeInViewport({ ratio: 1 });
      expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
      for (const link of await panel.locator('.sponsor-link').all()) {
        await expect(link).toHaveCSS('display', 'flex');
        await expect(link).toBeInViewport({ ratio: 1 });
      }
    }
  });

  test('安装指南和语言互链：' + locale, async ({ page }) => {
    await page.goto(locale);
    await page.locator('#download .guide').click();
    await expect(page.locator('article pre')).toContainText('vp run dev:desktop');
    await page.locator('header [data-lang]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', locale === '/' ? 'en' : 'zh-CN');
    await page.locator('a.pill').click();
    await expect(page.locator('#download-title')).toBeInViewport();
  });

  test('跨尺寸检查标题、图层和横向溢出：' + locale, async ({ page }) => {
    await page.goto(locale);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 360, 390, 430, 600, 760, 768, 861, 900, 961, 1024, 1151, 1200, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const issues = await page.evaluate(() => {
        const overflow = [...document.querySelectorAll<HTMLElement>(
          'html, .masthead, .work-shell, .thread, .sidebar, .review, .status, .line, .platform, .package, .feature, .sample, .actions, .devices, .guides, .extras, .bar, .composer-tools, .event, .kicker, footer',
        )].filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 2).map(el => el.className || el.tagName);
        for (const el of document.querySelectorAll<HTMLElement>('h1, h2, h3')) {
          if (el.clientHeight > 2.2 * parseFloat(getComputedStyle(el).lineHeight)) overflow.push(el.textContent!);
        }
        return overflow;
      });
      expect(issues, String(width)).toEqual([]);
    }
  });
}

test('关闭 JavaScript 时保留正文、源码和双语链接', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  await page.goto('/');
  await expect(page.locator('#intro')).toContainText('并肩写代码');
  await page.locator('.primary').click();
  await expect(page).toHaveURL(/#download$/);
  await expect(page.locator('#download a[href$="#run-from-source"]').last()).toBeVisible();
  await expect(page.locator('#support [data-dialog=donate]')).toHaveAttribute('href', '/support/wechat.png');
  await expect(page.locator('#support .actions a[target=_blank]')).toHaveCount(2);
  await page.locator('summary').click();
  await page.locator('.locale a[lang=en]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.close();
});

test('正式版下载含 Android 和更新日志，320/390px 下链接不溢出', async ({ page }) => {
  const tag = 'v0.1.0', revision = 'a'.repeat(40);
  const prefix = 'https://github.com/yaoshining/y3code/releases/download/' + tag + '/';
  const files = Object.fromEntries(['mac-arm64','mac-x64','windows-arm64','windows-x64','linux-arm64','linux-x64'].map(id => {
    const [os,arch] = id.split('-');
    return [id,{url:prefix + `Y3-Code-${os==='linux'?'':'0.1.0-'}${id==='linux-x64'?'x86_64':arch}.${{mac:'dmg',windows:'exe',linux:'AppImage'}[os as 'mac'|'windows'|'linux']}`}];
  }));
  const android = prefix + 'Y3-Code-0.1.0-android.apk';
  await page.route('**/version.json', route=>route.fulfill({json:{tag,revision,catalog:{checked:1,version:tag,revision,files,android}}}));
  // A future published release embedded in generated HTML must not affect this fixture.
  await page.route('/', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/data-catalog="[^"]+"/,
      'data-catalog="' + JSON.stringify({checked:0,files:{}}).replaceAll('"','&quot;') + '"');
    await route.fulfill({response,body});
  });
  await page.goto('/');
  await page.locator('#download').scrollIntoViewIfNeeded();
  const guides = page.locator('#download .guides');
  const mobile = page.locator('#download .mobile-platforms');
  await expect(mobile.locator('[data-android-download]')).toHaveAttribute('href',android);
  await expect(page.locator('#download [data-target=linux-x64]')).toHaveAttribute('href',prefix+'Y3-Code-x86_64.AppImage');
  await expect(page.locator('#download [data-target=linux-arm64]')).toHaveAttribute('href',prefix+'Y3-Code-arm64.AppImage');
  await expect(mobile.locator('a:visible')).toHaveCount(5);
  await expect(guides.locator('a:visible')).toHaveCount(3);
  await expect(guides.locator('.guide')).toHaveCount(1);
  await expect(guides.locator('[data-release-changelog]')).toHaveAttribute('href','/CHANGELOG.md');
  for(const width of [320,390]) {
    await page.setViewportSize({width,height:844});
    expect(await guides.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
    expect(await mobile.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
  }
});
