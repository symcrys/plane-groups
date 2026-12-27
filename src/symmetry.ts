// Plane groups as the app calculates with them: operations, composition, symmetry elements, positions. The
// crystallography behind it (kind of operations, elements, Wyckoff positions) is calculated by symcrys (src/core.ts).
//
// An operation is { R, t } with the matrix R (2×2, integral) and the translation t, both in fractional coordinates: x'
// = R·x + t. Composition “a ∘ b” means: first b, then a. Terms and conventions according to ITA Vol. A (2006): symmetry
// directions Tab. 2.2.4.1, description of the operations section 11.1.2, oriented site symmetry section 2.2.12.

import { t } from 'crystallography-shared/js/language.ts';
import { planeGroup } from './plane-groups.ts';
import {
  coreKind, coreAsymmetricUnit, coreOrbit, coreConditions, coreElements, coreGenerators, corePosition, coreSiteSymmetry,
  coreOperations, corePointOnPosition, coreSymbol, coreWyckoffPositions,
} from './core.ts';

import type { Vec2, Mat2 } from 'crystallography-shared/js/types.ts';
import type { PlaneGroup, Wyckoff } from './plane-groups.ts';
import type { Condition } from './asymmetric-unit.ts';
/** Operation x' = R·x + t (fractional coordinates). */
export type Op = { R: Mat2, t: Vec2 };
/**
 * Kind of an operation (kind()).
 */
export type Kind = { kind: '1' }
  | { kind: 't', t: Vec2 }
  | { kind: 'rot', n: number, sense: '+' | '-' | '', point: Vec2 }
  | { kind: 'mirror' | 'glide', direction: Vec2, normal: Vec2, point: Vec2, glide: Vec2 };
/**
 * Plane group as a calculation object (group()).
 */
export type Group = { data: PlaneGroup, ops: Op[], centr: Vec2[], all: Op[], order: number, au: Vec2[], aeConditions: Condition[],
  wyckoff: Wyckoff[], opsText: string[], centrText: string[] | null, generatorNo: number[] };
/** Rotation point in the cell with the highest order at this point. */
export type RotationPoint = { point: Vec2, n: number };
/**
 * Mirror or glide line in the cell: point (middle of the segment), direction and normal (integral), glide (glide
 * component, [0, 0] for mirror lines), segment (segment in the cell).
 */
export type Line = { point: Vec2, direction: Vec2, normal: Vec2, segment: [Vec2, Vec2], kind: 'mirror' | 'glide', glide: Vec2 };
/**
 * Position of a point (pos()).
 */
export type Position = { point: Vec2, wyckoff: Wyckoff, letter: string, multiplicity: number, symbol: string, degreesOfFreedom: number, general: boolean };

const EPS = 1e-9;
const nearby = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) < tol;
const whole = (v: number, tol = 1e-6) => nearby(v, Math.round(v), tol);
/** Remainder modulo 1 in [0, 1), rounding errors at the boundary drawn to 0. */
export const mod1 = (v: number) => { const r = v - Math.floor(v); return r > 1 - EPS ? 0 : (r < EPS ? 0 : r); };

// ---------------------------------------------------------------------------------------------
// notation
// ---------------------------------------------------------------------------------------------

/** Number as a fraction with a small denominator (“1/4”, “-2/3”, “0”). */
export function fraction(v: number) {
  for (let n = 1; n <= 12; n++) {
    const z = Math.round(v * n);
    if (nearby(v, z / n)) {
      if (z === 0) return '0';
      return n === 1 ? `${z}` : `${z}/${n}`;
    }
  }
  return String(v);
}

/** Affine expression in one parameter: c·x + d, e.g. “x”, “-x”, “2x”, “x+1/2”, “1/4”. */
function affineText(c: number, d: number, v = 'x') {
  let s = '';
  if (!nearby(c, 0)) s = nearby(c, 1) ? v : nearby(c, -1) ? `-${v}` : `${fraction(c)}${v}`;
  if (!nearby(d, 0) || s === '') {
    const b = fraction(d);
    s = s === '' ? b : (b.startsWith('-') ? `${s}${b}` : `${s}+${b}`);
  }
  return s;
}

/** Operation as a coordinate pair in ITA notation (“-x+1/2,y”). */
export function opText(op: Op) {
  const line_ = (r: Vec2, t: number) => {
    let s = '';
    const part = (c: number, v: string) => {
      if (nearby(c, 0)) return;
      const k = nearby(Math.abs(c), 1) ? v : `${fraction(Math.abs(c))}${v}`;
      s += c < 0 ? `-${k}` : (s ? `+${k}` : k);
    };
    part(r[0], 'x');
    part(r[1], 'y');
    if (!nearby(t, 0)) { const b = fraction(t); s += b.startsWith('-') ? b : (s ? `+${b}` : b); }
    return s || '0';
  };
  return `${line_(op.R[0], op.t[0])},${line_(op.R[1], op.t[1])}`;
}

// ---------------------------------------------------------------------------------------------
// operations
// ---------------------------------------------------------------------------------------------

const matMul: (A: Mat2, B: Mat2) => Mat2 = (A, B) => [
  [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
];
const matVec: (A: Mat2, v: Vec2) => Vec2 = (A, v) => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
const det = (A: Mat2) => A[0][0] * A[1][1] - A[0][1] * A[1][0];
const trail = (A: Mat2) => A[0][0] + A[1][1];
const matEqual = (A: Mat2, B: Mat2) => A.every((z, i) => z.every((v, j) => nearby(v, B[i][j])));
const IDENTITY: Mat2 = [[1, 0], [0, 1]];

/** Image of the point p under the operation. */
export const applyTo: (op: Op, p: Vec2) => Vec2 = (op, p) => { const q = matVec(op.R, p); return [q[0] + op.t[0], q[1] + op.t[1]]; };

/** Composition a ∘ b: first b, then a. */
export const compose: (a: Op, b: Op) => Op = (a, b) => {
  const t = matVec(a.R, b.t);
  return { R: matMul(a.R, b.R), t: [t[0] + a.t[0], t[1] + a.t[1]] };
};

/** Inverse operation. */
export function inverse(op: Op): Op {
  const d = det(op.R);
  const Ri: Mat2 = [[op.R[1][1] / d, -op.R[0][1] / d], [-op.R[1][0] / d, op.R[0][0] / d]];
  const t = matVec(Ri, op.t);
  return { R: Ri, t: [-t[0], -t[1]] };
}

/** Translation t modulo 1 (representative of the coset with respect to the integral translations). */
export const reduced: (op: Op) => Op = (op) => ({ R: op.R, t: [mod1(op.t[0]), mod1(op.t[1])] });

/** Equal up to an integral lattice translation. */
export const equalModLattice = (a: Op, b: Op) =>
  matEqual(a.R, b.R) && whole(a.t[0] - b.t[0]) && whole(a.t[1] - b.t[1]);

/** Translation as an operation. */
export const translation: (v: Vec2) => Op = (v) => ({ R: IDENTITY, t: [v[0], v[1]] });

/**
 * All operations that follow from the generators, one per coset with respect to the integral translations (translation
 * in [0, 1)). Centring translations belong to it as generators.
 */
export function closure(generators: readonly Op[]) {
  const ops = [reduced(translation([0, 0]))];
  const fresh_ = (op: Op) => !ops.some((o) => equalModLattice(o, op));
  let growth = true;
  while (growth) {
    growth = false;
    for (const a of [...ops]) for (const e of generators) {
      const c = reduced(compose(e, a));
      if (fresh_(c)) { ops.push(c); growth = true; }
      if (ops.length > 48) throw new Error(t('Abschluss ist keine Ebenengruppe', 'closure is not a plane group'));
    }
  }
  return ops;
}

// ---------------------------------------------------------------------------------------------
// The plane group as a calculation object
// ---------------------------------------------------------------------------------------------

const cache: Map<number, Group> = new Map();

/**
 * Plane group with its operations from symcrys (src/core.ts):
 *   ops           the operations of the general position in the order of ITA (only the (0,0)+ set)
 *   centr         centring translations (always with [0, 0])
 *   all           all cosets with respect to the integral translations: ops × centr, t in [0, 1)
 *   au            corners of the asymmetric unit (anticlockwise, from the lowest)
 *   aeConditions  their conditions in the order of ITA; link and storage name them by their number
 *   wyckoff       Wyckoff positions in the order of ITA; wyckoff[0].coord are the coordinates for ops
 *   opsText       ITA “Symmetry operations” for ops; centrText for c groups for the (½, ½)+ set, otherwise null
 *   generatorNo   numbers (from 1) of the generators in ops, without the lattice translations
 * @param id symbol (e.g. 'p2mg') or number
 */
export function group(id: string | number): Group {
  const data = planeGroup(id);
  const there = cache.get(data.no);
  if (there) return there;
  const { ops, all: all, centr } = coreOperations(data.symbol);
  const g = {
    data, ops, centr, all: all, order: all.length, au: coreAsymmetricUnit(data.symbol),
    aeConditions: coreConditions(data.symbol),
    wyckoff: coreWyckoffPositions(data.symbol),
    opsText: ops.map(describe),
    centrText: centr.length > 1 ? ops.map((op) => describe(compose(translation(centr[1]), op))) : null,
    generatorNo: coreGenerators(data.symbol).filter((e) => !matEqual(e.R, IDENTITY))
      .map((e) => ops.findIndex((op) => equalModLattice(op, e)) + 1),
  };
  cache.set(data.no, g);
  return g;
}

/** Generators according to ITA (“Generators selected”) as operations, with the centring last (from symcrys). */
export function generators(g: Group) {
  return coreGenerators(g.data.symbol);
}

/** Point group: the matrices of the operations without translation. */
export function pointGroup(g: Group) {
  const mats: Mat2[] = [];
  for (const op of g.all) if (!mats.some((M) => matEqual(M, op.R))) mats.push(op.R);
  const rot = Math.max(...mats.filter((M) => nearby(det(M), 1)).map(rotFoldness));
  const mirror = mats.some((M) => nearby(det(M), -1));
  let name = String(rot);
  if (mirror) name = rot === 1 ? 'm' : rot === 3 ? '3m' : `${rot}mm`;
  return { name, order: mats.length, matrices: mats };
}

/**
 * Order of a rotation from the trace (also valid in oblique coordinates).
 * @param R matrix of a rotation of the group (trace −2 … 2)
 */
function rotFoldness(R: Mat2): number {
  const s = Math.round(trail(R));
  return ({ 2: 1, '-2': 2, '-1': 3, 0: 4, 1: 6 } as Record<number, number>)[s];
}

// ---------------------------------------------------------------------------------------------
// Kind and position of an operation (ITA section 11.1.2)
// ---------------------------------------------------------------------------------------------

/**
 * Kind of the operation (from symcrys):
 *   { kind: '1' }                                  identity
 *   { kind: 't', t }                               translation
 *   { kind: 'rot', n, sense: '+'|'-'|'', point }   rotation about point (sense: + turns a towards b)
 *   { kind: 'mirror'|'glide', direction, normal, point, glide }
 *       mirror or glide line through point in direction `direction` (integral),
 *       normal integral (as in ITA Tab. 2.2.4.1), glide = glide component
 */
export function kind(op: Op): Kind {
  return coreKind(op);
}

/** Line (point and direction) in ITA notation: “0,y”, “x,1/4”, “x,-x”, “x+1/2,-x”, “2x,x”. */
export function lineText(point: Vec2, direction: Vec2) {
  const [d0, d1] = direction;
  if (d0 === 0) return `${fraction(point[0])},y`;
  if (d1 === 0) return `x,${fraction(point[1])}`;
  // choose the point with second coordinate 0, the parameter x runs in direction d
  const s = -point[1] / d1;
  const p0 = point[0] + s * d0;
  return `${affineText(d0, p0)},${affineText(d1, 0)}`;
}

/** Operation as in ITA “Symmetry operations” (from symcrys): “2 0,0”, “4+ 0,0”, “m 1/4,y”, “a x,0”, “g(1/2,1/2) x,x”. */
export const describe = (op: Op) => coreSymbol(op);

// ---------------------------------------------------------------------------------------------
// Symmetry elements in the unit cell
// ---------------------------------------------------------------------------------------------

/**
 * Intersection of the straight line p + s·d with the rectangle [0, 1]² (Liang–Barsky); null if none.
 * @param box x0, y0, x1, y1
 */
export function clipLine(point: Vec2, direction: Vec2, box: [number, number, number, number] = [0, 0, 1, 1]): [Vec2, Vec2] | null {
  let s0 = -Infinity; let s1 = Infinity;
  for (const k of [0, 1]) {
    const lo = box[k]; const hi = box[k + 2];
    if (nearby(direction[k], 0)) {
      if (point[k] < lo - 1e-9 || point[k] > hi + 1e-9) return null;
    } else {
      let a = (lo - point[k]) / direction[k]; let b = (hi - point[k]) / direction[k];
      if (a > b) [a, b] = [b, a];
      s0 = Math.max(s0, a); s1 = Math.min(s1, b);
    }
  }
  if (s1 < s0 - 1e-9) return null;
  const P: (s: number) => Vec2 = (s) => [point[0] + s * direction[0], point[1] + s * direction[1]];
  return [P(s0), P(s1)];
}

/**
 * All symmetry elements that meet the unit cell [0, 1]² (boundary included), from symcrys:
 *   rotationPoints: { point, n }        n = highest order at this point
 *   lines:          { kind: 'mirror'|'glide', point, direction, normal, glide, segment }
 * Every element appears once; copies by integral translations within the cell (e.g. rotation points at all four
 * corners) are entries of their own, as in the diagram of ITA. Of the lines those remain that have more than one point
 * in the cell; segment is the part in the cell, point its middle.
 */
export function elements(g: Group): { rotationPoints: RotationPoint[], lines: Line[] } {
  const { rotationPoints: rotationPoints, straightLines } = coreElements(g.data.symbol);
  const lines: Line[] = [];
  for (const l of straightLines) {
    const segment = clipLine(l.point, l.direction);
    if (!segment || (nearby(segment[0][0], segment[1][0]) && nearby(segment[0][1], segment[1][1]))) continue;
    lines.push({
      point: [(segment[0][0] + segment[1][0]) / 2, (segment[0][1] + segment[1][1]) / 2],
      direction: [l.direction[0], l.direction[1]], normal: [l.normal[0], l.normal[1]], segment, kind: l.kind, glide: [l.glide[0], l.glide[1]],
    });
  }
  // Fixed order, because “origin of the elements” lists the elements and per class of equivalent ones names the first:
  // parallel lines together (directions as in symcrys), within them the one nearest to the origin first
  const directions = [...new Set(lines.map((l) => String(l.direction)))];
  /** @param l distance from the origin, in units of the coordinates */
  const distance = (l: Line) => Math.abs(l.direction[0] * l.point[1] - l.direction[1] * l.point[0]);
  lines.sort((a, b) => directions.indexOf(String(a.direction)) - directions.indexOf(String(b.direction)) || distance(a) - distance(b));
  return {
    rotationPoints: rotationPoints.map((d) => ({ point: ([d.point[0], d.point[1]] as Vec2), n: d.n }))
      .sort((a, b) => a.point[0] - b.point[0] || a.point[1] - b.point[1]),
    lines,
  };
}

// ---------------------------------------------------------------------------------------------
// Positions: site symmetry, multiplicity, Wyckoff position (ITA sections 2.2.11–2.2.12)
// ---------------------------------------------------------------------------------------------

/**
 * Tolerance for snapping to a special position (in fractional coordinates). A point that lies closer to a special
 * position counts as on it; position() snaps it there.
 */
export const TOL_POSITION = 1e-6;
/** Tolerance for exact comparisons at points already snapped (only rounding errors). */
const TOL_EXACT = 1e-9;

/**
 * Operations of the group that fix p, each with the integral translation that makes it fix p; symcrys says which
 * (src/core.ts). Meant for exact points; snap a dragged or rounded point with position() first.
 */
export function stabilizer(g: Group, p: Vec2, tol = TOL_EXACT): Op[] {
  return coreSiteSymmetry(g.data.symbol, p, tol).map((i) => {
    const op = g.all[i];
    const q = applyTo(op, p);
    return { R: op.R, t: [op.t[0] - Math.round(q[0] - p[0]), op.t[1] - Math.round(q[1] - p[1])] };
  });
}

/**
 * Orbit of p: all equivalent points in [0, 1)², without duplicates (compared modulo lattice; from symcrys).
 * Coordinates closer than 10⁻⁹ to 1 become 0 as everywhere in the app (mod1).
 */
export function orbit(g: Group, p: Vec2, tol = TOL_EXACT) {
  return coreOrbit(g.data.symbol, p, tol).map((q) => ([mod1(q[0]), mod1(q[1])] as Vec2));
}

/**
 * Position of the point p. The point is reduced modulo lattice and put on the most special Wyckoff position that lies
 * closer than tol (per coordinate): the one with the smallest multiplicity, among equal ones the nearest, thus of two
 * lines of equal multiplicity the closer one. symcrys calculates the snapping (src/core.ts). Stabiliser, site symmetry
 * and multiplicity apply to the placed point; thus they always fit the found Wyckoff position. tol has to stay below ½
 * (larger values count as 0.49). Result: { point (snapped, in [0, 1)²), wyckoff, letter, multiplicity, symbol,
 * degreesOfFreedom, general }
 */
export function pos(g: Group, p: Vec2, tol = TOL_POSITION): Position {
  const l = corePosition(g.data.symbol, (p.map(mod1) as Vec2), tol);
  const wyckoff = g.wyckoff.find((w) => w.b === l.letter);
  if (!wyckoff) throw new Error(t(`keine Wyckoff-Lage ${l.letter} in ${g.data.symbol}`, `no Wyckoff position ${l.letter} in ${g.data.symbol}`));
  return {
    point: (l.point.map(mod1) as Vec2), wyckoff, letter: l.letter, multiplicity: l.multiplicity,
    symbol: l.symbol, degreesOfFreedom: l.degreesOfFreedom, general: l.multiplicity === g.order,
  };
}

/**
 * Point on the Wyckoff position with the letter b. The free parameters come from p where possible (so the object stays
 * nearby); if the result then lies on a more special position (e.g. “x,x” from (0, 0)), general values are taken.
 * @param b letter of the Wyckoff position
 */
export function pointOnPosition(g: Group, b: string, p: Vec2): Vec2 {
  if (!g.wyckoff.some((x) => x.b === b)) throw new Error(t(`keine Wyckoff-Lage ${b} in ${g.data.symbol}`, `no Wyckoff position ${b} in ${g.data.symbol}`));
  const attempts: Vec2[] = [(p.map(mod1) as Vec2), [0.137, 0.291], [0.213, 0.389], [0.371, 0.173], [0.083, 0.447]];
  for (const q of attempts) {
    const r = (corePointOnPosition(g.data.symbol, b, q).map(mod1) as Vec2);
    if (pos(g, r).letter === b) return r;
  }
  throw new Error(t(`kein Punkt auf ${b} in ${g.data.symbol} gefunden`, `no point found on ${b} in ${g.data.symbol}`));
}
