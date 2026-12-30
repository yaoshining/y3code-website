import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const stableTag = /^v(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})$/;
const base = 'https://github.com/yaoshining/y3code/releases/';
export function validate(release, manifest, tag) {
  if (!stableTag.test(tag) || release.draft || release.prerelease || release.tag_name !== tag || !release.published_at) throw Error('Not a published stable Y3 release');
  if (manifest.schemaVersion !== 1 || manifest.tag !== tag || manifest.version !== tag.slice(1) || manifest.releaseUrl !== base+'tag/'+tag || !/^[a-f0-9]{40}$/.test(manifest.revision) || !Number.isFinite(Date.parse(manifest.publishedAt))) throw Error('Invalid manifest');
  const targets = new Set(['mac-arm64','mac-x64','windows-arm64','windows-x64','linux-arm64','linux-x64']);
  const seen = new Set();
  const files = {};
  let android;
  for (const asset of manifest.assets) {
    if (!/^[\w.-]+$/.test(asset.name) || asset.url !== base+'download/'+tag+'/'+asset.name || !/^[a-f0-9]{64}$/.test(asset.sha256) || !release.assets.some(a=>a.name===asset.name && a.state==='uploaded' && a.size>0)) throw Error('Invalid asset');
    if (seen.has(asset.name)) throw Error('Duplicate asset name');
    seen.add(asset.name);
    if (asset.name === `Y3-Code-${manifest.version}-android.apk`) android = asset.url;
    if (asset.target) {
      if (!targets.delete(asset.target)) throw Error('Invalid or duplicate target');
      const [platform, arch] = asset.target.split('-');
      const ext = {mac:'dmg', windows:'exe', linux:'AppImage'}[platform];
      const installerArch = asset.target === 'linux-x64' ? 'x86_64' : arch;
      if (asset.name !== `Y3-Code-${platform==='linux'?'':manifest.version+'-'}${installerArch}.${ext}`) throw Error('Installer target mismatch');
      files[asset.target] = {url:asset.url};
    }
  }
  if (targets.size || !android || !release.assets.some(a=>a.name==='SHA256SUMS' && a.size>0 && a.state==='uploaded')) throw Error('Incomplete release');
  return {...manifest, publishedAt:release.published_at, notesMarkdown:release.body || '', catalog:{checked:Date.parse(release.published_at),version:tag,revision:manifest.revision,files,android}};
}
export function preventRollback(previous,data) {
  if (previous) {
    const a=data.version.split('.').map(Number), b=previous.version.split('.').map(Number);
    const difference=a.findIndex((n,i)=>n!==b[i]);
    if (difference >= 0 && a[difference] < b[difference]) throw Error('Refusing release rollback');
    if (data.version === previous.version && data.revision !== previous.revision) throw Error('Refusing changed release revision');
  }
}
// Keep prior entries unchanged, newest first; an exact replay must not duplicate history.
export function updateChangelog(history, previous, data) {
  if (previous?.tag === data.tag && history.trim()) return history;
  const entry = `# Y3 Code ${data.version}\n\n${data.releaseUrl}\n\n${data.notesMarkdown}\n`;
  return history.trim() ? entry + '\n---\n\n' + history : entry;
}
export async function receive(tag, fetcher=fetch) {
  const read = async url => {const r=await fetcher(url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(`HTTP ${r.status}`);return r.json();};
  const release=await read('https://api.github.com/repos/yaoshining/y3code/releases/tags/'+encodeURIComponent(tag));
  const manifest=await read(base+'download/'+encodeURIComponent(tag)+'/version.json');
  return validate(release,manifest,tag);
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const data=await receive(process.argv[2]);
  const previous = await readFile('public/version.json', 'utf8').then(JSON.parse).catch(error => { if(error.code === 'ENOENT') return undefined; throw error; });
  preventRollback(previous,data);
  const history = await readFile('public/CHANGELOG.md', 'utf8').catch(error => { if(error.code === 'ENOENT') return ''; throw error; });
  const changelog = updateChangelog(history, previous, data);
  await writeFile('public/version.json',JSON.stringify(data,null,2)+'\n');
  await writeFile('public/CHANGELOG.md',changelog);
}
