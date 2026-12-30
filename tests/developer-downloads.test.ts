import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mateTvDeveloperDownload, iosDeveloperDownload } from '../src/lib/developer-downloads.ts';
import { readFile } from 'node:fs/promises';
const catalog = JSON.parse(await readFile(new URL('../public/developer-downloads.json', import.meta.url), 'utf8'));
test('independent developer HAP catalog is exact and self-signing only', () => {
  assert.deepEqual(mateTvDeveloperDownload(catalog), catalog.matetv);
  for (const invalid of [
    {kind:'stable'}, {signing:'signed'}, {deviceInstallationVerified: true},
    {sourceRevision:'b'.repeat(40)}, {nativeVersion:'0.1.0'},
    {sha256:'fake'}, {url:'https://example.org/tv.hap'},
    {instructions:'https://example.org/signing.md'}, {checksums:'https://example.org/sha'},
  ]) assert.equal(mateTvDeveloperDownload({...catalog,matetv:{...catalog.matetv,...invalid}}), undefined);
  assert.equal(mateTvDeveloperDownload(null), undefined);
  assert.equal(mateTvDeveloperDownload({schemaVersion:1}), undefined);
});

test('independent iOS IPA catalog requires a real exact self-signing artifact', () => {
  assert.deepEqual(iosDeveloperDownload(catalog), catalog.ios);
  for (const invalid of [
    {kind:'developer-hap'}, {signing:'signed'}, {deviceInstallationVerified: true},
    {sourceRevision:'b'.repeat(40)}, {nativeVersion:'1.0.0'}, {sha256:'fake'},
    {url:'https://example.org/ios.ipa'}, {instructions:'https://example.org/signing.md'},
    {checksums:'https://example.org/sha'},
  ]) assert.equal(iosDeveloperDownload({...catalog,ios:{...catalog.ios,...invalid}}), undefined);
  assert.equal(iosDeveloperDownload(null), undefined);
  assert.equal(iosDeveloperDownload({schemaVersion:1}), undefined);
});
