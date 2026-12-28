// Release consistency: version in app, service worker and changelog; offline list complete.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../src/version.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const sw = read('sw.ts');

test('version: semver, the same in src/version.ts, package.json, CHANGELOG.md and CITATION.cff; the service worker reads it', () => {
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
  assert.equal(JSON.parse(read('package.json')).version, VERSION, 'package.json');
  const date = read('CHANGELOG.md').match(new RegExp(`^## \\[${VERSION.replace(/\./g, '\\.')}\\] - (\\d{4}-\\d{2}-\\d{2})$`, 'm'))?.[1];
  assert.ok(date, 'CHANGELOG.md');
  const quote_ = read('CITATION.cff');
  assert.equal(quote_.match(/^version: (.*)$/m)?.[1], VERSION, 'CITATION.cff: version');
  assert.equal(quote_.match(/^date-released: (.*)$/m)?.[1], date, 'CITATION.cff: date-released as in CHANGELOG.md');
  assert.match(sw, /^import \{ VERSION \} from '\.\/src\/version\.ts';$/m);
});

// The offline list is written by the build (vite.config.ts); that it covers the built app completely is checked by
// tools/check-build.ts.
test('service worker: the offline list covers every kind of file in public/', () => {
  const pattern = read('vite.config.ts').match(/globPatterns: \['\*\*\/\*\.\{([^}]+)\}'\]/);
  assert.ok(pattern, 'globPatterns in vite.config.ts');
  const extensions = pattern[1].split(',');
  const walk: (dir: string) => string[] = (dir) => readdirSync(join(ROOT, dir)).flatMap((f) => {
    const p = join(dir, f);
    return statSync(join(ROOT, p)).isDirectory() ? walk(p) : [p];
  });
  for (const p of walk('public')) {
    if (/public[\\/](_headers|_redirects|licenses[\\/])/.test(p)) continue; // instructions to Cloudflare, licence texts
    assert.ok(extensions.includes(p.split('.').pop() ?? ''), `not offline: ${p}`);
  }
});

test('every page is built and served from its own cache entry on page requests', () => {
  const pages = JSON.parse((sw.match(/const PAGES = (\[[^\]]*\]);/) as RegExpMatchArray)[1].replace(/'/g, '"'));
  const built = read('vite.config.ts');
  for (const p of readdirSync(ROOT).filter((f) => f.endsWith('.html'))) {
    assert.ok(pages.includes(p), `missing in PAGES (sw.js): ${p}`);
    assert.ok(built.includes(`'${p}'`), `missing in vite.config.ts: ${p}`);
  }
});

test('notes as PDF: tool, link in the notes, produced on deploy and release', () => {
  assert.match(read('packages/shared/tools/notes-pdf.ts'), /outline: true/);
  assert.match(read('tools/notes-pdf.ts'), /from 'crystallography-shared\/tools\/notes-pdf\.ts'/);
  assert.match(read('notes.html'), /<a class="linkcopy" href="notes\.pdf"/);
  assert.match(read('notes.de.html'), /<a class="linkcopy" href="notes\.de\.pdf"/);
  assert.match(read('.github/workflows/deploy.yml'), /npm run build[\s\S]*npm run pdf/);
  const rel = read('.github/workflows/release.yml');
  assert.match(rel, /npm run build[\s\S]*node tools\/notes-pdf\.ts "Plane-groups-notes-\$\{GITHUB_REF_NAME\}\.pdf"/);
  assert.match(rel, /files: Plane-groups-notes-\$\{\{ github\.ref_name \}\}\*\.pdf/);
  // The service worker delivers files such as notes.pdf from the network, not the start page
  assert.match(sw, /const file = /);
});

test('a release tag publishes to the production environment on Cloudflare', () => {
  const dep = read('.github/workflows/deploy.yml');
  assert.match(dep, /tags:\n\s+- 'v\*\.\*\.\*'/);
  assert.match(dep, /environment:\n\s+name: production/);
  assert.match(dep, /wrangler" deploy --env production\n/);
});
