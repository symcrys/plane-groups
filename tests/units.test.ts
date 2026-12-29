// The units cover the notes, the experiments and the reviewed questions completely and without overlap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UNITS, unitOfSection, unitOfExperiment, questionsPerUnit } from '../src/units.ts';
import { EXPERIMENTS } from '../src/help-data.ts';
import { CHAPTERS } from '../src/quiz-chapters.ts';
import { BANK } from '../src/quiz-bank.ts';
import { GENERATORS } from '../src/quiz-gen.ts';
import { candidates } from 'crystallography-shared/js/quiz-core.ts';

const notes = readFileSync(new URL('../notes.de.html', import.meta.url), 'utf8');

/** Sections per chapter, as they stand in the notes. */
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

test('units: every section of the notes in exactly one unit, in the right chapter and in order', () => {
  const expected_ = sections();
  for (const k of CHAPTERS) {
    const ist = UNITS.filter((e) => e.chapter === k.no).flatMap((e) => e.sections);
    assert.deepEqual(ist, expected_.get(k.anchor), k.anchor);
  }
  assert.equal(UNITS.length, 18);
});

test('units: every experiment has a unit', () => {
  for (const x of EXPERIMENTS) {
    const n = unitOfExperiment(x);
    assert.ok(n >= 1 && n <= UNITS.length, x.id);
    assert.equal(UNITS[n - 1].chapter, x.chapter, x.id);
  }
});

test('units: every reviewed question stands in exactly one unit of its chapter', () => {
  const all = candidates(BANK, GENERATORS);
  const per = questionsPerUnit(all);
  assert.equal([...per.values()].reduce((n, l) => n + l.length, 0), all.length);
  for (const [n, list] of per) for (const k of list) assert.equal(UNITS[n - 1].chapter, k.chapter, `${k.key} in unit ${n}`);
});

test('units: anchors', () => {
  assert.equal(unitOfSection('rotationPoints'), 3);
  assert.equal(unitOfSection('gibt-es-not'), 0);
  assert.equal(unitOfSection(undefined), 0);
});

test('progress of a unit: levels 1 and 2, in a unit that has only level 3 those', async () => {
  const { progressOfUnit } = await import('../src/units.ts');
  const q = (key: string, level: number) => ({ key, level }) as import('crystallography-shared/js/quiz-core.ts').Candidate;
  const mixed = [q('a', 1), q('b', 2), q('c', 3)];
  assert.deepEqual(progressOfUnit(mixed, (k) => k !== 'b'), { total: 2, done: 1, inDepth: false });
  assert.deepEqual(progressOfUnit([q('c', 3), q('d', 3)], (k) => k === 'd'), { total: 2, done: 1, inDepth: true });
  assert.deepEqual(progressOfUnit([], () => true), { total: 0, done: 0, inDepth: false });
});

test('units: the levels of a unit with their progress; a unit starts with the first that is not complete', async () => {
  const { levelsOfUnit, startLevel } = await import('../src/units.ts');
  const q = (key: string, level: 1 | 2 | 3) => ({ key, level, chapter: 1 });
  const all = [q('a', 1), q('b', 1), q('c', 2), q('d', 3)];
  assert.deepEqual(levelsOfUnit(all, (k) => k === 'a').map((l) => [l.level, l.done, l.list.length]), [[1, 1, 2], [2, 0, 1], [3, 0, 1]]);
  assert.equal(startLevel(levelsOfUnit(all, () => false)), 1);
  assert.equal(startLevel(levelsOfUnit(all, (k) => k === 'a' || k === 'b')), 2);
  assert.equal(startLevel(levelsOfUnit(all, () => true)), 1);
  assert.equal(startLevel(levelsOfUnit([q('d', 3)], () => false)), 3);
});
