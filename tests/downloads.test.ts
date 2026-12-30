import assert from 'node:assert/strict';
import { test } from 'node:test';
import { available, detectOS, getCatalog, stableRelease } from '../src/lib/downloads.ts';

test('不把触屏 iPad、ChromeOS、Android 识别为桌面系统', () => {
  assert.equal(detectOS('Macintosh; Intel Mac OS X', 5), 'other');
  assert.equal(detectOS('Linux; Android 14', 0), 'other');
  assert.equal(detectOS('CrOS Linux', 0), 'other');
  assert.equal(detectOS('Macintosh; Intel Mac OS X', 0), 'apple');
  assert.equal(detectOS('Linux x86_64', 0), 'linux');
  assert.equal(detectOS('Windows NT 10.0', 10), 'windows');
});

test('过期的开发包不可用；稳定版本不受有效期限制', () => {
  const stable = { url: 'release' };
  const files = { 'linux-x64': { url: 'build', expires: 100 }, 'linux-arm64': stable };
  assert.deepEqual(available(files, 99), files);
  assert.deepEqual(available(files, 100), { 'linux-arm64': stable });
});

test('只接受 Y3 正式版桌面安装包，不混入上游、CLI、预发布和草稿', () => {
  const assets = ['T3-Code-1.0.0-x64.exe', 'y3-linux-x64.tar.gz', 'Y3-Code-Nightly-x64.AppImage',
    'Y3-Code-1.1.0-arm64.dmg', 'Y3-Code-x86_64.AppImage', 'Y3-Code-1.1.0-arm64.exe', 'Y3-Code-arm64.AppImage',
    'Y3-Code-1.1.1-x64.exe', 'Y3-Code-x64.AppImage', 'Y3-Code-1.1.0-x64.AppImage']
    .map(name => ({ name, size: 10, state: 'uploaded' }));
  const stable = { tag_name: 'v1.1.0', prerelease: false, draft: false, assets };
  const result = stableRelease([
    { ...stable, prerelease: true, tag_name: 'nightly' },
    { ...stable, draft: true, tag_name: 'draft' },
    { ...stable, tag_name: 'v1.2', assets: assets.slice(0,3) }, stable,
  ]);
  assert.equal(result?.version, 'v1.1.0');
  assert.deepEqual(Object.keys(result.files).sort(), ['linux-arm64', 'linux-x64', 'mac-arm64', 'windows-arm64']);
  assert.equal(result.files['mac-arm64']?.url, 'https://github.com/yaoshining/y3code/releases/download/v1.1.0/Y3-Code-1.1.0-arm64.dmg');
  assert.equal(result.files['linux-x64']?.url, 'https://github.com/yaoshining/y3code/releases/download/v1.1.0/Y3-Code-x86_64.AppImage');
  assert.equal(result.files['linux-arm64']?.url, 'https://github.com/yaoshining/y3code/releases/download/v1.1.0/Y3-Code-arm64.AppImage');
  assert.equal(stableRelease([{...stable, tag_name:'v1.1', assets}]), undefined);
  assert.equal(stableRelease([{...stable, assets: assets.filter(a => a.name === 'Y3-Code-x64.AppImage' || a.name === 'Y3-Code-1.1.0-x64.AppImage' || a.name === 'Y3-Code-1.1.1-x64.exe')}]), undefined);
});

test('仅从同仓库的成功工作流解析，跳过过期产物并回溯单架构构建', async () => {
  const run = { event: 'pull_request', head_repository: { full_name: 'yaoshining/y3code' }, conclusion: 'success' };
  const artifact = { size_in_bytes: 10, expires_at: new Date(Date.now() + 86_400_000).toISOString(), expired: false };
  const json = Response.json.bind(Response);
  const visited: string[] = [];
  const result = await getCatalog(undefined, async req => {
    const url = String(req);
    visited.push(url);
    if (url.includes('/releases?')) return json([]);
    if (url.includes('y3-windows-x64-artifact.yml')) return json({ workflow_runs: [{ ...run, id: 1 }] });
    if (url.includes('y3-extra-desktop-artifacts.yml')) return json({ workflow_runs: [
      { ...run, id: 5, head_repository: { full_name: 'someone/else' } },
      { ...run, id: 4, conclusion: 'failure' }, { ...run, id: 3 }, { ...run, id: 2 },
    ] });
    if (url.includes('/1/artifacts')) return json({ artifacts: [{ ...artifact, id: 101, name: 'Y3-Code-Windows-x64' }] });
    if (url.includes('/3/artifacts')) return json({ artifacts: [
      { ...artifact, id: 102, name: 'Y3-Code-mac-arm64', expired: true },
      { ...artifact, id: 103, name: 'Y3-Code-linux-x64' },
    ] });
    return json({ artifacts: [{ ...artifact, id: 104, name: 'Y3-Code-mac-arm64' }] });
  });
  assert.equal(visited.some(path => /runs\/[45]\//.test(path)), false);
  assert.match(result.files['windows-x64']!.url, /runs\/1\/artifacts\/101$/);
  assert.match(result.files['mac-arm64']!.url, /runs\/2\/artifacts\/104$/);
  assert.match(result.files['linux-x64']!.url, /runs\/3\/artifacts\/103$/);
  assert.equal(Object.keys(result.files).length, 3);
});

test('已撤回的正式版不再沿用；接口不可用时保留快照', async () => {
  const stable = { checked: 0, version: 'v1.0.0', files: { 'mac-arm64': { url: 'release' } } };
  const failure = async () => new Response(null, { status: 403 });
  assert.deepEqual((await getCatalog(stable, failure)).files, stable.files);
  const withdrawn = await getCatalog(stable, async req =>
    String(req).includes('/releases?') ? Response.json([]) : failure());
  assert.equal(withdrawn.version, undefined);
  assert.deepEqual(withdrawn.files, {});
});

test('GitHub 请求失败时只保留仍有效的离线快照', async () => {
  const files = { 'mac-x64': { url: 'old', expires: 10 }, 'mac-arm64': { url: 'new', expires: Date.now() + 60_000 } };
  const failure = async () => new Response(null, { status: 403 });
  const result = await getCatalog({ checked: 0, files }, failure);
  assert.deepEqual(result.files, { 'mac-arm64': files['mac-arm64'] });
  assert.deepEqual((await getCatalog(undefined, failure)).files, {});
});

test('official catalog rejects stale and changed-revision manifests', async () => {
  const { acceptOfficialCatalog, platforms } = await import('../src/lib/downloads.ts');
  const mk = (tag: string, revision: string) => ({ tag, revision, catalog: {checked: 1, version: tag, revision, files: Object.fromEntries(platforms.flatMap(({ext,builds})=>builds.map(({id})=>[id,{url:`https://github.com/yaoshining/y3code/releases/download/${tag}/Y3-Code-${ext==='AppImage'?'':tag.slice(1)+'-'}${id==='linux-x64'?'x86_64':id.split('-')[1]}.${ext}`}])))} });
  const current = mk('v0.2.0','a'.repeat(40)).catalog;
  assert.equal(acceptOfficialCatalog(current,mk('v0.1.0','b'.repeat(40))),current);
  assert.equal(acceptOfficialCatalog(current,mk('v0.2.0','b'.repeat(40))),current);
  assert.equal(acceptOfficialCatalog(current,mk('v0.3.0','c'.repeat(40))).version,'v0.3.0');
});


test('only a complete official release exposes the matching Android APK', async () => {
  const { officialAndroidDownload, platforms } = await import('../src/lib/downloads.ts');
  const version = 'v0.1.0', revision = 'a'.repeat(40), prefix = 'https://github.com/yaoshining/y3code/releases/download/v0.1.0/Y3-Code-0.1.0';
  const android = prefix + '-android.apk';
  const files = Object.fromEntries(platforms.flatMap(({ext,builds})=>builds.map(({id})=>[id,{url:(ext==='AppImage'?prefix.replace(/-0\.1\.0$/, ''):prefix)+'-'+(id==='linux-x64'?'x86_64':id.split('-')[1])+'.'+ext}])));
  const complete = {checked:1, version, revision, files, android};
  assert.equal(officialAndroidDownload(complete), android);
  for (const invalid of [
    { ...complete, revision: undefined },
    { ...complete, android: undefined },
    { ...complete, android: 'https://example.org/Y3-Code-0.1.0-android.apk' },
    { ...complete, android: android.replace('0.1.0-android.apk','0.2.0-android.apk') },
    { ...complete, files: {} },
    { ...complete, version: 'nightly' },
  ]) assert.equal(officialAndroidDownload(invalid), undefined);
});


test('official catalog binds both canonical Linux AppImages to the exact stable release tag', async () => {
  const { acceptOfficialCatalog } = await import('../src/lib/downloads.ts');
  const tag = 'v0.1.0', revision = 'a'.repeat(40);
  const prefix = 'https://github.com/yaoshining/y3code/releases/download/' + tag + '/';
  const manifest = {tag, revision, catalog: {checked: 1, version: tag, revision, files: {
    'linux-x64': {url: prefix+'Y3-Code-x86_64.AppImage'},
    'linux-arm64': {url: prefix+'Y3-Code-arm64.AppImage'},
    'mac-x64': {url: prefix+'Y3-Code-0.1.0-x64.dmg'},
    'mac-arm64': {url: prefix+'Y3-Code-0.1.0-arm64.dmg'},
    'windows-x64': {url: prefix+'Y3-Code-0.1.0-x64.exe'},
    'windows-arm64': {url: prefix+'Y3-Code-0.1.0-arm64.exe'},
  }}};
  const empty = {checked: 0, files: {}};
  assert.equal(acceptOfficialCatalog(empty,manifest), manifest.catalog);
  for (const url of [
    prefix+'Y3-Code-x64.AppImage',
    prefix+'Y3-Code-0.1.0-x86_64.AppImage',
    prefix+'Y3-Code-arm64.AppImage',
    prefix.replace(tag,'v0.0.9')+'Y3-Code-x86_64.AppImage',
    'https://example.org/Y3-Code-x86_64.AppImage',
  ]) {
    const files = {...manifest.catalog.files, 'linux-x64': {url}};
    assert.equal(acceptOfficialCatalog(empty,{...manifest,catalog:{...manifest.catalog,files}}),empty);
  }
});
