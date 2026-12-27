// Colours: light and dark define the same variables; both dark blocks (system and data-theme) are the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const css = readFileSync(new URL('../css/base.css', import.meta.url), 'utf8');
const vars = (block: string) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const blockAfter = (marker: string) => {
  const i = css.indexOf(marker);
  assert.ok(i >= 0, marker);
  const j = css.indexOf('{', i + marker.length - 1);
  return css.slice(j + 1, css.indexOf('}', j));
};

const light = vars(blockAfter(':root, .theme-light {'));
const darkSystem = vars(blockAfter(':root:not([data-theme="light"]) {'));
const darkToggle = vars(blockAfter(':root[data-theme="dark"] {'));
const COLORS = Object.keys(light).filter((k) => !k.startsWith('font-'));

test('every colour of the light mode has a dark counterpart, the same in both dark blocks', () => {
  for (const k of COLORS) assert.ok(k in darkSystem, `--${k} is missing in the dark block (system)`);
  assert.deepEqual(darkSystem, darkToggle);
  for (const k of Object.keys(darkSystem)) assert.ok(k in light, `--${k} only dark`);
});

test('colours of the symmetry are present (same meaning in all apps)', () => {
  for (const k of ['ax2', 'ax3', 'ax4', 'ax6', 'dir1', 'dir2', 'dir3', ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `fc${i}`)]) assert.ok(k in light, k);
});

test('stylesheets use only defined variables', () => {
  const files = readdirSync(new URL('../css/', import.meta.url)).map((f) => [f, readFileSync(new URL(`../css/${f}`, import.meta.url), 'utf8')]);
  // Colours from base.css and variables that a stylesheet sets itself (e.g. --target in app.css, #135)
  const owned = files.flatMap(([, text]) => [...text.matchAll(/(?:^|[{;\s])--([\w-]+)\s*:/g)].map((m) => m[1]));
  const defined = new Set([...Object.keys(light), ...owned, 'ovt', 'dc', 'zc']);
  for (const [f, text] of files) {
    for (const m of text.matchAll(/var\(--([\w-]+)/g)) {
      // --ovt, --dc, --zc are set by the pages or elements themselves (with a fallback value)
      assert.ok(defined.has(m[1]) || /var\(--[\w-]+,/.test(m[0] + text.slice(m.index + m[0].length, m.index + m[0].length + 1)), `${f}: --${m[1]}`);
    }
  }
});

test('fonts: every file named in fonts.css is present', () => {
  const fonts = readFileSync(new URL('../fonts/fonts.css', import.meta.url), 'utf8');
  const there = new Set(readdirSync(new URL('../fonts/', import.meta.url)));
  const urls = [...fonts.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)].map((m) => m[1]);
  assert.ok(urls.length > 0);
  for (const u of urls) assert.ok(there.has(u.replace(/^\.\//, '')), u);
});
