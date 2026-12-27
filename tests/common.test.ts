// Gemeinsame Dateien der App-Familie (crystallography-common): Kopie unverändert, eingebunden, Name des Speichers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { pruefeKopf } from 'kristallographie-gemeinsam/tools/kopf-pruefen.ts';
import { SPEICHER } from '../src/quiz-kapitel.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('jede Seite bindet genau ihr Stylesheet ein; das beginnt mit Schriften, base.css, dem Seitentyp und familie.css', () => {
  // die Hilfeseite sieht aus wie das Skript und lädt hilfe.css danach
  for (const [seite, ...typen] of [['index', 'app'], ['skript', 'skript'], ['quiz', 'quiz'], ['hilfe', 'skript', 'hilfe']]) {
    const html = read(`${seite}.html`);
    const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
    assert.deepEqual(links, [`css/${seite}.css`], seite);
    assert.ok(!html.includes('<style>'), `${seite}: eigene Stile gehören nach css/ (ein <style> in der Seite stünde im Build vor den gemeinsamen)`);
    const importe = [...read(`css/${seite}.css`).matchAll(/^@import '([^']+)';$/gm)].map((m) => m[1]);
    const soll = ['fonts/fonts', 'css/base', ...typen.map((t) => `css/${t}`)].map((d) => `kristallographie-gemeinsam/${d}.css`);
    assert.deepEqual(importe, [...soll, './familie.css'], seite);
  }
});

test('Quiz: Speicher im Browser heisst wie festgelegt (Umbenennen verwirft den Lernstand, Leitfaden Abschn. 7)', () => {
  assert.equal(SPEICHER, 'ebenen-quiz');
});

test('Experimente: Speicher im Browser heisst wie festgelegt und beginnt mit dem Präfix der App', () => {
  const main = read('src/main.ts');
  assert.match(main, /ablaufKarte\(\$\('experimente'\), [^{]*\{[^}]*speicher: 'ebenen-experimente'/);
  assert.match(main, /alleEinstellungenZuruecksetzen\('ebenen'\)/);
});

test('keine Kopien gemeinsamer Module mehr in js/', () => {
  for (const f of ['format.ts', 'help.ts', 'quiz-core.ts']) assert.throws(() => read(`src/${f}`), `src/${f}`);
});

test('Hilfeseite: Modi, abgebildete Bedienelemente und Bilder passen zur App (pruefeHilfe)', async () => {
  const { pruefeHilfe } = await import('kristallographie-gemeinsam/js/hilfe-seite.ts');
  const { HILFE } = await import('../src/hilfe-daten.ts');
  const { SECTIONS } = await import('../src/hilfetexte.ts');
  const dateien = readdirSync(new URL('../public/hilfe/de/', import.meta.url));
  // die englischen Bilder heissen gleich
  assert.deepEqual(readdirSync(new URL('../public/hilfe/', import.meta.url)).filter((f) => f.endsWith('.png')).sort(), [...dateien].sort());
  // jede ⓘ-Erklärung verweist auf die Hilfeseite (Leitfaden 5.3), und die Ziele (`hilfe` in SECTIONS) stehen dort
  assert.deepEqual(SECTIONS.filter((s) => !s.hilfe).map((s) => s.heading), []);
  const verweise = SECTIONS.flatMap((s) => (s.hilfe ? [s.hilfe] : []));
  assert.deepEqual(pruefeHilfe(HILFE, { html: read('index.html'), dateien, verweise }), []);
  // „?“ führt zur Hilfeseite (Leitfaden Abschn. 5.3)
  assert.match(read('index.html'), /<a class="helpbtn" id="help-open" href="hilfe\.html"/);
});

test('Tooltips: jedes Bedienelement mit id hat einen, kurz (pruefeTooltips, Leitfaden Abschn. 5.3)', async () => {
  const { pruefeTooltips } = await import('kristallographie-gemeinsam/js/help.ts');
  const { TIPS } = await import('../src/hilfetexte.ts');
  // Ausnahmen: selbsterklärende Links, Schliessen „×“, das Export-Menü (Leitfaden Abschn. 5.3)
  const ohne = ['help-open', 'intro-close', 'export-a', 'export-b', 'erkl-schliessen'];
  assert.deepEqual(pruefeTooltips(read('index.html'), TIPS, { ohne }), []);
});

test('Kopf jeder Seite: Titel, Beschreibung, kanonische Adresse, Open Graph, JSON-LD (Leitfaden Abschn. 9, Auffindbarkeit)', () => {
  const live = 'https://manganite.github.io/plane-groups/';
  const zweisprachig = ['en', 'de'];
  for (const [seite, adresse, sprachen] of [
    ['index.html', live, zweisprachig], ['skript.html', `${live}skript.html`, ['en']], ['skript.de.html', `${live}skript.de.html`, ['de']],
    ['quiz.html', `${live}quiz.html`, zweisprachig], ['hilfe.html', `${live}hilfe.html`, zweisprachig],
  ] as [string, string, string[]][]) {
    assert.deepEqual(pruefeKopf(read(seite), { adresse, sprachen }), [], seite);
  }
});
