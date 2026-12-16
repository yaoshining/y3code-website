import { test, expect, type Page } from '@playwright/test';

const codey = '/docs/providers/codey/';

async function search(page: Page, query: string) {
  const dialog = page.locator('#search');
  const field = dialog.getByRole('combobox');
  await expect(field).toBeFocused();
  await field.fill(query);
  await expect(dialog.locator('#matches')).toHaveAttribute('aria-busy', 'false');
  return dialog.getByRole('option');
}

test('从官网进入文档，同一篇文章切换语言，保留安装指南和官网入口', async ({ page }) => {
  await page.route('https://api.github.com/**', route => route.abort());
  await page.goto('/');
  await expect(page.locator('#compare h3 a').first()).toHaveAttribute('href', codey);
  await page.locator('nav.wide a[href="/docs/"]').click();
  await expect(page.locator('h1')).toHaveText('Y3 Code 文档');
  await page.locator('.featured a[href="' + codey + '"]').click();
  await expect(page.locator('h1')).toHaveText('配置 Codey');
  await page.locator('.locale summary').click();
  await page.locator('.locale a[lang=en]').click();
  await expect(page).toHaveURL('/en' + codey);
  await expect(page.locator('h1')).toHaveText('Set up Codey');
  expect(await page.evaluate(() => localStorage.getItem('y3.locale'))).toBe('en');
  await page.locator('.doc-rail a[href="/en/install/#run-from-source"]').click();
  await expect(page.locator('h2:target')).toHaveText('Run from source');
  await page.locator('article a[href$="providers/acp/"]').click();
  await expect(page).toHaveURL('/en/docs/providers/acp/');
  await page.locator('.docs-header .brand').click();
  await expect(page).toHaveURL('/en/');
});

test('两种语言的首页分类、文章顺序、章节和搜索索引一一对应', async ({ page, request }) => {
  const { languages } = await (await request.get('/pagefind/pagefind-entry.json')).json();
  const paths: string[][] = [];
  for (const [base, lang] of [['/', 'zh-CN'], ['/en/', 'en']] as const) {
    await page.goto(base + 'docs/');
    await expect(page.locator('.topics details')).toHaveCount(6);
    const links = await page.locator('.topics a').evaluateAll(rows => rows.map(a => (a as HTMLAnchorElement).pathname));
    expect(new Set(links).size).toBe(links.length);
    expect(links.length).toBeGreaterThanOrEqual(19);
    expect(languages[lang.toLowerCase()].page_count).toBe(links.length + 1);
    paths.push(links.map(link => link.slice(base.length)));
    const issues = await page.evaluate(async ({ links, lang, base }) => {
      const failures: string[] = [];
      await Promise.all(links.map(async (link, i) => {
        const res = await fetch(link);
        const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
        const href = (sel: string) => doc.querySelector(sel)?.getAttribute('href');
        const anchors = [...doc.querySelectorAll('.reading-grid > .outline a[href^="#"]')];
        const headings = [...doc.querySelectorAll('main h2')];
        if (!res.ok || doc.documentElement.lang !== lang || !doc.querySelector('main[data-pagefind-body] h1') ||
          href('.doc-rail [aria-current=page]') !== link ||
          href('footer [rel=prev]') !== links[i - 1] || href('footer [rel=next]') !== links[i + 1] ||
          href('.locale a:not([aria-current])') !== (lang === 'en' ? '/' : '/en/') + link.slice(base.length) ||
          !headings.length || headings.length !== anchors.length ||
          headings.some((h, j) => anchors[j]?.getAttribute('href') !== '#' + h.id)) failures.push(link);
      }));
      return failures;
    }, { links, lang, base });
    expect(issues).toEqual([]);
  }
  expect(paths[0]).toEqual(paths[1]);
});

test('阅读时目录跟随滚动，侧栏和前后篇可导航', async ({ page }) => {
  await page.goto(codey);
  const outline = page.locator('.reading-grid > .outline');
  await outline.getByText('启用 Codey').click();
  await expect(outline.locator('[aria-current=location]')).toHaveText('启用 Codey');
  await expect(page.locator('h2:target')).toBeInViewport();
  const headingTop = await page.locator('h2:target').evaluate(h => h.getBoundingClientRect().top);
  expect(headingTop).toBeGreaterThanOrEqual(76);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(outline.locator('[aria-current=location]')).toHaveText('常见问题');
  await page.locator('footer [rel=next]').click();
  await expect(page).toHaveURL('/docs/providers/claude/');
  await page.locator('footer [rel=prev]').click();
  await expect(page).toHaveURL(codey);
  await page.locator('.doc-rail summary').filter({ hasText: '工作台' }).click();
  await page.locator('.doc-rail a[href$="workspace/git/"]').click();
  await expect(page.locator('h1')).toHaveText('Git 与工作树');
});

test('复制两条 Codey 命令和 Markdown 代码块，不执行命令', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: async (value: string) => { document.documentElement.dataset.copied = value; },
    } });
  });
  await page.goto(codey);
  const command = 'codey auth login <provider>';
  for (const [i, value] of [command, command + ' --api-key'].entries()) {
    const button = page.locator('.copy-command').nth(i);
    await button.click();
    await expect(page.locator('html')).toHaveAttribute('data-copied', value);
    await expect(button.getByRole('status')).toHaveText('已复制');
  }
  await page.goto('/en/docs/connect/gateway/');
  await page.getByRole('button', { name: 'Copy command 2' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-copied', /^docker compose exec.*binding-code --route /);
});

test('浏览器拒绝剪贴板权限时选中命令，便于手动复制', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')),
    } });
  });
  await page.goto(codey);
  const button = page.getByRole('button', { name: '复制命令 2' });
  await button.click();
  await expect(button.getByRole('status')).toHaveText('已选中命令，请手动复制。');
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('codey auth login <provider> --api-key');
});

test('Pagefind 按需加载；键盘操作、清空和 Esc 恢复焦点', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', req => { if (req.url().includes('/pagefind/')) requests.push(req.url()); });
  await page.goto('/docs/');
  const trigger = page.locator('.search-trigger');
  await trigger.click();
  expect(requests).toHaveLength(0);
  const hits = await search(page, 'Codey');
  expect(requests.some(url => url.endsWith('/pagefind.js'))).toBe(true);
  await expect(hits.first()).toHaveAttribute('href', codey);
  await expect(hits.first().locator('strong mark')).toHaveText('Codey');
  await expect(hits.nth(1)).toContainText('<provider>');
  await page.keyboard.press('ArrowDown');
  await expect(hits.nth(1)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowUp');
  await expect(hits.first()).toHaveAttribute('aria-selected', 'true');
  await page.locator('#search .clear').click();
  await expect(page.locator('#search input')).toHaveValue('');
  await expect(page.locator('#search input')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Control+k');
  await search(page, 'Codey');
  await expect(hits.first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(hits.nth(1)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(page.locator('main h2:target')).toHaveText('登录 Codey');
  await expect(page.locator('main h2:target')).toBeInViewport();
});

test('中英文检索正文、安装命令和当前页章节，空结果不插入 HTML', async ({ page }) => {
  await page.goto('/en/docs/');
  await page.keyboard.press('Meta+k');
  const hits = await search(page, 'libx264');
  await expect(hits.first()).toHaveAttribute('href', '/en/docs/devices/mobile/#prepare-the-device-host');
  await search(page, 'dev:desktop');
  await expect(hits.locator('strong').first()).toHaveText('Run from source');
  await expect(hits.first()).toHaveAttribute('href', '/en/install/#run-from-source');
  await search(page, '<img src=x onerror=nonexistent12345>');
  await expect(page.locator('#search [role=status]')).toHaveText('No results found');
  await expect(page.locator('#matches img')).toHaveCount(0);
  await page.goto(codey);
  await page.keyboard.press('Control+k');
  const zh = await search(page, '选择模型');
  await zh.first().click();
  await expect(page.locator('#search')).not.toBeVisible();
  await expect(page.locator('h2:target')).toHaveText('选择模型');
  await expect(page.locator('h2:target')).toBeInViewport();
});

test('索引加载期间换词，旧查询不会覆盖新结果', async ({ page }) => {
  await page.goto('/docs/');
  await page.route('**/pagefind/pagefind.js', async route => {
    await page.getByRole('combobox').fill('MateTV');
    await route.continue();
  });
  await page.locator('.search-trigger').click();
  const hits = await search(page, 'Codey');
  await expect(hits.first()).toHaveAttribute('href', '/docs/connect/matetv/');
  await expect(page.locator('#matches [aria-selected=true]')).toHaveCount(1);
});

test('索引加载失败时可直接重新搜索', async ({ page }) => {
  await page.route('**/pagefind/pagefind.js*', route => route.abort(), { times: 1 });
  await page.goto('/docs/');
  await page.locator('.search-trigger').click();
  await search(page, 'Codey');
  await expect(page.locator('#search [role=status]')).toContainText('暂时无法搜索');
  const hits = await search(page, '工作树');
  await expect(hits.first()).toHaveAttribute('href', '/docs/workspace/git/');
});

test('搜索脚本加载失败仍可浏览分类并阅读', async ({ page }) => {
  await page.route('**/pagefind/pagefind.js', route => route.abort());
  await page.goto(codey);
  await page.locator('.search-trigger').click();
  await search(page, 'Codey');
  await expect(page.locator('#search [role=status]')).toContainText('暂时无法搜索');
  await page.locator('#search .all').click();
  await expect(page).toHaveURL('/docs/#browse');
  await expect(page.locator('#browse')).toBeInViewport();
});

test('手机端分类、文章目录、搜索、菜单和共用赞助弹窗', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/docs/');
  await expect(page.locator('.topics details[open]')).toHaveCount(1);
  await page.locator('[data-section=connect] summary').click();
  await page.locator('.topics a[href$="connect/gateway/"]').click();
  await page.locator('.outline.compact summary').click();
  await page.locator('.outline.compact').getByText('验证网关').click();
  await expect(page.locator('.outline.compact')).not.toHaveAttribute('open');
  await expect(page.locator('h2:target')).toHaveText('验证网关');
  await page.locator('.search-trigger').click();
  const hits = await search(page, '工作树');
  const dialog = page.locator('#search');
  await expect(dialog).toHaveCSS('height', '844px');
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await hits.first().click();
  await expect(page).toHaveURL('/docs/workspace/git/');
  const menu = page.locator('[data-dialog=doc-menu]');
  await menu.click();
  await expect(page.locator('#doc-menu [aria-current=page]')).toHaveText('Git 与工作树');
  await page.locator('#doc-menu [data-dialog=donate]').click();
  await expect(page.locator('#doc-menu')).toBeHidden();
  await expect(page.locator('#donate .code')).toBeVisible();
  await page.keyboard.press('Control+k');
  await expect(page.locator('#search')).toBeHidden();
  await expect(page.locator('#donate .save')).toHaveAttribute('href', '/support/wechat.png');
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await page.locator('.small [lang=en]').click();
  await expect(page).toHaveURL('/en/docs/workspace/git/');
  await menu.click();
  await page.locator('#doc-menu [data-dialog=donate]').click();
  await expect(page.locator('#donate .choices > :first-child')).toHaveAttribute('href', 'https://ko-fi.com/yaoshining');
});

for (const prefix of ['', '/en']) {
  test('文档跨尺寸布局与切换断点：' + (prefix || '中文'), async ({ page }) => {
    for (const route of ['/docs/', codey, '/docs/connect/gateway/']) {
      await page.goto(prefix + route);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 360, 375, 390, 760, 768, 960, 961, 1199, 1200, 1440, 1920]) {
        await page.setViewportSize({ width, height: 820 });
        const failures = await page.evaluate(() => {
          const doc = document.documentElement;
          const clipped = [...document.querySelectorAll('.docs-header .row, main .row, .guide-card, .quick, .topics, .command code')]
            .filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className);
          if (doc.scrollWidth > doc.clientWidth) clipped.push('html');
          return clipped;
        });
        expect(failures, route + ' @ ' + width).toEqual([]);
      }
    }
  });
}

test('无 JavaScript 时保留目录、原始命令、语言链接和安装入口', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL, viewport: { width: 390, height: 844 } });
  await page.goto('/docs/');
  await expect(page.locator('.topics details[open]')).toHaveCount(6);
  await expect(page.locator('.search-trigger')).toBeHidden();
  await expect(page.locator('.small [data-dialog=donate]')).toHaveAttribute('href', '/#support');
  await page.locator('.topics a[href="' + codey + '"]').click();
  await expect(page.locator('.command code').last()).toHaveText('codey auth login <provider> --api-key');
  await expect(page.locator('.copy-command')).toHaveCount(0);
  await expect(page.locator('.search-trigger')).toBeHidden();
  await expect(page.locator('.small [data-dialog=doc-menu]')).toHaveAttribute('href', '/docs/#browse');
  await page.locator('.outline.compact summary').click();
  await expect(page.locator('.outline.compact a')).toHaveCount(4);
  await page.locator('.small [lang=en]').click();
  await page.locator('.docs-header .identity a[href="/en/docs/"]').click();
  await page.locator('.quick a[href="/en/install/"]').click();
  await expect(page.locator('h1')).toHaveText('Install Y3 Code');
  await page.close();
});
