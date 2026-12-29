import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const base = 'https://github.com/yaoshining/y3code/releases/';
export function validate(release, manifest, tag) {
  if (!/^v\d+\.\d+\.\d+$/.test(tag) || release.draft || release.prerelease || release.tag_name !== tag || !release.published_at) throw Error('Not a published stable Y3 release');
  if (manifest.schemaVersion !== 1 || manifest.tag !== tag || manifest.version !== tag.slice(1) || manifest.releaseUrl !== base+'tag/'+tag || !/^[a-f0-9]{40}$/.test(manifest.revision) || !Number.isFinite(Date.parse(manifest.publishedAt))) throw Error('Invalid manifest');
  const targets = new Set(['mac-arm64','mac-x64','windows-arm64','windows-x64','linux-arm64','linux-x64']);
  const files = {};
  for (const asset of manifest.assets) {
    if (!/^[\w.-]+$/.test(asset.name) || asset.url !== base+'download/'+tag+'/'+asset.name || !/^[a-f0-9]{64}$/.test(asset.sha256) || !release.assets.some(a=>a.name===asset.name && a.state==='uploaded' && a.size>0)) throw Error('Invalid asset');
    if (asset.target) {
      if (!targets.delete(asset.target)) throw Error('Invalid or duplicate target');
      files[asset.target] = {url:asset.url};
    }
  }
  if (targets.size || !release.assets.some(a=>a.name==='SHA256SUMS' && a.size>0 && a.state==='uploaded')) throw Error('Incomplete release');
  return {...manifest, notesMarkdown:release.body || '', catalog:{checked:Date.parse(manifest.publishedAt),version:tag,files}};
}
export async function receive(tag, fetcher=fetch) {
  const read = async url => {const r=await fetcher(url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(`HTTP ${r.status}`);return r.json();};
  const release=await read('https://api.github.com/repos/yaoshining/y3code/releases/tags/'+encodeURIComponent(tag));
  const manifest=await read(base+'download/'+encodeURIComponent(tag)+'/version.json');
  return validate(release,manifest,tag);
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const data=await receive(process.argv[2]);
  await writeFile('public/version.json',JSON.stringify(data,null,2)+'\n');
  await writeFile('public/CHANGELOG.md',`# Y3 Code ${data.version}\n\n${data.releaseUrl}\n\n${data.notesMarkdown}\n`);
}
