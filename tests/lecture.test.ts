// App, notes and quiz should be understandable also without the lecture: no references to lecture, exercises or slides.
// Allowed is only the note on the origin of the project (“… crystallography lecture at ETH Zurich …”). “Slides” without
// a number (e.g. “copy image for slides”) is no reference.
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
// the same statement in English
const DERIVATION_EN = /(?:crystallography lecture|lecture course on crystallography) at ETH Zurich/g;
// Word boundaries Unicode-capable: \b does not see “Ü” as a word character, \bÜbungen\b would not find “siehe Übungen”.
const REFERENCE = /Vorlesung|(?<![\p{L}\p{N}_])Übungen(?![\p{L}\p{N}_])|(?<![\p{L}\p{N}_])Folien? \d/u;

test('the search pattern recognises references, also with an umlaut at the start of the word', () => {
  for (const s of ['siehe Vorlesung', 'Übungen', 'siehe Übungen, Blatt 3', '(Übungen)', 'Folie 12', 'Folien 3–5']) assert.match(s, REFERENCE, s);
  for (const s of ['Übungsblatt', 'Bild für Folien kopieren', 'Kopierfolie 2']) assert.doesNotMatch(s, REFERENCE, s);
});

test('no references to lecture, exercises or slides', () => {
  const hits: string[] = [];
  for (const f of files) {
    readFileSync(new URL(f, root), 'utf8').replace(DERIVATION, '').replace(DERIVATION_EN, '').split('\n').forEach((line_, i) => {
      const m = line_.match(REFERENCE);
      if (m) hits.push(`${f}:${i + 1}: „${m[0]}“`);
    });
  }
  assert.deepEqual(hits, []);
});

test('the origin in the lecture is named in app, notes and README', () => {
  for (const f of ['index.html', 'notes.de.html']) {
    assert.match(readFileSync(new URL(f, root), 'utf8'), new RegExp(DERIVATION.source), f);
  }
  for (const f of ['index.html', 'notes.html', 'README.md']) {
    assert.match(readFileSync(new URL(f, root), 'utf8'), new RegExp(DERIVATION_EN.source), f);
  }
});

test('no references to lecture or slides in the English notes and README', () => {
  for (const f of ['notes.html', 'README.md']) {
    const text = readFileSync(new URL(f, root), 'utf8').replace(DERIVATION_EN, '');
    assert.doesNotMatch(text, /\blectures?\b|\bslides? \d/i, f);
  }
});
