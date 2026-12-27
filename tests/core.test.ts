// Ebenengruppen aus dem Rechenkern symcrys (src/core.ts) gegen die Abschrift der App (tests/ita2006.ts, ITA 2006,
// Part 6) und ihre frühere Rechnung (tests/previous.ts). Die Quellen sind unabhängig (symcrys: ITA 2016, Kap. 2.2,
// eigene Transkription).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/plane-groups.ts';
import { coreGenerators, coreOperations, corePointOnPosition } from '../src/core.ts';
import {
  applyTo, art, orbit, describe, elements, group, pos, lineText, mod1, pointOnPosition, reduced, stabilizer, translation, compose,
} from '../src/symmetry.ts';
import { distanceToPosition, kindSoFar, orbitSoFar, conditionsSoFar, describeSoFar, elementsSoFar, posRule, posSymbolSoFar, stabilizerSoFar } from './previous.ts';
import { readOp } from './helpers.ts';
import { ita2006 } from './ita2006.ts';

import type { Op } from '../src/symmetry.ts';

/** Die bisherige Rechnung der App: (0,0)+ Satz und Zentrierung aus der Abschrift der ITA 2006. */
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
  test(`${d.symbol}: Operationen, Zentrierung und Erzeugende aus symcrys wie bisher`, () => {
    const alt = soFar(d.symbol);
    const fresh_ = coreOperations(d.symbol);
    assert.deepEqual(fresh_.centr, alt.centr);
    assert.equal(fresh_.all.length, alt.all.length);
    assert.deepEqual(fresh_.all, alt.all);
    assert.deepEqual(fresh_.ops, alt.ops);
    assert.deepEqual(coreGenerators(d.symbol), alt.gen_);
  });
}

// Lagen und Bahnen: Bahn, Lagesymmetrie (Operationen), Zähligkeit und orientiertes Symbol aus symcrys gegen die frühere
// Rechnung der App (tests/previous.ts) an jedem gedruckten Punkt jeder Wyckoff-Lage (freie Parameter allgemein gewählt)
// und an einem allgemeinen Punkt; das Symbol zudem gegen die Abschrift der ITA 2006 (`sym`).
for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: Bahn, Lagesymmetrie, Zähligkeit und Symbol aus symcrys wie bisher`, () => {
    const g = group(d.symbol);
    for (const w of ita2006(d.symbol).wyckoff) {
      for (const z of g.centr) for (const k of w.coord) {
        const p = (applyTo(readOp(k), [0.137, 0.291]).map((v, i) => mod1(v + z[i])) as [number, number]);
        const stab = stabilizer(g, p);
        assert.deepEqual(stab, stabilizerSoFar(g, p), `${w.b} ${k}: Lagesymmetrie`);
        const l = pos(g, p);
        assert.equal(l.letter, w.b);
        assert.equal(l.multiplicity, g.ordering / stabilizerSoFar(g, p).length, `${w.b}: Zähligkeit`);
        assert.equal(l.symbol, posSymbolSoFar(g, stab), `${w.b}: Symbol wie bisher berechnet`);
        assert.equal(l.symbol, w.sym, `${w.b}: Symbol wie ITA 2006`);
        const fresh_ = orbit(g, p);
        const alt = orbitSoFar(g, p);
        assert.equal(fresh_.length, alt.length, `${w.b}: Länge der Bahn`);
        fresh_.forEach((q, i) => assert.ok(Math.abs(q[0] - alt[i][0]) < 1e-12 && Math.abs(q[1] - alt[i][1]) < 1e-12, `${w.b}: Bild ${i + 1}`));
      }
    }
  });
}

// Asymmetrische Einheit: die Ecken aus symcrys (aus den gedruckten Ungleichungen der ITA 2016) gegen die Ecken der
// Abschrift der ITA 2006, der Reihe nach (dieselbe Folge, derselbe Anfang).
for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: Ecken der asymmetrischen Einheit aus symcrys wie in der Abschrift`, () => {
    const roundIt = (poly: readonly (readonly number[])[]) => poly.map((p) => p.map((v) => Math.round(v * 1e9) / 1e9));
    assert.deepEqual(roundIt(group(d.symbol).au), roundIt(ita2006(d.symbol).corners));
  });
}

// Ihre Bedingungen: Text, Zahl und Reihenfolge (Link und Speicher nennen sie nach ihrer Nummer) wie in der Abschrift der
// ITA 2006, die Halbebenen wie die der früheren Rechnung aus diesem Text (bis auf einen positiven Faktor).
for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: Bedingungen der asymmetrischen Einheit aus symcrys wie in der Abschrift`, () => {
    const { aeConditions } = group(d.symbol);
    const { aeText } = ita2006(d.symbol);
    assert.equal(aeConditions.map((b) => b.text).join('; ').replace(/-/g, '−'), aeText);
    const normalized = (b: import('../src/asymmetric-unit.ts').Condition) => b.halfPlanes.map((h) => nums(h.map((v) => v / Math.hypot(h[0], h[1]))));
    assert.deepEqual(aeConditions.map(normalized), conditionsSoFar(aeText).map(normalized));
  });
}

// Wyckoff-Lagen (Buchstaben, Zähligkeit, Symbol, Koordinaten in Schreibweise und Reihenfolge), Texte der Operationen
// und Erzeugende, wie die App sie zeigt, gegen die Abschrift der ITA 2006.
for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: Wyckoff-Lagen, Operationen und Erzeugende wie in der Abschrift`, () => {
    const g = group(d.symbol);
    const ita = ita2006(d.symbol);
    assert.deepEqual(g.wyckoff, ita.wyckoff);
    assert.deepEqual(g.opsText, ita.opsText);
    assert.deepEqual(g.centrText, ita.centrText ?? null);
    assert.deepEqual(g.generatorNo, ita.generators);
  });
}

/** Zahlen auf 9 Stellen, ohne −0. */
const nums = (v: readonly number[]) => v.map((x) => Math.round(x * 1e9) / 1e9 + 0);

/** Art einer Operation in vergleichbarer Form: bei Linien zählt die Linie, nicht der Punkt auf ihr. */
function comparable(a: import('../src/symmetry.ts').Kind) {
  if (a.art === '1') return a;
  if (a.art === 't') return { art: a.art, t: nums(a.t) };
  if (a.art === 'rot') return { art: a.art, n: a.n, sense: a.sense, point: nums(a.point) };
  return { art: a.art, direction: nums(a.direction), normal: nums(a.normal), glide: nums(a.glide), line: lineText(a.point, a.direction) };
}

for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: Art der Operationen und ihrer Kopien aus symcrys wie bisher`, () => {
    const g = group(d.symbol);
    for (const op of g.all) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const o = { R: op.R, t: ([op.t[0] + i, op.t[1] + j] as [number, number]) };
      assert.deepEqual(comparable(art(o)), comparable(kindSoFar(o)), `${d.symbol} ${JSON.stringify(o)}`);
    }
  });

  test(`${d.symbol}: Schreibweise der Operationen und ihrer Kopien aus symcrys wie bisher`, () => {
    const g = group(d.symbol);
    for (const op of g.all) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const o = { R: op.R, t: ([op.t[0] + i, op.t[1] + j] as [number, number]) };
      const a = art(o);
      // a und b stehen in symcrys nur für +½; die frühere Rechnung schrieb sie auch für −½
      const minus = a.art === 'glide' && a.glide.some((v) => v === -0.5) && a.glide.some((v) => v === 0);
      const soFar = describeSoFar(o);
      assert.equal(describe(o), minus ? soFar.replace(/^a /, 'g(-1/2,0) ').replace(/^b /, 'g(0,-1/2) ') : soFar);
    }
  });

  test(`${d.symbol}: Symmetrieelemente in der Zelle aus symcrys wie bisher`, () => {
    const g = group(d.symbol);
    // als Menge: Die Reihenfolge ist die von symcrys
    const set_ = (e: ReturnType<typeof elements>) => ({
      rotationPoints: e.rotationPoints.map((p) => `${nums(p.point)} ${p.n}`).sort(),
      lines: e.lines.map((l) => `${l.art} ${nums(l.direction)} ${nums(l.normal)} ${nums(l.glide)} ${nums(l.point)} ${nums(l.segment[0])} ${nums(l.segment[1])}`).sort(),
    });
    assert.deepEqual(set_(elements(g)), set_(elementsSoFar(g)));
  });
}

// Einrasten: symcrys setzt den Punkt nach der Regel in tests/previous.ts (lageRegel), hier unabhängig davon aus der
// Abschrift gerechnet, an Punkten in der Nähe aller Lagen und an verstreuten Punkten.
for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: Einrasten aus symcrys nach der Regel „kleinste Zähligkeit, dann die nächste Lage“`, () => {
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
      assert.ok(posRule(ita, p, tol).includes(l.letter), `${d.symbol} (${p}): ${l.letter}, Regel ${posRule(ita, p, tol)}`);
      // Der gesetzte Punkt liegt auf der Lage, höchstens tol vom Ausgangspunkt
      const w = ita.wyckoff.find((x) => x.b === l.letter);
      const distance = Math.min(...(w as NonNullable<typeof w>).coord.flatMap((k) => g.centr.map((z) => {
        const o = readOp(k);
        return distanceToPosition(o.R, [o.t[0] + z[0], o.t[1] + z[1]], l.point);
      })));
      assert.ok(distance < 1e-9, `${d.symbol} (${p}): gesetzter Punkt nicht auf ${l.letter}`);
      const way = Math.max(...[0, 1].map((k) => Math.abs(l.point[k] - p[k] - Math.round(l.point[k] - p[k]))));
      assert.ok(way < tol + 1e-9, `${d.symbol} (${p}) → (${l.point})`);
      // … und zwar auf die nächste Stelle der Lage, nicht auf eine entferntere Linie oder Kopie
      const shortest = Math.min(...(w as NonNullable<typeof w>).coord.flatMap((k) => g.centr.map((z) => {
        const o = readOp(k);
        return distanceToPosition(o.R, [o.t[0] + z[0], o.t[1] + z[1]], p);
      })));
      assert.ok(way < shortest + 1e-9, `${d.symbol} (${p}) → (${l.point}): ${way}, nächste Stelle ${shortest}`);
      // Freie Parameter: die Variablen der ersten Koordinate der Lage
      const free = new Set((w as NonNullable<typeof w>).coord[0].match(/[xy]/g) ?? []).size;
      assert.equal(l.degreesOfFreedom, free, `${d.symbol} ${l.letter}: freie Parameter`);
    }
  });
}

test('Reihenfolge der Elemente: Drehpunkte nach Koordinaten, parallele Linien beieinander, die ursprungsnächste zuerst', () => {
  for (const d of PLANE_GROUPS) {
    const { rotationPoints: rotationPoints, lines } = elements(group(d.symbol));
    for (let i = 1; i < rotationPoints.length; i++) {
      const [a, b] = [rotationPoints[i - 1].point, rotationPoints[i].point];
      assert.ok(a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]), `${d.symbol}: (${a}) vor (${b})`);
    }
    const directions = lines.map((l) => String(l.direction));
    assert.equal(directions.filter((r, i) => r !== directions[i - 1]).length, new Set(directions).size, `${d.symbol}: Richtungen`);
    const distance = lines.map((l) => Math.abs(l.direction[0] * l.segment[0][1] - l.direction[1] * l.segment[0][0]));
    for (let i = 1; i < lines.length; i++) {
      if (directions[i] === directions[i - 1]) assert.ok(distance[i] > distance[i - 1] - 1e-9, `${d.symbol}: Linie ${i}`);
    }
  }
});

test('Einrasten an einer Kreuzung: Die nähere Linie gewinnt', () => {
  // p4mm: 4f (x,x) und 4d (x,0) kreuzen sich nur in Punkten; zwischen beiden Linien zählt der Abstand, nicht die
  // Reihenfolge der Lagen
  const g = group('p4mm');
  assert.equal(pos(g, [0.2, 0.012], 0.25).letter, 'a'); // der Drehpunkt hat die kleinere Zähligkeit
  assert.equal(pos(g, [0.05, 0.012], 0.03).letter, 'd');
  assert.equal(pos(g, [0.05, 0.04], 0.03).letter, 'f');
});

// Am Rand der Zelle: Koordinaten nahe 1 werden in der Bahn wie bisher zu 0. symcrys setzt den Punkt innerhalb der
// Toleranz auf seine Lage und bildet die Bahn von dort, die bisherige Rechnung nicht; deshalb der Vergleich auf 9 Stellen.
test('Bahn am Rand der Zelle wie bisher', () => {
  const roundIt = (points: readonly (readonly number[])[]) => points.map((p) => p.map((v) => Math.round(v * 1e9) / 1e9));
  for (const [sym, p] of ([['p2mm', [1 - 1e-12, 0.3]], ['p2', [1e-12, 0]], ['p4mm', [0.5, 1 - 1e-11]], ['p6mm', [1 - 1e-12, 1 - 1e-12]], ['c2mm', [0.25, 1 - 1e-12]]] as [string, [number, number]][])) {
    assert.deepEqual(roundIt(orbit(group(sym), p)), roundIt(orbitSoFar(group(sym), p)), sym);
  }
});

test('Punkt auf einer Wyckoff-Lage: die ersten Koordinaten der ITA 2006 mit den Werten für x und y', () => {
  for (const d of PLANE_GROUPS) for (const w of ita2006(d.symbol).wyckoff) for (const p of ([[0.137, 0.291], [-1.25, 2.5], [0, 0]] as [number, number][])) {
    const expected_ = applyTo(readOp(w.coord[0]), p);
    corePointOnPosition(d.symbol, w.b, p).forEach((v, i) => assert.ok(Math.abs(v - expected_[i]) < 1e-12, `${d.symbol} ${w.b} (${p})`));
  }
  assert.throws(() => pointOnPosition(group('p2'), 'z', [0, 0]), /keine Wyckoff-Lage z in p2/);
  assert.throws(() => corePointOnPosition('p2', 'z', [0, 0]), /keine Wyckoff-Lage z in p2/);
});
