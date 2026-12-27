// Origin of the symmetry elements: which elements follow from the generators, and from which two operations does each
// arise? Basis for “Build-up from generators” and “Origin of the elements”.
//
// The search proceeds in steps (breadth-first search): step 0 is the identity; in every step each operation B found so
// far is composed with a generator A, C = A ∘ B (first B, then A). Generators are the “Generators selected” of ITA
// (without the identity) and the lattice translations; a translation by an arbitrary lattice vector (for c groups with
// centring) counts as one step. In every step the translations come before the other generators. This way a
// decomposition reads, where possible, “translation ∘ element”, as in the rules of the textbooks (reflection +
// translation = glide reflection, rotation + translation = rotation about a shifted point).
//
// For the stepwise build-up, elements that map into one another by a lattice translation count as one class; its step
// is the smallest in the class.

import {
  kind, compose, translation, generators, fraction, mod1, clipLine,
} from './symmetry.ts';
import { coreLine } from './core.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { Op, Group, RotationPoint, Line } from './symmetry.ts';
/** Rotation point as element of an operation. */
export type RotationElement = { type: 'rot', n: number, point: Vec2, sense: '+' | '-' | '' };
/**
 * Mirror or glide line as the element of an operation: point canonical, glide reduced, glideRaw the glide component of
 * the operation.
 */
export type LineElement = { type: 'mirror' | 'glide', point: Vec2, direction: Vec2, normal: Vec2, glide: Vec2, glideRaw: Vec2 };
/** Element of an operation (elementOfOp()). */
export type Element = RotationElement | LineElement;
/** Element from elementOfOp() or drawn (elements(), elementsInRange()). */
export type ElementShape = Element | RotationPoint | Line;
/** Node of the search: operation, step, generator a and key of the predecessor b. */
export type Node = { op: Op, depth: number, a: Op | null, b: string | null };
/** First derivation of an element. */
export type Derivation = { op: Op, depth: number, key_: string, element: Element, rest: number };
export type DerivationData = { node: Map<string, Node>, elements: Map<string, Derivation>, classes: Map<string, number>, maxDepth: number };

/** Range of the translation parts in which is searched (covers 2 × 2 cells with a margin). */
const BOUND = [-4, 5];
const EPS = 1e-9;
const nearby = (a: number, b: number) => Math.abs(a - b) < 1e-7;
const b0 = (v: number) => fraction(Math.abs(v) < EPS ? 0 : v);

/**
 * Key of an operation (exact, without reduction modulo lattice). The translation parts of the plane groups are
 * multiples of 1/2 (generators, centring), thus integral in 1/12.
 */
const opKey_ = (op: Op) => `${op.R[0][0]},${op.R[0][1]},${op.R[1][0]},${op.R[1][1]},${Math.round(op.t[0] * 12)},${Math.round(op.t[1] * 12)}`;

/** Canonical point of a line: intersection with y = 0, for lines ∥ a (d = [1, 0]) the one with x = 0. */
function canonical(point: Vec2, d: Vec2): Vec2 {
  if (d[1] !== 0) { const s = -point[1] / d[1]; return [point[0] + s * d[0] + 0, 0]; }
  return [0, point[1] + 0];
}

const isTranslation = (op: Op) => op.R[0][0] === 1 && op.R[1][1] === 1 && op.R[0][1] === 0 && op.R[1][0] === 0;

/**
 * Element of an operation (null for identity and translation):
 *   { type: 'rot', n, point, sense } or
 *   { type: 'mirror'|'glide', point (canonical), direction, normal, glide (reduced), glideRaw }
 */
export function elementOfOp(g: Group, op: Op): Element | null {
  const a = kind(op);
  if (a.kind === 'rot') return { type: 'rot', n: a.n, point: a.point, sense: a.sense };
  if (a.kind !== 'mirror' && a.kind !== 'glide') return null;
  const l = coreLine(g.data.symbol, a.point, a.direction, a.normal);
  return {
    type: l.kind, point: canonical(a.point, a.direction), direction: a.direction, normal: a.normal,
    glide: [l.glide[0], l.glide[1]], glideRaw: a.glide,
  };
}

/**
 * Rotation point (from elementOfOp() with type, drawn with n and without direction)?
 */
const isRotation = (el: ElementShape): el is RotationElement | RotationPoint => {
  const e = (el as { type?: string, n?: number, direction?: Vec2 });
  return e.type === 'rot' || (e.n !== undefined && !e.direction);
};
const lineKind = (el: ElementShape) => {
  const e = (el as { type?: string, kind?: string });
  return (e.type ?? e.kind) === 'mirror' ? 'm' : 'g';
};

/** Key of an element, also for the link address: “4;1/2,1/2” or “m;1/4,0;0,1”. */
export function elementKey(el: ElementShape) {
  if (isRotation(el)) return `${el.n};${b0(el.point[0])},${b0(el.point[1])}`;
  const p = canonical(el.point, el.direction);
  return `${lineKind(el)};${b0(p[0])},${b0(p[1])};${el.direction[0]},${el.direction[1]}`;
}

/**
 * Key of the class of an element modulo lattice translations (with centring): rotation points modulo lattice, lines by
 * their distance e·p modulo the period of the family.
 */
export function classKeys(g: Group, el: ElementShape) {
  if (isRotation(el)) {
    const cand = g.centr.map((z) => [mod1(el.point[0] + z[0]), mod1(el.point[1] + z[1])]);
    cand.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    return `${el.n};${b0(cand[0][0])},${b0(cand[0][1])}`;
  }
  const d = el.direction; const e = [-d[1], d[0]];
  // shifts of e·p by lattice vectors: integers, with centring possibly halves
  let per = 1;
  for (const z of g.centr) { const s = mod1(e[0] * z[0] + e[1] * z[1]); if (s > EPS) per = Math.min(per, s); }
  const c = e[0] * el.point[0] + e[1] * el.point[1];
  const r = c / per - Math.floor(c / per + EPS);
  return `${lineKind(el)};${d[0]},${d[1]};${b0(Math.abs(r) < 1e-7 ? 0 : r * per)}`;
}

const cache: Map<number, DerivationData> = new Map();

/**
 * Origin of all operations and elements of the group g.
 * Result: {
 *   node:     Map operation key → { op, depth, a, b (key) },
 *   elements: Map element key → { op, depth, key_, element },
 *   classes:  Map class key → smallest depth,
 *   maxDepth: largest depth of a class
 * }
 */
export function derivation(g: Group): DerivationData {
  const there = cache.get(g.data.no);
  if (there) return there;
  const pointGen = generators(g).filter((op) => !isTranslation(op));
  // lattice translations as one generator per vector, short ones first
  const transGen: Op[] = [];
  const r = BOUND[1] - BOUND[0];
  for (const z of g.centr) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
    if (!i && !j && !z[0] && !z[1]) continue;
    transGen.push(translation([i + z[0], j + z[1]]));
  }
  transGen.sort((u, v) => Math.hypot(...u.t) - Math.hypot(...v.t) || u.t[0] - v.t[0] || u.t[1] - v.t[1]);
  const inRange = (op: Op) => op.t.every((v) => v >= BOUND[0] - EPS && v <= BOUND[1] + EPS);

  const id = translation([0, 0]);
  const node: Map<string, Node> = new Map([[opKey_(id), { op: id, depth: 0, a: null, b: null }]]);
  let front = [opKey_(id)];
  for (let depth = 1; front.length; depth++) {
    const fresh_: string[] = [];
    for (const gen_ of [transGen, pointGen]) {
      for (const k of front) {
        const B = (node.get(k) as Node).op; // front contains only keys from node
                                            // a translation after a translation brings nothing new (one translation is
                                            // enough)
        if (gen_ === transGen && isTranslation(B) && depth > 1) continue;
        for (const A of gen_) {
          const C = compose(A, B);
          if (!inRange(C)) continue;
          const kc = opKey_(C);
          if (node.has(kc)) continue;
          node.set(kc, { op: C, depth, a: A, b: k });
          fresh_.push(kc);
        }
      }
    }
    front = fresh_;
  }

  // Elements: for each element the operation with the smallest depth; at equal depth the one without an additional
  // translation along the line (smallest glide component)
  const elements: Map<string, Derivation> = new Map();
  const classes: Map<string, number> = new Map();
  for (const [k, kn] of node) {
    const el = elementOfOp(g, kn.op);
    if (!el) continue;
    const s = elementKey(el);
    const rest = 'glideRaw' in el && el.glideRaw ? Math.hypot(el.glideRaw[0] - el.glide[0], el.glideRaw[1] - el.glide[1]) : 0;
    const alt = elements.get(s);
    if (!alt || kn.depth < alt.depth || (kn.depth === alt.depth && rest < alt.rest - EPS)) {
      elements.set(s, { op: kn.op, depth: kn.depth, key_: k, element: el, rest });
    }
    const ks = classKeys(g, el);
    classes.set(ks, Math.min(classes.get(ks) ?? Infinity, kn.depth));
  }
  const h = { node, elements: elements, classes, maxDepth: Math.max(0, ...classes.values()) };
  cache.set(g.data.no, h);
  return h;
}

/**
 * Derivation of an operation from the generators: list of steps { c, a, b }, starting with the sought operation c = a
 * ∘ b, then b = a' ∘ b' and so on up to a generator (b = 1).
 */
export function reasoning(g: Group, opKey: string): { c: Op, a: Op, b: Op, aTranslation: boolean }[] {
  const { node } = derivation(g);
  const out: { c: Op, a: Op, b: Op, aTranslation: boolean }[] = [];
  let k: string | null = opKey;
  while (k) {
    const kn = node.get(k);
    if (!kn || kn.depth === 0) break;
    // from depth 1 on every node has a generator a and a predecessor b
    const a = (kn.a as Op);
    const b = (node.get((kn.b as string)) as Node);
    out.push({ c: kn.op, a, b: b.op, aTranslation: isTranslation(a) });
    k = b.depth === 0 ? null : kn.b;
  }
  return out;
}

/** Origin of a drawn element (from elements() or elementsInRange()). */
export function derivationOf(g: Group, el: ElementShape) {
  return derivation(g).elements.get(elementKey(el));
}

/** Step of a drawn element in the build-up (class modulo lattice). */
export function stepOf(g: Group, el: ElementShape) {
  return derivation(g).classes.get(classKeys(g, el));
}

/**
 * Model of an element that is only a lattice copy: among the elements of the same class (modulo lattice translations,
 * with centring) that touch the unit cell [0, 1]², the one nearest to the origin. Rotation points: position in [0,
 * 1)², smallest x first; lines: smallest distance from the origin. Together with it the lattice vector t by which the
 * element is shifted against the model. null if the element is itself the model.
 * Returns { key_, element, op: operation of the model, t }.
 */
export function model_(g: Group, el: ElementShape): { key_: string, element: Element, op: Op, t: Vec2 } | null {
  const h = derivation(g);
  const own = elementKey(el);
  const cls = classKeys(g, el);
  let best: { k: string, e: Derivation, rank: number[] } | null = null;
  for (const [k, e] of h.elements) {
    const v = e.element;
    if (classKeys(g, v) !== cls) continue;
    let rank: number[];
    if (isRotation(v)) {
      if (v.point.some((x) => x < -EPS || x > 1 - EPS)) continue;
      rank = [v.point[0], v.point[1]];
    } else {
      // only lines that at least touch the cell (e.g. x, −x in the corner); of these the ones with the smallest
      // distance from the origin, then the one with the larger x of the canonical point
      if (!clipLine(v.point, v.direction, [0, 0, 1, 1])) continue;
      const d = v.direction; const n = [-d[1], d[0]];
      const c = (n[0] * v.point[0] + n[1] * v.point[1]) / Math.hypot(...n);
      rank = [Math.abs(c), -v.point[0], -v.point[1]];
    }
    const b = best;
    const i = b ? rank.findIndex((x, j) => Math.abs(x - b.rank[j]) > 1e-9) : -1;
    if (!b || (i >= 0 && rank[i] < b.rank[i])) best = { k, e, rank };
  }
  if (!best || best.k === own) return null;
  const v = best.e.element;
  let t: Vec2;
  if (isRotation(el)) t = [el.point[0] - v.point[0], el.point[1] - v.point[1]];
  else {
    // shortest lattice vector (with centring) that moves the line of the model onto that of the element; at equal
    // length first along a, then b
    const d = el.direction; const n = [-d[1], d[0]];
    const delta = n[0] * (el.point[0] - v.point[0]) + n[1] * (el.point[1] - v.point[1]);
    let short: { w: Vec2, r: number[] } | null = null;
    for (const z of g.centr) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const w: Vec2 = [i + z[0], j + z[1]];
      if (!nearby(n[0] * w[0] + n[1] * w[1], delta)) continue;
      // rank: length, number of components, negative components, along b instead of a
      const r = [w[0] * w[0] + w[1] * w[1], Number(w[0] !== 0) + Number(w[1] !== 0), Number(w[0] < 0) + Number(w[1] < 0), w[1] !== 0 ? 1 : 0];
      const kz = short;
      const m = kz ? r.findIndex((x, k) => Math.abs(x - kz.r[k]) > EPS) : -1;
      if (!kz || (m >= 0 && r[m] < kz.r[m])) short = { w, r };
    }
    if (!short) return null;
    t = short.w;
  }
  return { key_: best.k, element: v, op: best.e.op, t };
}
