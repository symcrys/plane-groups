// Plane groups from the calculation core symcrys (src/core.ts) against the transcription of the app (tests/ita2006.ts,
// ITA 2006, Part 6) and its earlier calculation (tests/previous.ts). The sources are independent (symcrys: ITA 2016,
// ch. 2.2, own transcription).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/plane-groups.ts';
import { coreGenerators, coreOperations, corePointOnPosition } from '../src/core.ts';
import {
  applyTo, kind, orbit, describe, elements, group, pos, lineText, mod1, pointOnPosition, reduced, stabilizer, translation, compose,
} from '../src/symmetry.ts';
import { distanceToPosition, kindSoFar, orbitSoFar, conditionsSoFar, describeSoFar, elementsSoFar, posRule, posSymbolSoFar, stabilizerSoFar } from './previous.ts';
import { readOp } from './helpers.ts';
import { ita2006 } from './ita2006.ts';

import type { Op } from '../src/symmetry.ts';

/** The previous calculation of the app: (0,0)+ set and centring from the transcription of ITA 2006. */
function soFar(symbol: string) {
  const d = ita2006(symbol);
  const ops = d.ops.map(readOp);
  const centr = d.centring ?? [[0, 0]];
  const all: Op[] = [];
  for (const z of centr) for (const op of ops) all.push(reduced(compose(translation(z), op)));
  const gen_ = [...d.generators.map((i) => ops[i - 1]), ...centr.filter((z) => z[0] !== 0 || z[1] !== 0).map(translation)];
  return { ops, all: all, centr, gen_ };
}


for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: operations, centring and generators from symcrys as before`, () => {
    const alt = soFar(d.symbol);
    const fresh_ = coreOperations(d.symbol);
    assert.deepEqual(fresh_.centr, alt.centr);
    assert.equal(fresh_.all.length, alt.all.length);
    assert.deepEqual(fresh_.all, alt.all);
    assert.deepEqual(fresh_.ops, alt.ops);
    assert.deepEqual(coreGenerators(d.symbol), alt.gen_);
  });
}

// Positions and orbits: orbit, site symmetry (operations), multiplicity and oriented symbol from symcrys against the
// earlier calculation of the app (tests/previous.ts) at every printed point of every Wyckoff position (free parameters
// chosen generally) and at a general point; the symbol also against the transcription of ITA 2006 (`sym`).
for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: orbit, site symmetry, multiplicity and symbol from symcrys as before`, () => {
    const g = group(d.symbol);
    for (const w of ita2006(d.symbol).wyckoff) {
      for (const z of g.centr) for (const k of w.coord) {
        const p = (applyTo(readOp(k), [0.137, 0.291]).map((v, i) => mod1(v + z[i])) as [number, number]);
        const stab = stabilizer(g, p);
        assert.deepEqual(stab, stabilizerSoFar(g, p), `${w.b} ${k}: site symmetry`);
        const l = pos(g, p);
        assert.equal(l.letter, w.b);
        assert.equal(l.multiplicity, g.order / stabilizerSoFar(g, p).length, `${w.b}: multiplicity`);
        assert.equal(l.symbol, posSymbolSoFar(g, stab), `${w.b}: symbol as calculated before`);
        assert.equal(l.symbol, w.sym, `${w.b}: symbol as ITA 2006`);
        const fresh_ = orbit(g, p);
        const alt = orbitSoFar(g, p);
        assert.equal(fresh_.length, alt.length, `${w.b}: length of the orbit`);
        fresh_.forEach((q, i) => assert.ok(Math.abs(q[0] - alt[i][0]) < 1e-12 && Math.abs(q[1] - alt[i][1]) < 1e-12, `${w.b}: image ${i + 1}`));
      }
    }
  });
}

// Asymmetric unit: the corners from symcrys (from the printed inequalities of ITA 2016) against the corners of the
// transcription of ITA 2006, one after another (the same sequence, the same start).
for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: corners of the asymmetric unit from symcrys as in the transcription`, () => {
    const roundIt = (poly: readonly (readonly number[])[]) => poly.map((p) => p.map((v) => Math.round(v * 1e9) / 1e9));
    assert.deepEqual(roundIt(group(d.symbol).au), roundIt(ita2006(d.symbol).corners));
  });
}

// Its conditions: text, number and order (link and storage name them by their number) as in the transcription of ITA
// 2006, the half-planes as those of the earlier calculation from this text (up to a positive factor).
for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: conditions of the asymmetric unit from symcrys as in the transcription`, () => {
    const { aeConditions } = group(d.symbol);
    const { aeText } = ita2006(d.symbol);
    assert.equal(aeConditions.map((b) => b.text).join('; ').replace(/-/g, '−'), aeText);
    const normalized = (b: import('../src/asymmetric-unit.ts').Condition) => b.halfPlanes.map((h) => nums(h.map((v) => v / Math.hypot(h[0], h[1]))));
    assert.deepEqual(aeConditions.map(normalized), conditionsSoFar(aeText).map(normalized));
  });
}

// Wyckoff positions (letters, multiplicity, symbol, coordinates in notation and order), texts of the operations and
// generators, as the app shows them, against the transcription of ITA 2006.
for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: Wyckoff positions, operations and generators as in the transcription`, () => {
    const g = group(d.symbol);
    const ita = ita2006(d.symbol);
    assert.deepEqual(g.wyckoff, ita.wyckoff);
    assert.deepEqual(g.opsText, ita.opsText);
    assert.deepEqual(g.centrText, ita.centrText ?? null);
    assert.deepEqual(g.generatorNo, ita.generators);
  });
}

/** numbers to 9 places, without −0. */
const nums = (v: readonly number[]) => v.map((x) => Math.round(x * 1e9) / 1e9 + 0);

/** Kind of an operation in comparable form: for lines the line counts, not the point on it. */
function comparable(a: import('../src/symmetry.ts').Kind) {
  if (a.kind === '1') return a;
  if (a.kind === 't') return { kind: a.kind, t: nums(a.t) };
  if (a.kind === 'rot') return { kind: a.kind, n: a.n, sense: a.sense, point: nums(a.point) };
  return { kind: a.kind, direction: nums(a.direction), normal: nums(a.normal), glide: nums(a.glide), line: lineText(a.point, a.direction) };
}

for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: kind of the operations and their copies from symcrys as before`, () => {
    const g = group(d.symbol);
    for (const op of g.all) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const o = { R: op.R, t: ([op.t[0] + i, op.t[1] + j] as [number, number]) };
      assert.deepEqual(comparable(kind(o)), comparable(kindSoFar(o)), `${d.symbol} ${JSON.stringify(o)}`);
    }
  });

  test(`${d.symbol}: notation of the operations and their copies from symcrys as before`, () => {
    const g = group(d.symbol);
    for (const op of g.all) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const o = { R: op.R, t: ([op.t[0] + i, op.t[1] + j] as [number, number]) };
      const a = kind(o);
      // a and b in symcrys stand only for +½; the earlier calculation also wrote them for −½
      const minus = a.kind === 'glide' && a.glide.some((v) => v === -0.5) && a.glide.some((v) => v === 0);
      const soFar = describeSoFar(o);
      assert.equal(describe(o), minus ? soFar.replace(/^a /, 'g(-1/2,0) ').replace(/^b /, 'g(0,-1/2) ') : soFar);
    }
  });

  test(`${d.symbol}: symmetry elements in the cell from symcrys as before`, () => {
    const g = group(d.symbol);
    // as a set: the order is that of symcrys
    const set_ = (e: ReturnType<typeof elements>) => ({
      rotationPoints: e.rotationPoints.map((p) => `${nums(p.point)} ${p.n}`).sort(),
      lines: e.lines.map((l) => `${l.kind} ${nums(l.direction)} ${nums(l.normal)} ${nums(l.glide)} ${nums(l.point)} ${nums(l.segment[0])} ${nums(l.segment[1])}`).sort(),
    });
    assert.deepEqual(set_(elements(g)), set_(elementsSoFar(g)));
  });
}

// Snapping: symcrys places the point according to the rule in tests/previous.ts (posRule), calculated here
// independently of it from the transcription, at points near all positions and at scattered points.
for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: snapping from symcrys according to the rule “smallest multiplicity, then the nearest position”`, () => {
    const g = group(d.symbol);
    const ita = ita2006(d.symbol);
    let s = 7 * d.no;
    const chance = () => { s = (1664525 * s + 1013904223) >>> 0; return s / 2 ** 32; };
    const tol = 0.03;
    const points = [];
    for (let i = 0; i < 200; i++) points.push([chance(), chance()]);
    for (const w of ita.wyckoff) for (const k of w.coord) {
      for (let i = 0; i < 20; i++) {
        const q = applyTo(readOp(k), [chance(), chance()]);
        points.push([mod1(q[0] + (chance() - 0.5) * 3 * tol), mod1(q[1] + (chance() - 0.5) * 3 * tol)]);
      }
    }
    for (const p of (points as [number, number][])) {
      const l = pos(g, p, tol);
      assert.ok(posRule(ita, p, tol).includes(l.letter), `${d.symbol} (${p}): ${l.letter}, rule ${posRule(ita, p, tol)}`);
      // the placed point lies on the position, at most tol from the initial point
      const w = ita.wyckoff.find((x) => x.b === l.letter);
      const distance = Math.min(...(w as NonNullable<typeof w>).coord.flatMap((k) => g.centr.map((z) => {
        const o = readOp(k);
        return distanceToPosition(o.R, [o.t[0] + z[0], o.t[1] + z[1]], l.point);
      })));
      assert.ok(distance < 1e-9, `${d.symbol} (${p}): set point not on ${l.letter}`);
      const way = Math.max(...[0, 1].map((k) => Math.abs(l.point[k] - p[k] - Math.round(l.point[k] - p[k]))));
      assert.ok(way < tol + 1e-9, `${d.symbol} (${p}) → (${l.point})`);
      // … and on the nearest place of the position, not on a more distant line or copy
      const shortest = Math.min(...(w as NonNullable<typeof w>).coord.flatMap((k) => g.centr.map((z) => {
        const o = readOp(k);
        return distanceToPosition(o.R, [o.t[0] + z[0], o.t[1] + z[1]], p);
      })));
      assert.ok(way < shortest + 1e-9, `${d.symbol} (${p}) → (${l.point}): ${way}, nearest place ${shortest}`);
      // free parameters: the variables of the first coordinate of the position
      const free = new Set((w as NonNullable<typeof w>).coord[0].match(/[xy]/g) ?? []).size;
      assert.equal(l.degreesOfFreedom, free, `${d.symbol} ${l.letter}: free parameters`);
    }
  });
}

test('order of the elements: rotation points by coordinates, parallel lines together, the one nearest the origin first', () => {
  for (const d of PLANE_GROUPS) {
    const { rotationPoints: rotationPoints, lines } = elements(group(d.symbol));
    for (let i = 1; i < rotationPoints.length; i++) {
      const [a, b] = [rotationPoints[i - 1].point, rotationPoints[i].point];
      assert.ok(a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]), `${d.symbol}: (${a}) before (${b})`);
    }
    const directions = lines.map((l) => String(l.direction));
    assert.equal(directions.filter((r, i) => r !== directions[i - 1]).length, new Set(directions).size, `${d.symbol}: directions`);
    const distance = lines.map((l) => Math.abs(l.direction[0] * l.segment[0][1] - l.direction[1] * l.segment[0][0]));
    for (let i = 1; i < lines.length; i++) {
      if (directions[i] === directions[i - 1]) assert.ok(distance[i] > distance[i - 1] - 1e-9, `${d.symbol}: line ${i}`);
    }
  }
});

test('snapping at a crossing: the nearer line wins', () => {
  // p4mm: 4f (x,x) and 4d (x,0) cross only in points; between the two lines the distance counts, not the order of the
  // positions
  const g = group('p4mm');
  assert.equal(pos(g, [0.2, 0.012], 0.25).letter, 'a'); // the rotation point has the smaller multiplicity
  assert.equal(pos(g, [0.05, 0.012], 0.03).letter, 'd');
  assert.equal(pos(g, [0.05, 0.04], 0.03).letter, 'f');
});

// At the boundary of the cell: coordinates close to 1 become 0 in the orbit as before. symcrys places the point within
// the tolerance on its position and forms the orbit from there, the previous calculation does not; hence the comparison
// to 9 places.
test('orbit at the boundary of the cell as before', () => {
  const roundIt = (points: readonly (readonly number[])[]) => points.map((p) => p.map((v) => Math.round(v * 1e9) / 1e9));
  for (const [sym, p] of ([['p2mm', [1 - 1e-12, 0.3]], ['p2', [1e-12, 0]], ['p4mm', [0.5, 1 - 1e-11]], ['p6mm', [1 - 1e-12, 1 - 1e-12]], ['c2mm', [0.25, 1 - 1e-12]]] as [string, [number, number]][])) {
    assert.deepEqual(roundIt(orbit(group(sym), p)), roundIt(orbitSoFar(group(sym), p)), sym);
  }
});

test('point on a Wyckoff position: the first coordinates of ITA 2006 with the values for x and y', () => {
  for (const d of PLANE_GROUPS) for (const w of ita2006(d.symbol).wyckoff) for (const p of ([[0.137, 0.291], [-1.25, 2.5], [0, 0]] as [number, number][])) {
    const expected_ = applyTo(readOp(w.coord[0]), p);
    corePointOnPosition(d.symbol, w.b, p).forEach((v, i) => assert.ok(Math.abs(v - expected_[i]) < 1e-12, `${d.symbol} ${w.b} (${p})`));
  }
  assert.throws(() => pointOnPosition(group('p2'), 'z', [0, 0]), /keine Wyckoff-Lage z in p2/);
  assert.throws(() => corePointOnPosition('p2', 'z', [0, 0]), /keine Wyckoff-Lage z in p2/);
});
