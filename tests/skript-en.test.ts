// The English notes (skript.html): learning goals and section references. The other tests check the German texts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

(globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = 'en';
const { BANK } = await import('../src/quiz-bank.ts');
const { GENERATORS } = await import('../src/quiz-gen.ts');
const { CHAPTERS } = await import('../src/quiz-kapitel.ts');
const { checkSectionLinks, notesOutline } = await import('kristallographie-gemeinsam/js/skript-kern.ts');

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const en = read('skript.html');
const de = read('skript.de.html');
const all = (html: string, pattern: RegExp) => [...html.matchAll(pattern)].map((m) => m[1]);
const text = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

test('English and German notes have the same anchors, figures and links into the app', () => {
  for (const pattern of [/ id="([^"]+)"/g, / data-app="(#[^"]+)"/g, /href="(quiz\.html[^"]*)"/g, /data-level="([^"]+)"/g]) {
    assert.deepEqual(all(en, pattern), all(de, pattern), String(pattern));
  }
});

test('the learning goals of the quiz stand in the English notes', () => {
  const whole = text(en);
  const goals = new Set([...BANK.map((f) => f.lernziel as string), ...GENERATORS.flatMap((g) => g.stufen.flatMap((level) => g.params(level).map((p) => g.make(p, level).lernziel as string)))]);
  assert.deepEqual([...goals].filter((z) => !whole.includes(text(z))), []);
  assert.ok(goals.size > 20 && CHAPTERS.length === 9);
});

test('section references of the English notes hit a section', () => {
  const { findings, links_ } = checkSectionLinks(en);
  assert.deepEqual(findings, []);
  assert.equal(links_, checkSectionLinks(de).links_);
  assert.deepEqual([...notesOutline(en).numbers.keys()], [...notesOutline(de).numbers.keys()]);
});
