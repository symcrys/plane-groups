// Orbits of motifs, representatives and conversion to the conventional cell (#121; since #136 for the mode “design a
// pattern”).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/plane-groups.ts';
import { group, pointOnPosition } from '../src/symmetry.ts';
import { metric, cart, degrees } from '../src/drawing.ts';
import { LATTICE_START, STRUCTURE_RANGE } from '../src/state.ts';
import { PRESETS } from '../src/presets.ts';
import { MOTIFS, chiral } from '../src/motifs.ts';
import { structureSymmetry, isGiven, designHTML, fixedDetermination } from '../src/structure.ts';
import { orientation, fromOrientation, motifOrbit, writeOut, representative, sameMotif, convert, representable, imagesWithOperation, imageUnder, representativeOf, notFittingPosition, visibleOp, switchGroup, overlay, adoptionFrom } from '../src/orbits.ts';
import { basisText, readBasis } from '../src/state.ts';

import type { Mat2, Vec2 } from 'crystallography-shared/js/types.ts';

import type { BasisEntry, Structure } from '../src/motifs.ts';
import type { Determination } from '../src/determination.ts';

const COLORS: import('../src/drawing.ts').Colors = { paper: '#fff', ink: '#000', muted: '#888', line: '#ccc', field: '#888', accent: '#a00', accent2: '#0a0', upper: '#00a', crystal: '#eef', dir: ['#a0a', '#0aa', '#aa0'], fc3: '#333', fc4: '#444' };
/** Symmetry of a structure (the tests always expect a result). */
const symmetry = (s: Structure) => (structureSymmetry(s) as Determination);
/** general position: the Wyckoff position with the largest multiplicity. */
const general = (g: import('../src/symmetry.ts').Group) => g.wyckoff.reduce((a, w) => (w.n > a.n ? w : a));
/** equal sets of motifs (each found in the other set, equally many). */
const equalSets = (a: BasisEntry[], b: BasisEntry[]) => a.length === b.length && a.every((x) => b.some((y) => sameMotif(x, y, 1e-6)));

test('orientation: angle and reflection there and back', () => {
  for (const w of [0, 17, 90, 135, 200, 359.5]) for (const mirror of [false, true]) {
    const e = { angle: degrees(w), ...(mirror ? { mirror: (true as const) } : {}) };
    const z = fromOrientation(orientation(e), 'flag');
    assert.ok(Math.abs(z.angle - w) < 1e-9, `${w}° ${mirror}`);
    assert.equal(Boolean(z.mirror), mirror);
    // achiral motif: the mirroring is dropped, the angle stays
    assert.equal(fromOrientation(orientation(e), 'triangle').mirror, undefined);
  }
  // by hand: rotation by 90° (clockwise, y downwards) maps (1, 0) onto (0, 1)
  assert.deepEqual(orientation({ angle: degrees(90) }).map((z) => z.map((x) => Math.round(x))), [[0, -1], [1, 0]]);
});

test('orbit of a flag in general position: as many images as the multiplicity according to ITA, and the determination gives the group', () => {
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol);
    const lattice = LATTICE_START[d.system];
    const M = metric(lattice);
    const w = general(g);
    const e: BasisEntry = { motif: 'flag', color: 0, p: pointOnPosition(g, w.b, [0.137, 0.291]), angle: degrees(17) };
    const orbit = motifOrbit(g, M, e);
    assert.equal(orbit.length, w.n, d.symbol);
    assert.deepEqual(orbit[0].p, e.p, `${d.symbol}: the first image is the representative`);
    assert.equal(orbit.filter((b) => b.mirror).length, ['p1', 'p2', 'p3', 'p4', 'p6'].includes(d.symbol) ? 0 : w.n / 2, `${d.symbol}: half mirrored if the group contains reflections`);
    const r = symmetry({ ...lattice, basis: orbit });
    assert.equal(r.symbol, d.symbol);
    assert.ok(isGiven(r), `${d.symbol}: the given cell is the conventional one, origin as in ITA`);
  }
});

test('every Wyckoff position of all 17 groups: an atom on it has as many images as its multiplicity, the group stays', () => {
  let n = 0;
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol);
    const lattice = LATTICE_START[d.system];
    const M = metric(lattice);
    // a flag in general position keeps the group fixed, the atom (symmetry ∞m) fits every position
    const flag = motifOrbit(g, M, { motif: 'flag', color: 0, p: pointOnPosition(g, general(g).b, [0.137, 0.291]), angle: degrees(17) });
    for (const w of g.wyckoff) {
      const atom = motifOrbit(g, M, { motif: 'atom', color: 1, p: pointOnPosition(g, w.b, [0.21, 0.37]), angle: degrees(0) });
      assert.equal(atom.length, w.n, `${d.symbol} ${w.b}`);
      assert.equal(symmetry({ ...lattice, basis: [...flag, ...atom] }).symbol, d.symbol, `${d.symbol} ${w.b}`);
      n++;
    }
  }
  assert.equal(n, 72, 'Wyckoff positions of all 17 plane groups (ITA)');
});

test('coinciding images: equal ones once; if the own symmetry does not fit the position, the different ones all stay', () => {
  const R = LATTICE_START.rectangular; const MR = metric(R);
  const S = LATTICE_START.oblique; const MS = metric(S);
  // p2, position 1a (0, 0): pinwheel 2 fits (symmetry 2), flag does not
  const w2 = motifOrbit(group('p2'), MS, { motif: 'w2', color: 0, p: [0, 0], angle: degrees(40) });
  assert.equal(w2.length, 1);
  assert.equal(symmetry({ ...S, basis: w2 }).symbol, 'p2');
  const f = motifOrbit(group('p2'), MS, { motif: 'flag', color: 0, p: [0, 0], angle: degrees(40) });
  assert.equal(f.length, 2, 'the image of the identity and the one rotated by 180°: different, at the same place');
  assert.deepEqual(f.map((b) => [b.angle, b.mirror]), [[40, undefined], [220, undefined]]);
  assert.equal(notFittingPosition(group('p2'), MS, { motif: 'flag', color: 0, p: [0, 0], angle: degrees(40) }), true);
  // pm, position 1a (0, y) on the mirror line: an isosceles triangle fits only if its mirror line lies on the line. The
  // line runs in direction b (horizontal); the own mirror line of the triangle is its y axis, horizontal after 90°. (At
  // 0° it would be vertical; a single triangle would then give pm in another setting, hence 45°.)
  const across = motifOrbit(group('pm'), MR, { motif: 'triangle', color: 0, p: [0, 0.3], angle: degrees(90) });
  const oblique = motifOrbit(group('pm'), MR, { motif: 'triangle', color: 0, p: [0, 0.3], angle: degrees(45) });
  assert.deepEqual([across.length, oblique.length], [1, 2], 'one image if fittingly oriented, otherwise also the mirror image');
  assert.equal(symmetry({ ...R, basis: across }).symbol, 'pm');
});

test('images of a rotated, mirrored flag in p4: angles further by 90° each, never mirrored', () => {
  const Q = LATTICE_START.square;
  const orbit = motifOrbit(group('p4'), metric(Q), { motif: 'flag', color: 2, p: [0.1, 0.3], angle: degrees(10), mirror: true, size: 0.2 });
  assert.deepEqual(orbit.map((b) => Number(b.angle)).sort((a, b) => a - b), [10, 100, 190, 280]);
  assert.ok(orbit.every((b) => b.mirror && b.color === 2 && b.size === 0.2), 'rotations keep reflection, colour and size');
});

/**
 * number of orbits of the converted presets, by hand: triangle example level 3 (p2mg) one triangle on a mirror line
 * (2c), herringbone (p2gg) one brick in general position (4c), offset by a third (p2) one brick on a rotation point in
 * the smaller cell, basket weave (p4gm) two bricks per conventional cell of different direction on the mirror lines
 * (4c), one orbit.
 */
const ORBITS: Record<string, number> = { triangle3: 1, herringbone: 1, third: 1, weave: 1 };

test('representatives: from every preset, converted to the conventional cell, one motif per orbit; written out the same structure', () => {
  const changed = [];
  for (const v of PRESETS) {
    const st = { ba: v.lattice.ba, gamma: v.lattice.gamma, basis: v.basis };
    const r = symmetry(st);
    const u = convert(st, r);
    if (!isGiven(r)) changed.push(v.id);
    // the metric stays in the range of the sliders, the size of the motifs too
    assert.ok(u.ba >= STRUCTURE_RANGE.ba[0] && u.ba <= STRUCTURE_RANGE.ba[1] && u.gamma >= STRUCTURE_RANGE.gamma[0] && u.gamma <= STRUCTURE_RANGE.gamma[1], `${v.id}: ${u.ba}, ${u.gamma}`);
    assert.ok(u.basis.every((e) => (e.size as number) >= STRUCTURE_RANGE.size[0] && (e.size as number) <= STRUCTURE_RANGE.size[1]), v.id);
    // afterwards the group stands in the new cell in the setting of ITA
    const r2 = symmetry(u);
    assert.equal(r2.symbol, v.expected, v.id);
    assert.ok(isGiven(r2), `${v.id}: cell ${JSON.stringify(r2.cell)}, origin ${r2.origin}`);
    // one representative per orbit (number of orbits by hand: below and in the test “number of orbits”)
    const g = group(v.expected); const M = metric(u);
    const vt = representative(g, M, u.basis);
    assert.ok(equalSets(writeOut(g, M, vt), u.basis), `${v.id}: written out as before`);
    if (ORBITS[v.id] !== undefined) assert.equal(vt.length, ORBITS[v.id], `${v.id}: orbits`);
  }
  assert.deepEqual(changed.sort(), ['herringbone', 'third', 'triangle3', 'weave'], 'presets with another cell or another origin');
});

test('conversion from the primitive to the centred cell: the representatives supplement the images under the centring', () => {
  // rectangular lattice b/a = 1.35 with atoms in (0, 0) and (½, ½) (c2mm), described in the primitive cell a_p = (a +
  // b)/2, b_p = (b − a)/2: |a_p| = |b_p|, cos γ = (1.35² − 1)/(1.35² + 1); one atom per cell (by hand)
  const gamma = degrees((Math.acos((1.35 ** 2 - 1) / (1.35 ** 2 + 1)) * 180) / Math.PI);
  const st = { ba: 1, gamma, basis: [{ motif: 'atom', color: 0, p: ([0, 0] as import('crystallography-shared/js/types.ts').Vec2), angle: degrees(0) }] };
  const r = symmetry(st);
  assert.equal(r.symbol, 'c2mm');
  assert.equal(isGiven(r), false);
  const u = convert(st, r);
  assert.ok(Math.abs(u.gamma - 90) < 1e-9 && (Math.abs(u.ba - 1.35) < 1e-9 || Math.abs(u.ba - 1 / 1.35) < 1e-9), `${u.ba}, ${u.gamma}`);
  const M = metric(u);
  const full = writeOut(group('c2mm'), M, representative(group('c2mm'), M, u.basis));
  assert.equal(full.length, 2, 'two atoms in the centred cell');
  const r2 = symmetry({ ...u, basis: full });
  assert.equal(r2.symbol, 'c2mm');
  assert.ok(isGiven(r2));
});

test('conversion from other cells: afterwards the group according to ITA in the new cell, image only rotated, not mirrored', () => {
  // Structure of every group (flag in general position) described in another cell P; P may be a supercell. The new
  // representation turns b′ to the horizontal: angle of the motifs minus angle of b′ (by hand).
  const cells: Mat2[] = [[[1, 0], [0, 1]], [[1, 1], [0, 1]], [[1, 0], [1, 1]], [[-1, 0], [0, -1]], [[1, -1], [0, 1]], [[0, 1], [-1, 0]], [[2, 0], [0, 1]], [[1, 0], [0, 2]]];
  let links = 0; let n = 0;
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol); const latticeP = LATTICE_START[d.system]; const M = metric(latticeP);
    const orbit = motifOrbit(g, M, { motif: 'flag', color: 0, p: pointOnPosition(g, general(g).b, [0.137, 0.291]), angle: degrees(17) });
    for (const P of cells) {
      const A = cart(M, [P[0][0], P[1][0]]); const B = cart(M, [P[0][1], P[1][1]]);
      const la = Math.hypot(...A); const lb = Math.hypot(...B);
      const ba = lb / la; const gamma = (Math.acos((A[0] * B[0] + A[1] * B[1]) / (la * lb)) * 180) / Math.PI;
      if (ba < STRUCTURE_RANGE.ba[0] || ba > STRUCTURE_RANGE.ba[1] || gamma < STRUCTURE_RANGE.gamma[0] || gamma > STRUCTURE_RANGE.gamma[1]) continue;
      if (A[0] * B[1] - A[1] * B[0] >= 0) continue; // only cells that metric() shows without reflection
      const det = P[0][0] * P[1][1] - P[0][1] * P[1][0];
      const fresh_ = (q: Vec2): Vec2 => [(P[1][1] * q[0] - P[0][1] * q[1]) / det, (-P[1][0] * q[0] + P[0][0] * q[1]) / det];
      const phi = (Math.atan2(B[1], B[0]) * 180) / Math.PI;
      const basis: BasisEntry[] = [];
      for (const e of orbit) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        const x = fresh_([e.p[0] + i, e.p[1] + j]);
        if (x.every((v) => v >= -1e-9 && v < 1 - 1e-9)) basis.push({ ...e, p: x, angle: degrees((((Number(e.angle) - phi) % 360) + 360) % 360) });
      }
      const st = { ba, gamma: degrees(gamma), basis };
      const r = symmetry(st);
      assert.equal(r.symbol, d.symbol, `${d.symbol} in ${JSON.stringify(P)}`);
      if (r.cell[0][0] * r.cell[1][1] - r.cell[0][1] * r.cell[1][0] < 0) links++;
      const u = convert(st, r);
      const r2 = symmetry(u);
      assert.equal(r2.symbol, d.symbol);
      assert.ok(isGiven(r2), `${d.symbol} in ${JSON.stringify(P)}: afterwards cell ${JSON.stringify(r2.cell)}, origin ${r2.origin}`);
      // the same flag (the first) is mirrored after the conversion as before
      assert.equal(Boolean(u.basis[0].mirror), Boolean(basis[0].mirror), `${d.symbol} in ${JSON.stringify(P)}: not mirrored`);
      n++;
    }
  }
  assert.ok(n >= 80, `${n} cases`);
  assert.ok(links > 0, 'among them cases where the determination returns a left-handed cell');
});

test('conversion: hexagonal cell a, a + b at γ = 60° (handedness otherwise depends on rounding)', () => {
  // p6, flag in general position; the same structure in the cell a, a + b (γ = 60°)
  const g = group('p6'); const M = metric(LATTICE_START.hexagonal);
  const orbit = motifOrbit(g, M, { motif: 'flag', color: 0, p: [0.137, 0.291], angle: degrees(17) });
  for (const gamma of [60, 60.00000000000001]) {
    // new positions: x = x′ + y′·(0)… by hand: a′ = a, b′ = a + b ⇒ x = x′ + y′, y = y′ ⇒ x′ = x − y, y′ = y
    const B = cart(M, [1, 1]); const phi = (Math.atan2(B[1], B[0]) * 180) / Math.PI;
    const basis: BasisEntry[] = orbit.map((e) => ({ ...e, p: ([((e.p[0] - e.p[1]) % 1 + 1) % 1, e.p[1]] as Vec2), angle: degrees((((Number(e.angle) - phi) % 360) + 360) % 360) }));
    const st = { ba: 1, gamma: degrees(gamma), basis };
    const r = symmetry(st);
    assert.equal(r.symbol, 'p6');
    const u = convert(st, r);
    assert.ok(u.basis.every((e) => !e.mirror), `γ = ${gamma}: p6 has no reflections, the image must not be mirrored`);
    assert.ok(isGiven(symmetry(u)), `γ = ${gamma}`);
  }
});

test('conversion: rectangular groups with swapped axes (the determination often returns a left-handed cell)', () => {
  // Structure in the standard setting (b/a = 1/q > 1), then described with swapped axes: positions (x, y) → (y, x), b/a
  // = q < 1. This is the mirror image at the diagonal (by hand): motifs reoriented with K = [[0, 1], [1, 0]], size
  // scaled by q (the new length |a| is the old |b|).
  const K: Mat2 = [[0, 1], [1, 0]];
  const times: (A: Mat2, B: Mat2) => Mat2 = (A, B) => [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]], [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]];
  let links = 0;
  for (const s of ['pm', 'pg', 'cm', 'p2mm', 'p2mg', 'p2gg', 'c2mm']) {
    const g = group(s);
    for (const q of [0.5, 0.62, 0.741, 0.9]) {
      const M0 = metric({ ba: 1 / q, gamma: degrees(90) });
      const standard = motifOrbit(g, M0, { motif: 'flag', color: 0, size: 0.1, p: pointOnPosition(g, general(g).b, [0.137, 0.291]), angle: degrees(17) });
      const latticeP = { ba: q, gamma: degrees(90) };
      const orbit: BasisEntry[] = standard.map((e) => ({ motif: e.motif, color: e.color, p: ([e.p[1], e.p[0]] as Vec2), size: 0.1 * q, ...fromOrientation(times(K, orientation(e)), e.motif) }));
      const r = symmetry({ ...latticeP, basis: orbit });
      assert.equal(r.symbol, s);
      if (r.cell[0][0] * r.cell[1][1] - r.cell[0][1] * r.cell[1][0] < 0) links++;
      const u = convert({ ...latticeP, basis: orbit }, r);
      // the same first flag is mirrored afterwards as before
      assert.equal(Boolean(u.basis[0].mirror), Boolean(orbit[0].mirror), `${s} ${q}`);
      assert.ok(isGiven(symmetry(u)), `${s} ${q}`);
    }
  }
  assert.ok(links > 0, 'among them left-handed cells of the determination');
});

test('representatives after a link: coordinates rounded to 6 places coincide', () => {
  // coordinates without small denominator; the link address rounds (coordText), images such as x − y then deviate by
  // ~1e-6
  for (const s of ['p3', 'p6', 'p3m1', 'p31m', 'p6mm', 'p4gm']) {
    const g = group(s); const latticeP = LATTICE_START[g.data.system]; const M = metric(latticeP);
    const orbit = motifOrbit(g, M, { motif: 'flag', color: 0, p: [0.1234567, 0.2987654], angle: degrees(17) });
    const read_ = readBasis(basisText(orbit));
    assert.equal(representative(g, M, read_).length, 1, s);
    assert.equal(writeOut(g, M, representative(g, M, read_)).length, orbit.length, s);
  }
});

test('tolerances: orbit and determination equal (a pinwheel 2 2e-6 beside the rotation point stays one image)', () => {
  const S = LATTICE_START.oblique;
  const f = motifOrbit(group('p2'), metric(S), { motif: 'w2', color: 0, p: [2e-6, 0], angle: degrees(10) });
  assert.equal(f.length, 1);
  assert.equal(symmetry({ ...S, basis: f }).symbol, 'p2');
});

test('orbit: lattice does not fit the system → error instead of wrong orientation', () => {
  assert.throws(() => motifOrbit(group('p4'), metric(LATTICE_START.rectangular), { motif: 'flag', color: 0, p: [0.1, 0.2], angle: degrees(0) }), /passt nicht/);
});

test('representable: metric and size in the range of the sliders', () => {
  const B = { ba: STRUCTURE_RANGE.ba, gamma: STRUCTURE_RANGE.gamma, size: STRUCTURE_RANGE.size };
  const e: BasisEntry = { motif: 'brick', color: 0, p: [0, 0], angle: degrees(0) };
  assert.equal(representable({ ba: 1, gamma: 90, basis: [e] }, B), true);
  assert.equal(representable({ ba: 2.5, gamma: 90, basis: [e] }, B), false, 'b/a too large');
  assert.equal(representable({ ba: 1, gamma: 40, basis: [e] }, B), false, 'γ too small');
  assert.equal(representable({ ba: 1, gamma: 90, basis: [{ ...e, size: 1.2 }] }, B), false, 'motif too large');
  assert.equal(representable({ ba: 1, gamma: 90, basis: [{ ...e, size: 0.01 }] }, B), false, 'motif too small');
  // converted presets can all be represented
  for (const v of PRESETS) {
    const st = { ba: v.lattice.ba, gamma: v.lattice.gamma, basis: v.basis };
    assert.ok(representable(convert(st, symmetry(st)), B), v.id);
  }
});

test('representatives: number of orbits for known structures', () => {
  // kagome in p6mm: three atoms on 3c, one orbit; h-BN in p3m1: two orbits (B and N different); graphene: 2b, one orbit
  for (const [id, n] of ([['kagome', 1], ['hbn', 2], ['graphene', 1], ['lieb', 2], ['triangle2', 1], ['triangle1', 2]] as [string, number][])) {
    const v = (PRESETS.find((x) => x.id === id) as import('../src/presets.ts').Preset);
    assert.equal(representative(group(v.expected), metric(v.lattice), v.basis).length, n, id);
  }
});

test('representatives: almost symmetric positions (within the tolerance of the determination) coincide completely', () => {
  // p2mm, atom almost on the mirror line x = 0 and its image; in addition a second atom 5e-5 beside the image of a
  // first one
  const R = LATTICE_START.rectangular; const M = metric(R); const g = group('p2mm');
  const basis: BasisEntry[] = [
    { motif: 'atom', color: 0, p: [0.00004, 0.3], angle: degrees(0) },
    { motif: 'atom', color: 0, p: [0.99996, 0.7], angle: degrees(0) },
    { motif: 'flag', color: 1, p: [0.2, 0.3], angle: degrees(10) },
    { motif: 'flag', color: 1, p: [0.80005, 0.3], angle: degrees(170), mirror: true },
  ];
  const vt = representative(g, M, basis);
  assert.equal(vt.length, 2, 'one representative per orbit');
  assert.ok(vt[0].p[0] === 0 && Math.abs(vt[0].p[1] - 0.3) < 1e-12, `snapped onto the mirror line: ${vt[0].p}`);
  assert.equal(writeOut(g, M, vt).length, 2 + 4, 'atom on the mirror line: 2 images; flag general: 4');
  assert.equal(symmetry({ ...R, basis: writeOut(g, M, vt) }).symbol, 'p2mm');
});

test('representatives in a smaller group than the determined one: more orbits, the same structure', () => {
  const v = (PRESETS.find((x) => x.id === 'kagome') as import('../src/presets.ts').Preset);
  const M = metric(v.lattice);
  for (const [s, n] of ([['p6mm', 1], ['p6', 1], ['p3', 1], ['p2', 3], ['p1', 3]] as [string, number][])) {
    const vt = representative(group(s), M, v.basis);
    assert.equal(vt.length, n, s);
    assert.ok(equalSets(writeOut(group(s), M, vt), v.basis), s);
  }
});

test('motifs: mirroring in the result only for chiral motifs', () => {
  const g = group('p4mm'); const M = metric(LATTICE_START.square);
  for (const motif of Object.keys(MOTIFS)) {
    const orbit = motifOrbit(g, M, { motif: motif, color: 0, p: [0.13, 0.29], angle: degrees(5) });
    assert.equal(orbit.some((b) => b.mirror), chiral(motif), motif);
  }
});

test('image and representative: representativeOf inverts imageUnder, for all operations of all 17 groups', () => {
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol); const M = metric(LATTICE_START[d.system]);
    for (const e of ([
      { motif: 'flag', color: 1, p: [0.137, 0.291], angle: degrees(17) },
      { motif: 'w3', color: 0, p: [0.4, 0.05], angle: degrees(200), mirror: true, size: 0.2 },
    ] as BasisEntry[])) {
      g.all.forEach((op) => {
        const v = representativeOf(op, M, imageUnder(op, M, e));
        assert.ok(sameMotif(v, e, 1e-9) && Boolean(v.mirror) === Boolean(e.mirror), `${d.symbol}`);
      });
      // imagesWithOperation: every image is the image under its operation
      for (const { image: image, op } of imagesWithOperation(g, M, e)) assert.ok(sameMotif(image, imageUnder(g.all[op], M, e), 1e-9), d.symbol);
    }
  }
});

test('doesNotFitPosition: own symmetry of the motif against the site symmetry', () => {
  const S = metric(LATTICE_START.oblique); const R = metric(LATTICE_START.rectangular); const Q = metric(LATTICE_START.square);
  const e: (motif: string, p: Vec2, w: number) => BasisEntry = (motif, p, w) => ({ motif: motif, color: 0, p, angle: degrees(w) });
  assert.equal(notFittingPosition(group('p2'), S, e('flag', [0, 0], 10)), true, 'flag on a 2-fold point');
  assert.equal(notFittingPosition(group('p2'), S, e('w2', [0, 0], 10)), false, 'pinwheel 2');
  assert.equal(notFittingPosition(group('p2'), S, e('flag', [0.2, 0.3], 10)), false, 'general position');
  assert.equal(notFittingPosition(group('pm'), R, e('triangle', [0, 0.3], 90)), false, 'mirror line of the triangle on the line (by hand, see above)');
  assert.equal(notFittingPosition(group('pm'), R, e('triangle', [0, 0.3], 45)), true, 'oblique');
  assert.equal(notFittingPosition(group('p4mm'), Q, e('square', [0, 0], 30)), true, 'square rotated on 4mm');
  assert.equal(notFittingPosition(group('p4mm'), Q, e('square', [0, 0], 0)), false, 'square aligned with the axes on 4mm');
  assert.equal(notFittingPosition(group('p4mm'), Q, e('w4', [0.5, 0.5], 0)), true, 'pinwheel 4 on 4mm: mirror lines missing');
});

test('visibleOp: on a special position the selection shows the drawn image', () => {
  const g = group('p4mm'); const M = metric(LATTICE_START.square);
  const generalPos: BasisEntry = { motif: 'flag', color: 0, p: [0.13, 0.29], angle: degrees(30) };
  for (let op = 0; op < g.all.length; op++) assert.equal(visibleOp(g, M, generalPos, op), op, 'general position: every image drawn');
  // on ½, ½ (position 1b, 4mm) all images of the flag lie at one place but differ: all drawn
  const special: BasisEntry = { ...generalPos, p: [0.5, 0.5] };
  assert.equal(motifOrbit(g, M, special).length, 8);
  for (let op = 0; op < g.all.length; op++) assert.equal(visibleOp(g, M, special, op), op);
  // a square there: all images equal, only that of the identity is drawn
  const square: BasisEntry = { motif: 'square', color: 0, p: [0.5, 0.5], angle: degrees(0) };
  assert.equal(motifOrbit(g, M, square).length, 1);
  for (let op = 0; op < g.all.length; op++) assert.equal(visibleOp(g, M, square, op), 0);
});

test('switchGroup: representatives stay, lattice according to the system, limit according to the general multiplicity', () => {
  const v = (PRESETS.find((x) => x.id === 'kagome') as import('../src/presets.ts').Preset);
  const en = { ba: v.lattice.ba, gamma: v.lattice.gamma, basis: v.basis.slice(0, 1) };
  const p6 = switchGroup(en, 'p6', 48);
  assert.ok(p6 && p6.basis === en.basis && p6.group === 'p6' && p6.ba === 1 && p6.gamma === 120);
  assert.equal(switchGroup(en, 'p6mm', 11), null, 'one representative × 12 > 11: limit');
  assert.ok(switchGroup(en, 'p6mm', 12), 'exactly at the limit');
  // rectangular: b/a stays, γ = 90°; if the lattice does not fit the system, the start lattice of the system applies
  const r = switchGroup({ ba: 1.3, gamma: degrees(90), basis: [{ motif: 'atom', color: 0, p: [0.2, 0.3], angle: degrees(0) }] }, 'pm', 48);
  assert.deepEqual(r && [r.ba, r.gamma, r.basis.length], [1.3, 90, 1]);
  const q = switchGroup({ ba: 1.3, gamma: degrees(100), basis: [] }, 'p4mm', 48);
  assert.deepEqual(q && [q.ba, q.gamma], [LATTICE_START.square.ba, LATTICE_START.square.gamma]);
});

test('coinciding images: different ones all stay, equal ones once (design concept, item 14)', () => {
  const g = group('p4mm'); const M = metric(LATTICE_START.square);
  // flag on the 4-fold rotation point: the four rotation images fall onto one place but are different images
  const f: BasisEntry = { motif: 'flag', color: 0, p: [0, 0], angle: degrees(0) };
  assert.equal(imagesWithOperation(g, M, f).length, 8, 'all 8 different (chiral flag, 4mm has 8 operations)');
  assert.equal(overlay(g, M, f), 8);
  assert.equal(notFittingPosition(g, M, f), true);
  // square on the position 4mm: all images equal, one image
  const q: BasisEntry = { motif: 'square', color: 0, p: [0, 0], angle: degrees(0) };
  assert.equal(imagesWithOperation(g, M, q).length, 1);
  assert.equal(overlay(g, M, q), 1);
  assert.equal(notFittingPosition(g, M, q), false);
  // square rotated by 45° on the middle (position 4mm): also the same square
  assert.equal(imagesWithOperation(g, M, { ...q, angle: degrees(45) }).length, 1);
  // pinwheel 4 on the rotation point: the 4 rotations cover it, the 4 reflections give the mirror image
  const w: BasisEntry = { motif: 'w4', color: 0, p: [0, 0], angle: degrees(0) };
  assert.equal(imagesWithOperation(g, M, w).length, 2, 'pinwheel and its mirror image');
  // atom on a general position: 8 images at 8 places, no overlap
  const a: BasisEntry = { motif: 'atom', color: 0, p: [0.1, 0.2], angle: degrees(0) };
  assert.equal(imagesWithOperation(g, M, a).length, 8);
  assert.equal(overlay(g, M, a), 1);
  // the first image is that of the identity (representative first)
  assert.ok(imagesWithOperation(g, M, w)[0].op === 0 && sameMotif(imagesWithOperation(g, M, w)[0].image, w));
});

test('adoptionFrom: conversion of the cell or of the origin only, reasons', () => {
  const from = (id: string) => {
    const v = (PRESETS.find((x) => x.id === id) as import('../src/presets.ts').Preset);
    const drawn_ = { ba: v.lattice.ba, gamma: v.lattice.gamma, basis: v.basis };
    return adoptionFrom(drawn_, symmetry(drawn_), STRUCTURE_RANGE, 48);
  };
  const d = from('third'); const o = from('triangle3'); const k = from('kagome');
  assert.ok('structure' in d && d.conversion.cell !== null, 'drittel: another cell');
  assert.ok('structure' in o && o.conversion.cell === null && o.conversion.origin !== null, 'dreieck3: only the origin');
  assert.deepEqual('structure' in o && o.conversion.origin, [0.25, 0.25]);
  assert.ok('structure' in k && k.conversion.cell === null && k.conversion.origin === null && k.structure.group === 'p6mm');
  assert.deepEqual(adoptionFrom({ ba: 1, gamma: degrees(90), basis: [] }, null, STRUCTURE_RANGE, 48), { reason: 'Die Basis ist leer.' });
  const kv = (PRESETS.find((x) => x.id === 'kagome') as import('../src/presets.ts').Preset);
  const kg = { ba: kv.lattice.ba, gamma: kv.lattice.gamma, basis: kv.basis };
  assert.ok('reason' in adoptionFrom(kg, symmetry(kg), STRUCTURE_RANGE, 11), 'limit');
});

test('designHTML: empty, position and images per cell, overlapping images, conversion', () => {
  const R = LATTICE_START.rectangular;
  const clear = (h: string) => h.replace(/<[^>]+>/g, '');
  // empty design: group and facts, note on adding, no table
  const empty = designHTML({ ...R, group: 'pm', basis: [], strokes: [], elements: true, au: false, bonds: true }, COLORS);
  assert.match(empty, /Der Entwurf ist leer/); assert.doesNotMatch(empty, /<table/);
  assert.match(clear(empty), /gewählt, nicht bestimmt/);
  // pm, triangle on the mirror line (0, y), rotated by 45°: own symmetry m but wrongly oriented → overlapping
  const en = { ...R, group: 'pm', strokes: [], elements: true, au: false, bonds: true, basis: ([{ motif: 'triangle', color: 0, p: [0, 0.3], angle: degrees(45) }] as BasisEntry[]) };
  const h = designHTML(en, COLORS);
  assert.match(h, /Überlagerte Bilder/);
  assert.match(h, /Wyckoff-Lage|1 <span class="wy">a<\/span>/);
  assert.match(clear(h), /2, davon 2 überlagert/);
  assert.match(clear(h), /Gruppe und Zelle bleiben fest/);
  // fitting motif: one image on the position, no overlap
  const ok = designHTML({ ...en, basis: [{ motif: 'atom', color: 0, p: [0, 0.3], angle: degrees(0) }] }, COLORS);
  assert.doesNotMatch(ok, /Überlagerte Bilder/); assert.match(clear(ok), /1 a\s*\.m\.\s*1/);
  // conversion: cell → rotated; only origin → shifted
  const q = { ...LATTICE_START.square, group: 'p4mm', strokes: [], elements: true, au: false, bonds: true, basis: [] };
  assert.match(designHTML(q, COLORS, { cell: [[1, 1], [-1, 1]], origin: null }), /gedreht/);
  const onlyU = designHTML(q, COLORS, { cell: null, origin: [0.25, 0.25] });
  assert.match(onlyU, /nur verschoben/); assert.doesNotMatch(onlyU, /gedreht/);
  assert.doesNotMatch(designHTML(q, COLORS, null), /umgestellt/);
});

test('fixedDetermination: the chosen group in the given cell, without elements of the determination', () => {
  const r = fixedDetermination({ ...LATTICE_START.hexagonal, group: 'p31m' });
  assert.equal(r.symbol, 'p31m'); assert.equal(r.order, group('p31m').order);
  assert.deepEqual([r.cell, r.origin, r.primitive, r.points], [[[1, 0], [0, 1]], [0, 0], 1, []]);
});

test('doesNotFitPosition: hexagonal, triangle on the position 3m of p3m1', () => {
  const g = group('p3m1'); const M = metric(LATTICE_START.hexagonal);
  const fits = (w: number) => !notFittingPosition(g, M, { motif: 'triangle3', color: 0, p: [0, 0], angle: degrees(w) });
  // The mirror lines of the position 1a lie 60° apart, the triangle has 3m: exactly one of 0° and 30° fits (by hand)
  assert.equal([fits(0), fits(30)].filter(Boolean).length, 1);
  assert.equal(fits(15), false);
  assert.equal(fits(0), fits(120), 'the same rotated by 120°');
});
