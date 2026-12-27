// Die Einheiten decken das Skript, die Experimente und die geprüften Fragen vollständig und ohne Überschneidung ab.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UNITS, unitOfSection, unitOfExperiment, questionsPerUnit } from '../src/einheiten.ts';
import { EXPERIMENTS } from '../src/hilfe-daten.ts';
import { CHAPTERS } from '../src/quiz-kapitel.ts';
import { BANK } from '../src/quiz-bank.ts';
import { GENERATORS } from '../src/quiz-gen.ts';
import { candidates } from 'kristallographie-gemeinsam/js/quiz-core.ts';

const notes = readFileSync(new URL('../skript.de.html', import.meta.url), 'utf8');

/** Abschnitte je Kapitel, wie sie im Skript stehen. */
function sections() {
  const from_ = new Map();
  let depth = 0; let chapter = '';
  for (const m of notes.slice(notes.indexOf('<article>'), notes.indexOf('</article>')).matchAll(/<section\b([^>]*)>|<\/section>/g)) {
    if (m[0] === '</section>') { depth -= 1; continue; }
    depth += 1;
    const id = /\bid="([^"]+)"/.exec(m[1])?.[1] ?? '';
    if (depth === 1) { chapter = id; from_.set(chapter, []); } else if (depth === 2 && id) from_.get(chapter).push(id);
  }
  return from_;
}

test('Einheiten: jeder Abschnitt des Skripts in genau einer Einheit, im richtigen Kapitel und in der Reihenfolge', () => {
  const expected_ = sections();
  for (const k of CHAPTERS) {
    const ist = UNITS.filter((e) => e.kapitel === k.nr).flatMap((e) => e.abschnitte);
    assert.deepEqual(ist, expected_.get(k.anchor), k.anchor);
  }
  assert.equal(UNITS.length, 18);
});

test('Einheiten: jedes Experiment hat eine Einheit', () => {
  for (const x of EXPERIMENTS) {
    const n = unitOfExperiment(x);
    assert.ok(n >= 1 && n <= UNITS.length, x.id);
    assert.equal(UNITS[n - 1].kapitel, x.kapitel, x.id);
  }
});

test('Einheiten: jede geprüfte Frage steht in genau einer Einheit ihres Kapitels', () => {
  const all = candidates(BANK, GENERATORS);
  const per = questionsPerUnit(all);
  assert.equal([...per.values()].reduce((n, l) => n + l.length, 0), all.length);
  for (const [n, list] of per) for (const k of list) assert.equal(UNITS[n - 1].kapitel, k.kapitel, `${k.key} in Einheit ${n}`);
});

test('Einheiten: Anker', () => {
  assert.equal(unitOfSection('drehpunkte'), 3);
  assert.equal(unitOfSection('gibt-es-nicht'), 0);
  assert.equal(unitOfSection(undefined), 0);
});
