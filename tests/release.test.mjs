// Release-Konsistenz: Version in App, Service Worker und Changelog; Offline-Liste vollständig.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../js/version.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
/** @param {string} p */
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const sw = read('sw.js');

test('Version: semver, gleich in js/version.js, package.json und CHANGELOG.md; der Service Worker liest sie', () => {
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
  assert.equal(JSON.parse(read('package.json')).version, VERSION, 'package.json');
  assert.match(read('CHANGELOG.md'), new RegExp(`^## \\[${VERSION.replace(/\./g, '\\.')}\\] - \\d{4}-\\d{2}-\\d{2}$`, 'm'), 'CHANGELOG.md');
  assert.match(sw, /^import \{ VERSION \} from '\.\/js\/version\.js';$/m);
});

// Die Offline-Liste schreibt der Build (vite.config.ts); dass sie die gebaute App ganz abdeckt, prüft tools/bau-pruefen.mjs.
test('Service Worker: Die Offline-Liste erfasst jede Art von Datei in public/', () => {
  const muster = read('vite.config.ts').match(/globPatterns: \['\*\*\/\*\.\{([^}]+)\}'\]/);
  assert.ok(muster, 'globPatterns in vite.config.ts');
  const endungen = muster[1].split(',');
  /** @type {(dir: string) => string[]} */
  const walk = (dir) => readdirSync(join(ROOT, dir)).flatMap((f) => {
    const p = join(dir, f);
    return statSync(join(ROOT, p)).isDirectory() ? walk(p) : [p];
  });
  for (const p of walk('public')) {
    if (/public[\\/](_headers|_redirects|lizenzen[\\/])/.test(p)) continue; // Anweisungen an Cloudflare, Lizenztexte
    assert.ok(endungen.includes(p.split('.').pop() ?? ''), `nicht offline: ${p}`);
  }
});

test('Jede Seite wird gebaut und bei Seitenaufrufen aus ihrem eigenen Cache-Eintrag geliefert', () => {
  const pages = JSON.parse(/** @type {RegExpMatchArray} */ (sw.match(/const PAGES = (\[[^\]]*\]);/))[1].replace(/'/g, '"'));
  const gebaut = read('vite.config.ts');
  for (const p of readdirSync(ROOT).filter((f) => f.endsWith('.html'))) {
    assert.ok(pages.includes(p), `fehlt in PAGES (sw.js): ${p}`);
    assert.ok(gebaut.includes(`'${p}'`), `fehlt in vite.config.ts: ${p}`);
  }
});

test('Skript als PDF: Werkzeug, Link im Skript, Erzeugen bei Deploy und Release', () => {
  assert.match(read('pakete/gemeinsam/tools/skript-pdf.mjs'), /outline: true/);
  assert.match(read('tools/skript-pdf.mjs'), /from 'kristallographie-gemeinsam\/tools\/skript-pdf\.mjs'/);
  assert.match(read('skript.html'), /<a class="linkcopy" href="skript\.pdf"/);
  assert.match(read('.github/workflows/deploy.yml'), /npm run build[\s\S]*npm run pdf/);
  const rel = read('.github/workflows/release.yml');
  assert.match(rel, /npm run build[\s\S]*node tools\/skript-pdf\.mjs "Ebenengruppen-Skript-\$\{GITHUB_REF_NAME\}\.pdf"/);
  assert.match(rel, /files: Ebenengruppen-Skript-\$\{\{ github\.ref_name \}\}\.pdf/);
  // Der Service Worker liefert Dateien wie skript.pdf aus dem Netz, nicht die Startseite
  assert.match(sw, /const datei = /);
});
