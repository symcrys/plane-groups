// Gemeinsame Dateien der App-Familie (crystallography-common): Kopie unverändert, eingebunden, Name des Speichers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { checkHead } from 'crystallography-shared/tools/check-header.ts';
import { STORAGE } from '../src/quiz-chapters.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('jede Seite bindet genau ihr Stylesheet ein; das beginnt mit Schriften, base.css, dem Seitentyp und family.css', () => {
  // die Hilfeseite sieht aus wie das Skript und lädt help.css danach
  for (const [page, ...types] of [['index', 'app'], ['notes', 'notes'], ['quiz', 'quiz'], ['help', 'notes', 'help']]) {
    const html = read(`${page}.html`);
    const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
    assert.deepEqual(links, [`css/${page}.css`], page);
    assert.ok(!html.includes('<style>'), `${page}: eigene Stile gehören nach css/ (ein <style> in der Seite stünde im Build vor den gemeinsamen)`);
    const imports = [...read(`css/${page}.css`).matchAll(/^@import '([^']+)';$/gm)].map((m) => m[1]);
    const expected_ = ['fonts/fonts', 'css/base', ...types.map((t) => `css/${t}`)].map((d) => `crystallography-shared/${d}.css`);
    assert.deepEqual(imports, [...expected_, './family.css'], page);
  }
});

test('Quiz: Speicher im Browser heisst wie festgelegt (Umbenennen verwirft den Lernstand, Leitfaden Abschn. 7)', () => {
  assert.equal(STORAGE, 'plane-groups-quiz');
});

test('Experimente: Speicher im Browser heisst wie festgelegt und beginnt mit dem Präfix der App', () => {
  const main = read('src/main.ts');
  assert.match(main, /walkthroughCard\(\$\('experiments'\), [^{]*\{[^}]*storage: 'plane-groups-experiments'/);
  assert.match(main, /resetAllSettings\('plane-groups'\)/);
});

test('keine Kopien gemeinsamer Module mehr in js/', () => {
  for (const f of ['format.ts', 'help.ts', 'quiz-core.ts']) assert.throws(() => read(`src/${f}`), `src/${f}`);
});

test('Hilfeseite: Modi, abgebildete Bedienelemente und Bilder passen zur App (pruefeHilfe)', async () => {
  const { checkHelp } = await import('crystallography-shared/js/help-page.ts');
  const { HELP } = await import('../src/help-data.ts');
  const { SECTIONS } = await import('../src/help-texts.ts');
  const files = readdirSync(new URL('../public/help/de/', import.meta.url));
  // die englischen Bilder heissen gleich
  assert.deepEqual(readdirSync(new URL('../public/help/', import.meta.url)).filter((f) => f.endsWith('.png')).sort(), [...files].sort());
  // jede ⓘ-Erklärung verweist auf die Hilfeseite (Leitfaden 5.3), und die Ziele (`hilfe` in SECTIONS) stehen dort
  assert.deepEqual(SECTIONS.filter((s) => !s.help).map((s) => s.heading), []);
  const links_ = SECTIONS.flatMap((s) => (s.help ? [s.help] : []));
  assert.deepEqual(checkHelp(HELP, { html: read('index.html'), files, links_ }), []);
  // „?“ führt zur Hilfeseite (Leitfaden Abschn. 5.3)
  assert.match(read('index.html'), /<a class="helpbtn" id="help-open" href="help\.html"/);
});

test('Tooltips: jedes Bedienelement mit id hat einen, kurz (pruefeTooltips, Leitfaden Abschn. 5.3)', async () => {
  const { checkTooltips } = await import('crystallography-shared/js/help.ts');
  const { TIPS } = await import('../src/help-texts.ts');
  // Ausnahmen: selbsterklärende Links, Schliessen „×“, das Export-Menü (Leitfaden Abschn. 5.3)
  const without = ['help-open', 'intro-close', 'export-a', 'export-b', 'explain-close'];
  assert.deepEqual(checkTooltips(read('index.html'), TIPS, { without: without }), []);
});

test('Kopf jeder Seite: Titel, Beschreibung, kanonische Adresse, Open Graph, JSON-LD (Leitfaden Abschn. 9, Auffindbarkeit)', () => {
  const live = 'https://manganite.github.io/plane-groups/';
  const bilingual = ['en', 'de'];
  for (const [page, urlState, languages] of [
    ['index.html', live, bilingual], ['notes.html', `${live}notes.html`, ['en']], ['notes.de.html', `${live}notes.de.html`, ['de']],
    ['quiz.html', `${live}quiz.html`, bilingual], ['help.html', `${live}help.html`, bilingual],
  ] as [string, string, string[]][]) {
    assert.deepEqual(checkHead(read(page), { urlState, languages }), [], page);
  }
});
