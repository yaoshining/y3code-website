import { available, acceptOfficialCatalog, getCatalog, detectOS, platforms, type Catalog, type Target } from '../lib/downloads';
import { links, base } from '../lib/site';

const section = document.querySelector<HTMLElement>('#download')!;
const packages = document.querySelectorAll<HTMLAnchorElement>('a[data-target]');
const os = detectOS(navigator.userAgent, navigator.maxTouchPoints);
let catalog: Catalog = JSON.parse(section.dataset.catalog!);
const notices = JSON.parse(section.dataset.notices!);
const targetCount = platforms.reduce((count, platform) => count + platform.builds.length, 0);
let pending = false;
let lastAttempt = 0;

document.querySelectorAll<HTMLElement>('[data-os]').forEach(el => { el.hidden = el.dataset.os !== os; });
document.querySelectorAll<HTMLElement>('[data-platform]').forEach(el => {
  el.classList.toggle('current', el.dataset.platform === os);
});

// Only highlight a CPU when the browser explicitly reports it. In particular,
// "Intel Mac OS X" in a User-Agent does not imply an Intel Mac.
type Hints = { userAgentData?: { getHighEntropyValues?: (keys: string[]) => Promise<{architecture?: string; bitness?: string}> } };
async function suggestArchitecture() {
  if (os === 'other') return;
  const hints = await (navigator as Navigator & Hints).userAgentData?.getHighEntropyValues?.(['architecture', 'bitness']);
  if (hints?.bitness !== '64') return;
  const arch = hints.architecture === 'arm' ? 'arm64' : hints.architecture === 'x86' ? 'x64' : null;
  if (!arch) return;
  const id = (os === 'apple' ? 'mac' : os) + '-' + arch;
  packages.forEach(link => link.classList.toggle('recommended', link.dataset.target === id));
}

function render() {
  const files = available(catalog.files);
  const count = Object.keys(files).length;
  const label = catalog.version ? notices.stable + ' · ' + catalog.version : notices.development;
  const message = count ? label + (count < targetCount ? ' ' + notices.partial : '') : notices.unavailable;
  document.querySelectorAll('[data-notice]').forEach(p => {
    if (p.textContent?.trim() !== message) p.textContent = message;
  });
  document.querySelectorAll<HTMLAnchorElement>('[data-android-download]').forEach(link => {
    const url = catalog.android;
    const valid = !!url && /^https:\/\/github\.com\/yaoshining\/y3code\/releases\/download\/v[\d.]+\/Y3-Code-[\d.]+-android\.apk$/.test(url);
    link.hidden = !valid;
    if (valid) link.href = url;
  });
  document.querySelectorAll<HTMLAnchorElement>('[data-release-changelog]').forEach(link => {link.hidden = !catalog.revision;});
  for (const link of packages) {
    const file = files[link.dataset.target as Target];
    link.dataset.available = file ? 'yes' : 'no';
    link.href = file?.url ?? links.source;
  }
}

async function refresh() {
  render();
  if (pending) return;
  // A build server may be rate-limited even if the visitor can reach GitHub.
  if (Date.now() - lastAttempt < 60_000) return;
  lastAttempt = Date.now();
  pending = true;
  try {
    const response = await fetch(base + 'version.json', { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(8500) });
    if (response.ok) {
      const manifest = await response.json();
      if (manifest) catalog = acceptOfficialCatalog(catalog, manifest);
      else if (!catalog.revision) catalog = await getCatalog(catalog);
    } else if (!catalog.revision) catalog = await getCatalog(catalog);
    render();
  } catch {
    // Keep the official catalog; before the first release, retain the development resolver.
    if (!catalog.revision) catalog = await getCatalog(catalog).catch(() => catalog);
    render();
  } finally {
    pending = false;
  }
}

render();
void suggestArchitecture().catch(() => { /* The picker always offers both choices. */ });
new IntersectionObserver(([entry]) => {
  if (entry?.isIntersecting) void refresh();
}).observe(section);
// Older versions of Safari have showModal() but not the dialog toggle event.
document.querySelector('[data-dialog="picker"]')?.addEventListener('click', () => void refresh());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') render();
});
packages.forEach(link => link.addEventListener('click', render));
