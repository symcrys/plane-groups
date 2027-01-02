// The units cover the notes, the experiments and the reviewed questions completely and without overlap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GENERATED_PER_ROUND, levelsOfUnit, progressOfUnit, QUESTIONS_PER_ROUND, questionsPerUnit, roundOf, startLevel, UNITS, unitOfExperiment, unitOfSection } from '../src/units.ts';
import { EXPERIMENTS } from '../src/help-data.ts';
import { CHAPTERS } from '../src/quiz-chapters.ts';
import { BANK } from '../src/quiz-bank.ts';
import { GENERATORS } from '../src/quiz-gen.ts';
import { candidates } from '@symcrys/app-kit/js/quiz-core.js';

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

test('progress of a unit: levels 1 and 2, in a unit that has only level 3 those', () => {
  const q = (key: string, level: number) => ({ key, level }) as import('@symcrys/app-kit/js/quiz-core.js').Candidate;
  const mixed = [q('a', 1), q('b', 2), q('c', 3)];
  assert.deepEqual(progressOfUnit(mixed, (k) => k !== 'b'), { total: 2, done: 1, inDepth: false });
  assert.deepEqual(progressOfUnit([q('c', 3), q('d', 3)], (k) => k === 'd'), { total: 2, done: 1, inDepth: true });
  assert.deepEqual(progressOfUnit([], () => true), { total: 0, done: 0, inDepth: false });
});

test('units: the levels of a unit with their progress; a unit starts with the first that is not complete', () => {
  const q = (key: string, level: 1 | 2 | 3) => ({ key, level, chapter: 1 });
  const all = [q('a', 1), q('b', 1), q('c', 2), q('d', 3)];
  assert.deepEqual(levelsOfUnit(all, (k) => k === 'a').map((l) => [l.level, l.done, l.total]), [[1, 1, 2], [2, 0, 1], [3, 0, 1]]);
  assert.equal(startLevel(levelsOfUnit(all, () => false)), 1);
  assert.equal(startLevel(levelsOfUnit(all, (k) => k === 'a' || k === 'b')), 2);
  assert.equal(startLevel(levelsOfUnit(all, () => true)), 1);
  assert.equal(startLevel(levelsOfUnit([q('d', 3)], () => false)), 3);
});

test('units: a round has five questions, at least two of them generated where there are any', () => {
  const per = questionsPerUnit(candidates(BANK, GENERATORS)), none = () => false;
  const generatedIn = (n: number) => levelsOfUnit(per.get(n)!, none).map((l) => roundOf(l.list, () => 0, (x) => x).filter((k) => k.gen).length);
  // [written by hand + generated] 8: 4+9, 6+12 · 10: 5+48, 3+19, 1+0 · 14: 4+0, 1+5 · 15: 6+4 · 16: 3+0, 2+17
  assert.deepEqual([8, 10, 14, 15, 16].map(generatedIn), [[2, 2], [2, 2, 0], [0, 4], [2], [0, 3]]);
  for (const [n, all] of per) {
    for (const l of levelsOfUnit(all, none)) {
      const where = `unit ${n}, level ${l.level}`, generated = l.list.filter((k) => k.gen).length;
      assert.equal(l.total, Math.min(QUESTIONS_PER_ROUND, l.list.length), where);
      // rounds answered correctly: the first completes the level, and together they come to every question
      const done = new Set<string>();
      for (let i = 0; done.size < l.list.length; i++) {
        const round = roundOf(l.list, (key) => (done.has(key) ? 2 : 0), (x) => x), before = done.size;
        assert.equal(new Set(round).size, l.total, where);
        assert.ok(round.filter((k) => k.gen).length >= Math.min(GENERATED_PER_ROUND, generated), where);
        for (const k of round) done.add(k.key);
        // as many new questions as there still are
        assert.equal(done.size - before, Math.min(l.total, l.list.length - before), `${where}: round ${i + 1}`);
        const after = levelsOfUnit(l.list, (key) => done.has(key))[0];
        assert.equal(after.done, after.total, where);
      }
    }
  }
  const eight = per.get(8)!, basics = new Set(roundOf(eight.filter((k) => k.level === 1), () => 0, (x) => x).map((k) => k.key));
  assert.equal(startLevel(levelsOfUnit(eight, (key) => basics.has(key))), 2);
  assert.deepEqual(progressOfUnit(eight, (key) => basics.has(key)), { total: 10, done: 5, inDepth: false });
});

test('units: what was answered wrong or never comes first in a round', () => {
  const eight = questionsPerUnit(candidates(BANK, GENERATORS)).get(8)!.filter((k) => k.level === 1);
  const written = eight.filter((k) => !k.gen), generated = eight.filter((k) => k.gen);
  const rank = new Map([[written[0].key, 2], [generated[0].key, 2], [generated[1].key, 1]]);
  const round = roundOf(eight, (key) => rank.get(key) ?? 0, (x) => x);
  assert.deepEqual(round.map((k) => k.key), [...written.slice(1), ...generated.slice(2, 4)].map((k) => k.key));
  // at random among equals, and generated ones between those written by hand: here the mixing turns the order around
  const turned = roundOf(eight, () => 0, (x) => x.reverse());
  assert.deepEqual(turned.map((k) => k.key), eight.filter((k) => turned.includes(k)).reverse().map((k) => k.key));
  assert.ok(turned.includes(eight.at(-1)!) && turned[0].gen && !turned.at(-1)!.gen);
  // unit 10, level 2, 3 written by hand + 19 generated: those last wrong come back before new generated ones and before correct ones
  const ten = questionsPerUnit(candidates(BANK, GENERATORS)).get(10)!.filter((k) => k.level === 2), hand = ten.filter((k) => !k.gen);
  const again = roundOf(ten, (key) => (hand.some((k) => k.key === key) ? 1 : 0), (x) => x);
  assert.equal(hand.length, 3);
  assert.ok(hand.every((k) => again.includes(k)));
  const wrong = ten.filter((k) => k.gen).at(-1)!;
  assert.equal(roundOf(ten, (key) => (key === wrong.key ? 1 : 2), (x) => x)[0], wrong);
});
