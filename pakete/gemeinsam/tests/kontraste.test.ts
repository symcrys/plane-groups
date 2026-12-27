// Kontraste der Farben aus css/base.css nach WCAG 2.2, hell und dunkel (Leitfaden Abschn. 5.4, #65). Geprüft werden die
// Paare, die die gemeinsamen Stile verwenden; die gerenderten Seiten misst tools/kontraste.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contrast, above, THRESHOLD } from '../tools/kontraste.ts';

const css = readFileSync(new URL('../css/base.css', import.meta.url), 'utf8');
const colors = (block: string) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
const LIGHT = colors(css.slice(css.indexOf(':root, .theme-light'), css.indexOf('@media (prefers-color-scheme: dark)')));
const DARK = colors(css.slice(css.indexOf(':root[data-theme="dark"]')));
export type RGBA = [number, number, number, number];
const rgb = (h: string): RGBA => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 1];
/** color-mix(in srgb, a p, b) wie in den Stilen. */
const mix = (a: string, p: number, b: string) => { const [r, g, bl] = rgb(a); return above([r, g, bl, p], rgb(b)); };

/** Ein Paar: Name, Vordergrund, Hintergrund (Variable oder Mischung), Schwelle. */
export type Pair = { name: string, fg: string, bg: string | ((f: Record<string, string>) => RGBA), expected_: number };
const pair = (name: string, fg: string, bg: Pair['bg'], expected_: number): Pair => ({ name, fg, bg, expected_ });
const all = (art: string, inFront: string[], behind: string[], expected_: number) => inFront.flatMap((fg) => behind.map((bg) => pair(`${art} ${fg} auf ${bg}`, fg, bg, expected_)));

/** Die Paare, die die gemeinsamen Stile verwenden. */
const PAIRS: Pair[] = [
  ...all('Text', ['ink', 'muted', 'accent', 'accent2'], ['bg', 'surface', 'paper'], THRESHOLD.text),
  // Farben der Blickrichtungen und Formen als Text (Kenndaten, Blickrichtungen und Beschriftungen in stereography)
  ...all('Text', ['dir1', 'dir2', 'dir3', 'ax2', 'ax6'], ['bg', 'surface', 'paper'], THRESHOLD.text),
  ...all('Text', ['fc0', 'fc1', 'fc2', 'fc3', 'fc4', 'fc5', 'fc6', 'fc7'], ['surface', 'paper'], THRESHOLD.text),
  // gewählte Tabs, Gruppen, Segmente, Tooltip: paper auf ink; gewähltes Werkzeug: paper auf accent
  pair('Text paper auf ink', 'paper', 'ink', THRESHOLD.text),
  pair('Text paper auf accent', 'paper', 'accent', THRESHOLD.text),
  // Hilfeseite: Nummern der Bereiche (hilfe.css .hilfe-marken)
  pair('Text paper auf accent2', 'paper', 'accent2', THRESHOLD.text),
  // Quiz: Buchstabe der richtigen bzw. falschen Antwort
  pair('Text paper auf ax2', 'paper', 'ax2', THRESHOLD.text),
  pair('Text paper auf ax6', 'paper', 'ax6', THRESHOLD.text),
  // Warnkasten (app.css): Überschrift in accent2 auf 8 % accent2 über surface
  pair('Text accent2 im Warnkasten', 'accent2', (f) => mix(f.accent2, 0.08, f.surface), THRESHOLD.text),
  // getönte Kästen: Trenner Vertiefung (skript.css .teil, 13 % ax3, der dunkelste), Grundlagen (6 % fc3),
  // Hilfekasten (app.css .helpbox, 6 % accent über paper), Antworten im Quiz (9 % ax2, 8 % ax6 über paper);
  // jeweils muted und accent (Links) als Text
  ...[['Trenner', (f: Record<string, string>) => mix(f.ax3, 0.13, f.surface)],
    ['Grundlagen', (f: Record<string, string>) => mix(f.fc3, 0.06, f.surface)],
    ['Hilfekasten', (f: Record<string, string>) => mix(f.accent, 0.06, f.paper)],
    ['richtige Antwort', (f: Record<string, string>) => mix(f.ax2, 0.09, f.paper)],
    ['falsche Antwort', (f: Record<string, string>) => mix(f.ax6, 0.08, f.paper)]]
    .flatMap(([name, bg]) => ['muted', 'accent'].map((fg) => pair(`Text ${fg} im Kasten ${name}`, fg, (bg as Pair['bg']), THRESHOLD.text))),
  // Fokusrahmen (accent) auf allen Flächen
  ...all('Fokus', ['accent'], ['bg', 'surface', 'paper'], THRESHOLD.graphic),
  // Farben der Symmetrie, der Formen und der Konstruktion als Grafik auf der Tafel und auf der Karte (Legende).
  // Nicht geprüft, weil nur stützend (Leitfaden 5.4): --net (Hilfsnetz), --line (Rahmen, Hilfslinien), --crystal und
  // --crystal2 (Tönung von Flächen mit eigenem Umriss).
  ...all('Grafik', ['ax2', 'ax3', 'ax4', 'ax6', 'dir1', 'dir2', 'dir3', 'mirror', 'edge', 'upper', 'normal', 'ray', 'accent', 'accent2',
    'fc0', 'fc1', 'fc2', 'fc3', 'fc4', 'fc5', 'fc6', 'fc7'], ['surface', 'paper'], THRESHOLD.graphic),
  // Grenze von Eingabefeldern (select) gegen die Karte und das Feld selbst (WCAG 1.4.11, Entscheidung Thomas, 8.11.2026)
  ...all('Feld', ['field'], ['bg', 'surface', 'paper'], THRESHOLD.graphic),
  // Fortschrittsbalken (quiz.css): Füllung auf der Spur in --line
  pair('Balken ax2 auf line', 'ax2', 'line', THRESHOLD.graphic),
  pair('Balken accent auf line', 'accent', 'line', THRESHOLD.graphic),
];

for (const [schema, f] of ([['hell', LIGHT], ['dunkel', DARK]] as const)) {
  test(`Kontraste der Farben, ${schema}`, () => {
    const error: string[] = [];
    for (const { name, fg, bg, expected_ } of PAIRS) {
      assert.ok(f[fg], `${schema}: --${fg} fehlt`);
      const reason = typeof bg === 'function' ? bg(f) : rgb(f[bg]);
      const k = contrast(rgb(f[fg]), reason);
      if (k < expected_) error.push(`${name}: ${k.toFixed(2)} : 1 (Soll ${expected_})`);
    }
    assert.deepEqual(error, []);
  });
}

test('kontrast: Werte nach WCAG', () => {
  assert.equal(contrast([0, 0, 0, 1], [255, 255, 255, 1]), 21);
  assert.equal(contrast([255, 255, 255, 1], [255, 255, 255, 1]), 1);
  // #767676 auf Weiss: die bekannte Grenze 4,54 : 1
  assert.equal(contrast(rgb('#767676'), rgb('#ffffff')).toFixed(2), '4.54');
});
