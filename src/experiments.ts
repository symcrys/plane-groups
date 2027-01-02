// Generated experiments (crystallography-common#92): per kind many tasks from the data of the app, like the generators
// in the quiz. The app calculates the statements with the same functions as the display; a test checks them for every
// parameter (tests/walkthrough.test.ts). The fixed experiments are in src/help-texts.ts.
import { t } from '@symcrys/app-kit/js/language.js';
import { PLANE_GROUPS } from './plane-groups.ts';
import { corePointOnPosition } from './core.ts';
import { group, pos, orbit, mod1, elements } from './symmetry.ts';
import { coordText } from './state.ts';
import { symbolHTML, posHTML } from './text.ts';

import type { Generated, Step } from '@symcrys/app-kit/js/walkthrough.js';
import type { Vec2 } from '@symcrys/app-kit/js/types.js';

/**
 * Calculate the result on the first call and keep it (the parameters only when needed, not on loading).
 */
function once_<T>(f: () => T): () => T {
  let c: { v: T } | null = null;
  return () => (c ??= { v: f() }).v;
}

/** Values for the free parameters of a Wyckoff position: fractions with a small denominator (the address stays exact). */
const VALUES = [5, 8, 10, 12].flatMap((n) => Array.from({ length: (n - 1) * (n - 1) }, (_, i) => [(1 + (i % (n - 1))) / n, (1 + Math.floor(i / (n - 1))) / n]));

/** Cartesian coordinates in units of a (hexagonal γ = 120°, otherwise rectangular with b = a). */
const cart = (p: Vec2, hex: boolean): Vec2 => (hex ? [p[0] - p[1] / 2, p[1] * Math.sqrt(3) / 2] : [p[0], p[1]]);

/** Distance of two points modulo lattice. */
function distance(a: Vec2, b: Vec2, hex: boolean) {
  let best = Infinity;
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
    const [x, y] = cart([a[0] - b[0] + i, a[1] - b[1] + j], hex);
    best = Math.min(best, Math.hypot(x, y));
  }
  return best;
}

/**
 * Distance of a point from a line and its images under the lattice (point and direction in cell coordinates).
 */
export function lineSpacing(r: Vec2, point: Vec2, direction: Vec2, hex: boolean) {
  const [dx, dy] = cart(direction, hex);
  let best = Infinity;
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
    const [ux, uy] = cart([r[0] - point[0] + i, r[1] - point[1] + j], hex);
    best = Math.min(best, Math.abs(ux * dy - uy * dx) / Math.hypot(dx, dy));
  }
  return best;
}

const ELEMENTS: Map<string, ReturnType<typeof elements>> = new Map();
/**
 * How well the images of a point can be seen: smallest distance of two images at different places, to the boundary of
 * the cell and to the rotation points and mirror lines on which they do not lie (large: flags separated, none near an
 * edge). A point in general position on a glide line is excluded (-1): it would look special. Glide lines do not count
 * otherwise, they pass through many places anyway.
 */
function visibility(g: import('./symmetry.ts').Group, p: Vec2) {
  const hex = g.data.system === 'hexagonal';
  let el = ELEMENTS.get(g.data.symbol);
  if (!el) { el = elements(g); ELEMENTS.set(g.data.symbol, el); }
  const b = orbit(g, p);
  const general = b.length === g.order;
  let m = Math.min(...b.flatMap((r) => [r[0], 1 - r[0], r[1], 1 - r[1]])) * 2;
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) m = Math.min(m, distance(b[i], b[j], hex));
  for (const r of b) {
    for (const d of el.rotationPoints) { const a = distance(r, d.point, hex); if (a > 1e-6) m = Math.min(m, 2 * a); }
    for (const l of el.lines) {
      const a = lineSpacing(r, l.point, l.direction, hex);
      if (l.kind === 'glide') { if (general && a < 1e-6) return -1; continue; }
      if (a > 1e-6) m = Math.min(m, 2 * a);
    }
  }
  return m;
}

/** Below this value the task shows the object at half size, so that the flags do not cover each other. */
export const TIGHT = 0.3;

/**
 * Site symmetry in axis and number of mirror lines (the symbols are oriented, e.g. “.m.”, “2mm”, “4..”).
 */
export function posParts(symbol: string) {
  const s = symbol.replace(/\./g, '');
  const n = Math.max(1, ...[...s].filter((c) => /\d/.test(c)).map(Number));
  const mirror = [...s].filter((c) => c === 'm').length;
  // 4mm, 6mm: the symbols name one kind per viewing direction; n mirror lines pass through the point
  const lines = !mirror ? 0 : n === 1 ? 1 : n === 2 ? 2 : n;
  return { n, lines, order: n * (lines ? 2 : 1) };
}

/** Place of the object in words, according to its site symmetry. */
export function placeText(symbol: string) {
  const { n, lines } = posParts(symbol);
  if (n === 1) return lines ? t('auf einer Spiegellinie', 'on a mirror line') : t('in allgemeiner Lage, also auf keinem Symmetrieelement', 'at a general position, i.e. on no symmetry element');
  if (!lines) return t(`auf einem ${n}-zähligen Drehpunkt`, `on a ${n}-fold rotation point`);
  return t(`auf einem ${n}-zähligen Drehpunkt, durch den ${NUMBER[lines]} Spiegellinien gehen`, `on a ${n}-fold rotation point through which ${NUMBER[lines]} mirror lines pass`);
}

/** Number words as in the notes (“four mirror lines”). */
const NUMBER = t(['keine', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs'], ['no', 'one', 'two', 'three', 'four', 'five', 'six']);

const POINTS: Map<string, { p: Vec2, value_: number } | null> = new Map();
/**
 * Point on the Wyckoff position b whose images all lie inside the cell (not on edges or corners, decision of Thomas,
 * 7.11.2026, #108), or null if the position has no such point (e.g. 0,0). Among the possible ones the best visible one
 * (visibility), with its value.
 * @param id plane group @param b letter
 */
export function pointInside(id: string, b: string) {
  const key = `${id}:${b}`;
  const there = POINTS.get(key);
  if (there !== undefined) return there;
  const g = group(id);
  let best: { p: Vec2, value_: number } | null = null;
  const seen = new Set();
  for (const q of VALUES) {
    const p = (corePointOnPosition(id, b, (q as Vec2)).map(mod1) as Vec2);
    const k = p.map((c) => c.toFixed(6)).join();
    if (seen.has(k)) continue;
    seen.add(k);
    if (pos(g, p).letter !== b || !orbit(g, p).every((r) => r.every((c) => c > 1e-6))) continue;
    const v = visibility(g, p);
    if (v >= 0 && (!best || v > best.value_ + 1e-9)) best = { p, value_: v };
  }
  POINTS.set(key, best);
  return best;
}

/**
 * Can the position have a point with all images inside? Exactly not if one coordinate is fixed at 0 (e.g. “0,y”,
 * “x,0”, “1/2,0”): modulo lattice the point then stays on the boundary. From the data, without calculation.
 */
export const possibleInside = (w: { coord: string[] }) => !w.coord.some((k) => k.split(',').some((c) => c.trim() === '0'));

/** Address and key data for a parameter (group:letter). */
export function foldnessData(param: string) {
  const [id, b] = param.split(':');
  const g = group(id);
  const { p, value_ } = (pointInside(id, b) as { p: Vec2, value_: number });
  const l = pos(g, p);
  return {
    id, b, p, value_, symbol: l.symbol, multiplicity: l.multiplicity, order: g.order,
    centred: g.centr.length > 1, spots: orbit(g, p).length,
    hash: `#m=group&g=${id}&x=${coordText(p[0])}&y=${coordText(p[1])}${value_ < TIGHT ? '&os=0.5' : ''}`,
  };
}

/** Question on group and site symmetry. */
// at a special position the picture starts from the general one, so the question moves the object there
const question = (id: string, symbol: string) => (posParts(symbol).order === 1
  ? t(`In ${symbolHTML(id)} liegt das Objekt ${placeText(symbol)}. An wie vielen Stellen je Elementarzelle liegen seine Bilder?`, `In ${symbolHTML(id)} the object lies ${placeText(symbol)}. At how many sites per unit cell do its images lie?`)
  : t(`Das Objekt in ${symbolHTML(id)} wird umgesetzt und liegt dann ${placeText(symbol)}. An wie vielen Stellen je Elementarzelle liegen dann seine Bilder?`, `The object in ${symbolHTML(id)} is moved and then lies ${placeText(symbol)}. At how many sites per unit cell do its images then lie?`));

/**
 * Parameters: every Wyckoff position of every plane group except p1 whose images can lie inside the cell; positions
 * with the same wording of the question only once. From the data (fast, the list needs them when drawing).
 */
export const FOLDNESS_PARAMS = once_((): string[] => {
  const seen = new Set();
  return PLANE_GROUPS.filter((e) => e.symbol !== 'p1').flatMap((e) => group(e.symbol).wyckoff.filter(possibleInside)
    .filter((w) => { const f = question(e.symbol, w.sym); if (seen.has(f)) return false; seen.add(f); return true; })
    .map((w) => `${e.symbol}:${w.b}`));
});

/**
 * Two distractors from typical errors, without the right number, each at most once; only divisors of the number of
 * operations per cell (other numbers are impossible).
 */
function distractors(correct: number, n: number, cand: number[]) {
  const out: number[] = [];
  for (const x of cand) if (x !== correct && Number.isInteger(x) && x >= 1 && n % x === 0 && !out.includes(x) && out.length < 2) out.push(x);
  return out;
}

const an = (x: number) => (x === 1 ? t('an einer', 'at one') : t(`an ${x}`, `at ${x}`));

export const FOLDNESS: Generated = {
  id: 'multiplicity', mode: 'group', chapter: 6, title: t('An wie vielen Stellen?', 'At how many sites?'),
  params: FOLDNESS_PARAMS,
  make(param) {
    const d = foldnessData(param);
    const k = posParts(d.symbol).order;
    // typical errors: position forgotten (all operations), order of the site symmetry, twice or half as many
    const wrong = distractors(d.multiplicity, d.order, [d.order, k, d.multiplicity * 2, d.multiplicity / 2, 1]);
    const nums = [d.multiplicity, ...wrong].sort((a, b) => b - a);
    const per = d.centred ? t(' je Elementarzelle (mit der Zentrierung)', ' per unit cell (including the centring)') : t(' je Elementarzelle', ' per unit cell');
    const s: Step = {
      question: question(d.id, d.symbol),
      guess: nums.map(an), correct: nums.indexOf(d.multiplicity),
      // special position: from the object in general position, with as many images as there are operations
      ...(k > 1 && {
        start: `#m=group&g=${d.id}&x=1/10&y=3/10`,
        compare: [t('allgemeine Lage', 'General position'), t('spezielle Lage', 'Special position')] as [string, string],
      }),
      action: { text: t('Objekt dorthin setzen', 'Put the object there'), hash: d.hash },
      observation: t(`${an(d.multiplicity).replace(/^an/, 'An')} Stelle${d.multiplicity === 1 ? '' : 'n'}.`, `${an(d.multiplicity).replace(/^at/, 'At')} site${d.multiplicity === 1 ? '' : 's'}.`),
      explanation: k === 1
        ? t(`Keine Operation ausser der Identität hält das Objekt fest; die ${d.order} Operationen${per} bringen es an ${d.order} verschiedene Stellen.`, `No operation other than the identity leaves the object in place; the ${d.order} operations${per} take it to ${d.order} different sites.`)
        : t(`Die Lagesymmetrie ${posHTML(d.symbol)} hat ${k} Operationen; sie halten das Objekt fest. Zähligkeit mal Ordnung der Lagesymmetrie ergibt die ${d.order} Operationen${per}: ${d.multiplicity} · ${k} = ${d.order}.`, `The site symmetry ${posHTML(d.symbol)} has ${k} operations; they leave the object in place. Multiplicity times order of the site symmetry gives the ${d.order} operations${per}: ${d.multiplicity} · ${k} = ${d.order}.`),
      notes: 'wyckoff',
    };
    return [s];
  },
};

/** All generated experiments. */
export const GENERATED = [FOLDNESS];
