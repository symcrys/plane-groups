// The earlier calculation of the app (until the move to symcrys, src/symmetry.ts and src/asymmetric-unit.ts): kind and
// notation of the operations, symmetry elements, site symmetry, orbits and conditions of the asymmetric unit. It stays
// as an independent cross-check for symcrys in the tests (GUIDE.md, “Calculation core symcrys”); the app itself no
// longer uses it. It runs over `g.all`, which meanwhile comes from symcrys; that it equals the transcription of ITA
// 2006 is checked by the first test in tests/core.test.ts.
//
// In addition the rule of snapping (posRule), calculated independently of symcrys from the transcription of ITA 2006.

import { SYMMETRY_DIRECTIONS } from '../src/plane-groups.ts';
import { applyTo, fraction, clipLine, lineText, mod1 } from '../src/symmetry.ts';
import { latticePeriod, readOp } from './helpers.ts';

import type { Vec2, Mat2 } from 'crystallography-shared/js/types.ts';
import type { Group, Op, Kind, RotationPoint, Line } from '../src/symmetry.ts';
import type { Transcript } from './ita2006.ts';
import type { Condition, Linear } from '../src/asymmetric-unit.ts';

const TOL_EXACT = 1e-9;
const matVec = (A: Mat2, v: Vec2): Vec2 => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
const det = (A: Mat2) => A[0][0] * A[1][1] - A[0][1] * A[1][0];
const nearby = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) < tol;
const parallel = (u: Vec2, v: Vec2) => nearby(u[0] * v[1] - u[1] * v[0], 0);
const rotFoldness = (R: Mat2) => ({ 2: 1, '-2': 2, '-1': 3, 0: 4, 1: 6 } as Record<number, number>)[Math.round(R[0][0] + R[1][1])];
const distanceModLattice = (p: Vec2, q: Vec2) => {
  const d0 = p[0] - q[0]; const d1 = p[1] - q[1];
  return Math.max(Math.abs(d0 - Math.round(d0)), Math.abs(d1 - Math.round(d1)));
};

/** Smallest integral vector in direction v (sign: first component different from 0 positive). */
function primitive(v: Vec2): Vec2 {
  const a = Math.round(v[0]); const b = Math.round(v[1]);
  const gcd: (x: number, y: number) => number = (x, y) => (y === 0 ? Math.abs(x) : gcd(y, x % y));
  const g = gcd(a, b) || 1;
  let d: Vec2 = [a / g, b / g];
  if (d[0] < 0 || (d[0] === 0 && d[1] < 0)) d = [-d[0], -d[1]];
  return [d[0] + 0, d[1] + 0]; // avoid −0
}

/** Non-vanishing column of a 2×2 matrix (for rank 1). */
function column(M: Mat2): Vec2 {
  if (!nearby(M[0][0], 0) || !nearby(M[1][0], 0)) return [M[0][0], M[1][0]];
  return [M[0][1], M[1][1]];
}

/** Solves (I − R)·p = s for a rotation (unique fixed point). */
function fixedPoint(R: Mat2, s: Vec2): Vec2 {
  const A: Mat2 = [[1 - R[0][0], -R[0][1]], [-R[1][0], 1 - R[1][1]]];
  const d = det(A);
  return [(A[1][1] * s[0] - A[0][1] * s[1]) / d, (-A[1][0] * s[0] + A[0][0] * s[1]) / d];
}

/** Kind of an operation (ITA section 11.1.2), earlier calculation of kind(). */
export function kindSoFar(op: Op): Kind {
  const { R, t } = op;
  if (nearby(det(R), 1)) {
    const n = rotFoldness(R);
    if (n === 1) return nearby(t[0], 0) && nearby(t[1], 0) ? { kind: '1' } : { kind: 't', t: [...t] };
    const sense = n === 2 ? '' : (R[1][0] > 0 ? '+' : '-');
    return { kind: 'rot', n, sense, point: fixedPoint(R, t) };
  }
  // reflection: R² = I. Direction of the line: eigenvector to +1 (column of R + I), normal: eigenvector to −1 (column
  // of R − I). Glide component w = (t + R·t)/2.
  const direction = primitive(column([[R[0][0] + 1, R[0][1]], [R[1][0], R[1][1] + 1]]));
  const normal_ = primitive(column([[R[0][0] - 1, R[0][1]], [R[1][0], R[1][1] - 1]]));
  const Rt = matVec(R, t);
  const w: Vec2 = [(t[0] + Rt[0]) / 2, (t[1] + Rt[1]) / 2];
  const s = [t[0] - w[0], t[1] - w[1]]; // (I − R)·p = s, s is parallel to the normal
                                        // point on the line: p = λ·m with (I − R)·m = 2m for m ∥ normal
  const m = normal_;
  const lam = Math.abs(m[0]) > Math.abs(m[1]) ? s[0] / (2 * m[0]) : s[1] / (2 * m[1]);
  const point: Vec2 = [lam * m[0], lam * m[1]];
  const glides = !nearby(w[0], 0) || !nearby(w[1], 0);
  return { kind: glides ? 'glide' : 'mirror', direction: direction, normal: normal_, point: point, glide: w };
}

const EPS = 1e-6;

/** Symmetry elements in the unit cell, earlier calculation of elements(). */
export function elementsSoFar(g: Group): { rotationPoints: RotationPoint[], lines: Line[] } {
  const rotationPoints: RotationPoint[] = [];
  // lines during construction: reflection and glide on the same line are collected, the kind is determined only at the
  // end
  const collected: { point: Vec2, direction: Vec2, normal: Vec2, segment: [Vec2, Vec2], mirror: boolean, glides: Vec2 | null }[] = [];
  for (const op of g.all) {
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const o: Op = { R: op.R, t: [op.t[0] + i, op.t[1] + j] };
      const a = kindSoFar(o);
      if (a.kind === 'rot') {
        const p = a.point;
        if (p[0] < -EPS || p[0] > 1 + EPS || p[1] < -EPS || p[1] > 1 + EPS) continue;
        const there = rotationPoints.find((d) => nearby(d.point[0], p[0]) && nearby(d.point[1], p[1]));
        if (there) there.n = Math.max(there.n, a.n);
        else rotationPoints.push({ point: [p[0] + 0, p[1] + 0], n: a.n });
      } else if (a.kind === 'mirror' || a.kind === 'glide') {
        const segment = clipLine(a.point, a.direction);
        if (!segment || (nearby(segment[0][0], segment[1][0]) && nearby(segment[0][1], segment[1][1]))) continue;
        // glide component modulo the lattice period along the line
        const d = a.direction;
        const per = latticePeriod(g, d);
        const mu = (Math.abs(d[0]) > Math.abs(d[1]) ? a.glide[0] / d[0] : a.glide[1] / d[1]) / per;
        const isMirror = nearby(mu - Math.round(mu), 0);
        const glide: Vec2 = isMirror ? [0, 0] : [d[0] * per / 2, d[1] * per / 2];
        // same line? (same normal, point on the line)
        const e = [-d[1], d[0]];
        const c = e[0] * a.point[0] + e[1] * a.point[1];
        const there = collected.find((l) => l.direction[0] === d[0] && l.direction[1] === d[1]
          && nearby(e[0] * l.point[0] + e[1] * l.point[1], c));
        if (there) {
          if (isMirror) there.mirror = true; else there.glides = glide;
        } else {
          collected.push({ point: a.point, direction: d, normal: a.normal, segment,
            mirror: isMirror, glides: isMirror ? null : glide });
        }
      }
    }
  }
  // the mirror line has priority (a glide on the same line then follows from a lattice translation)
  const lines = collected.map(({ direction: direction, normal: normal_, segment, mirror: mirror, glides }) => ({
    point: [(segment[0][0] + segment[1][0]) / 2, (segment[0][1] + segment[1][1]) / 2],
    direction: direction, normal: normal_, segment,
    kind: mirror ? 'mirror' : 'glide',
    glide: mirror ? [0, 0] : (glides as Vec2),
  } as Line));
  return { rotationPoints: rotationPoints, lines };
}

/**
 * Distance (largest deviation per coordinate) of the point p from the nearest place { M·q + c + n }, n in the lattice.
 */
export function distanceToPosition(M: Mat2, c: Vec2, p: Vec2) {
  const k = [0, 1].filter((i) => M[0][i] !== 0 || M[1][i] !== 0);
  if (k.length === 2) return 0;
  let best = Infinity;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const v0 = p[0] - c[0] - i; const v1 = p[1] - c[1] - j;
    if (k.length === 0) { best = Math.min(best, Math.max(Math.abs(v0), Math.abs(v1))); continue; }
    // straight line λ·(m0, m1): max(|v0 − λ m0|, |v1 − λ m1|) is piecewise linear; the minimum lies at a kink
    const m0 = M[0][k[0]]; const m1 = M[1][k[0]];
    for (const lam of [v0 / m0, v1 / m1, (v0 - v1) / (m0 - m1), (v0 + v1) / (m0 + m1)]) {
      if (Number.isFinite(lam)) best = Math.min(best, Math.max(Math.abs(v0 - lam * m0), Math.abs(v1 - lam * m1)));
    }
  }
  return best;
}

/**
 * Rule of snapping: among the Wyckoff positions closer than tol (per coordinate), the one with the smallest
 * multiplicity, among equal ones the nearest. Returns all positions with this distance (several in case of a tie).
 */
export function posRule(ita: Transcript, p: Vec2, tol: number): string[] {
  const centr = ita.centring ?? [[0, 0]];
  const near = ita.wyckoff.map((w) => ({
    b: w.b, n: w.n,
    d: Math.min(...w.coord.flatMap((k) => centr.map((z) => { const o = readOp(k); return distanceToPosition(o.R, [o.t[0] + z[0], o.t[1] + z[1]], p); }))),
  })).filter((x) => x.d < tol);
  const n = Math.min(...near.map((x) => x.n));
  const d = Math.min(...near.filter((x) => x.n === n).map((x) => x.d));
  return near.filter((x) => x.n === n && x.d < d + 1e-9).map((x) => x.b);
}

/** Operations of the group that fix p (with the matching integral translation). */
export function stabilizerSoFar(g: Group, p: Vec2, tol = TOL_EXACT): Op[] {
  const out: Op[] = [];
  for (const op of g.all) {
    const q = applyTo(op, p);
    if (distanceModLattice(q, p) >= tol) continue;
    out.push({ R: op.R, t: [op.t[0] - Math.round(q[0] - p[0]), op.t[1] - Math.round(q[1] - p[1])] });
  }
  return out;
}

/**
 * Oriented symbol of the site symmetry (ITA 2006, section 2.2.12), derived from the stabiliser.
 */
export function posSymbolSoFar(g: Group, stab: readonly Op[]) {
  if (stab.length === 1) return '1';
  const system = g.data.system;
  const rotations = stab.filter((o) => nearby(det(o.R), 1));
  const n = Math.max(...rotations.map((o) => rotFoldness(o.R)));
  if (system === 'oblique') return String(n);
  const normals = stab.filter((o) => nearby(det(o.R), -1)).map((o) => (kindSoFar(o) as Extract<Kind, { normal: Vec2 }>).normal);
  let s = n > 1 ? String(n) : '.';
  for (const set_ of SYMMETRY_DIRECTIONS[system]) {
    const withMirror = set_.filter((r) => normals.some((nv) => parallel(nv, r)));
    if (withMirror.length === 0) { s += '.'; continue; }
    const orbits: Vec2[] = [];
    for (const r of withMirror) {
      if (orbits.some((b) => rotations.some((o) => parallel(matVec(o.R, b), r)))) continue;
      orbits.push(r);
    }
    s += 'm'.repeat(orbits.length);
  }
  return s;
}

/** Orbit of p: all equivalent points in [0, 1)², without duplicates. */
export function orbitSoFar(g: Group, p: Vec2, tol = TOL_EXACT): Vec2[] {
  const out: Vec2[] = [];
  for (const op of g.all) {
    const q = (applyTo(op, p).map(mod1) as Vec2);
    if (!out.some((r) => distanceModLattice(r, q) < tol)) out.push(q);
  }
  return out;
}

/** Operation as in ITA “Symmetry operations”, earlier calculation of describe(): “2 0,0”, “4+ 0,0”, “m 1/4,y”, “a x,0”,
 * “g(1/2,1/2) x,x”. */
export function describeSoFar(op: Op) {
  const a = kindSoFar(op);
  if (a.kind === '1') return '1';
  if (a.kind === 't') return `t(${fraction(a.t[0])},${fraction(a.t[1])})`;
  if (a.kind === 'rot') return `${a.n}${a.sense} ${fraction(a.point[0])},${fraction(a.point[1])}`;
  const place_ = lineText(a.point, a.direction);
  if (a.kind === 'mirror') return `m ${place_}`;
  const [w0, w1] = a.glide;
  if (nearby(w1, 0) && nearby(Math.abs(w0), 1 / 2)) return `a ${place_}`;
  if (nearby(w0, 0) && nearby(Math.abs(w1), 1 / 2)) return `b ${place_}`;
  return `g(${fraction(w0)},${fraction(w1)}) ${place_}`;
}

/** Read linear expressions in x and y: “1/2 − x”, “(1 + y)/2”, “2y”, “x/2” → [cx, cy, c0]. */
function linear(text: string): Linear {
  const t = text.replace(/−/g, '-').replace(/\s+/g, '');
  let i = 0;
  const plus: (a: Linear, b: Linear, k?: number) => Linear = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
  const times: (a: Linear, k: number) => Linear = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const num_ = () => {
    const m = /^\d+(\.\d+)?/.exec(t.slice(i));
    if (!m) throw new Error(`number expected in “${text}”`);
    i += m[0].length; return Number(m[0]);
  };
  const factor = (): Linear => {
    if (t[i] === '(') { i++; const e = total_(); if (t[i++] !== ')') throw new Error(`“)” missing in “${text}”`); return e; }
    if (t[i] === 'x') { i++; return [1, 0, 0]; }
    if (t[i] === 'y') { i++; return [0, 1, 0]; }
    const k = num_();
    if (t[i] === 'x' || t[i] === 'y' || t[i] === '(') return times(factor(), k); // 2y, 2(…)
    return [0, 0, k];
  };
  const product = () => {
    let e = factor();
    while (t[i] === '/') { i++; e = times(e, 1 / num_()); }
    return e;
  };
  function total_(): Linear {
    let vz = 1;
    if (t[i] === '-') { vz = -1; i++; } else if (t[i] === '+') i++;
    let e = times(product(), vz);
    while (t[i] === '+' || t[i] === '-') { const k = t[i++] === '+' ? 1 : -1; e = plus(e, product(), k); }
    return e;
  }
  const e = total_();
  if (i !== t.length) throw new Error(`unexpected “${t.slice(i)}” in “${text}”`);
  return e;
}

/** side of an inequality: an expression or min(a, b) as a list of expressions. */
function page(text: string) {
  const m = /^\s*min\((.*)\)\s*$/.exec(text);
  if (!m) return [linear(text)];
  // a comma at the top bracket level separates the arguments
  let depth = 0; let k = -1;
  for (let j = 0; j < m[1].length; j++) {
    if (m[1][j] === '(') depth++; else if (m[1][j] === ')') depth--; else if (m[1][j] === ',' && depth === 0) k = j;
  }
  return [linear(m[1].slice(0, k)), linear(m[1].slice(k + 1))];
}

/**
 * Conditions of the asymmetric unit, earlier calculation from the text of ITA: per part between “;” the text and the
 * half-planes [cx, cy, c0] with cx·x + cy·y + c0 ≥ 0. “L ≤ M ≤ R” gives two, “y ≤ min(a, b)” two half-planes.
 */
export function conditionsSoFar(text: string): Condition[] {
  return text.split(';').map((s) => s.trim()).filter(Boolean).map((part) => {
    const members = part.split('≤');
    const halfPlanes: Linear[] = [];
    for (let j = 0; j + 1 < members.length; j++) {
      const [l] = page(members[j]);
      for (const r of page(members[j + 1])) halfPlanes.push([r[0] - l[0], r[1] - l[1], r[2] - l[2]]);
    }
    return { text: part, halfPlanes };
  });
}
