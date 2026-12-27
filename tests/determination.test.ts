// Determine the symmetry of a structure (src/determination.ts): generate structures from all 17 plane groups and
// recognise them again, also with shifted origin, another cell and rotated image (concept §8). In addition the triangle
// example (concept §3.2), also with tips along a.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/plane-groups.ts';
import { group, applyTo, pointOnPosition, pos } from '../src/symmetry.ts';
import { determine } from '../src/determination.ts';
import { LATTICE_START } from '../src/state.ts';
import { metric } from '../src/drawing.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { Determination, StructureData } from '../src/determination.ts';
import type { PlaneGroup } from '../src/plane-groups.ts';
/** Structure as the tests write it down (lattice vectors and positions as pairs of numbers). */
export type TestStructure = { a: number[], b: number[], points: readonly { p: number[], kind: string }[] };

/** determine() with the structures of the tests; the tests expect a result. */
const determined = (st: TestStructure) => (determine((st as StructureData)) as Determination);

/** Motif without own symmetry: three points of different kinds around p (fractional coordinates). */
const motif = (p: Vec2): { p: Vec2, kind: string }[] => [{ d: [0, 0], kind: 'A' }, { d: [0.031, 0.007], kind: 'B' }, { d: [-0.004, 0.043], kind: 'C' }].map((m) => ({ p: [p[0] + m.d[0], p[1] + m.d[1]], kind: m.kind }));

/** Structure of the group g: motif in general position, plus isotropic points on special positions. */
function structure(id: string): TestStructure {
  const g = group(id);
  const d = (PLANE_GROUPS.find((x) => x.symbol === id) as PlaneGroup);
  const M = metric(LATTICE_START[d.system]);
  const points: { p: Vec2, kind: string }[] = [];
  for (const op of g.all) for (const m of motif([0.137, 0.291])) points.push({ p: applyTo(op, m.p), kind: m.kind });
  // a special position with its own kind (if present): orbit of a point on it
  const w = group(d.symbol).wyckoff[group(d.symbol).wyckoff.length - 1];
  if (w !== group(d.symbol).wyckoff[0]) {
    const s = pointOnPosition(g, w.b, [0.21, 0.37]);
    for (const op of g.all) points.push({ p: applyTo(op, s), kind: 'W' });
  }
  return { a: M.a, b: M.b, points };
}

/** Another cell (integral matrix U, columns = new a, b), origin shifted by o, rotated. */
function converted(st: TestStructure, U: number[][], o: number[], angle: number): TestStructure {
  const c = Math.cos(angle); const s = Math.sin(angle);
  const rot = (v: number[]) => [c * v[0] - s * v[1], s * v[0] + c * v[1]];
  const newA = [U[0][0] * st.a[0] + U[1][0] * st.b[0], U[0][0] * st.a[1] + U[1][0] * st.b[1]];
  const newB = [U[0][1] * st.a[0] + U[1][1] * st.b[0], U[0][1] * st.a[1] + U[1][1] * st.b[1]];
  const d = U[0][0] * U[1][1] - U[0][1] * U[1][0];
  const Ui = [[U[1][1] / d, -U[0][1] / d], [-U[1][0] / d, U[0][0] / d]];
  // points in the new cell: x' = U⁻¹ (x − o); collect all lattice images in the new cell
  const points: { p: number[], kind: string }[] = [];
  for (const q of st.points) for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const v = [q.p[0] + i - o[0], q.p[1] + j - o[1]];
    const x = [Ui[0][0] * v[0] + Ui[0][1] * v[1], Ui[1][0] * v[0] + Ui[1][1] * v[1]];
    if (x.every((z) => z >= -1e-9 && z < 1 - 1e-9)) points.push({ p: x, kind: q.kind });
  }
  return { a: rot(newA), b: rot(newB), points };
}

for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: recognised, also with another origin, another cell and rotated`, () => {
    const st = structure(d.symbol);
    const r0 = determined(st);
    assert.equal(r0?.symbol, d.symbol, 'standard setting');
    assert.equal(r0.order, group(d.symbol).order);
    for (const [U, o, w] of ([
      [[[1, 0], [0, 1]], [0.173, 0.411], 0.7],
      [[[1, 1], [0, 1]], [0.05, 0.62], -1.1],
      [[[0, 1], [1, 0]], [0.33, 0.29], 2.0], // axes swapped
      [[[2, 1], [1, 1]], [0.71, 0.13], 0.3],
    ] as [number[][], number[], number][])) {
      const r = determined(converted(st, U, o, w));
      assert.equal(r?.symbol, d.symbol, `U = ${JSON.stringify(U)}`);
      // the conventional cell has the same metric as the original one (up to sign)
      const l = (v: number[]) => Math.hypot(...v);
      assert.ok(Math.abs(Math.abs(r.a[0] * r.b[1] - r.a[1] * r.b[0]) - Math.abs(st.a[0] * st.b[1] - st.a[1] * st.b[0])) < 1e-6, 'area');
      assert.deepEqual([l(r.a), l(r.b)].map((x) => x.toFixed(6)).sort(), [l(st.a), l(st.b)].map((x) => x.toFixed(6)).sort());
    }
  });
}

// The letter can change: ITA allows equivalent origins (e.g. every rotation point in p2), with which the positions a–d
// swap letters. Multiplicity and site symmetry stay the same.
test('special position: after the determination the points of kind W sit on an equivalent position', () => {
  for (const d of PLANE_GROUPS) {
    const w = group(d.symbol).wyckoff[group(d.symbol).wyckoff.length - 1];
    if (w === group(d.symbol).wyckoff[0]) continue;
    const r = determined(converted(structure(d.symbol), [[1, 0], [0, 1]], [0.3, 0.6], 0));
    const p = (r.points.find((q) => q.kind === 'W') as { p: Vec2 }).p;
    const l = pos(group(d.symbol), p, 1e-6);
    assert.equal(l.multiplicity, w.n, d.symbol);
    assert.equal(l.symbol, w.sym, d.symbol);
  }
});

/** triangle with mirror line along the tip: tip in direction r (±b or ±a). */
const triangle = (c: number[], r: number[], kind: string = '') => {
  const q = [-r[1], r[0]]; // across the tip
  return [
    { p: [c[0] - 0.08 * q[0] - 0.06 * r[0], c[1] - 0.08 * q[1] - 0.06 * r[1]], kind: `E${kind}` },
    { p: [c[0] + 0.08 * q[0] - 0.06 * r[0], c[1] + 0.08 * q[1] - 0.06 * r[1]], kind: `E${kind}` },
    { p: [c[0] + 0.1 * r[0], c[1] + 0.1 * r[1]], kind: `S${kind}` },
  ];
};

test('triangle example (design concept §3.2): pm → cm → p2mg, tips along b', () => {
  const a = [1, 0]; const b = [0, 1.35];
  const level = (centrePoint: number[], kind: string) => determined({ a, b, points: [...triangle([0, 0], [0, 1]), ...triangle([0.5, 0.5], centrePoint, kind)] });
  assert.equal(level([0, 1], '2').symbol, 'pm', 'level 1: central triangle in another colour');
  assert.equal(level([0, 1], '').symbol, 'cm', 'level 2: same colour, same direction');
  const s3 = level([0, -1], '');
  assert.equal(s3.symbol, 'p2mg', 'level 3: tip in the centre reversed');
  // the triangles lie on 2c (¼, y; ¾, −y), site symmetry .m.
  const g = group('p2mg');
  const centre = s3.points.filter((q) => q.kind === 'S');
  assert.ok(centre.every((q) => Math.abs(q.p[0] - 0.25) < 1e-6 || Math.abs(q.p[0] - 0.75) < 1e-6), 'tips on x = ¼ and ¾');
  void g;
});

test('triangle example with tips along a: the same groups, axes swapped', () => {
  const a = [1.35, 0]; const b = [0, 1];
  const level = (centrePoint: number[], kind: string) => determined({ a, b, points: [...triangle([0, 0], [1, 0]), ...triangle([0.5, 0.5], centrePoint, kind)] });
  for (const [z, kind, symbol] of ([[[1, 0], '2', 'pm'], [[1, 0], '', 'cm'], [[-1, 0], '', 'p2mg']] as [number[], string, string][])) {
    const r = level(z, kind);
    assert.equal(r.symbol, symbol);
    // the conventional axis a now lies along the given b (mirror line ⊥ a according to ITA)
    assert.ok(Math.abs(r.cell[0][0]) < 1e-9, `${symbol}: a′ = ±b`);
  }
});

test('empty lattice with one point: holohedry (p2, p2mm, c2mm, p4mm, p6mm)', () => {
  const one = [{ p: [0, 0], kind: 'A' }];
  const c = Math.cos((105 * Math.PI) / 180); const s = Math.sin((105 * Math.PI) / 180);
  assert.equal(determined({ a: [1, 0], b: [1.25 * c, 1.25 * s], points: one }).symbol, 'p2');
  assert.equal(determined({ a: [1, 0], b: [0, 1.35], points: one }).symbol, 'p2mm');
  assert.equal(determined({ a: [1, 0], b: [0, 1.35], points: [...one, { p: [0.5, 0.5], kind: 'A' }] }).symbol, 'c2mm');
  assert.equal(determined({ a: [1, 0], b: [0, 1], points: one }).symbol, 'p4mm');
  assert.equal(determined({ a: [1, 0], b: [-0.5, Math.sqrt(3) / 2], points: one }).symbol, 'p6mm');
  // a rhombic lattice (vectors of equal length, 70°) is centred rectangular
  const w = (70 * Math.PI) / 180;
  assert.equal(determined({ a: [1, 0], b: [Math.cos(w), Math.sin(w)], points: one }).symbol, 'c2mm');
});
