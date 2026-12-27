// The 17 plane groups: data according to ITA Vol. A (2006), Part 6, against the calculation in src/symmetry.ts. Every
// statement in src/plane-groups.ts that can be calculated is recalculated here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/plane-groups.ts';
import {
  group, generators, closure, equalModLattice, pointGroup, describe, compose, translation,
  opText, elements, stabilizer, pos, orbit, mod1, kind, pointOnPosition,
} from '../src/symmetry.ts';
import { posSymbolSoFar } from './previous.ts';
import { readOp } from './helpers.ts';
import { ita2006 } from './ita2006.ts';

// reproducible random numbers (LCG), so that failures can be traced
function chance(seed = 12345) {
  let s = seed >>> 0;
  return () => { s = (1664525 * s + 1013904223) >>> 0; return s / 2 ** 32; };
}

const ALL = PLANE_GROUPS.map((d) => d.symbol);

test('17 groups, numbers 1–17, symbols as in ITA', () => {
  assert.deepEqual(PLANE_GROUPS.map((d) => d.no), Array.from({ length: 17 }, (_, i) => i + 1));
  assert.deepEqual(ALL, ['p1', 'p2', 'pm', 'pg', 'cm', 'p2mm', 'p2mg', 'p2gg', 'c2mm', 'p4', 'p4mm', 'p4gm', 'p3', 'p3m1', 'p31m', 'p6', 'p6mm']);
  // pages in ITA: No. n on p. 91 + n
  for (const d of PLANE_GROUPS) assert.equal(d.page, 91 + d.no, d.symbol);
});

test('crystal systems and Bravais lattices: 4 systems, 5 lattices', () => {
  const num_ = (f: (d: import('../src/plane-groups.ts').PlaneGroup) => string) => Object.fromEntries([...new Set(PLANE_GROUPS.map(f))].map((k) => [k, PLANE_GROUPS.filter((d) => f(d) === k).length]));
  assert.deepEqual(num_((d) => d.system), { oblique: 2, rectangular: 7, square: 3, hexagonal: 5 });
  assert.deepEqual(num_((d) => d.bravais), { mp: 2, op: 5, oc: 2, tp: 3, hp: 5 });
  for (const d of PLANE_GROUPS) assert.equal(d.symbol[0] === 'c', d.bravais === 'oc', d.symbol);
});

test('reading and writing the coordinate pairs is reversible', () => {
  for (const d of PLANE_GROUPS) for (const s of ita2006(d.symbol).ops) assert.equal(opText(readOp(s)), s, `${d.symbol}: ${s}`);
});

for (const id of ALL) {
  test(`${id}: operations form a group (modulo lattice), order as the multiplicity of the general position`, () => {
    const g = group(id);
    const reps = g.all;
    for (const a of reps) for (const b of reps) {
      const c = compose(a, b);
      assert.ok(reps.some((r) => equalModLattice(r, c)), `${id}: closed`);
    }
    // no duplicates
    reps.forEach((a, i) => reps.forEach((b, j) => { if (i < j) assert.ok(!equalModLattice(a, b), `${id}: twice`); }));
    const general = g.wyckoff[0];
    assert.equal(general.sym, '1');
    assert.equal(general.n, g.order, `${id}: multiplicity of the general position`);
    assert.equal(general.coord.length * g.centr.length, g.order);
    // the coordinates of the general position are exactly the operations
    assert.deepEqual(general.coord, ita2006(id).ops);
  });

  test(`${id}: the generators according to ITA generate the whole group`, () => {
    const g = group(id);
    const ops = closure(generators(g));
    assert.equal(ops.length, g.order);
    for (const op of g.all) assert.ok(ops.some((o) => equalModLattice(o, op)), id);
  });

  test(`${id}: description of the operations as in ITA “Symmetry operations”`, () => {
    const g = group(id);
    const ita = ita2006(id);
    assert.deepEqual(g.opsText, ita.opsText);
    assert.deepEqual(g.centrText, ita.centrText ?? null);
    assert.equal(g.centr.length, ita.centring?.length ?? 1);
  });

  test(`${id}: point group`, () => {
    assert.equal(pointGroup(group(id)).name, group(id).data.pointGroup);
  });

  test(`${id}: Wyckoff positions: multiplicity, site symmetry and coordinates as in ITA`, () => {
    const g = group(id);
    const rnd = chance(g.data.no);
    const letters = g.wyckoff.map((w) => w.b);
    // letters from bottom to top without gaps: a, b, c, …
    assert.deepEqual([...letters].reverse(), letters.map((_, i) => String.fromCharCode(97 + i)));
    for (const w of g.wyckoff) {
      assert.equal(w.coord.length * g.centr.length, w.n, `${id} ${w.b}: number of coordinates`);
      for (let attempt = 0; attempt < 5; attempt++) {
        const q = [0.05 + 0.4 * rnd(), 0.05 + 0.4 * rnd()]; // free parameters, not special
        const points = w.coord.map((k) => { const o = readOp(k); return ([o.R[0][0] * q[0] + o.R[0][1] * q[1] + o.t[0], o.R[1][0] * q[0] + o.R[1][1] * q[1] + o.t[1]] as import('crystallography-shared/js/types.ts').Vec2); });
        const p = points[0];
        const stab = stabilizer(g, p);
        assert.equal(g.order / stab.length, w.n, `${id} ${w.b}: multiplicity`);
        assert.equal(posSymbolSoFar(g, stab), w.sym, `${id} ${w.b}: site symmetry`);
        // orbit = the coordinates listed in ITA with centring, modulo 1
        const ita = [];
        for (const z of g.centr) for (const r of points) ita.push([mod1(r[0] + z[0]), mod1(r[1] + z[1])]);
        const b = orbit(g, p);
        assert.equal(b.length, w.n, `${id} ${w.b}: orbit`);
        for (const r of ita) assert.ok(b.some((s) => Math.abs(s[0] - r[0]) < 1e-9 && Math.abs(s[1] - r[1]) < 1e-9), `${id} ${w.b}: ${r} in orbit`);
        // and the reverse direction: every point of the orbit is recognised as this position
        for (const s of b) assert.equal(pos(g, s).letter, w.b, `${id} ${w.b}: ${s}`);
      }
    }
  });

  test(`${id}: every point of the cell belongs to exactly one Wyckoff position with fitting symmetry`, () => {
    // a grid with step 1/24 hits all special positions (denominators 2, 3, 4, 6, 8, 12)
    const g = group(id);
    for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) {
      const p: import('crystallography-shared/js/types.ts').Vec2 = [i / 24, j / 24];
      const l = pos(g, p);
      assert.equal(l.multiplicity, l.wyckoff.n, `${id} (${p}): multiplicity`);
      assert.equal(l.symbol, l.wyckoff.sym, `${id} (${p}): site symmetry`);
    }
  });

  test(`${id}: asymmetric unit: area and tiling of the cell without gaps`, () => {
    const g = group(id);
    const e = g.au;
    let area = 0;
    for (let i = 0; i < e.length; i++) { const [a, b] = e[i]; const [c, d] = e[(i + 1) % e.length]; area += a * d - b * c; }
    assert.ok(Math.abs(Math.abs(area) / 2 - 1 / g.order) < 1e-12, `${id}: area ${Math.abs(area) / 2}`);
    // point in polygon (convex, corners in order), with distance to the boundary
    const inside_ = (p: number[], edge: number) => {
      let vz = 0;
      for (let i = 0; i < e.length; i++) {
        const [a, b] = e[i]; const [c, d] = e[(i + 1) % e.length];
        const l = Math.hypot(c - a, d - b);
        const cross = ((c - a) * (p[1] - b) - (d - b) * (p[0] - a)) / l;
        if (Math.abs(cross) < edge) return null;
        const s = Math.sign(cross);
        if (vz === 0) vz = s; else if (s !== vz) return false;
      }
      return true;
    };
    const rnd = chance(100 + g.data.no);
    let reviewed = 0;
    for (let n = 0; n < 400; n++) {
      const p = [rnd(), rnd()];
      const images = g.all.map((op) => { const q = op.R.map((z, k) => z[0] * p[0] + z[1] * p[1] + op.t[k]); return q.map(mod1); });
      const positions = images.map((q) => inside_(q, 1e-6));
      if (positions.includes(null)) continue;
      assert.equal(positions.filter(Boolean).length, 1, `${id}: (${p}) exactly one image in the asymmetric unit`);
      reviewed++;
    }
    assert.ok(reviewed > 200, `${id}: enough samples (${reviewed})`);
  });
}

test('position: points outside the cell and on the cell edge (review PR #1)', () => {
  // shifted by integers: the same position as in the cell
  const l = pos(group('p2'), [3, 0]);
  assert.equal(l.letter, 'a'); assert.equal(l.multiplicity, 1); assert.deepEqual(l.point, [0, 0]);
  assert.equal(pos(group('p4mm'), [-0.5, 2.5]).letter, 'b');
  // orbit: images just on both sides of the cell boundary are the same point
  assert.equal(orbit(group('p2'), [1e-12, 0]).length, 1);
  assert.equal(orbit(group('p2mm'), [1 - 1e-12, 0.3]).length, 2);
});

test('position: near a special position it snaps, the statements fit together (review PR #1)', () => {
  const p6 = pos(group('p6'), [6e-7, 0]);
  assert.equal(p6.letter, 'a'); assert.equal(p6.multiplicity, 1); assert.equal(p6.symbol, '6..');
  const pm = pos(group('pm'), [3e-7, 0.25]);
  assert.equal(pm.letter, 'a'); assert.equal(pm.multiplicity, 1); assert.equal(pm.symbol, '.m.');
  assert.deepEqual(pm.point, [0, 0.25]);
  // outside the tolerance: general position
  assert.equal(pos(group('pm'), [1e-3, 0.25]).letter, 'c');
  // for every special position of all groups: slightly shifted points snap to the same position, and multiplicity and
  // site symmetry agree with ITA
  const rnd = chance(7);
  for (const id of ALL) {
    const g = group(id);
    for (const w of g.wyckoff.slice(1)) {
      const q = [0.05 + 0.4 * rnd(), 0.05 + 0.4 * rnd()];
      const o = readOp(w.coord[0]);
      const p = [o.R[0][0] * q[0] + o.R[0][1] * q[1] + o.t[0], o.R[1][0] * q[0] + o.R[1][1] * q[1] + o.t[1]];
      for (const d of [[3e-7, 0], [0, -3e-7], [2e-7, 2e-7]]) {
        const l2 = pos(g, [p[0] + d[0], p[1] + d[1]]);
        assert.equal(l2.letter, w.b, `${id} ${w.b}`);
        assert.equal(l2.multiplicity, w.n, `${id} ${w.b}: multiplicity`);
        assert.equal(l2.symbol, w.sym, `${id} ${w.b}: site symmetry`);
        assert.equal(orbit(g, l2.point).length, w.n, `${id} ${w.b}: orbit`);
      }
    }
  }
});

test('pointOnPosition: every position reachable from every starting point (review PR #2)', () => {
  for (const id of ALL) {
    const g = group(id);
    const starts: import('crystallography-shared/js/types.ts').Vec2[] = [[0.12, 0.31], ...g.wyckoff.map((w) => pointOnPosition(g, w.b, [0.12, 0.31]))];
    for (const p of starts) for (const w of g.wyckoff) {
      assert.equal(pos(g, pointOnPosition(g, w.b, p)).letter, w.b, `${id}: ${w.b} from (${p})`);
    }
  }
  // example from the review: p4mm from 1a to 4f
  const g = group('p4mm');
  const p = pointOnPosition(g, 'f', [0, 0]);
  assert.equal(pos(g, p).letter, 'f');
  assert.ok(Math.abs(p[0] - p[1]) < 1e-12 || Math.abs(p[0] + p[1] - 1) < 1e-12);
});

test('symmetry elements: number of rotation points and lines per cell (boundary included)', () => {
  // Counted in the diagrams of ITA Part 6 (unit cell with boundary); lines that touch the cell only in one corner do
  // not count
  const num_ = (id: string) => {
    const e = elements(group(id));
    const rot: Record<number, number> = {};
    for (const d of e.rotationPoints) rot[d.n] = (rot[d.n] ?? 0) + 1;
    return { rot: rot, mirror: e.lines.filter((l) => l.kind === 'mirror').length, glide: e.lines.filter((l) => l.kind === 'glide').length };
  };
  assert.deepEqual(num_('p1'), { rot: {}, mirror: 0, glide: 0 });
  assert.deepEqual(num_('p2'), { rot: { 2: 9 }, mirror: 0, glide: 0 });
  assert.deepEqual(num_('pm'), { rot: {}, mirror: 3, glide: 0 });
  assert.deepEqual(num_('pg'), { rot: {}, mirror: 0, glide: 3 });
  assert.deepEqual(num_('cm'), { rot: {}, mirror: 3, glide: 2 });
  assert.deepEqual(num_('p2mm'), { rot: { 2: 9 }, mirror: 6, glide: 0 });
  assert.deepEqual(num_('p2mg'), { rot: { 2: 9 }, mirror: 2, glide: 3 });
  assert.deepEqual(num_('p2gg'), { rot: { 2: 9 }, mirror: 0, glide: 4 });
  assert.deepEqual(num_('c2mm'), { rot: { 2: 13 }, mirror: 6, glide: 4 });
  assert.deepEqual(num_('p4'), { rot: { 2: 4, 4: 5 }, mirror: 0, glide: 0 });
  assert.deepEqual(num_('p4mm'), { rot: { 2: 4, 4: 5 }, mirror: 8, glide: 4 });
  assert.deepEqual(num_('p4gm'), { rot: { 2: 4, 4: 5 }, mirror: 4, glide: 6 });
  assert.deepEqual(num_('p3'), { rot: { 3: 6 }, mirror: 0, glide: 0 });
  assert.deepEqual(num_('p6'), { rot: { 2: 5, 3: 2, 6: 4 }, mirror: 0, glide: 0 });
});

test('hexagonal: mirror lines alternate with parallel glide lines (ITA section 4.3.5.5)', () => {
  for (const id of ['p3m1', 'p31m', 'p6mm']) {
    const { lines } = elements(group(id));
    const directions = [...new Set(lines.map((l) => l.direction.join(',')))];
    assert.equal(directions.length, id === 'p6mm' ? 6 : 3, `${id}: directions`);
    for (const r of directions) {
      const family_ = lines.filter((l) => l.direction.join(',') === r);
      const [d0, d1] = family_[0].direction;
      const pos = (l: import('../src/symmetry.ts').Line) => -d1 * l.point[0] + d0 * l.point[1];
      family_.sort((u, v) => pos(u) - pos(v));
      for (let i = 1; i < family_.length; i++) assert.notEqual(family_[i].kind, family_[i - 1].kind, `${id} [${r}]: alternating`);
      // equal distance between neighbours
      for (let i = 2; i < family_.length; i++) {
        assert.ok(Math.abs(pos(family_[i]) - pos(family_[i - 1]) - (pos(family_[1]) - pos(family_[0]))) < 1e-9, `${id} [${r}]: distance`);
      }
    }
  }
});

test('symmetry elements: glide lines that the symbol does not name', () => {
  // c2mm: glide lines between the mirror lines (ITA p. 100, “b 1/4,y” and “a x,1/4”)
  const c2mm = elements(group('c2mm')).lines.filter((l) => l.kind === 'glide');
  const places = c2mm.map((l) => (l.direction[0] === 0 ? `x=${l.point[0]}` : `y=${l.point[1]}`)).sort();
  assert.deepEqual(places, ['x=0.25', 'x=0.75', 'y=0.25', 'y=0.75']);
  // p4mm: diagonal glide lines with glide component (a + b)/2
  const p4mm = elements(group('p4mm')).lines.filter((l) => l.kind === 'glide');
  assert.ok(p4mm.length > 0);
  for (const l of p4mm) {
    assert.equal(Math.abs(l.direction[0]), 1); assert.equal(Math.abs(l.direction[1]), 1);
    assert.deepEqual(l.glide.map(Math.abs), [0.5, 0.5]);
  }
});

test('p4mm: diagonal mirror line combined with the translation a gives the glide line through (1/2, 0)', () => {
  const m = readOp('y,x');
  const op = compose(translation([1, 0]), m);
  assert.equal(describe(op), 'g(1/2,1/2) x+1/2,x');
  const a = (kind(op) as Extract<import('../src/symmetry.ts').Kind, { glide: unknown }>);
  assert.deepEqual(a.glide, [0.5, 0.5]);
});

test('c2mm: mirror line combined with the centring translation gives the glide line b at x = 1/4', () => {
  const op = compose(translation([0.5, 0.5]), readOp('-x,y'));
  assert.equal(describe(op), 'b 1/4,y');
});

test('triangle example: positions of the triangles in pm, cm and p2mg (design concept §3.2)', () => {
  // level 1, pm: triangles at (0, y) and (1/2, y) on 1a and 1b, site symmetry .m.
  assert.deepEqual([pos(group('pm'), [0, 0]).letter, pos(group('pm'), [0.5, 0.5]).letter], ['a', 'b']);
  assert.equal(pos(group('pm'), [0, 0]).symbol, '.m.');
  // level 2, cm: both triangles form the orbit of 2a
  const cm = orbit(group('cm'), [0, 0]);
  assert.deepEqual(cm, [[0, 0], [0.5, 0.5]]);
  assert.equal(pos(group('cm'), [0, 0]).letter, 'a');
  // level 3, p2mg: origin on the rotation point (1/4, 1/4) of the structure; triangles then at (3/4, 3/4) and (1/4,
  // 1/4) relative to this origin: position 2c (1/4, y), site symmetry .m.
  const l = pos(group('p2mg'), [0.25, 0.25]);
  assert.equal(l.letter, 'c'); assert.equal(l.symbol, '.m.'); assert.equal(l.multiplicity, 2);
  const b = orbit(group('p2mg'), [0.25, 0.25]).map((p) => p.join(',')).sort();
  assert.deepEqual(b, ['0.25,0.25', '0.75,0.75']);
});

test('names for display: crystal systems and Bravais lattices of all 17 groups (#55)', async () => {
  const { PLANE_GROUPS, SYSTEMS, BRAVAIS, ORIGIN } = await import('../src/plane-groups.ts');
  assert.deepEqual(Object.fromEntries(Object.entries(SYSTEMS).map(([k, v]) => [k, v.name])),
    { oblique: 'schiefwinklig', rectangular: 'rechteckig', square: 'quadratisch', hexagonal: 'hexagonal' });
  assert.deepEqual({ ...BRAVAIS }, { mp: 'schiefwinklig primitiv', op: 'rechteckig primitiv', oc: 'rechteckig zentriert', tp: 'quadratisch primitiv', hp: 'hexagonal primitiv' });
  for (const d of PLANE_GROUPS) {
    assert.ok(Object.hasOwn(BRAVAIS, d.bravais), `${d.symbol}: ${d.bravais}`);
    // the name of the lattice begins with the system of the group
    assert.ok(BRAVAIS[d.bravais].startsWith(SYSTEMS[d.system].name), d.symbol);
  }
  // origin as text instead of site symmetry: only p1, p2mg and p4gm
  assert.deepEqual(PLANE_GROUPS.filter((d) => Object.hasOwn(ORIGIN, d.origin)).map((d) => [d.symbol, d.origin]),
    [['p1', 'arbitrary'], ['p2mg', '21g'], ['p4gm', '41g']]);
});
