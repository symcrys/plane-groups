// Prüft die gebaute App: Die Offline-Liste im Service Worker deckt jede Datei in dist/ ab und nennt keine, die fehlt
// (sonst schlägt cache.addAll() fehl und die neue Fassung installiert sich nicht).
//
//   node tools/check-build.ts   (nach npm run build)

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const sw = readFileSync(join(DIST, 'sw.js'), 'utf8');
const list = [...sw.matchAll(/["']?url["']?:\s*["'`]([^"'`]+)["'`]/g)].map((m) => m[1]);

const walk: (dir: string) => string[] = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [relative(DIST, p).split('\\').join('/')];
});
// nicht offline: der Service Worker selbst, Anweisungen an Cloudflare, Lizenztexte, das PDF (kommt aus dem Netz)
const without = /^(sw\.js|_headers|_redirects|skript(\.de)?\.pdf|licenses\/.*)$/;
const isMissing = walk(DIST).filter((p) => !without.test(p) && !list.includes(p));
const excess = list.filter((p) => !existsSync(join(DIST, p)));

for (const p of isMissing) console.error(`fehlt in der Offline-Liste: ${p}`);
for (const p of excess) console.error(`steht in der Offline-Liste, fehlt aber: ${p}`);
if (!list.length) console.error('keine Offline-Liste in dist/sw.js gefunden');
if (isMissing.length || excess.length || !list.length) process.exit(1);
console.log(`Offline-Liste vollständig: ${list.length} Dateien`);
