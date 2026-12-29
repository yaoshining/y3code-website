import { readFile, writeFile } from 'node:fs/promises';
import { z } from 'astro/zod';
import { getCatalog } from './downloads';

// Local build cache only. A timeout on a subsequent build shouldn't erase
// valid links. Never put arbitrary cached URLs into the generated HTML.
const cache = '.astro/desktop-catalog.json';
const savedCatalog = z.object({
  checked: z.number(),
  version: z.string().regex(/^[\w.-]+$/).optional(),
  revision: z.string().regex(/^[a-f0-9]{40}$/).optional(),
  android: z.string().regex(/^https:\/\/github\.com\/yaoshining\/y3code\/releases\/download\/v[\d.]+\/Y3-Code-[\d.]+-android\.apk$/).optional(),
  files: z.record(z.string(), z.union([
    z.object({
      url: z.string().regex(/^https:\/\/github\.com\/yaoshining\/y3code\/actions\/runs\/\d+\/artifacts\/\d+$/),
      expires: z.number(),
    }),
    z.object({
      url: z.string().regex(/^https:\/\/github\.com\/yaoshining\/y3code\/releases\/download\/[\w.-]+\/Y3-Code-[\w.-]+$/),
    }),
  ])),
});

async function loadSnapshot() {
  const official = await readFile('public/version.json', 'utf8').then(raw => savedCatalog.parse(JSON.parse(raw).catalog)).catch(() => undefined);
  if (official) return official;
  const previous = await readFile(cache, 'utf8')
    .then(raw => savedCatalog.parse(JSON.parse(raw)))
    .catch(() => undefined);
  const result = await getCatalog(previous);
  await writeFile(cache, JSON.stringify(result)).catch(() => {
    console.warn('Desktop catalog cache not writable; continuing without persistence.');
  });
  return result;
}

// Share one request across both static routes, never import this module on the client.
export const snapshot = loadSnapshot();
