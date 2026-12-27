// The English notes (skript.html): learning goals and section references. The other tests check the German texts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

(globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = 'en';
const { BANK } = await import('../src/quiz-bank.ts');
const { GENERATOREN } = await import('../src/quiz-gen.ts');
const { KAPITEL } = await import('../src/quiz-kapitel.ts');
const { pruefeAbschnittsverweise, skriptGliederung } = await import('kristallographie-gemeinsam/js/skript-kern.ts');

const lies = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const en = lies('skript.html');
const de = lies('skript.de.html');
const alle = (html: string, muster: RegExp) => [...html.matchAll(muster)].map((m) => m[1]);
const text = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

test('English and German notes have the same anchors, figures and links into the app', () => {
  for (const muster of [/ id="([^"]+)"/g, / data-app="(#[^"]+)"/g, /href="(quiz\.html[^"]*)"/g, /data-level="([^"]+)"/g]) {
    assert.deepEqual(alle(en, muster), alle(de, muster), String(muster));
  }
});

test('the learning goals of the quiz stand in the English notes', () => {
  const ganz = text(en);
  const ziele = new Set([...BANK.map((f) => f.lernziel as string), ...GENERATOREN.flatMap((g) => g.stufen.flatMap((stufe) => g.params(stufe).map((p) => g.make(p, stufe).lernziel as string)))]);
  assert.deepEqual([...ziele].filter((z) => !ganz.includes(text(z))), []);
  assert.ok(ziele.size > 20 && KAPITEL.length === 9);
});

test('section references of the English notes hit a section', () => {
  const { befunde, verweise } = pruefeAbschnittsverweise(en);
  assert.deepEqual(befunde, []);
  assert.equal(verweise, pruefeAbschnittsverweise(de).verweise);
  assert.deepEqual([...skriptGliederung(en).nummern.keys()], [...skriptGliederung(de).nummern.keys()]);
});
