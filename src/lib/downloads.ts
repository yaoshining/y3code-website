// Installer names come from y3code/scripts/build-desktop-artifact.ts and the two
// Y3 Actions workflows. Never promote upstream T3 binaries or CLI archives.
export const platforms = [
  { name: 'macOS', icon: 'apple', ext: 'dmg', builds: [
    { id: 'mac-arm64', label: 'Apple Silicon' }, { id: 'mac-x64', label: 'Intel' },
  ] },
  { name: 'Windows', icon: 'windows', ext: 'exe', builds: [
    { id: 'windows-x64', label: 'x64' }, { id: 'windows-arm64', label: 'ARM64' },
  ] },
  { name: 'Linux', icon: 'linux', ext: 'AppImage', builds: [
    { id: 'linux-x64', label: 'x64' }, { id: 'linux-arm64', label: 'ARM64' },
  ] },
] as const;

export type Target = typeof platforms[number]['builds'][number]['id'];
type Installer = { url: string; expires?: number };
type Files = Partial<Record<Target, Installer>>;
export interface Catalog { checked: number; version?: string; revision?: string; files: Files; android?: string }

const repo = 'yaoshining/y3code';
const github = 'https://github.com/' + repo;
const api = 'https://api.github.com/repos/' + repo;
const targets = platforms.flatMap(os => os.builds.map(b => b.id));
const stableTag = /^v(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})$/;

// Electron Builder's AppImage target uses Linux's native x86_64 name and
// an unversioned filename. The release tag in the URL binds the version.
function installerName(tag: string, id: Target, ext: typeof platforms[number]['ext']) {
  const arch = id === 'linux-x64' ? 'x86_64' : id.split('-')[1];
  return `Y3-Code-${ext === 'AppImage' ? '' : tag.slice(1) + '-'}${arch}.${ext}`;
}

interface Release {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  assets: { name: string; state: string; size: number }[];
}
interface Run { id: number; event: string; conclusion: string; head_repository: { full_name: string } | null }
interface Artifact { id: number; name: string; expired: boolean; expires_at: string; size_in_bytes: number }

export function stableRelease(releases: Release[]): Catalog | undefined {
  for (const release of releases) {
    if (release.draft || release.prerelease || !stableTag.test(release.tag_name)) continue;
    const files: Files = {};
    for (const { builds, ext } of platforms) {
      for (const { id } of builds) {
        const name = installerName(release.tag_name, id, ext);
        const asset = release.assets.find(a => a.state === 'uploaded' && a.size > 0 && a.name === name);
        if (asset) files[id] = { url: github + '/releases/download/' + release.tag_name + '/' + asset.name };
      }
    }
    if (Object.keys(files).length) return { version: release.tag_name, files, checked: Date.now() };
  }
}

export function available(files: Files, now = Date.now()) {
  const valid: Files = {};
  for (const id of targets) {
    const file = files[id];
    if (file && (file.expires === undefined || file.expires > now)) valid[id] = file;
  }
  return valid;
}

type Reader = <T>(path: string) => Promise<T>;
async function development(read: Reader, workflow: string, ids: Target[]) {
  const { workflow_runs } = await read<{ workflow_runs: Run[] }>(
    '/actions/workflows/' + workflow + '.yml/runs?status=success&per_page=10',
  );
  const runs = workflow_runs.filter(run => run.head_repository?.full_name === repo && run.conclusion === 'success'
    && ['workflow_dispatch', 'pull_request', 'push'].includes(run.event) && Number.isSafeInteger(run.id));
  const files: Files = {};
  // Manual builds can target a single CPU. Fill gaps from recent successful runs.
  for (const run of runs.slice(0, 4)) {
    const { artifacts } = await read<{ artifacts: Artifact[] }>('/actions/runs/' + run.id + '/artifacts?per_page=50');
    for (const id of ids) {
      if (files[id]) continue;
      const item = artifacts.find(a => a.name.toLowerCase() === 'y3-code-' + id &&
        Number.isSafeInteger(a.id) && !a.expired && a.size_in_bytes > 0 && Date.parse(a.expires_at) > Date.now());
      if (item) files[id] = {
        url: github + '/actions/runs/' + run.id + '/artifacts/' + item.id,
        expires: Date.parse(item.expires_at),
      };
    }
    if (ids.every(id => files[id])) break;
  }
  return files;
}

// Same resolver at build time and on demand. A network failure must not take
// down the static site or discard a known-good, unexpired snapshot.
export async function getCatalog(previous?: Catalog, fetcher = fetch): Promise<Catalog> {
  const signal = AbortSignal.timeout(8500);
  const read: Reader = async path => {
    const response = await fetcher(api + path, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error('GitHub: ' + response.status);
    return response.json();
  };
  try {
    const stable = stableRelease(await read<Release[]>('/releases?per_page=10'));
    if (stable) return stable;
  } catch {
    // Keep the last stable release on network failure, not if it was withdrawn.
    if (previous?.version) return { ...previous, checked: Date.now() };
  }
  const workflows = [
    { name: 'y3-extra-desktop-artifacts', ids: targets.filter(t => t !== 'windows-x64') },
    { name: 'y3-windows-x64-artifact', ids: ['windows-x64'] as Target[] },
  ];
  const files: Files = {};
  await Promise.all(workflows.map(async ({ name, ids }) => {
    try {
      Object.assign(files, await development(read, name, ids));
    } catch {
      if (previous && !previous.version) {
        for (const id of ids) if (previous.files[id]) files[id] = previous.files[id];
      }
    }
  }));
  return { checked: Date.now(), files: available(files) };
}

export function detectOS(ua: string, touchPoints: number) {
  if (/Android|iPhone|iPad|Mobile|CrOS/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1)) return 'other';
  if (/Windows NT/i.test(ua)) return 'windows';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'apple';
  if (/Linux/i.test(ua)) return 'linux';
  return 'other';
}

// Do not replace a known release with an older cached manifest, or a different revision of the same tag.
export function acceptOfficialCatalog(current: Catalog, manifest: any): Catalog {
  const tag = manifest?.tag;
  const next = manifest?.catalog;
  if (typeof tag !== 'string' || !stableTag.test(tag) || next?.version !== tag || !/^[a-f0-9]{40}$/.test(next.revision) || next.revision !== manifest.revision) return current;
  if (current.version && /^v?(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})$/.test(current.version)) {
    const a = tag.slice(1).split('.').map(Number), b = current.version.replace(/^v/, '').split('.').map(Number);
    const difference = a.findIndex((n,i)=>n!==b[i]);
    if (difference >= 0 && a[difference]! < b[difference]!) return current;
    if (tag === current.version && current.revision && current.revision !== next.revision) return current;
  }
  const prefix = `https://github.com/yaoshining/y3code/releases/download/${tag}/`;
  if (!platforms.every(({ext,builds})=>builds.every(({id})=>next.files?.[id]?.url === prefix + installerName(tag, id, ext)))) return current;
  if (next.android && next.android !== `${prefix}Y3-Code-${tag.slice(1)}-android.apk`) return current;
  return next;
}


// Only the synchronized, complete official release catalog can expose an APK.
// Preview artifacts, mismatched versions, and incomplete metadata remain pending.
export function officialAndroidDownload(catalog: Catalog): string | undefined {
  const empty: Catalog = { checked: 0, files: {} };
  if (!catalog.android || acceptOfficialCatalog(empty, {
    tag: catalog.version, revision: catalog.revision, catalog,
  }) !== catalog) return undefined;
  return catalog.android;
}
