// Origin of the symmetry elements from the generators: “build-up” and “origin of the elements”.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/plane-groups.ts';
import { group, compose, describe, generators } from '../src/symmetry.ts';
import { derivation, reasoning, derivationOf, stepOf, elementKey, elementOfOp, model_ } from '../src/derivation.ts';
import { elementsInRange, buildUpElements, explanationData, metric, panelA } from '../src/drawing.ts';
import { explanationHTML, rule, vectorText } from '../src/derivation-text.ts';
import { startState, hashOf, applyHash, LATTICE_START } from '../src/state.ts';
import { translation } from '../src/symmetry.ts';
import { kindSoFar } from './previous.ts';
import { there, latticePeriod, readOp } from './helpers.ts';

import type { Op } from '../src/symmetry.ts';
import type { Colors } from '../src/drawing.ts';

const ALL = PLANE_GROUPS.map((d) => d.symbol);
const equal = (a: Op, b: Op) => a.R.every((r, i) => r.every((v, j) => v === b.R[i][j])) && a.t.every((v, i) => Math.abs(v - b.t[i]) < 1e-9);

for (const id of ALL) {
  test(`${id}: every element in 2 × 2 cells has a derivation; the derivation checks out`, () => {
    const g = group(id);
    const gen_ = generators(g);
    const e = elementsInRange(g, 2);
    for (const el of [...e.rotationPoints, ...e.lines]) {
      const h = there(derivationOf(g, el));
      assert.ok(h, `${id}: ${elementKey(el)}`);
      // the element of the operation is the drawn element
      assert.equal(elementKey(there(elementOfOp(g, h.op))), elementKey(el));
      assert.ok(there(stepOf(g, el)) >= 1);
      const chain = reasoning(g, h.key_);
      assert.equal(chain.length, h.depth);
      for (const s of chain) assert.ok(equal(compose(s.a, s.b), s.c), `${id}: ${describe(s.c)} = ${describe(s.a)} ∘ ${describe(s.b)}`);
      // the first step composes a generator according to ITA with the identity
      const last_ = chain[chain.length - 1];
      assert.ok(gen_.some((x) => equal(x, last_.c)) || last_.aTranslation, `${id}: chain ends at a generator`);
    }
  });

  test(`${id}: build-up: the last step shows all elements, every step at least the earlier ones`, () => {
    const g = group(id);
    const max = derivation(g).maxDepth;
    const full = elementsInRange(g, 1);
    const ende = buildUpElements(g, 1, max);
    assert.equal(ende.lines.length, full.lines.length);
    assert.deepEqual(ende.rotationPoints.map((d) => Math.max(...d.orders)).sort(), full.rotationPoints.map((d) => d.n).sort());
    let previous = 0;
    for (let s = 1; s <= max; s++) {
      const a = buildUpElements(g, 1, s);
      const num_ = a.lines.length + a.rotationPoints.length;
      assert.ok(num_ >= previous, `${id}: step ${s}`);
      previous = num_;
    }
  });

  test(`${id}: explanation of every element without gaps (HTML and drawing)`, () => {
    const g = group(id);
    const d = there(PLANE_GROUPS.find((x) => x.symbol === id));
    const M = metric(LATTICE_START[d.system]);
    const e = elementsInRange(g, 1);
    for (const el of [...e.rotationPoints, ...e.lines]) {
      const k = elementKey(el);
      const data = explanationData(g, k, [0.12, 0.31], 1, M);
      assert.ok(data, `${id}: ${k}`);
      for (const phase of [0, 3]) {
        const html = explanationHTML(g, data, M, phase);
        assert.ok(!/undefined|NaN|null/.test(html), `${id}: ${k}`);
      }
      const z = { ...startState(), group: id, derivation: true, explain: k };
      for (const phase of [0, 1, 2, 3]) assert.ok(!/NaN|undefined/.test(panelA(id, z, COLORS, { phase }).svg), `${id}: ${k} phase ${phase}`);
    }
  });
}

const COLORS: Colors = {
  paper: '#fff', ink: '#000', muted: '#666', line: '#ccc', field: '#888', accent: '#00f', accent2: '#f60', upper: '#036', crystal: '#9cf',
  dir: ['#a0a', '#0a0', '#aa0'], fc3: '#0aa', fc4: '#e80',
};

test('p4mm: diagonal glide line = translation ∘ reflection in x, x (design concept §3.1)', () => {
  const g = group('p4mm');
  const gl = elementsInRange(g, 1).lines.filter((l) => l.kind === 'glide');
  assert.ok(gl.length > 0);
  for (const l of gl) {
    const [s] = reasoning(g, there(derivationOf(g, l)).key_);
    assert.ok(s.aTranslation, 'A is a translation');
    assert.match(describe(s.b), /^m x,-?x$/);
    assert.match(there(rule(s.a, s.b, s.c, metric(LATTICE_START.square))), /schräg/);
  }
});

test('c2mm: glide line b at x = 1/4 = centring translation ∘ m 0,y (design concept §3.1)', () => {
  const g = group('c2mm');
  const l = there(elementsInRange(g, 1).lines.find((x) => x.kind === 'glide' && x.direction[0] === 0 && Math.abs(x.point[0] - 0.25) < 1e-9));
  const [s] = reasoning(g, there(derivationOf(g, l)).key_);
  assert.equal(describe(s.c), 'b 1/4,y');
  assert.equal(describe(s.a), 't(1/2,1/2)');
  assert.equal(describe(s.b), 'm 0,y');
});

test('p6: step 1 shows the generators 3 and 2 at the origin, step 2 the 6', () => {
  const g = group('p6');
  const urs = (s: number) => there(buildUpElements(g, 1, s).rotationPoints.find((d) => d.point[0] === 0 && d.point[1] === 0));
  assert.deepEqual([...urs(1).orders].sort(), [2, 3]);
  assert.deepEqual(urs(2).orders, [6]);
});

test('rules: two reflections at an angle α give a rotation by 2α', () => {
  const M = metric(LATTICE_START.square);
  const r = there(rule(readOp('y,x'), readOp('-x,y'), readOp('-y,x'), M));
  assert.match(r, /45° .*2 · 45° = 90°/);
  assert.match(there(rule(translation([1, 0]), readOp('-x,-y'), readOp('-x+1,-y'), M)), /Mitte der Translation/);
  assert.match(there(rule(translation([1, 0]), readOp('-x,y'), readOp('-x+1,y'), M)), /senkrecht/);
});

test('vectors in a and b', () => {
  const t = (v: number[]) => vectorText(v).replace(/<[^>]+>/g, '');
  assert.equal(t([1, 0]), 'a');
  assert.equal(t([0, -1]), '−b');
  assert.equal(t([1, 1]), 'a + b');
  assert.equal(t([0.5, 0.5]), '(a + b)/2');
  assert.equal(t([2, -1]), '2a − b');
});

test('link address: derivation of the elements and selected element there and back; build-up separate', () => {
  const z = { ...startState(), group: 'p4mm', derivation: true, explain: 'g;-1/2,0;1,1' };
  const h = hashOf(z);
  assert.match(h, /derivation=1&explain=g;-1\/2,0;1,1/);
  const z2 = startState();
  applyHash(z2, h);
  assert.equal(z2.explain, 'g;-1/2,0;1,1');
  assert.equal(z2.derivation, true);
  applyHash(z2, '#m=group&g=p4mm&build=2');
  assert.equal(z2.buildUp, 2);
  applyHash(z2, '#m=group&g=p4mm&explain=<script>&aufbau=x');
  assert.equal(z2.explain, null);
  assert.equal(z2.buildUp, 0);
});

test('2 × 2 cells: lines in the second cell have their own key (review PR #3)', async () => {
  const g = group('pm');
  const l = there(elementsInRange(g, 2).lines.find((x) => Math.abs(x.segment[0][0] - 1.5) < 1e-9));
  assert.equal(elementKey(l), 'm;3/2,0;0,1');
  assert.ok(derivationOf(g, l));
  // all lines: the key lies on the drawn segment
  for (const id of ALL) {
    const gg = group(id);
    for (const x of elementsInRange(gg, 2).lines) {
      const h = there(derivationOf(gg, x));
      const el = (h.element as import('../src/derivation.ts').LineElement); const s = x.segment[0];
      const e = [-el.direction[1], el.direction[0]];
      assert.ok(Math.abs(e[0] * (s[0] - el.point[0]) + e[1] * (s[1] - el.point[1])) < 1e-9, `${id}: ${elementKey(x)}`);
    }
  }
});

test('build-up: the selection applies to the visible multiplicity (review PR #3)', async () => {
  const { visible } = await import('../src/drawing.ts');
  const g = group('p6');
  const urs = there(visible(g, 1, 1).rotationPoints.find((d) => d.point[0] === 0 && d.point[1] === 0));
  assert.equal(urs.n, 3);
  assert.equal(elementKey(urs), '3;0,0');
  assert.ok(derivationOf(g, urs));
  assert.equal(there(visible(g, 1, 2).rotationPoints.find((d) => d.point[0] === 0 && d.point[1] === 0)).n, 6);
  // elements invisible during the build-up cannot be selected
  const g4 = group('p4mm');
  assert.ok(visible(g4, 1, 1).lines.length < elementsInRange(g4, 1).lines.length);
});

test('paths of B, A and C as the operations act; places numbered, operations with letters', () => {
  const svgFor = (id: string, k: string) => panelA(id, { ...startState(), group: id, derivation: true, explain: k }, COLORS, { phase: 3 }).svg;
  const way = (svg: string, name: string) => { const i = svg.indexOf(`class="way way-${name}"`); return i < 0 ? '' : svg.slice(i, svg.indexOf('class="way ', i + 10) > 0 ? svg.indexOf('class="way ', i + 10) : undefined); };
  // p4gm, glide line x, 1/4: B rotation 180° (arc), A glide reflection (two parts, intermediate image)
  const svg = svgFor('p4gm', 'g;0,1/4;1,0');
  const g = group('p4gm');
  const [s] = reasoning(g, there(derivationOf(g, there(elementsInRange(g, 1).lines.find((x) => elementKey(x) === 'g;0,1/4;1,0')))).key_);
  assert.equal(describe(s.b), '2 0,0');
  assert.equal(describe(s.a), 'b 1/4,y');
  const b = way(svg, 'b'); const a = way(svg, 'a'); const c = way(svg, 'c');
  assert.ok(there(b.match(/<polyline points="([^"]+)"/))[1].split(' ').length > 10, 'B: arc');
  assert.equal((a.match(/<polyline/g) || []).length, 2, 'A: reflection, then shift');
  assert.match(a, /<g class="between"/, 'A: intermediate image');
  assert.equal((c.match(/<polyline/g) || []).length, 2, 'C: reflection, then shift');
  for (const [w, x] of [[b, 'B'], [a, 'A'], [c, 'C']]) assert.match(w, new RegExp(`>${x}</text>`), `letter ${x} on the path`);
  for (const i of ['0', '1', '2']) assert.match(svg, new RegExp(`class="spot">.*?>${i}</text>`), `place ${i}`);
  // text: places with numbers, buttons without numbers
  const M = metric(LATTICE_START.square);
  const html = explanationHTML(g, there(explanationData(g, 'g;0,1/4;1,0', [0.12, 0.31], 1, M)), M, 3);
  assert.match(html, /dreht es um den Drehpunkt/);
  assert.match(html, /spiegelt es an der Gleitspiegellinie/);
  assert.match(html, />zuerst B</);
  assert.match(html, />dann A</);
  // the view contains the whole arcs
  for (const id of ALL) {
    const gg = group(id);
    const d = there(PLANE_GROUPS.find((x) => x.symbol === id));
    for (const el of [...elementsInRange(gg, 1).rotationPoints, ...elementsInRange(gg, 1).lines]) {
      const z = { ...startState(), group: id, derivation: true, explain: elementKey(el) };
      const { explanation: e, view: An } = panelA(id, z, COLORS, { phase: 3 });
      for (const w of Object.values(there(e).paths)) for (const p of w.parts.flat()) {
        const q = An.toImage(p);
        assert.ok(q[0] > -1 && q[0] < 521 && q[1] > -1 && q[1] < 521, `${id} ${z.explain} (${d.system})`);
      }
    }
  }
});

test('lattice copies: elements that are only shifted copies are explained through their original', () => {
  for (const id of ALL) {
    const g = group(id);
    const e = elementsInRange(g, 2);
    for (const el of [...e.rotationPoints, ...e.lines]) {
      const v = model_(g, el);
      if (!v) continue;
      // t is a lattice vector (with centring), and t ∘ V ∘ t⁻¹ belongs to the element
      assert.ok(g.centr.some((z) => [0, 1].every((i) => Math.abs((v.t[i] - z[i]) - Math.round(v.t[i] - z[i])) < 1e-9)), `${id}: t`);
      const T = translation(v.t);
      const Tinv = translation([-v.t[0], -v.t[1]]);
      const conj = compose(T, compose(v.op, Tinv));
      assert.equal(elementKey(there(elementOfOp(g, conj))), elementKey(el), `${id}: ${elementKey(el)}`);
      assert.equal(model_(g, v.element), null, `${id}: original ${v.key_} is not itself a copy`);
    }
  }
  const k = (id: string, s: string) => { const g = group(id); return model_(g, there(derivation(g).elements.get(s)).element); };
  assert.deepEqual([there(k('p4mm', '4;1,0')).key_, there(k('p4mm', '4;1,0')).t], ['4;0,0', [1, 0]]);
  assert.deepEqual([there(k('p4mm', 'm;0,1;1,0')).key_, there(k('p4mm', 'm;0,1;1,0')).t], ['m;0,0;1,0', [0, 1]]);
  assert.deepEqual([there(k('pg', 'g;1,0;0,1')).key_, there(k('pg', 'g;1,0;0,1')).t], ['g;0,0;0,1', [1, 0]]);
  assert.deepEqual([there(k('c2mm', '2;1/2,1/2')).key_, there(k('c2mm', '2;1/2,1/2')).t], ['2;0,0', [0.5, 0.5]], 'centring');
  assert.deepEqual(there(k('p4mm', 'm;1,0;1,-1')).key_, 'm;0,0;1,-1', 'x + 1, −x: copy of the diagonals through the origin');
  // really new elements remain compositions
  assert.equal(k('p4mm', '4;1/2,1/2'), null);
  assert.equal(k('p4mm', 'm;1/2,0;0,1'), null);
  assert.equal(k('p4gm', 'g;3/4,0;0,1'), null, 'x = 3/4: no original in the cell');
  // explanation: text and drawing
  const g = group('p4mm'); const M = metric(LATTICE_START.square);
  const d = there(explanationData(g, '4;1,0', [0.12, 0.31], 1, M));
  assert.equal(d.kind, 'copy');
  const html = explanationHTML(g, d, M, 3);
  assert.match(html, /Darum ist er nur der 4-zählige Drehpunkt bei \(0, 0\), um <i>a<\/i> verschoben/);
  assert.match(html, /data-explain="4;0,0"/);
  const svg = panelA('p4mm', { ...startState(), group: 'p4mm', derivation: true, explain: '4;1,0' }, COLORS, { phase: 3 }).svg;
  for (const x of ['v', 't', 'c']) assert.match(svg, new RegExp(`class="way way-${x}"`));
  for (const i of ['0', '1', '2', '3']) assert.match(svg, new RegExp(`class="spot">.*?>${i}</text>`));
});

test('generators named in the explanation; “Where does B come from?” only if B is derived', () => {
  const M = metric(LATTICE_START.square);
  const html = (id: string, k: string) => { const g = group(id); return explanationHTML(g, there(explanationData(g, k, [0.12, 0.31], 1, M)), M, 3); };
  const a = html('p4gm', 'g;0,0;1,1');
  assert.match(a, /Erzeugende \(3\) nach ITA/);
  assert.match(a, /Erzeugende \(5\) nach ITA/);
  assert.doesNotMatch(a, /Woher kommt/, 'A and B are generators');
  const b = html('p4mm', 'g;1/2,0;1,1');
  assert.match(b, /Gittertranslation/);
  assert.match(b, /Woher kommt/, 'B = m x, x is derived');
});

test('German pronoun follows the element: “der Drehpunkt” is “er”, “die Spiegellinie” is “sie”', () => {
  const M = metric(LATTICE_START.square);
  let points = 0, lines = 0;
  for (const id of ALL) {
    const g = group(id);
    const e = elementsInRange(g, 1);
    for (const el of [...e.rotationPoints, ...e.lines]) {
      const d = explanationData(g, elementKey(el), [0.12, 0.31], 1, M);
      if (!d) continue;
      const html = explanationHTML(g, d, M, 3);
      if (d.element.type === 'rot') { points++; assert.doesNotMatch(html, /\b(Sie gehört|ist sie nur)\b/, `${id} ${elementKey(el)}`); }
      else { lines++; assert.doesNotMatch(html, /\b(Er gehört|ist er nur)\b/, `${id} ${elementKey(el)}`); }
    }
  }
  assert.ok(points > 50 && lines > 50, `${points} points, ${lines} lines`);
});

test('elementOfOp (lines from symcrys) equals the earlier calculation via the lattice period, for all operations of the search', () => {
  let lines = 0, shifted = 0;
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol);
    for (const { op } of derivation(g).node.values()) {
      const el = elementOfOp(g, op); const a = kindSoFar(op);
      if (a.kind !== 'mirror' && a.kind !== 'glide') { assert.equal(el?.type, a.kind === 'rot' ? 'rot' : undefined); continue; }
      const r = a.direction; const per = latticePeriod(g, r);
      const mu = (Math.abs(r[0]) > Math.abs(r[1]) ? a.glide[0] / r[0] : a.glide[1] / r[1]) / per;
      const mirror = Math.abs(mu - Math.round(mu)) < 1e-7;
      assert.ok(el && el.type !== 'rot');
      assert.equal(el.type, mirror ? 'mirror' : 'glide', `${d.symbol}: ${describe(op)}`);
      assert.deepEqual(el.glide, mirror ? [0, 0] : [(r[0] * per) / 2 + 0, (r[1] * per) / 2 + 0], `${d.symbol}: ${describe(op)}`);
      assert.deepEqual([el.direction, el.normal], [a.direction, a.normal], `${d.symbol}: ${describe(op)}`);
      el.glideRaw.forEach((x, i) => assert.ok(Math.abs(x - a.glide[i]) < 1e-9, `${d.symbol}: ${describe(op)}`));
      // the same point of the line, independent of the operation: the intersection with y = 0, for lines ∥ a the one
      // with x = 0
      const s = r[1] !== 0 ? -a.point[1] / r[1] : -a.point[0] / r[0];
      el.point.forEach((x, i) => assert.ok(Math.abs(x - (a.point[i] + s * r[i])) < 1e-9, `${d.symbol}: ${describe(op)}`));
      lines++;
      if (mirror && a.kind === 'glide') shifted++;
    }
  }
  assert.ok(lines > 3000 && shifted > 500, `${lines} lines, ${shifted} glide reflections on mirror lines`);
});

test('elementOfOp rejects an operation whose line cannot belong to the group, also after the search', () => {
  const g = group('pm');
  derivation(g);
  assert.throws(() => elementOfOp(g, readOp('-x+1/12,y')), /kein Vielfaches von 1\/12/);
});
