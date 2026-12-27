// The operations of the point groups of the plane with names as in the notes (section 4.4, Fig. 4.4 and 4.5): identity
// 1; rotation by 180° 2; rotations by 360°/n anticlockwise or clockwise +n and −n (n = 3, 4, 6). Reflections: in 3m,
// m1, m2, m3 go through the places 1, 2, 3 of Fig. 4.4. In 2mm and 4mm the index gives the direction of the normal,
// thus the axis perpendicular to the mirror line: 2mm ma, mb; 4mm ma, mb, ma+b, ma−b. In 6mm two mirror lines belong to
// every axis ai; the sign at the m says how the line lies to the axis: mai⊥ perpendicular, mai∥ parallel. Axes as in
// the app: square a downwards, b to the right; hexagonal a1 = a at 240°, a2 = b to the right, a3 = −(a1 + a2) at 120°.
//
// An operation: { name, html, kind: 'd' | 'm', w }. For a rotation w is the angle of rotation, for a reflection the
// angle of the line, in degrees anticlockwise from the horizontal in the image. For reflections additionally index
// (text in the index, letters italic) and sign ('⊥', '∥' or '').

import { t } from 'crystallography-shared/js/language.ts';
import type { Degrees } from 'crystallography-shared/js/types.ts';
/**
 * Operation of a point group (see above).
 */
export type PointOperation = { name: string, html: string, kind: 'd' | 'm', w: Degrees, index?: string | number, char?: string };

/** Angle x modulo n degrees, in [0, n). */
const mod = (x: number, n: number) => ((((x % n) + n) % n) as Degrees);
const D: (w: number, name: string) => PointOperation = (w, name) => ({ name, html: name, kind: 'd', w: mod(w, 360) });
const DEEP = '₀₁₂₃₄₅₆₇₈₉';
/** Index as HTML: letters italic, digits and signs upright. */
export const indexHTML = (t: string) => t.replace(/[a-z]/g, (c) => `<i>${c}</i>`);
const M: (w: number, index: string | number, char?: string) => PointOperation = (w, index, char = '') => ({
  name: `m${index}${char}`,
  html: `<i>m</i>${/^\d$/.test(String(index)) ? DEEP[Number(index)] : `<sub>${indexHTML(String(index))}</sub>`}${char ? `<sup>${char}</sup>` : ''}`,
  kind: 'm', w: mod(w, 180), index, char,
});

const E = D(0, '1');
const TWO = D(180, '2');
const ROTATION = { 3: [D(120, '+3'), D(240, '−3')], 4: [D(90, '+4'), D(270, '−4')], 6: [D(60, '+6'), D(300, '−6')] };

/** Point groups with at least one proper subgroup other than 1, in the order of the systems. */
export const OPERATIONS = {
  4: [E, TWO, ...ROTATION[4]],
  '2mm': [E, TWO, M(0, 'a'), M(90, 'b')],
  '3m': [E, ...ROTATION[3], M(30, 1), M(150, 2), M(90, 3)],
  '4mm': [E, TWO, ...ROTATION[4], M(0, 'a'), M(90, 'b'), M(45, 'a+b'), M(135, 'a−b')],
  6: [E, TWO, ...ROTATION[3], ...ROTATION[6]],
  '6mm': [E, TWO, ...ROTATION[3], ...ROTATION[6], M(150, 'a1', '⊥'), M(90, 'a2', '⊥'), M(30, 'a3', '⊥'), M(60, 'a1', '∥'), M(0, 'a2', '∥'), M(120, 'a3', '∥')],
} satisfies Record<string, PointOperation[]>;

/** Point group with subgroups, as text (“4”, “2mm”). */
export type PG = `${keyof typeof OPERATIONS}`;

/**
 * Composition A ∘ B (first B, then A) as { kind, w }.
 */
function compose_(A: PointOperation, B: PointOperation): Pick<PointOperation, 'kind' | 'w'> {
  if (A.kind === 'd' && B.kind === 'd') return { kind: 'd', w: mod(A.w + B.w, 360) };
  if (A.kind === 'd') return { kind: 'm', w: mod(B.w + A.w / 2, 180) };
  if (B.kind === 'd') return { kind: 'm', w: mod(A.w - B.w / 2, 180) };
  return { kind: 'd', w: mod(2 * (A.w - B.w), 360) };
}

/** Index of A ∘ B in the point group pg (indices in OPERATIONS[pg]). */
export function composeWith(pg: PG, a: number, b: number) {
  const ops = OPERATIONS[pg];
  const c = compose_(ops[a], ops[b]);
  const k = ops.findIndex((o) => o.kind === c.kind && Math.abs(o.w - c.w) < 1e-9);
  if (k < 0) throw new Error(t(`${pg}: ${ops[a].name} ∘ ${ops[b].name} nicht in der Gruppe`, `${pg}: ${ops[a].name} ∘ ${ops[b].name} is not in the group`));
  return k;
}

/** Group table: row A, column B, entry A ∘ B (names). */
export const groupTable = (pg: PG) => OPERATIONS[pg].map((_, a) => OPERATIONS[pg].map((__, b) => OPERATIONS[pg][composeWith(pg, a, b)].name));

/**
 * First pair [A, B] from the set (indices) whose composition does not lie in the set; squares first.
 */
export function notFinished(pg: PG, set_: readonly number[]): [number, number] | null {
  for (const a of set_) if (!set_.includes(composeWith(pg, a, a))) return [a, a];
  for (const a of set_) for (const b of set_) if (!set_.includes(composeWith(pg, a, b))) return [a, b];
  return null;
}

/** Is the set (indices) a group? For finite sets identity and closure are sufficient. */
export const isGroup = (pg: PG, set_: readonly number[]) => set_.includes(0) && !notFinished(pg, set_);

/** All subsets (indices, ascending) with size between lo and hi. */
export function subsets(n: number, lo: number, hi: number) {
  const out: number[][] = [];
  for (let bits = 1; bits < 1 << n; bits++) {
    const s: number[] = [];
    for (let i = 0; i < n; i++) if (bits & (1 << i)) s.push(i);
    if (s.length >= lo && s.length <= hi) out.push(s);
  }
  return out;
}

/** Proper subgroups other than {1}, by size. */
export const subgroups = (pg: PG) => {
  const n = OPERATIONS[pg].length;
  return subsets(n, 2, n - 1).filter((s) => isGroup(pg, s)).sort((x, y) => x.length - y.length);
};

/** Symbol of the point group that a set of operations forms (e.g. “2mm”, “3”). */
export function symbolOf(pg: PG, set_: readonly number[]) {
  const ops = set_.map((i) => OPERATIONS[pg][i]);
  const n = ops.filter((o) => o.kind === 'd').length;
  const m = ops.length - n;
  if (!m) return String(n);
  return n === 1 ? 'm' : n === 2 ? '2mm' : `${n}m${n === 3 ? '' : 'm'}`;
}
