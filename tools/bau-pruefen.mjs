// Prüft die gebaute App: Die Offline-Liste im Service Worker deckt jede Datei in dist/ ab und nennt keine, die fehlt
// (sonst schlägt cache.addAll() fehl und die neue Fassung installiert sich nicht).
//
//   node tools/bau-pruefen.mjs   (nach npm run build)

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const sw = readFileSync(join(DIST, 'sw.js'), 'utf8');
const liste = [...sw.matchAll(/["']?url["']?:\s*["'`]([^"'`]+)["'`]/g)].map((m) => m[1]);

/** @type {(dir: string) => string[]} */
const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [relative(DIST, p).split('\\').join('/')];
});
// nicht offline: der Service Worker selbst, Anweisungen an Cloudflare, Lizenztexte, das PDF (kommt aus dem Netz)
const ohne = /^(sw\.js|_headers|_redirects|skript\.pdf|lizenzen\/.*)$/;
const fehlt = walk(DIST).filter((p) => !ohne.test(p) && !liste.includes(p));
const zuviel = liste.filter((p) => !existsSync(join(DIST, p)));

for (const p of fehlt) console.error(`fehlt in der Offline-Liste: ${p}`);
for (const p of zuviel) console.error(`steht in der Offline-Liste, fehlt aber: ${p}`);
if (!liste.length) console.error('keine Offline-Liste in dist/sw.js gefunden');
if (fehlt.length || zuviel.length || !liste.length) process.exit(1);
console.log(`Offline-Liste vollständig: ${liste.length} Dateien`);
