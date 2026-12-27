// Quiz-Logik mit einer kleinen künstlichen Fragenbank: Kandidaten, Ziehen, Mischen, Auswerten, Fortschritt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS, SHARES, GEN_SHARE, GEN_TOTAL, rng, shuffle, candidates, count_, drag, spots, check,
  emptyProgress, progressFrom, noteDown, snapshot,
} from '../js/quiz-core.ts';

import type { Question, Generator, Candidate, Level, Status } from '../js/quiz-core.ts';

const question = (id: string, level: Level, chapter: number, status: Status = 'reviewed'): Question => ({
  id, level: level, chapter: chapter, status, type: 'simple', question: id, answers: ['a', 'b', 'c', 'd'], correct: [0],
  notes_: [null, 'b falsch', 'c falsch', 'd falsch'], explanation: '', source: '',
});
const BANK: Question[] = [];
for (const k of [1, 2]) for (const s of ([1, 2, 3] as Level[])) for (let i = 0; i < 8; i++) BANK.push(question(`k${k}-s${s}-${i}`, s, k));
BANK.push(question('design', 1, 1, 'design'));
const GEN: Generator[] = [{ id: 'gen', chapter: 1, status: 'reviewed', levels: [1, 2], params: (s) => ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((p) => `${s}-${p}`),
  make: (p) => ({ type: 'simple', question: `g${p}`, answers: ['x', 'y'], correct: [1], explanation: '', source: '' }) }];

test('Stufen und Anteile', () => {
  assert.deepEqual(Object.keys(LEVELS), ['1', '2', '3']);
  for (const s of ([1, 2, 3] as Level[])) assert.ok(Math.abs(Object.values(SHARES[s]).reduce((a, b) => a + b, 0) - 1) < 1e-9);
});

test('Kandidaten: Entwürfe nur auf Wunsch, Generatoren je Parameter und Stufe', () => {
  const k = candidates(BANK, GEN);
  assert.ok(!k.some((x) => x.key === 'design'));
  assert.ok(candidates(BANK, GEN, { design: true }).some((x) => x.key === 'design'));
  assert.equal(k.filter((x) => x.gen).length, 20);
  assert.equal(count_(k)[1][1], 8 + 10);
});

test('Ziehen: Anzahl, Kapitel, Stufe, höchstens 30 % je Generator und 50 % erzeugt', () => {
  const k = candidates(BANK, GEN);
  for (let seed = 1; seed < 40; seed++) {
    const z = drag(k, { level: 2, chapter: [1], n: 10, edge: rng(seed) });
    assert.equal(z.length, 10);
    assert.ok(z.every((x) => x.chapter === 1 && x.level <= 2));
    const gen = z.filter((x) => x.gen).length;
    assert.ok(gen <= 10 * GEN_SHARE && gen <= 10 * GEN_TOTAL);
  }
});

/** Erzeugte Fragen je Generator im Quiz. */
const perGenerator = (z: Candidate[]) => {
  const per: Record<string, number> = {};
  for (const x of z) if (x.gen) per[x.gen.id] = (per[x.gen.id] || 0) + 1;
  return per;
};
/** Streng: ≤ 30 % je Generator, ≤ 50 % erzeugt, bezogen auf die tatsächliche Länge. */
const strict = (z: Candidate[]) => {
  const per = Object.values(perGenerator(z));
  return per.every((c) => c <= GEN_SHARE * z.length + 1e-9) && per.reduce((a, b) => a + b, 0) <= GEN_TOTAL * z.length + 1e-9;
};

test('Ziehen: Grenzen streng, wenn die Länge so erreichbar ist; sonst nie mehr erzeugte als handgeschriebene (#61)', () => {
  const g = (id: string): Generator => ({ ...GEN[0], id, levels: [1], params: () => Array.from({ length: 20 }, (_, i) => String(i)) });
  const pool = (hand: number, gens: Generator[]) => candidates(BANK.filter((q) => q.chapter === 1 && q.level === 1).slice(0, hand), gens);
  for (const gens of [[g('a')], [g('a'), g('b')], [g('a'), g('b'), g('c')]]) for (const hand of [0, 1, 2, 3, 5, 6, 8]) {
    const k = pool(hand, gens);
    for (const n of [5, 10, 20]) for (let seed = 1; seed < 20; seed++) {
      const z = drag(k, { level: 1, n, edge: rng(seed) });
      const info = `${gens.length} Generatoren, hand ${hand}, n ${n}, seed ${seed}: ${z.map((x) => x.key).join(' ')}`;
      const h = z.filter((x) => !x.gen).length, e = z.length - h;
      if (z.length < n) assert.equal(h, hand, info); // kürzer als gewählt nur, wenn alle handgeschriebenen drin sind
      assert.ok(z.length <= n && e <= h, info);
      // unabhängig gerechnet: Länge mit strengen Grenzen erreichbar, wenn h + min(Generatoren · ⌊0,3 n⌋, ⌊0,5 n⌋) ≥ n
      const strictlyReachable = hand + Math.min(gens.length * Math.floor(n * GEN_SHARE), Math.floor(n * GEN_TOTAL)) >= n;
      if (strictlyReachable) assert.ok(z.length === n && strict(z), info);
      else {
        assert.equal(z.length, Math.min(n, 2 * hand), info); // so lang wie möglich mit e ≤ h
        const per = Object.values(perGenerator(z));
        if (per.length) assert.ok(Math.max(...per) - Math.min(...per, ...(per.length < gens.length ? [0] : [])) <= 1, `gleichmässig: ${info}`);
      }
    }
  }
  // Beispiele von Hand (n = 10)
  const run = (hand: number, gens: Generator[]) => drag(pool(hand, gens), { level: 1, n: 10, edge: rng(5) });
  const many = [g('a'), g('b'), g('c')];
  assert.equal(run(8, many).length, 10);
  assert.ok(strict(run(8, many)));
  assert.deepEqual([run(6, [g('a')]).length, run(6, [g('a')]).filter((x) => x.gen).length], [10, 4]);
  assert.deepEqual([run(3, [g('a')]).length, run(3, [g('a')]).filter((x) => x.gen).length], [6, 3]);
  assert.equal(run(2, [g('a')]).length, 4);
  assert.equal(run(0, many).length, 0);
  // volle Quizrunde mit 5 Fragen und genug handgeschriebenen: höchstens 1 je Generator (nicht 2 durch Runden)
  const full = candidates(BANK, many);
  for (let seed = 1; seed < 30; seed++) assert.ok(strict(drag(full, { level: 1, chapter: [1], n: 5, edge: rng(seed) })));
});

test('Ziehen: Zufallsprüfung der Regel für erzeugte Fragen über Stufen, Kapitel, kleine Generatoren und Fortschritt (#61)', () => {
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
    for (const x of k) if (r() < 0.4) noteDown(p, x.key, r() < 0.5);
    const z = drag(k, { level: level, chapter: chapter, n, progress: p, edge: rng(run + 1) });
    // Referenz, unabhängig vom Code: verfügbare Kandidaten je Art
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
      // gleichmässig: liegt ein Generator mehr als eine Frage zurück, sind seine Parameter erschöpft
      const per = perGenerator(z);
      for (const a of Object.keys(P)) for (const b of Object.keys(P)) if ((per[a] || 0) > (per[b] || 0) + 1) assert.equal(per[b] || 0, P[b], `gleichmässig: ${info}`);
      // Vorrang innerhalb eines Generators: keine beantwortete Frage, solange eine nie beantwortete fehlt
      for (const x of available) {
        if (!x.gen || z.includes(x) || p.questions[x.key]) continue;
        assert.ok(!z.some((y) => y.gen?.id === x.gen?.id && p.questions[y.key]), `Vorrang: ${info}`);
      }
    }
  }
});

test('Kandidaten: derselbe Parameter auf zwei Stufen ist ein Fehler (#60)', () => {
  const twice: Generator = { ...GEN[0], id: 'd', levels: [1, 2], params: () => ['p'] };
  assert.throws(() => candidates([], [twice]), /Generator d hat den Parameter p auf Stufe 1 und 2/);
  assert.throws(() => candidates([BANK[0], BANK[0]], []), /k1-s1-0 doppelt/);
  const separate: Generator = { ...GEN[0], id: 'd', levels: [1, 2], params: (s) => [`p${s}`] };
  assert.equal(candidates([], [separate]).length, 2);
});

test('Ziehen: Vorrang für nie beantwortete Fragen', () => {
  const k = candidates(BANK, []).filter((x) => x.chapter === 2 && x.level === 1);
  const p = emptyProgress();
  for (const x of k.slice(0, 4)) noteDown(p, x.key, true);
  const z = drag(k, { level: 1, n: 4, progress: p, edge: rng(3) });
  assert.ok(z.every((x) => !p.questions[x.key]));
});

test('Stellen und Prüfen: gemischte Antworten, richtige mitgeführt', () => {
  const q = spots({ key: 'a', level: 1, chapter: 1, question: BANK[0] }, rng(7));
  assert.equal(q.answers[q.correct[0]], 'a');
  assert.equal(q.notes_?.[q.correct[0]], null);
  assert.ok(check(q, q.correct));
  assert.ok(!check(q, [...q.correct, (q.correct[0] + 1) % 4]));
  assert.deepEqual(shuffle([1, 2, 3], rng(1)).sort(), [1, 2, 3]);
});

test('Fortschritt: speichern, lesen, Unbrauchbares ergibt leeren Stand', () => {
  const p = noteDown(noteDown(emptyProgress(), 'x', false, 1), 'x', true, 2);
  assert.deepEqual(p.questions.x, { n: 2, r: 1, lastOne: 1, t: 2 });
  assert.deepEqual(progressFrom(JSON.stringify(p)), p);
  assert.deepEqual(progressFrom('broken'), emptyProgress());
  const kands: Candidate[] = [{ key: 'x', level: 1, chapter: 1 }, { key: 'y', level: 1, chapter: 1 }];
  assert.deepEqual(snapshot(kands, p), { 1: { total: 2, correct: 1 } });
});
