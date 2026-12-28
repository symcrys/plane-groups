// Contrasts of the colours from css/base.css according to WCAG 2.2, light and dark (shared guide §5.4, #65). The pairs
// that the shared styles use are checked; the rendered pages are measured by tools/contrast.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrast, above, pagesOf, DIST, THRESHOLD } from '../tools/contrast.ts';

const css = readFileSync(new URL('../css/base.css', import.meta.url), 'utf8');
const colors = (block: string) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
const LIGHT = colors(css.slice(css.indexOf(':root, .theme-light'), css.indexOf('@media screen and (prefers-color-scheme: dark)')));
const DARK = colors(css.slice(css.indexOf(':root[data-theme="dark"]')));
export type RGBA = [number, number, number, number];
const rgb = (h: string): RGBA => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 1];
/** color-mix(in srgb, a p, b) as in the styles. */
const mix = (a: string, p: number, b: string) => { const [r, g, bl] = rgb(a); return above([r, g, bl, p], rgb(b)); };

/** One pair: name, foreground, background (variable or mixture), threshold. */
export type Pair = { name: string, fg: string, bg: string | ((f: Record<string, string>) => RGBA), expected_: number };
const pair = (name: string, fg: string, bg: Pair['bg'], expected_: number): Pair => ({ name, fg, bg, expected_ });
const all = (kind: string, inFront: string[], behind: string[], expected_: number) => inFront.flatMap((fg) => behind.map((bg) => pair(`${kind} ${fg} auf ${bg}`, fg, bg, expected_)));

/** The pairs that the shared styles use. */
const PAIRS: Pair[] = [
  ...all('Text', ['ink', 'muted', 'accent', 'accent2'], ['bg', 'surface', 'paper'], THRESHOLD.text),
  // Colours of the viewing directions and forms as text (data panel, viewing directions and labels in stereography)
  ...all('Text', ['dir1', 'dir2', 'dir3', 'ax2', 'ax6'], ['bg', 'surface', 'paper'], THRESHOLD.text),
  ...all('Text', ['fc0', 'fc1', 'fc2', 'fc3', 'fc4', 'fc5', 'fc6', 'fc7'], ['surface', 'paper'], THRESHOLD.text),
  // selected tabs, groups, segments, tooltip: paper on ink; selected tool: paper on accent
  pair('Text paper auf ink', 'paper', 'ink', THRESHOLD.text),
  pair('Text paper auf accent', 'paper', 'accent', THRESHOLD.text),
  // help page: numbers of the areas (help.css .help-marks)
  pair('Text paper auf accent2', 'paper', 'accent2', THRESHOLD.text),
  // quiz: letter of the correct or wrong answer
  pair('Text paper auf ax2', 'paper', 'ax2', THRESHOLD.text),
  pair('Text paper auf ax6', 'paper', 'ax6', THRESHOLD.text),
  // warning box (app.css): heading in accent2 on 8 % accent2 over surface
  pair('Text accent2 im Warnkasten', 'accent2', (f) => mix(f.accent2, 0.08, f.surface), THRESHOLD.text),
  // tinted boxes: advanced divider (notes.css .part, 13 % ax3, the darkest), foundations (6 % fc3), help box (app.css
  // .helpbox, 6 % accent over paper), answers in the quiz (9 % ax2, 8 % ax6 over paper); each with muted and accent
  // (links) as text
  ...[['Trenner', (f: Record<string, string>) => mix(f.ax3, 0.13, f.surface)],
    ['Grundlagen', (f: Record<string, string>) => mix(f.fc3, 0.06, f.surface)],
    ['Hilfekasten', (f: Record<string, string>) => mix(f.accent, 0.06, f.paper)],
    ['richtige Antwort', (f: Record<string, string>) => mix(f.ax2, 0.09, f.paper)],
    ['falsche Antwort', (f: Record<string, string>) => mix(f.ax6, 0.08, f.paper)]]
    .flatMap(([name, bg]) => ['muted', 'accent'].map((fg) => pair(`Text ${fg} im Kasten ${name}`, fg, (bg as Pair['bg']), THRESHOLD.text))),
  // focus frame (accent) on all surfaces
  ...all('Fokus', ['accent'], ['bg', 'surface', 'paper'], THRESHOLD.graphic),
  // Colours of symmetry, of the forms and of the construction as graphics on the panel and on the card (legend). Not
  // checked because they only support (shared guide §5.4): --net (auxiliary net), --line (frames, auxiliary lines),
  // --crystal and --crystal2 (tint of faces with an outline of their own).
  ...all('Grafik', ['ax2', 'ax3', 'ax4', 'ax6', 'dir1', 'dir2', 'dir3', 'mirror', 'edge', 'upper', 'normal', 'ray', 'accent', 'accent2',
    'fc0', 'fc1', 'fc2', 'fc3', 'fc4', 'fc5', 'fc6', 'fc7'], ['surface', 'paper'], THRESHOLD.graphic),
  // border of input fields (select) against the card and the field itself (WCAG 1.4.11, decision of Thomas, 8.11.2026)
  ...all('Feld', ['field'], ['bg', 'surface', 'paper'], THRESHOLD.graphic),
  // progress bar (quiz.css): filling on the track in --line
  pair('Balken ax2 auf line', 'ax2', 'line', THRESHOLD.graphic),
  pair('Balken accent auf line', 'accent', 'line', THRESHOLD.graphic),
];

for (const [schema, f] of ([['light', LIGHT], ['dark', DARK]] as const)) {
  test(`contrasts of the colours, ${schema}`, () => {
    const error: string[] = [];
    for (const { name, fg, bg, expected_ } of PAIRS) {
      assert.ok(f[fg], `${schema}: --${fg} is missing`);
      const reason = typeof bg === 'function' ? bg(f) : rgb(f[bg]);
      const k = contrast(rgb(f[fg]), reason);
      if (k < expected_) error.push(`${name}: ${k.toFixed(2)} : 1 (required ${expected_})`);
    }
    assert.deepEqual(error, []);
  });
}

test('contrast: values according to WCAG', () => {
  assert.equal(contrast([0, 0, 0, 1], [255, 255, 255, 1]), 21);
  assert.equal(contrast([255, 255, 255, 1], [255, 255, 255, 1]), 1);
  // #767676 on white: the known limit 4.54 : 1
  assert.equal(contrast(rgb('#767676'), rgb('#ffffff')).toFixed(2), '4.54');
});

test('contrast tool: without arguments every HTML page of the built app is measured', () => {
  assert.equal(DIST, fileURLToPath(new URL('../../../dist', import.meta.url)));
  const dir = mkdtempSync(join(tmpdir(), 'contrast-'));
  try {
    for (const f of ['quiz.html', 'index.html', 'sw.js']) writeFileSync(join(dir, f), '');
    assert.deepEqual(pagesOf(dir), ['index.html', 'quiz.html']);
    assert.deepEqual(pagesOf(join(dir, 'missing')), []);
  } finally { rmSync(dir, { recursive: true }); }
});
