// Quiz logic with a small artificial question bank: candidates, drawing, shuffling, checking, progress.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS, SHARES, GEN_SHARE, GEN_TOTAL, rng, shuffle, candidates, count_, draw, pose, check,
  emptyProgress, progressFrom, record, tally, levelProgress, openLevel, storedRun, runFrom,
} from '../js/quiz-core.ts';

import type { Question, Generator, Candidate, Level, Status, Round } from '../js/quiz-core.ts';

const question = (id: string, level: Level, chapter: number, status: Status = 'reviewed'): Question => ({
  id, level: level, chapter: chapter, status, type: 'simple', question: id, answers: ['a', 'b', 'c', 'd'], correct: [0],
  answerNotes: [null, 'b falsch', 'c falsch', 'd falsch'], explanation: '', source: '',
});
const BANK: Question[] = [];
for (const k of [1, 2]) for (const s of ([1, 2, 3] as Level[])) for (let i = 0; i < 8; i++) BANK.push(question(`k${k}-s${s}-${i}`, s, k));
BANK.push(question('draft', 1, 1, 'draft'));
const GEN: Generator[] = [{ id: 'gen', chapter: 1, status: 'reviewed', levels: [1, 2], params: (s) => ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((p) => `${s}-${p}`),
  make: (p) => ({ type: 'simple', question: `g${p}`, answers: ['x', 'y'], correct: [1], explanation: '', source: '' }) }];

test('levels and shares', () => {
  assert.deepEqual(Object.keys(LEVELS), ['1', '2', '3']);
  for (const s of ([1, 2, 3] as Level[])) assert.ok(Math.abs(Object.values(SHARES[s]).reduce((a, b) => a + b, 0) - 1) < 1e-9);
});

test('candidates: drafts only on request, generators per parameter and level', () => {
  const k = candidates(BANK, GEN);
  assert.ok(!k.some((x) => x.key === 'draft'));
  assert.ok(candidates(BANK, GEN, { drafts: true }).some((x) => x.key === 'draft'));
  assert.equal(k.filter((x) => x.gen).length, 20);
  assert.equal(count_(k)[1][1], 8 + 10);
});

test('drawing: number, chapter, level, at most 30 % per generator and 50 % generated', () => {
  const k = candidates(BANK, GEN);
  for (let seed = 1; seed < 40; seed++) {
    const z = draw(k, { level: 2, chapter: [1], n: 10, rand: rng(seed) });
    assert.equal(z.length, 10);
    assert.ok(z.every((x) => x.chapter === 1 && x.level <= 2));
    const gen = z.filter((x) => x.gen).length;
    assert.ok(gen <= 10 * GEN_SHARE && gen <= 10 * GEN_TOTAL);
  }
});

/** Generated questions per generator in the quiz. */
const perGenerator = (z: Candidate[]) => {
  const per: Record<string, number> = {};
  for (const x of z) if (x.gen) per[x.gen.id] = (per[x.gen.id] || 0) + 1;
  return per;
};
/** Strict: ≤ 30 % per generator, ≤ 50 % generated, relative to the actual length. */
const strict = (z: Candidate[]) => {
  const per = Object.values(perGenerator(z));
  return per.every((c) => c <= GEN_SHARE * z.length + 1e-9) && per.reduce((a, b) => a + b, 0) <= GEN_TOTAL * z.length + 1e-9;
};

test('drawing: limits strict if the length is reachable that way; otherwise never more generated than handwritten (#61)', () => {
  const g = (id: string): Generator => ({ ...GEN[0], id, levels: [1], params: () => Array.from({ length: 20 }, (_, i) => String(i)) });
  const pool = (hand: number, gens: Generator[]) => candidates(BANK.filter((q) => q.chapter === 1 && q.level === 1).slice(0, hand), gens);
  for (const gens of [[g('a')], [g('a'), g('b')], [g('a'), g('b'), g('c')]]) for (const hand of [0, 1, 2, 3, 5, 6, 8]) {
    const k = pool(hand, gens);
    for (const n of [5, 10, 20]) for (let seed = 1; seed < 20; seed++) {
      const z = draw(k, { level: 1, n, rand: rng(seed) });
      const info = `${gens.length} Generatoren, hand ${hand}, n ${n}, seed ${seed}: ${z.map((x) => x.key).join(' ')}`;
      const h = z.filter((x) => !x.gen).length, e = z.length - h;
      if (z.length < n) assert.equal(h, hand, info); // shorter than chosen only if all questions written by hand are in it
      assert.ok(z.length <= n && e <= h, info);
      // computed independently: length reachable with the strict limits if h + min(generators · ⌊0.3 n⌋, ⌊0.5 n⌋) ≥ n
      const strictlyReachable = hand + Math.min(gens.length * Math.floor(n * GEN_SHARE), Math.floor(n * GEN_TOTAL)) >= n;
      if (strictlyReachable) assert.ok(z.length === n && strict(z), info);
      else {
        assert.equal(z.length, Math.min(n, 2 * hand), info); // as long as possible with e ≤ h
        const per = Object.values(perGenerator(z));
        if (per.length) assert.ok(Math.max(...per) - Math.min(...per, ...(per.length < gens.length ? [0] : [])) <= 1, `uniform: ${info}`);
      }
    }
  }
  // examples by hand (n = 10)
  const run = (hand: number, gens: Generator[]) => draw(pool(hand, gens), { level: 1, n: 10, rand: rng(5) });
  const many = [g('a'), g('b'), g('c')];
  assert.equal(run(8, many).length, 10);
  assert.ok(strict(run(8, many)));
  assert.deepEqual([run(6, [g('a')]).length, run(6, [g('a')]).filter((x) => x.gen).length], [10, 4]);
  assert.deepEqual([run(3, [g('a')]).length, run(3, [g('a')]).filter((x) => x.gen).length], [6, 3]);
  assert.equal(run(2, [g('a')]).length, 4);
  assert.equal(run(0, many).length, 0);
  // full quiz round with 5 questions and enough written by hand: at most 1 per generator (not 2 through rounding)
  const full = candidates(BANK, many);
  for (let seed = 1; seed < 30; seed++) assert.ok(strict(draw(full, { level: 1, chapter: [1], n: 5, rand: rng(seed) })));
});

test('drawing: random check of the rule for generated questions across levels, chapters, small generators and progress (#61)', () => {
  const r = rng(2026);
  const num_ = (m: number) => Math.floor(r() * (m + 1));
  for (let run = 0; run < 3000; run++) {
    const level = ((1 + num_(2)) as Level), n = [3, 5, 7, 10, 20][num_(4)];
    const chapter = r() < 0.5 ? null : [1 + num_(1)];
    const bank: Question[] = [];
    for (let i = 0; i < num_(13); i++) bank.push(question(`h${i}`, ((1 + num_(2)) as Level), 1 + num_(1)));
    const gens: Generator[] = [];
    for (let j = 0; j < num_(3); j++) {
      const s = ((1 + num_(2)) as Level), count = num_(5);
      gens.push({ ...GEN[0], id: `g${j}`, chapter: 1 + num_(1), levels: [s], params: () => Array.from({ length: count }, (_, i) => String(i)) });
    }
    const k = candidates(bank, gens);
    const p = emptyProgress();
    for (const x of k) if (r() < 0.4) record(p, x.key, r() < 0.5);
    const z = draw(k, { level: level, chapter: chapter, n, progress: p, rand: rng(run + 1) });
    // reference, independent of the code: available candidates per kind
    const available = k.filter((x) => x.level <= level && (!chapter || chapter.includes(x.chapter)));
    const H = available.filter((x) => !x.gen).length;
    const P: Record<string, number> = {};
    for (const x of available) if (x.gen) P[x.gen.id] = (P[x.gen.id] || 0) + 1;
    const totalP = Object.values(P).reduce((a, b) => a + b, 0);
    const strictlyPossible = H + Math.min(Object.values(P).reduce((a, c) => a + Math.min(c, Math.floor(n * GEN_SHARE)), 0), Math.floor(n * GEN_TOTAL)) >= n;
    const info = `Lauf ${run}: Stufe ${level}, n ${n}, H ${H}, P ${JSON.stringify(P)}: ${z.map((x) => x.key).join(' ')}`;
    assert.equal(new Set(z.map((x) => x.key)).size, z.length, info);
    assert.ok(z.every((x) => available.includes(x)), info);
    const e = z.filter((x) => x.gen).length, h = z.length - e;
    assert.ok(e <= h, info);
    if (strictlyPossible) assert.ok(z.length === n && strict(z), info);
    else {
      assert.equal(z.length, Math.min(n, H + Math.min(H, totalP)), info);
      // even: if a generator is more than one question behind, its parameters are exhausted
      const per = perGenerator(z);
      for (const a of Object.keys(P)) for (const b of Object.keys(P)) if ((per[a] || 0) > (per[b] || 0) + 1) assert.equal(per[b] || 0, P[b], `uniform: ${info}`);
      // priority within a generator: no answered question as long as a never answered one is missing
      for (const x of available) {
        if (!x.gen || z.includes(x) || p.questions[x.key]) continue;
        assert.ok(!z.some((y) => y.gen?.id === x.gen?.id && p.questions[y.key]), `priority: ${info}`);
      }
    }
  }
});

test('candidates: the same parameter on two levels is an error (#60)', () => {
  const twice: Generator = { ...GEN[0], id: 'd', levels: [1, 2], params: () => ['p'] };
  assert.throws(() => candidates([], [twice]), /generator d has the parameter p at level 1 and 2/);
  assert.throws(() => candidates([BANK[0], BANK[0]], []), /k1-s1-0 twice/);
  const separate: Generator = { ...GEN[0], id: 'd', levels: [1, 2], params: (s) => [`p${s}`] };
  assert.equal(candidates([], [separate]).length, 2);
});

test('drawing: priority for questions never answered', () => {
  const k = candidates(BANK, []).filter((x) => x.chapter === 2 && x.level === 1);
  const p = emptyProgress();
  for (const x of k.slice(0, 4)) record(p, x.key, true);
  const z = draw(k, { level: 1, n: 4, progress: p, rand: rng(3) });
  assert.ok(z.every((x) => !p.questions[x.key]));
});

test('posing and checking: shuffled answers, right ones carried along', () => {
  const q = pose({ key: 'a', level: 1, chapter: 1, question: BANK[0] }, rng(7));
  assert.equal(q.answers[q.correct[0]], 'a');
  assert.equal(q.answerNotes?.[q.correct[0]], null);
  assert.ok(check(q, q.correct));
  assert.ok(!check(q, [...q.correct, (q.correct[0] + 1) % 4]));
  assert.deepEqual(shuffle([1, 2, 3], rng(1)).sort(), [1, 2, 3]);
});

test('progress: save, read, unusable data gives an empty state', () => {
  const p = record(record(emptyProgress(), 'x', false, 1), 'x', true, 2);
  assert.deepEqual(p.questions.x, { n: 2, r: 1, lastOne: 1, t: 2 });
  assert.deepEqual(progressFrom(JSON.stringify(p)), p);
  assert.deepEqual(progressFrom('broken'), emptyProgress());
  const cands: Candidate[] = [{ key: 'x', level: 1, chapter: 1 }, { key: 'y', level: 1, chapter: 1 }];
  assert.deepEqual(tally(cands, p), { 1: { total: 2, correct: 1 } });
});

test('running quiz: rebuilt from keys and numbers; anything else is discarded', () => {
  const cands = candidates(BANK, GEN, { drafts: true });
  const questions = [cands[0], cands.find((c) => c.gen) as Candidate].map((c, n) => pose(c, rng(n + 3)));
  const round: Round = { questions, i: 1, answers: [{ key: questions[0].key, ok: false, question: questions[0] }] };
  const text = storedRun(round, [1], 'en');
  assert.ok(!text.includes('b falsch') && !text.includes(questions[1].question), 'no texts in storage');
  assert.deepEqual(runFrom(text, 'en', cands), { round, selected: [1], answered: false });
  round.answers.push({ key: questions[1].key, ok: true, question: questions[1] });
  assert.equal(runFrom(storedRun(round, [...questions[1].correct], 'en'), 'en', cands)?.answered, true);
  assert.equal(runFrom(storedRun(round, [], 'en'), 'en', cands), null, 'a verdict the question does not give');

  assert.equal(runFrom(null, 'en', cands), null);
  assert.equal(runFrom('{', 'en', cands), null);
  assert.equal(runFrom(text, 'de', cands), null);
  assert.equal(runFrom(text, 'en', cands.slice(1)), null, 'a question that is gone');
  const changed = (f: (s: Record<string, any>) => void) => { const s = JSON.parse(text); f(s); return runFrom(JSON.stringify(s), 'en', cands); };
  for (const [name, f] of Object.entries({
    'old format': (s) => { s.v = 1; },
    'number beyond the questions': (s) => { s.i = 2; },
    'number not whole': (s) => { s.i = 0.5; },
    'too few answers': (s) => { s.ok = []; },
    'answer not a boolean': (s) => { s.ok = ['<img>']; },
    'order too short': (s) => { s.questions[0][1].pop(); },
    'order with a repeated index': (s) => { s.questions[0][1][0] = s.questions[0][1][1]; },
    'order with a text': (s) => { s.questions[0][1][0] = '0'; },
    'unknown key': (s) => { s.questions[0][0] = '__proto__'; },
    'question not a pair': (s) => { s.questions[0] = 7; },
    'selected out of range': (s) => { s.selected = [9]; },
  } as Record<string, (s: Record<string, any>) => void>)) assert.equal(changed(f), null, name);
});

test('quiz: progress per level and the first level not yet complete', () => {
  const k = (key: string, level: Level, chapter = 1): Candidate => ({ key, level, chapter });
  const cands = [k('a', 1), k('b', 2), k('c', 2, 2), k('d', 3)];
  let p = emptyProgress();
  assert.equal(openLevel(cands, p), 1);
  p = record(p, 'a', true);
  p = record(p, 'b', true);
  assert.deepEqual(levelProgress(cands, p, 2), { total: 2, correct: 1 });
  assert.equal(openLevel(cands, p), 2);
  assert.equal(openLevel(cands, p, [1]), 3); // chapter 1 is complete up to level 2
  for (const key of ['c', 'd']) p = record(p, key, true);
  assert.equal(openLevel(cands, p), 1); // everything complete
  assert.equal(openLevel([k('d', 3, 9), ...cands], p, [9]), 3); // a complete chapter keeps a level it has
});
