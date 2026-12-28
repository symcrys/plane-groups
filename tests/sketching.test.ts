// Drawing in the design mode: copies of the strokes, erasing, tiling by the asymmetric unit, state.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/plane-groups.ts';
import { group } from '../src/symmetry.ts';
import { copies, simplify, panelA, panelB, erase, metric } from '../src/drawing.ts';
import { startState, hashOf, applyHash, designStart, LATTICE_START } from '../src/state.ts';
import { structurePanelA, structurePanelB, fixedDetermination } from '../src/structure.ts';
import { degrees } from '../src/drawing.ts';
import { writtenOut } from '../src/orbits.ts';
import { there } from './helpers.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { Colors } from '../src/drawing.ts';
import type { AppState } from '../src/state.ts';

const F: Colors = { paper: '#fff', ink: '#000', muted: '#666', line: '#ccc', field: '#888', accent: '#00f', accent2: '#f60', upper: '#036', crystal: '#9cf', dir: ['#a0a', '#0a0', '#aa0'], fc3: '#0aa', fc4: '#e80' };

/** point in polygon (ray casting), fractional coordinates. */
function inside_(p: number[], poly: number[][]) {
  let yes = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]; const [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) yes = !yes;
  }
  return yes;
}

for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: the images of the asymmetric unit tile the cell without gaps and without overlap`, () => {
    const g = group(d.symbol);
    const polys = copies(g, g.au, 0, 1, 0).map((k) => k.points);
    // grid points with odd offsets, so that none lies on a boundary
    for (let i = 0; i < 23; i++) for (let j = 0; j < 29; j++) {
      const p = [(i + 0.317) / 23, (j + 0.581) / 29];
      const n = polys.filter((q) => inside_(p, q)).length;
      assert.equal(n, 1, `${d.symbol}: (${p.map((v) => v.toFixed(3))}) in ${n} images`);
    }
  });

  test(`${d.symbol}: a short stroke in the cell has as many copies per cell as operations`, () => {
    const g = group(d.symbol);
    const st: Vec2[] = [[0.13, 0.29], [0.17, 0.33]];
    const inCell = copies(g, st, 0, 1).filter((k) => k.points[0].every((v) => v >= 0 && v < 1));
    assert.equal(inCell.length, g.order);
    assert.equal(copies(g, st, 0, 1).filter((k) => k.preimage).length, 1);
  });
}

test('simplify strokes: a straight line becomes two points, corners stay', () => {
  const straight = Array.from({ length: 50 }, (_, i) => ([i / 100, i / 200] as Vec2));
  assert.equal(simplify(straight).length, 2);
  const corner: Vec2[] = [[0, 0], [0.1, 0], [0.2, 0], [0.2, 0.1], [0.2, 0.2]];
  assert.deepEqual(simplify(corner), [[0, 0], [0.2, 0], [0.2, 0.2]]);
});

test('filled asymmetric unit in panel A and in the pattern; link: aeFill', () => {
  const z: AppState = { ...startState(), group: 'p4mm', aeFill: true };
  assert.match(panelA('p4mm', z, F).svg, /class="drawing"/);
  assert.match(panelB('p4mm', z, F).svg, /class="drawing"/);
  assert.match(hashOf(z), /fill=1/);
  assert.doesNotMatch(panelA('p4mm', { ...z, aeFill: false }, F).svg, /class="drawing"/);
});

test('strokes in the design: copies in panel A and in the pattern, all in the colour of their atom type, not in the link', () => {
  const stroke = { points: ([[0.1, 0.2], [0.2, 0.3]] as Vec2[]), color: 2 };
  const en = { ...designStart('p4mm'), strokes: [stroke] };
  const st = { ...en, bonds: false, basis: [] };
  const r = fixedDetermination(en);
  const a = structurePanelA(st, { elements: false, cell: true, au: false, bonds: false, colors: false, fill: false, zoom: null }, F, null, null, r).svg;
  const b = structurePanelB(st, F, r, 1, { cell: true, elements: false }).svg;
  for (const [name, svg] of [['A', a], ['B', b]]) {
    const gr = svg.match(/<g class="strokes">(.*?)<\/g>/)?.[1] ?? '';
    const colors = new Set([...gr.matchAll(/stroke="([^"]+)"/g)].map((m) => m[1]));
    assert.deepEqual([...colors], [F.dir[1]], `panel ${name}: one colour (atom type 3), mirror images without their own`);
    assert.ok((gr.match(/<path /g) ?? []).length >= 8, `panel ${name}: at least 8 operations of the group`);
  }
  // other atom type, other colour; without strokes no group
  assert.match(structurePanelB({ ...st, strokes: [{ ...stroke, color: 0 }] }, F, r, 1).svg, new RegExp(`<g class="strokes"><path[^>]*stroke="${F.upper}"`));
  assert.doesNotMatch(structurePanelB({ ...st, strokes: [] }, F, r, 1).svg, /class="strokes"/);
  // “Lattice and basis” has no strokes
  assert.doesNotMatch(structurePanelB({ ...LATTICE_START.square, basis: [] }, F, null, 1).svg, /class="strokes"/);
  // link without strokes, storage with
  const z = { ...startState(), mode: ('design' as const), design: en };
  assert.doesNotMatch(hashOf(z), /strokes|0\.1,0\.2/);
});

test('erasing: only the piece run over, also on a copy, the stroke falls apart', () => {
  const M = metric({ ba: 1, gamma: degrees(90) });
  const across: Vec2[][] = [[[0.1, 0.5], [0.9, 0.5]]];
  // in the middle: two pieces, the gap as wide as the circle
  const r = erase(across, group('p1'), M, [0.5, 0.5], 0.05);
  assert.deepEqual(r, [[[0.1, 0.5], [0.45, 0.5]], [[0.55, 0.5], [0.9, 0.5]]]);
  // beside it: nothing
  assert.deepEqual(erase(across, group('p1'), M, [0.5, 0.8], 0.05), across);
  // on a lattice copy (one cell further) it acts just the same
  assert.deepEqual(erase(across, group('p1'), M, [1.5, 0.5], 0.05), r);
  // pm: erased at the mirror copy at −x, the piece is missing on the original
  const perp: Vec2[][] = [[[0.2, 0.1], [0.2, 0.9]]];
  assert.deepEqual(erase(perp, group('pm'), M, [-0.2, 0.5], 0.05), [[[0.2, 0.1], [0.2, 0.45]], [[0.2, 0.55], [0.2, 0.9]]]);
  // p4: on the copy rotated by 90°
  const g4 = group('p4');
  const copy = there(copies(g4, perp[0], 0, 1).find((k) => !k.preimage && Math.abs(k.points[0][1] - k.points[1][1]) > 0.5 === false));
  const centre: Vec2 = [(copy.points[0][0] + copy.points[1][0]) / 2, (copy.points[0][1] + copy.points[1][1]) / 2];
  assert.equal(erase(perp, g4, M, centre, 0.05).length, 2, 'p4: copy erased → original divided');
  // run over completely: stroke gone
  assert.deepEqual(erase([[[0.5, 0.5], [0.52, 0.5]]], group('p1'), M, [0.51, 0.5], 0.05), []);
});

test('bonds in the design: between the atoms of all images, switchable, in the link only if different', () => {
  const en = { ...designStart('p4mm'), basis: [{ motif: 'atom', color: 0, p: ([0.1, 0.2] as Vec2), angle: degrees(0) }] };
  const bonds = (an: boolean) => {
    const e = { ...en, bonds: an };
    const st = { ...writtenOut(e) };
    const r = fixedDetermination(e);
    return [structurePanelA(st, { elements: false, cell: true, au: false, bonds: an, colors: false }, F, null, null, r).svg, structurePanelB(st, F, r, 1).svg];
  };
  const lines = (svg: string) => (svg.match(new RegExp(`<path d="[^"]*" stroke="${F.muted}" stroke-width="1.6"`)) ?? []).length;
  for (const svg of bonds(true)) assert.equal(lines(svg), 1, 'a path with the bonds');
  for (const svg of bonds(false)) assert.equal(lines(svg), 0);
  // start value: on; the link carries the switch only if it differs, and reads it back
  assert.equal(designStart().bonds, true);
  const z = { ...startState(), mode: ('design' as const), design: en };
  assert.doesNotMatch(hashOf(z), /bonds/);
  z.design = { ...en, bonds: false };
  assert.match(hashOf(z), /bonds=0/);
  const z2 = startState(); applyHash(z2, hashOf(z));
  assert.equal(z2.design.bonds, false);
});
