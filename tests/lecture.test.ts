// App, Skript und Quiz sollen auch ohne die Vorlesung verständlich sein: keine Verweise auf
// Vorlesung, Übungen oder Folien. Erlaubt ist nur der Hinweis auf die Herkunft des Projekts
// („… Vorlesung Kristallographie an der ETH Zürich …“). „Folien“ ohne Nummer (z. B. „Bild für
// Folien kopieren“) ist kein Verweis.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const files = [
  'index.html', 'notes.html', 'notes.de.html', 'quiz.html', 'help.html', 'README.md',
  ...readdirSync(new URL('src/', root)).filter((f) => f.endsWith('.ts')).map((f) => `src/${f}`),
  ...readdirSync(new URL('packages/shared/js/', root)).filter((f) => f.endsWith('.ts')).map((f) => `packages/shared/js/${f}`),
];
const DERIVATION = /Vorlesung Kristallographie an der ETH Zürich/g;
// dieselbe Angabe auf Englisch
const DERIVATION_EN = /(?:crystallography lecture|lecture course on crystallography) at ETH Zurich/g;
// Wortgrenzen Unicode-fähig: \b sieht „Ü“ nicht als Wortzeichen, \bÜbungen\b fände „siehe Übungen“ nicht.
const REFERENCE = /Vorlesung|(?<![\p{L}\p{N}_])Übungen(?![\p{L}\p{N}_])|(?<![\p{L}\p{N}_])Folien? \d/u;

test('das Suchmuster erkennt Verweise, auch mit Umlaut am Wortanfang', () => {
  for (const s of ['siehe Vorlesung', 'Übungen', 'siehe Übungen, Blatt 3', '(Übungen)', 'Folie 12', 'Folien 3–5']) assert.match(s, REFERENCE, s);
  for (const s of ['Übungsblatt', 'Bild für Folien kopieren', 'Kopierfolie 2']) assert.doesNotMatch(s, REFERENCE, s);
});

test('keine Verweise auf Vorlesung, Übungen oder Folien', () => {
  const hits: string[] = [];
  for (const f of files) {
    readFileSync(new URL(f, root), 'utf8').replace(DERIVATION, '').replace(DERIVATION_EN, '').split('\n').forEach((line_, i) => {
      const m = line_.match(REFERENCE);
      if (m) hits.push(`${f}:${i + 1}: „${m[0]}“`);
    });
  }
  assert.deepEqual(hits, []);
});

test('die Herkunft aus der Vorlesung ist in App, Skript und README genannt', () => {
  for (const f of ['index.html', 'notes.de.html', 'README.md']) {
    assert.match(readFileSync(new URL(f, root), 'utf8'), new RegExp(DERIVATION.source), f);
  }
  for (const f of ['index.html', 'notes.html']) {
    assert.match(readFileSync(new URL(f, root), 'utf8'), new RegExp(DERIVATION_EN.source), f);
  }
});

test('keine Verweise auf Vorlesung oder Folien im englischen Skript', () => {
  const text = readFileSync(new URL('notes.html', root), 'utf8').replace(DERIVATION_EN, '');
  assert.doesNotMatch(text, /\blectures?\b|\bslides? \d/i);
});
