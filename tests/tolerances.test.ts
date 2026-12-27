// Tolerances of the symmetry determination (src/determination.ts, #120): cases just beside a special metric or
// position. The smallest differences that can be entered are slider (b/a in steps of 0.01, γ of 0.5°, position of
// 0.001) and link (b/a to 0.001, γ to 0.01°, positions to 10⁻⁶; src/state.ts). Such a difference gives the lower system
// or the more general position, also where a deviation from the special metric acts only quadratically (obliquely
// placed hexagonal lattice below, #126). Rounding errors (the metric from cos and sin, 10⁻¹² relative) give the higher
// system; a distance of 10⁻⁶ from a special position counts as on it, also in a superstructure (given cell larger than
// the smallest).
//
// The expected groups are derived by hand (comments), not calculated with the code of the app (shared guide §9). The
// lattices arise as in the app with metric() (|a| = 1, |b| = b/a, angle γ).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { determine } from '../src/determination.ts';
import { PLANE_GROUPS } from '../src/plane-groups.ts';
import { group, applyTo } from '../src/symmetry.ts';
import { metric, degrees } from '../src/drawing.ts';
import { LATTICE_START } from '../src/state.ts';
import { structureSymmetry, basisPositions, isGiven } from '../src/structure.ts';

import type { Vec2, Mat2, Cartesian } from 'crystallography-shared/js/types.ts';
import type { Determination, StructurePoint } from '../src/determination.ts';
import type { BasisEntry, Structure } from '../src/motifs.ts';

/** Group of the structure in the lattice (b/a, γ in degrees) as in the app. */
function symbol(ba: number, gamma: number, points: StructurePoint[]) {
  const M = metric({ ba, gamma: degrees(gamma) });
  return determine({ a: M.a, b: M.b, points })?.symbol;
}

/** One point per cell: the group is the holohedry of the lattice. */
const ONE_POINT: StructurePoint[] = [{ p: [0, 0], kind: 'A' }];

// --------------------------------------------------------------------------- metric
// Kind of lattice from the reduced basis u, v (|u| ≤ |v|, |u·v| ≤ |u|²/2): |u| = |v| and u ⊥ v square; |u| = |v| and
// |u·v| = |u|²/2 hexagonal; u ⊥ v rectangular; |u| = |v| or 2|u·v| = |u|² centred rectangular (rhombic); otherwise
// oblique. Holohedry: p4mm, p6mm, p2mm, c2mm, p2.
for (const [name, cases] of ([
  // b/a = 1, γ = 90°: square. Beside it axes of unequal length (rectangular) or oblique ones of equal length (rhombic,
  // i.e. centred rectangular as in the test “Leeres Gitter” in determination.test.ts).
  ['square', [
    [1, 90, 'p4mm'],
    [1.01, 90, 'p2mm'], [0.99, 90, 'p2mm'], [1.001, 90, 'p2mm'],
    [1, 89.5, 'c2mm'], [1, 90.5, 'c2mm'], [1, 90.01, 'c2mm'],
  ]],
  // b/a = 1, γ = 120°: hexagonal. With b/a = 1.01 the reduced basis is a, a + b with |a + b|² = 1.0101 and a·(a + b) =
  // 0.495: not of equal length, not perpendicular, 2·0.495 ≠ 1, hence oblique (0.99 likewise). With γ = 119.5° or
  // 120.5° a, b stay of equal length: rhombic.
  ['hexagonal', [
    [1, 120, 'p6mm'],
    [1.01, 120, 'p2'], [0.99, 120, 'p2'], [1.001, 120, 'p2'],
    [1, 119.5, 'c2mm'], [1, 120.5, 'c2mm'], [1, 120.01, 'c2mm'],
  ]],
  // b/a = 2, γ = 60°: a·b = 2 cos 60° = 1 = |a|², so (b − a) ⊥ a and the lattice is primitive rectangular with a, b − a
  // (|b − a| = √3). Beside it a·(b − a) ≠ 0 and the basis a, b − a is not of equal length: oblique.
  ['schief aufgestellt, rechteckig', [
    [2, 60, 'p2mm'],
    [2.01, 60, 'p2'], [1.99, 60, 'p2'], [2, 60.5, 'p2'], [2, 59.5, 'p2'], [2, 60.01, 'p2'],
  ]],
  // b/a = √3, γ = 150°: |a + b|² = 1 + 3 + 2√3 cos 150° = 1 and a·(a + b) = 1 − 3/2 = −½, so a, a + b of equal length
  // at 120°: hexagonal. With b/a = √3 + ε the reduced basis is a, 2a + b with |2a + b|² = 1 + ε² and a·(2a + b) = ½ −
  // √3 ε/2: oblique, but only ε² away from axes of equal length (rhombic). The neighbours on the slider, 1.74 (ε² =
  // 6.3·10⁻⁵) and 1.73 (ε² = 4.2·10⁻⁶), and the link values 1.732 and 1.733 (ε² = 2.6·10⁻⁹ and 9.0·10⁻⁷) give p2. For
  // 1.732 the tolerance of the metric therefore has to be below 2.6·10⁻⁹ (#126: with 10⁻⁶, 1.732 and 1.733 gave c2mm).
  // With γ = 150.5° |a + b|² = 0.985: neither of equal length nor rhombic nor perpendicular, hence oblique. b/a = 1.24,
  // γ = 66.22°: |b − a|² − |b|² = 1 − 2 · 1.24 · cos 66.22° ≈ −2.1·10⁻⁷. b and b − a would be of equal length (rhombic)
  // at γ = arccos(1/2.48) = 66.220005…°; the link value is beside it to first order, only by chance very close. With a
  // tolerance of the metric of 10⁻⁶ it gave c2mm; oblique is right (as 1.6, 71.79° with 2.3·10⁻⁶).
  ['knapp neben rhombisch (Link)', [
    [1.24, 66.22, 'p2'], [1.6, 71.79, 'p2'],
  ]],
  ['schief aufgestellt, hexagonal', [
    [Math.sqrt(3), 150, 'p6mm'],
    [1.74, 150, 'p2'], [1.73, 150, 'p2'], [1.732, 150, 'p2'], [1.733, 150, 'p2'],
    [Math.sqrt(3), 150.5, 'p2'], [Math.sqrt(3), 149.5, 'p2'], [Math.sqrt(3), 150.01, 'p2'],
  ]],
] as [string, [number, number, string][]][])) {
  test(`metric just beside a special one (${name}): lower system, exactly on the value the higher one`, () => {
    for (const [ba, gamma, expected] of cases) assert.equal(symbol(ba, gamma, ONE_POINT), expected, `b/a = ${ba}, γ = ${gamma}°`);
  });
}

test('metric with rounding errors (10⁻¹² relative) counts as the special one', () => {
  for (const [ba, gamma, expected] of ([
    [1 + 1e-12, 90, 'p4mm'], [1 - 1e-12, 90, 'p4mm'], [1, 90 + 1e-10, 'p4mm'],
    [1 + 1e-12, 120, 'p6mm'], [1, 120 - 1e-10, 'p6mm'],
    [2 * (1 + 1e-12), 60, 'p2mm'], [Math.sqrt(3) * (1 - 1e-12), 150, 'p6mm'],
  ] as [number, number, string][])) assert.equal(symbol(ba, gamma, ONE_POINT), expected, `b/a = ${ba}, γ = ${gamma}°`);
});

// --------------------------------------------------------------------------- position
// Two kinds: A at the origin, B at a special position or just beside it. A alone has the holohedry of the lattice with
// the elements through the origin; B keeps of it only what maps it onto itself.

test('position just beside a rotation point (oblique cell, b/a = 2, γ = 150°)', () => {
  // The lattice is oblique: a·b = 2 cos 150° = −√3, reduced basis a, 2a + b with |2a + b|² = 8 − 4√3 ≈ 1.07 and a·(2a +
  // b) = 2 − √3 ≈ 0.27 (not of equal length, not perpendicular, not rhombic). Holohedry p2 with rotation points at (0,
  // 0), (½, 0), (0, ½), (½, ½). A rotation that keeps A fixed has its point c on the half lattice (2c integral); it
  // maps B onto 2c − B, which is B (modulo lattice) only if 2B is integral. So p2 exactly if B lies on a rotation
  // point, otherwise p1. Deviation along a (|a| = 1) and along b (|b| = 2). The distances are far enough from TOL that
  // the tests do not distinguish whether TOL applies to fractional coordinates or as a length; they secure the order of
  // magnitude.
  const withB = (b: Vec2) => symbol(2, 150, [{ p: [0, 0], kind: 'A' }, { p: b, kind: 'B' }]);
  for (const [b, expected] of ([
    [[0.5, 0], 'p2'], [[0, 0.5], 'p2'], [[0.5, 0.5], 'p2'],
    [[0.501, 0], 'p1'], [[0, 0.501], 'p1'], [[0.5, 0.499], 'p1'],
    [[0.500001, 0], 'p2'], [[0, 0.499999], 'p2'], [[0.500001, 0.499999], 'p2'],
  ] as [Vec2, string][])) assert.equal(withB(b), expected, `B = (${b})`);
});

test('position just beside a mirror line (oblique cell, b/a = 2, γ = 60°)', () => {
  // The lattice is rectangular with a and b − a (see above). The reflection in the line through the origin
  // perpendicular to a maps a onto −a and b = (b − a) + a onto b − 2a, i.e. (x, y) onto (−x − 2y, y); its line is x =
  // −y, e.g. B = (0.7, 0.3) ≡ (−0.3, 0.3). The rotation about the origin and the reflection perpendicular to b − a map
  // B = a + 0.3 (b − a) onto −0.3 (b − a), which is not B: group pm. Beside the line p1 remains.
  const withB = (b: Vec2) => symbol(2, 60, [{ p: [0, 0], kind: 'A' }, { p: b, kind: 'B' }]);
  for (const [b, expected] of ([
    [[0.7, 0.3], 'pm'],
    [[0.701, 0.3], 'p1'], [[0.7, 0.299], 'p1'],
    [[0.700001, 0.3], 'pm'], [[0.7, 0.299999], 'pm'],
  ] as [Vec2, string][])) assert.equal(withB(b), expected, `B = (${b})`);
});

test('position just beside a mirror line in the rectangular lattice: multiplicity as in the key data', () => {
  // “Lattice and basis” with b/a = 1.35, γ = 90°: one atom at the origin (holohedry p2mm), in addition the four images
  // of an atom of another colour at (δ, 0.3) under p2mm. With δ = 0.001 (step of the slider) this is a general position
  // (multiplicity 4), with δ = 10⁻⁶ the images coincide in pairs, the atom lies on the mirror line x = 0 (multiplicity
  // 2). The group stays p2mm.
  const g = group('p2mm');
  const st = (delta: number): Structure => ({
    ba: 1.35, gamma: degrees(90),
    basis: [
      ({ motif: 'atom', color: 0, p: [0, 0] } as BasisEntry),
      ...g.all.map((op) => ({ motif: 'atom', color: 1, p: applyTo(op, [delta, 0.3]) } as BasisEntry)),
    ],
  });
  for (const [delta, foldness] of ([[0, 2], [0.001, 4], [1e-6, 2]] as [number, number][])) {
    const s = st(delta);
    const r = (structureSymmetry(s) as Determination);
    assert.equal(r.symbol, 'p2mm', `δ = ${delta}`);
    const positions = basisPositions(s, r);
    assert.equal(positions[0].multiplicity, 1, `δ = ${delta}: atom at the origin`);
    assert.ok(positions.slice(1).every((l) => l.multiplicity === foldness), `δ = ${delta}: multiplicity ${positions.slice(1).map((l) => l.multiplicity)}, expected ${foldness}`);
  }
});

// --------------------------------------------------------------------------- scaling
test('scaling: a and b with a common factor give the same group, cell and the same origin', () => {
  for (const d of PLANE_GROUPS) {
    // structure of the group: orbit of a motif without own symmetry (three points of different kinds) in general
    // position, as in determination.test.ts
    const g = group(d.symbol);
    const M = metric(LATTICE_START[d.system]);
    const points: StructurePoint[] = [];
    for (const op of g.all) {
      for (const [dp, kind] of ([[[0, 0], 'A'], [[0.031, 0.007], 'B'], [[-0.004, 0.043], 'C']] as [Vec2, string][])) {
        points.push({ p: applyTo(op, [0.137 + dp[0], 0.291 + dp[1]]), kind });
      }
    }
    const r0 = (determine({ a: M.a, b: M.b, points }) as Determination);
    assert.equal(r0.symbol, d.symbol);
    for (const f of [1e3, 1e-3, 7.3]) {
      const times = (v: Cartesian<Vec2>) => ([f * v[0], f * v[1]] as Cartesian<Vec2>);
      const r = (determine({ a: times(M.a), b: times(M.b), points }) as Determination);
      assert.equal(r?.symbol, d.symbol, `${d.symbol}, factor ${f}`);
      // cell up to rounding errors (the entries are not always exactly integral, #125)
      assert.ok(r.cell.every((z, i) => z.every((x, j) => Math.abs(x - r0.cell[i][j]) < 1e-9)), `${d.symbol}, factor ${f}: cell ${JSON.stringify(r.cell)}`);
      assert.ok(r.origin.every((x, i) => Math.abs(x - r0.origin[i]) < 1e-9), `${d.symbol}, factor ${f}: origin`);
      for (const k of (['a', 'b'] as const)) {
        assert.ok(r[k].every((x, i) => Math.abs(x - f * r0[k][i]) < 1e-9 * Math.max(1, f)), `${d.symbol}, factor ${f}: ${k}`);
      }
    }
  }
});

test('scaling of the lattice alone: one point per cell keeps the holohedry', () => {
  // The tolerance of the metric has to act relative to the size of the cell: with an absolute tolerance a small lattice
  // would show too much symmetry, a large one too little. The holohedries of the start lattices of the app: oblique p2,
  // rectangular p2mm, square p4mm, hexagonal p6mm.
  for (const [sys, expected] of ([
    ['oblique', 'p2'], ['rectangular', 'p2mm'], ['square', 'p4mm'], ['hexagonal', 'p6mm'],
  ] as [keyof typeof LATTICE_START, string][])) {
    const M = metric(LATTICE_START[sys]);
    for (const f of [1e3, 1e-3, 7.3]) {
      const times = (v: Cartesian<Vec2>) => ([f * v[0], f * v[1]] as Cartesian<Vec2>);
      assert.equal(determine({ a: times(M.a), b: times(M.b), points: ONE_POINT })?.symbol, expected, `${sys}, factor ${f}`);
    }
  }
});

test('a cell with rounding errors counts as the given one (c2mm in the standard setting, #125)', () => {
  // Atoms on the orbit of a general point of c2mm, lattice as at the start of the app: the group is c2mm, the
  // conventional cell the given one. determine() returns here a cell like [[1, 0], [0, 0.9999999999999999]] or [[1,
  // 5.6·10⁻¹⁷], [0, 1]]; with an exact comparison panel A additionally drew a′, b′ over a, b.
  const g = group('c2mm');
  const M = metric(LATTICE_START.rectangular);
  for (const q of ([[0.137, 0.291], [0.083, 0.417]] as Vec2[])) {
    const r = (determine({ a: M.a, b: M.b, points: g.all.map((op) => ({ p: applyTo(op, q), kind: 'A' })) }) as Determination);
    assert.equal(r.symbol, 'c2mm', String(q));
    assert.ok(r.cell.every((z, i) => z.every((x, j) => Math.abs(x - (i === j ? 1 : 0)) < 1e-12)), `${q}: cell ${JSON.stringify(r.cell)}`);
    assert.ok(isGiven(r), `${q}: given cell`);
  }
});

// --------------------------------------------------------------------------- superstructure
// The given cell is a multiple of the smallest one; the positions stand with 6 places as in the link (#126). The
// translations then carry deviations of about 10⁻⁶ and must falsify neither the metric of the smallest cell nor the
// origin.

const sixPlaces = (x: number) => Math.round(x * 1e6) / 1e6;

test('superstructure with positions to 6 places: smallest cell with the right metric', () => {
  // a = b = 1, γ = 120°, atoms at y = 0, 1/3, 2/3: smallest cell a, u = b/3 (|u|² = 1/9, a·u = −1/6). Reduced u, v = a
  // + u with |v|² = 1 + 1/9 − 1/3 = 7/9 and u·v = −1/6 + 1/9 = −1/18 = −|u|²/2: rhombic, c2mm. a = b = 1, γ = 120°,
  // atoms at y = k/6: u = b/6 (|u|² = 1/36, a·u = −1/12), v = a + 3u with u·v = −1/12 + 3/36 = 0 and |v|² = 1 + 9/36 −
  // 1/2 = 3/4 ≠ |u|²: rectangular, p2mm.
  for (const [n, expected] of ([[3, 'c2mm'], [6, 'p2mm']] as [number, string][])) {
    const points = Array.from({ length: n }, (_, k) => ({ p: [0, sixPlaces(k / n)], kind: 'A' } as StructurePoint));
    assert.equal(symbol(1, 120, points), expected, `y = k/${n}`);
  }
});

test('superstructure of every plane group with positions to 6 places: the same group, cell and origin as the structure itself', () => {
  // The structure is the same as in the standard setting (origin 0, 0), only the given cell S (columns a′, b′ in
  // fractional coordinates of the standard cell) is larger, also oblique. Expected, by hand: the same group; the
  // conventional cell spans the same lattice as the standard cell, i.e. S⁻¹ in the given cell up to an integral matrix
  // with determinant ±1 (hexagonal also another basis of the same lattice is allowed); the origin is a lattice point.
  // Motif of three points of different kinds in general position as above.
  const cells: Mat2[] = [[[2, 0], [0, 1]], [[1, 0], [0, 3]], [[2, 0], [0, 2]], [[1, 0], [0, 6]], [[3, 0], [0, 2]], [[2, 1], [0, 1]], [[1, -1], [1, 1]]];
  const mv = (m: Mat2, v: Vec2): Vec2 => [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]];
  const invers = (m: Mat2): Mat2 => { const dt = m[0][0] * m[1][1] - m[0][1] * m[1][0]; return [[m[1][1] / dt, -m[0][1] / dt], [-m[1][0] / dt, m[0][0] / dt]]; };
  const integral = (x: number) => Math.abs(x - Math.round(x)) < 1e-6;
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol);
    const M = metric(LATTICE_START[d.system]);
    for (const S of cells) {
      const n = Math.round(Math.abs(S[0][0] * S[1][1] - S[0][1] * S[1][0]));
      const Si = invers(S);
      // lattice points of the standard cell in the given one: all k·(1, 0) + l·(0, 1) with fractional coordinates in
      // [0, 1)
      const offset_: Vec2[] = [];
      for (let k = -6; k <= 6; k++) for (let l = -6; l <= 6; l++) {
        const w = (mv(Si, [k, l]).map((x) => x - Math.floor(x + 1e-12)) as Vec2);
        if (!offset_.some((u) => Math.abs(u[0] - w[0]) < 1e-9 && Math.abs(u[1] - w[1]) < 1e-9)) offset_.push(w);
      }
      assert.equal(offset_.length, n, `${JSON.stringify(S)}: ${n} lattice points per given cell`);
      const points: StructurePoint[] = [];
      for (const op of g.all) {
        for (const [dp, kind] of ([[[0, 0], 'A'], [[0.031, 0.007], 'B'], [[-0.004, 0.043], 'C']] as [Vec2, string][])) {
          const p = mv(Si, applyTo(op, [0.083 + dp[0], 0.417 + dp[1]]));
          for (const w of offset_) points.push({ p: ([p[0] + w[0], p[1] + w[1]].map(sixPlaces) as Vec2), kind });
        }
      }
      const cart = (f: Vec2) => ([f[0] * M.a[0] + f[1] * M.b[0], f[0] * M.a[1] + f[1] * M.b[1]] as Cartesian<Vec2>);
      const r = determine({ a: cart([S[0][0], S[1][0]]), b: cart([S[0][1], S[1][1]]), points });
      const case_ = `${d.symbol} in ${JSON.stringify(S)}`;
      assert.equal(r?.symbol, d.symbol, case_);
      const Z = (r as Determination).cell;
      // standard cell in the conventional one: Z⁻¹ · S⁻¹ integral with determinant ±1
      const Zi = invers(Z);
      const U = [0, 1].map((k) => [0, 1].map((l) => Zi[k][0] * Si[0][l] + Zi[k][1] * Si[1][l]));
      assert.ok(U.flat().every(integral) && Math.abs(Math.abs(U[0][0] * U[1][1] - U[0][1] * U[1][0]) - 1) < 1e-6, `${case_}: cell ${JSON.stringify(Z)}`);
      assert.ok(mv(Zi, (r as Determination).origin).every((x) => Math.abs(x - Math.round(x)) < 1e-4), `${case_}: origin ${(r as Determination).origin}`);
    }
  }
});
