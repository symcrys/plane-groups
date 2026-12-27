// Determine the symmetry of a 2D structure (concept §8): lattice and basis → plane group in the standard setting of
// ITA, conventional cell and origin.
//
// A structure is { a, b, points }: lattice vectors a, b Cartesian, points { p: [x, y] in fractional coordinates of a,
// b; kind: any key }. Points of the same kind are equivalent, points are isotropic. A motif with its own (lower)
// symmetry is described as several points of different kinds.
//
// Method:
// 1. 1. Translations: all vectors that map the structure onto itself; from them the smallest (primitive) cell as the
//    two shortest independent lattice vectors (in 2D a basis).
// 2. 2. Point symmetry: candidates are the matrices of the holohedry of the lattice (integral in the reduced basis,
//    entries −1, 0, 1, metric preserving); for each the translations with which it maps the structure onto itself.
// 3. 3. Standard setting: for every one of the 17 plane groups of the same order and every choice of the conventional
//    cell (axes swapped or reversed, for rectangular groups along the mirror and glide lines, also centred) an origin
//    is sought with which the operations are exactly those of the ITA list (modulo lattice).

import { PLANE_GROUPS } from './plane-groups.ts';
import { group, mod1 } from './symmetry.ts';

import type { Vec2, Mat2, Cartesian } from 'crystallography-shared/js/types.ts';
import type { PlaneGroup, System } from './plane-groups.ts';
import type { Op } from './symmetry.ts';
/** Point of the structure: position p in fractional coordinates, kind any key. */
export type StructurePoint = { p: Vec2, kind: string };
/** Structure for determine(): lattice vectors a, b Cartesian, points. */
export type StructureData = { a: Cartesian<Vec2>, b: Cartesian<Vec2>, points: readonly StructurePoint[] };
/** Points by kind: [kind, positions in [0, 1)²]. */
export type Kinds = [string, Vec2[]][];
/**
 * Result of determine() (see there).
 */
export type Determination = { symbol: string, group: PlaneGroup, order: number, system: System, a: Cartesian<Vec2>, b: Cartesian<Vec2>, cell: Mat2, origin: Vec2, points: StructurePoint[], primitive: number };

/** Tolerance for positions in fractions of the cell (also when collecting into representatives, orbits.ts). */
export const TOL = 1e-4;
// Tolerance of the metric, relative to the square of the longer axis. It only absorbs rounding errors (measured at most
// 6·10⁻¹⁶; the translations are rounded, see determine()) and lies below every deviation that sliders and link produce,
// also where this acts only quadratically: the smallest one in the grid of the link has b/a = 1.732 at γ = 150°,
// 2.6·10⁻⁹ next to a rhombic lattice (#126), the next ones are at 9·10⁻⁸ (tests/tolerances.test.ts).
const TOL_METRIC = 1e-9;

const mat: (a: Mat2, b: Mat2) => Mat2 = (a, b) => [[a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]], [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]]];
const vec: (m: Mat2, v: Vec2) => Vec2 = (m, v) => [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]];
const det = (m: Mat2) => m[0][0] * m[1][1] - m[0][1] * m[1][0];
const inv: (m: Mat2) => Mat2 = (m) => { const d = det(m); return [[m[1][1] / d, -m[0][1] / d], [-m[1][0] / d, m[0][0] / d]]; };
const trans: (m: Mat2) => Mat2 = (m) => [[m[0][0], m[1][0]], [m[0][1], m[1][1]]];
const columns: (u: Vec2, v: Vec2) => Mat2 = (u, v) => [[u[0], v[0]], [u[1], v[1]]];
const whole = (x: number, tol = TOL) => Math.abs(x - Math.round(x)) < tol;
const equalMod1 = (u: Vec2, v: Vec2, tol = TOL) => whole(u[0] - v[0], tol) && whole(u[1] - v[1], tol);
const gcd: (x: number, y: number) => number = (x, y) => (y === 0 ? Math.abs(x) : gcd(y, x % y));
const r = (x: number) => Math.round(x);

/** Points grouped by kind; the kind with the fewest points first. */
function byKind(points: readonly StructurePoint[]): Kinds {
  const m: Map<string, Vec2[]> = new Map();
  for (const q of points) {
    let list = m.get(q.kind);
    if (!list) { list = []; m.set(q.kind, list); }
    list.push((q.p.map(mod1) as Vec2));
  }
  return [...m.entries()].sort((u, v) => u[1].length - v[1].length);
}

/** Does {R, t} map the points (by kind) onto themselves (modulo lattice)? */
function mapsOnto(kinds: Kinds, R: Mat2, t: Vec2) {
  for (const [, ps] of kinds) {
    for (const p of ps) {
      const q = vec(R, p); q[0] += t[0]; q[1] += t[1];
      if (!ps.some((s) => equalMod1(q, s))) return false;
    }
  }
  return true;
}

/** All operations with matrix R that map the structure onto itself (t modulo 1). */
function translationsFor(kinds: Kinds, R: Mat2) {
  const [, ref] = kinds[0];
  const p0 = ref[0];
  const Rp = vec(R, p0);
  const out: Vec2[] = [];
  for (const q of ref) {
    const t: Vec2 = [mod1(q[0] - Rp[0]), mod1(q[1] - Rp[1])];
    if (out.some((u) => equalMod1(u, t))) continue;
    if (mapsOnto(kinds, R, t)) out.push(t);
  }
  return out;
}

/**
 * Smallest cell: the two shortest independent lattice vectors (Cartesian metric G of the given cell). Returns: matrix
 * P (columns in fractional coordinates of the given cell).
 * @param T translations (from translationsFor())
 * @param G metric
 */
function primitiveCell(T: readonly Vec2[], G: Mat2) {
  const lang = (v: Vec2) => Math.sqrt(vec(G, v)[0] * v[0] + vec(G, v)[1] * v[1]);
  const cand: Vec2[] = [];
  for (const t of T) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const v: Vec2 = [t[0] + i, t[1] + j];
    if (Math.abs(v[0]) < TOL && Math.abs(v[1]) < TOL) continue;
    cand.push(v);
  }
  cand.sort((u, v) => lang(u) - lang(v));
  const v1 = cand[0];
  const area = 1 / T.length;
  // The translations form a lattice with T.length points per cell; v2 completes v1 to a basis
  const v2 = (cand.find((v) => Math.abs(Math.abs(det(columns(v1, v))) - area) < TOL) as Vec2);
  return columns(v1, v2);
}

/** Lagrange reduction of a basis (columns in fractional coordinates) with respect to the metric G. */
function reduce_(P: Mat2, G: Mat2) {
  let u: Vec2 = [P[0][0], P[1][0]];
  let v: Vec2 = [P[0][1], P[1][1]];
  const sk = (x: Vec2, y: Vec2) => { const Gy = vec(G, y); return x[0] * Gy[0] + x[1] * Gy[1]; };
  for (let k = 0; k < 50; k++) {
    if (sk(u, u) > sk(v, v)) [u, v] = [v, u];
    const m = Math.round(sk(u, v) / sk(u, u));
    if (m === 0) break;
    v = [v[0] - m * u[0], v[1] - m * u[1]];
  }
  if (sk(u, u) > sk(v, v) + 1e-12) [u, v] = [v, u];
  return columns(u, v);
}

/** Holohedry: integral matrices with entries −1, 0, 1 that preserve the metric G. */
function holohedry(G: Mat2) {
  const out: Mat2[] = [];
  const s = Math.max(Math.abs(G[0][0]), Math.abs(G[1][1]));
  for (let i = 0; i < 81; i++) {
    const R: Mat2 = [[(i % 3) - 1, (Math.floor(i / 3) % 3) - 1], [(Math.floor(i / 9) % 3) - 1, (Math.floor(i / 27) % 3) - 1]];
    if (Math.abs(Math.abs(det(R)) - 1) > 1e-9) continue;
    const H = mat(trans(R), mat(G, R));
    if ([0, 1].every((a) => [0, 1].every((b) => Math.abs(H[a][b] - G[a][b]) < TOL_METRIC * s))) out.push(R);
  }
  return out;
}

/** Crystal system from the point group (rotations and reflections of the matrices). */
function system(mats: readonly Mat2[]): System {
  const ord = (R: Mat2) => ({ 2: 1, '-2': 2, '-1': 3, 0: 4, 1: 6 } as Record<number, number>)[r(R[0][0] + R[1][1])];
  const n = Math.max(...mats.filter((R) => det(R) > 0).map(ord));
  const mirror = mats.some((R) => det(R) < 0);
  if (n === 3 || n === 6) return 'hexagonal';
  if (n === 4) return 'square';
  return mirror ? 'rectangular' : 'oblique';
}

/** Smallest integral vector in direction v. */
function primitiveVector(v: Vec2): Vec2 {
  const a = r(v[0]); const b = r(v[1]); const g = gcd(a, b) || 1;
  return [a / g, b / g];
}

/** Candidates for the conventional cell (columns in coordinates of the primitive cell). */
function cellCandidates(sys: System, mats: readonly Mat2[], G: Mat2) {
  const bases: Mat2[] = [];
  if (sys === 'rectangular') {
    // axes along the normal and the direction of a mirror or glide line
    for (const R of mats.filter((M) => det(M) < 0)) {
      const RmI: Mat2 = [[R[0][0] - 1, R[0][1]], [R[1][0], R[1][1] - 1]];
      const RpI: Mat2 = [[R[0][0] + 1, R[0][1]], [R[1][0], R[1][1] + 1]];
      const sp: (M: Mat2) => Vec2 = (M) => (Math.abs(M[0][0]) + Math.abs(M[1][0]) > 0 ? [M[0][0], M[1][0]] : [M[0][1], M[1][1]]);
      bases.push(columns(primitiveVector(sp(RmI)), primitiveVector(sp(RpI))));
    }
  } else if (sys === 'hexagonal') {
    const [u, v]: [Vec2, Vec2] = [[1, 0], [0, 1]];
    const sk = (x: Vec2, y: Vec2) => { const Gy = vec(G, y); return x[0] * Gy[0] + x[1] * Gy[1]; };
    bases.push(sk(u, v) > 0 ? columns(u, [v[0] - u[0], v[1] - u[1]]) : columns(u, v));
  } else {
    bases.push([[1, 0], [0, 1]]);
  }
  // all signs and swaps
  const out: Mat2[] = [];
  for (const B of bases) {
    const u: Vec2 = [B[0][0], B[1][0]];
    const v: Vec2 = [B[0][1], B[1][1]];
    for (const [x, y] of [[u, v], [v, u]]) for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
      const C = columns([s1 * x[0], s1 * x[1]], [s2 * y[0], s2 * y[1]]);
      if (!out.some((D) => D.every((z, i) => z.every((w, j) => w === C[i][j])))) out.push(C);
    }
  }
  return out;
}

/** Origin s with (R − I)·s ≡ v (mod 1): candidates for a comparison with the ITA list. */
function originCandidates(R: Mat2, v: Vec2) {
  const M: Mat2 = [[R[0][0] - 1, R[0][1]], [R[1][0], R[1][1] - 1]];
  const out: Vec2[] = [];
  const d = det(M);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const w: Vec2 = [v[0] + i, v[1] + j];
    if (Math.abs(d) > 1e-9) out.push(vec(inv(M), w));
    else {
      const n = M[0][0] ** 2 + M[0][1] ** 2 + M[1][0] ** 2 + M[1][1] ** 2;
      if (n < 1e-9) { out.push([0, 0]); continue; }
      const s = (vec(trans(M), w).map((x) => x / n) as Vec2); // smallest solution (pseudoinverse, rank 1)
      const pr = vec(M, s);
      // solvable up to the tolerance of the positions: translations carry their deviation (from the link 10⁻⁶ per
      // position)
      if (Math.abs(pr[0] - w[0]) < TOL && Math.abs(pr[1] - w[1]) < TOL) out.push(s);
    }
  }
  return out;
}

/** Do two sets of operations agree modulo lattice? */
function equalSets(a: readonly Op[], b: readonly Op[]) {
  if (a.length !== b.length) return false;
  return a.every((x) => b.some((y) => x.R.every((z, i) => z.every((w, j) => w === y.R[i][j])) && equalMod1(x.t, y.t)));
}

/**
 * Symmetry of the structure. Result: {
 *   symbol, group (data according to ITA), order: operations per conventional cell,
 *   a, b: conventional lattice vectors (Cartesian),
 *   cell: matrix (columns: conventional a, b in fractional coordinates of the given cell),
 *   origin: origin according to ITA in fractional coordinates of the given cell,
 *   points: the points in fractional coordinates of the conventional cell (in [0, 1)),
 *   primitive: number of lattice points per given cell
 * } or null if no plane group fits (should not occur).
 */
export function determine(st: StructureData): Determination | null {
  const A0 = columns(st.a, st.b); // Cartesian
  const G0 = mat(trans(A0), A0);
  // smallest distance of a point (fractional coordinates of the given cell) to a lattice point; in the reduced basis
  // the neighbours of the nearest lattice points are sufficient, also in oblique cells
  const R0 = reduce_([[1, 0], [0, 1]], G0);
  const R0i = inv(R0);
  const distanceToLattice = (u: Vec2) => {
    const w = vec(R0i, u);
    const f = w.map(Math.floor);
    let d = Infinity;
    for (let i = -1; i <= 2; i++) for (let j = -1; j <= 2; j++) {
      const c = vec(A0, vec(R0, [w[0] - f[0] - i, w[1] - f[1] - j]));
      d = Math.min(d, Math.hypot(c[0], c[1]));
    }
    return d;
  };
  const kinds0 = byKind(st.points);
  if (!kinds0.length) return null;
  // 1. Translations and smallest cell
  // The N translations form a group of order N modulo lattice; each is therefore a multiple of 1/N. Rounded, they do
  // not carry the deviation of the positions (up to TOL, from the link 10⁻⁶) into the metric of the smallest cell
  // (#126). The rounding is right as long as N · TOL < ½ (N is at most the number of points of the rarest kind, in the
  // app a few dozen).
  const T1 = translationsFor(kinds0, [[1, 0], [0, 1]]);
  const T = T1.map((t) => (t.map((x) => mod1(Math.round(x * T1.length) / T1.length)) as Vec2));
  const P = reduce_(primitiveCell(T, G0), G0);
  const Pi = inv(P);
  const inPrimitive = (p: Vec2) => (vec(Pi, p).map(mod1) as Vec2);
  const pointsP: StructurePoint[] = [];
  for (const q of st.points) {
    const x = inPrimitive(q.p);
    if (!pointsP.some((u) => u.kind === q.kind && equalMod1(u.p, x))) pointsP.push({ p: x, kind: q.kind });
  }
  const kinds = byKind(pointsP);
  const G = mat(trans(P), mat(G0, P));
  // 2. point symmetry
  const ops: Op[] = [];
  for (const R of holohedry(G)) for (const t of translationsFor(kinds, R)) ops.push({ R, t });
  const mats: Mat2[] = [];
  for (const o of ops) if (!mats.some((M) => M.every((z, i) => z.every((w, j) => w === o.R[i][j])))) mats.push(o.R);
  const sys = system(mats);
  // 3. Standard setting
  // the candidates nearest to the given cell first, so that the conventional cell is not swapped or reversed without
  // need
  const distance = (C: Mat2) => { const Z = mat(P, C); return Math.abs(Z[0][0] - 1) + Math.abs(Z[0][1]) + Math.abs(Z[1][0]) + Math.abs(Z[1][1] - 1); };
  for (const C of cellCandidates(sys, mats, G).sort((u, v) => distance(u) - distance(v))) {
    const n = Math.round(Math.abs(det(C)));
    const Ci = inv(C);
    // lattice of the primitive cell in the conventional one: centring vectors
    const centr: Vec2[] = [[0, 0]];
    for (const v of ([[1, 0], [0, 1], [1, 1]] as Vec2[])) {
      const z = (vec(Ci, v).map(mod1) as Vec2);
      if (!centr.some((u) => equalMod1(u, z))) centr.push(z);
    }
    if (centr.length !== n) continue;
    const conv: Op[] = [];
    for (const o of ops) {
      const R = (mat(Ci, mat(o.R, C)).map((z) => z.map(r)) as Mat2);
      const t0 = vec(Ci, o.t);
      for (const z of centr) {
        const t: Vec2 = [mod1(t0[0] + z[0]), mod1(t0[1] + z[1])];
        if (!conv.some((u) => u.R.every((zz, i) => zz.every((w, j) => w === R[i][j])) && equalMod1(u.t, t))) conv.push({ R, t });
      }
    }
    for (const d of PLANE_GROUPS) {
      if (d.system !== sys) continue;
      const g = group(d.symbol);
      if (g.order !== conv.length || g.centr.length !== n) continue;
      // origin from a rotation (fixes it); without rotation from a reflection (along the line the origin is then free,
      // ITA: “on m” or “on g”); checked against all
      const rotation = (o: Op) => det(o.R) > 0 && !(o.R[0][0] === 1 && o.R[1][1] === 1 && !o.R[0][1] && !o.R[1][0]);
      const probeIt = conv.find(rotation) ?? conv.find((o) => det(o.R) < 0) ?? conv[0];
      // among the allowed origins (such as the three points 3m in p3m1) the one nearest to the given origin, so that it
      // does not move without need
      const cell = mat(P, C);
      const cart = (v: Vec2) => (vec(A0, v) as Cartesian<Vec2>); // A0 has the Cartesian a, b as columns
      let best: { origin: Vec2, dist: number } | null = null;
      for (const target_ of g.all.filter((o) => o.R.every((z, i) => z.every((w, j) => w === probeIt.R[i][j])))) {
        for (const s of originCandidates(probeIt.R, [target_.t[0] - probeIt.t[0], target_.t[1] - probeIt.t[1]])) {
          // operation in the new origin s: x'' = x' − s → {R | t + R·s − s}
          const shifted = conv.map((o) => { const Rs = vec(o.R, s); return ({ R: o.R, t: [o.t[0] + Rs[0] - s[0], o.t[1] + Rs[1] - s[1]] } as Op); });
          if (!equalSets(shifted, g.all)) continue;
          // values just below 1 (within the tolerance of the recognition) as 0, but only if the operations still agree
          // with the rounded origin
          const u0 = (vec(cell, s).map(mod1) as Vec2);
          let u = (u0.map((x) => (1 - x < TOL ? 0 : x)) as Vec2);
          if (u.some((x, i) => x !== u0[i])) {
            const sr = vec(inv(cell), u);
            const vr = conv.map((o) => { const Rs = vec(o.R, sr); return ({ R: o.R, t: [o.t[0] + Rs[0] - sr[0], o.t[1] + Rs[1] - sr[1]] } as Op); });
            if (!equalSets(vr, g.all)) u = u0;
          }
          const dist = distanceToLattice(u);
          // at equal distance: smaller coordinates first, so that the choice is unique
          const front = (x: Vec2, y: Vec2) => (Math.abs(x[0] - y[0]) > 1e-9 ? x[0] < y[0] : x[1] < y[1] - 1e-9);
          if (!best || dist < best.dist - 1e-9 || (Math.abs(dist - best.dist) <= 1e-9 && front(u, best.origin))) best = { origin: u, dist };
        }
      }
      if (best) {
        // result in the given cell
        const { origin } = best;
        const Zi = inv(cell);
        const points = st.points.map((q) => {
          const x = vec(Zi, [q.p[0] - origin[0], q.p[1] - origin[1]]);
          return { p: (x.map(mod1) as Vec2), kind: q.kind };
        });
        return {
          symbol: d.symbol, group: d, order: g.order, system: sys,
          a: cart([cell[0][0], cell[1][0]]), b: cart([cell[0][1], cell[1][1]]),
          cell: cell, origin, points, primitive: T.length,
        };
      }
    }
  }
  return null;
}
