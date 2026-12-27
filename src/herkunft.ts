// Herkunft der Symmetrieelemente: Welche Elemente folgen aus den Erzeugenden, und aus welchen
// zwei Operationen entsteht jedes? Grundlage für „Aufbau aus Erzeugenden“ und „Herkunft der Elemente“.
//
// Gesucht wird in Schritten (Breitensuche): Schritt 0 ist die Identität; in jedem Schritt wird
// jede bisher gefundene Operation B mit einer Erzeugenden A verknüpft, C = A ∘ B (zuerst B, dann
// A). Erzeugende sind die „Generators selected“ der ITA (ohne Identität) und die
// Gittertranslationen; eine Translation um einen beliebigen Gittervektor (bei c-Gruppen mit
// Zentrierung) zählt als ein Schritt. In jedem Schritt kommen die Translationen vor den übrigen
// Erzeugenden. So lautet eine Zerlegung, wo möglich, „Translation ∘ Element“, wie in den Regeln
// der Lehrbücher (Spiegelung + Translation = Gleitspiegelung, Drehung + Translation = Drehung
// um einen verschobenen Punkt).
//
// Für den schrittweisen Aufbau zählen Elemente, die durch eine Gittertranslation ineinander
// übergehen, als eine Klasse; ihr Schritt ist der kleinste in der Klasse.

import {
  art, compose, translation, generators, fraction, mod1, clipLinie,
} from './symmetrie.ts';
import { coreLine } from './kern.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Op, Group, RotationPoint, Line } from './symmetrie.ts';
/** Drehpunkt als Element einer Operation. */
export type RotationElement = { typ: 'dreh', n: number, punkt: Vec2, sense: '+' | '-' | '' };
/**
 * Spiegel- oder Gleitspiegellinie als Element einer Operation: punkt kanonisch, gleit reduziert,
 * gleitRoh die Gleitkomponente der Operation.
 */
export type LineElement = { typ: 'spiegel' | 'gleit', punkt: Vec2, richtung: Vec2, normale: Vec2, gleit: Vec2, gleitRoh: Vec2 };
/** Element einer Operation (elementVonOp()). */
export type Element = RotationElement | LineElement;
/** Element aus elementVonOp() oder gezeichnet (elemente(), elementeImBereich()). */
export type ElementShape = Element | RotationPoint | Line;
/** Knoten der Suche: Operation, Schritt, Erzeugende a und Schlüssel des Vorgängers b. */
export type Node = { op: Op, depth: number, a: Op | null, b: string | null };
/** Erste Herkunft eines Elements. */
export type Derivation = { op: Op, depth: number, key_: string, element: Element, rest: number };
export type DerivationData = { node: Map<string, Node>, elemente: Map<string, Derivation>, classes: Map<string, number>, maxDepth: number };

/** Bereich der Translationsanteile, in dem gesucht wird (deckt 2 × 2 Zellen mit Rand ab). */
const BOUND = [-4, 5];
const EPS = 1e-9;
const nearby = (a: number, b: number) => Math.abs(a - b) < 1e-7;
const b0 = (v: number) => fraction(Math.abs(v) < EPS ? 0 : v);

/**
 * Schlüssel einer Operation (exakt, ohne Reduktion modulo Gitter). Translationsanteile der
 * Ebenengruppen sind Vielfache von 1/2 (Erzeugende, Zentrierung), also ganzzahlig in 1/12.
 */
const opKey_ = (op: Op) => `${op.R[0][0]},${op.R[0][1]},${op.R[1][0]},${op.R[1][1]},${Math.round(op.t[0] * 12)},${Math.round(op.t[1] * 12)}`;

/** Kanonischer Punkt einer Linie: Schnitt mit y = 0, bei Linien ∥ a (d = [1, 0]) der mit x = 0. */
function canonical(point: Vec2, d: Vec2): Vec2 {
  if (d[1] !== 0) { const s = -point[1] / d[1]; return [point[0] + s * d[0] + 0, 0]; }
  return [0, point[1] + 0];
}

const isTranslation = (op: Op) => op.R[0][0] === 1 && op.R[1][1] === 1 && op.R[0][1] === 0 && op.R[1][0] === 0;

/**
 * Element einer Operation (null für Identität und Translation):
 *   { typ: 'dreh', n, punkt, sinn } oder
 *   { typ: 'spiegel'|'gleit', punkt (kanonisch), richtung, normale, gleit (reduziert), gleitRoh }
 */
export function elementOfOp(g: Group, op: Op): Element | null {
  const a = art(op);
  if (a.art === 'dreh') return { typ: 'dreh', n: a.n, punkt: a.punkt, sense: a.sense };
  if (a.art !== 'spiegel' && a.art !== 'gleit') return null;
  const l = coreLine(g.data.symbol, a.punkt, a.richtung, a.normale);
  return {
    typ: l.art, punkt: canonical(a.punkt, a.richtung), richtung: a.richtung, normale: a.normale,
    gleit: [l.gleit[0], l.gleit[1]], gleitRoh: a.gleit,
  };
}

/**
 * Drehpunkt (aus elementVonOp() mit typ, gezeichnet mit n und ohne richtung)?
 */
const isRotation = (el: ElementShape): el is RotationElement | RotationPoint => {
  const e = (el as { typ?: string, n?: number, richtung?: Vec2 });
  return e.typ === 'dreh' || (e.n !== undefined && !e.richtung);
};
const lineKind = (el: ElementShape) => {
  const e = (el as { typ?: string, art?: string });
  return (e.typ ?? e.art) === 'spiegel' ? 'm' : 'g';
};

/** Schlüssel eines Elements, auch für die Link-Adresse: „4;1/2,1/2“ oder „m;1/4,0;0,1“. */
export function elementKey(el: ElementShape) {
  if (isRotation(el)) return `${el.n};${b0(el.punkt[0])},${b0(el.punkt[1])}`;
  const p = canonical(el.punkt, el.richtung);
  return `${lineKind(el)};${b0(p[0])},${b0(p[1])};${el.richtung[0]},${el.richtung[1]}`;
}

/**
 * Schlüssel der Klasse eines Elements modulo Gittertranslationen (mit Zentrierung):
 * Drehpunkte modulo Gitter, Linien über ihren Abstand e·p modulo der Periode der Schar.
 */
export function classKeys(g: Group, el: ElementShape) {
  if (isRotation(el)) {
    const cand = g.centr.map((z) => [mod1(el.punkt[0] + z[0]), mod1(el.punkt[1] + z[1])]);
    cand.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    return `${el.n};${b0(cand[0][0])},${b0(cand[0][1])}`;
  }
  const d = el.richtung; const e = [-d[1], d[0]];
  // Verschiebungen von e·p durch Gittervektoren: ganze Zahlen, mit Zentrierung evtl. Halbe
  let per = 1;
  for (const z of g.centr) { const s = mod1(e[0] * z[0] + e[1] * z[1]); if (s > EPS) per = Math.min(per, s); }
  const c = e[0] * el.punkt[0] + e[1] * el.punkt[1];
  const r = c / per - Math.floor(c / per + EPS);
  return `${lineKind(el)};${d[0]},${d[1]};${b0(Math.abs(r) < 1e-7 ? 0 : r * per)}`;
}

const cache: Map<number, DerivationData> = new Map();

/**
 * Herkunft aller Operationen und Elemente der Gruppe g.
 * Ergebnis: {
 *   knoten:   Map Operationsschlüssel → { op, tiefe, a, b (Schlüssel) },
 *   elemente: Map Elementschlüssel → { op, tiefe, schluessel, element },
 *   klassen:  Map Klassenschlüssel → kleinste Tiefe,
 *   maxTiefe: grösste Tiefe einer Klasse
 * }
 */
export function derivation(g: Group): DerivationData {
  const there = cache.get(g.data.nr);
  if (there) return there;
  const pointGen = generators(g).filter((op) => !isTranslation(op));
  // Gittertranslationen als eine Erzeugende je Vektor, kurze zuerst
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
        const B = (node.get(k) as Node).op; // front enthält nur Schlüssel aus knoten
        // Translation nach einer Translation bringt nichts Neues (eine Translation genügt)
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

  // Elemente: je Element die Operation mit der kleinsten Tiefe; bei gleicher Tiefe die ohne
  // zusätzliche Translation entlang der Linie (kleinste Gleitkomponente)
  const elements: Map<string, Derivation> = new Map();
  const classes: Map<string, number> = new Map();
  for (const [k, kn] of node) {
    const el = elementOfOp(g, kn.op);
    if (!el) continue;
    const s = elementKey(el);
    const rest = 'gleitRoh' in el && el.gleitRoh ? Math.hypot(el.gleitRoh[0] - el.gleit[0], el.gleitRoh[1] - el.gleit[1]) : 0;
    const alt = elements.get(s);
    if (!alt || kn.depth < alt.depth || (kn.depth === alt.depth && rest < alt.rest - EPS)) {
      elements.set(s, { op: kn.op, depth: kn.depth, key_: k, element: el, rest });
    }
    const ks = classKeys(g, el);
    classes.set(ks, Math.min(classes.get(ks) ?? Infinity, kn.depth));
  }
  const h = { node, elemente: elements, classes, maxDepth: Math.max(0, ...classes.values()) };
  cache.set(g.data.nr, h);
  return h;
}

/**
 * Herleitung einer Operation aus den Erzeugenden: Liste der Schritte { c, a, b }, beginnend mit
 * der gesuchten Operation c = a ∘ b, dann b = a' ∘ b' usw. bis zu einer Erzeugenden (b = 1).
 */
export function reasoning(g: Group, opKey: string): { c: Op, a: Op, b: Op, aTranslation: boolean }[] {
  const { node } = derivation(g);
  const out: { c: Op, a: Op, b: Op, aTranslation: boolean }[] = [];
  let k: string | null = opKey;
  while (k) {
    const kn = node.get(k);
    if (!kn || kn.depth === 0) break;
    // ab Tiefe 1 hat jeder Knoten eine Erzeugende a und einen Vorgänger b
    const a = (kn.a as Op);
    const b = (node.get((kn.b as string)) as Node);
    out.push({ c: kn.op, a, b: b.op, aTranslation: isTranslation(a) });
    k = b.depth === 0 ? null : kn.b;
  }
  return out;
}

/** Herkunft eines gezeichneten Elements (aus elemente() bzw. elementeImBereich()). */
export function derivationOf(g: Group, el: ElementShape) {
  return derivation(g).elemente.get(elementKey(el));
}

/** Schritt eines gezeichneten Elements im Aufbau (Klasse modulo Gitter). */
export function stepOf(g: Group, el: ElementShape) {
  return derivation(g).classes.get(classKeys(g, el));
}

/**
 * Vorbild eines Elements, das nur eine Gitterkopie ist: unter den Elementen derselben Klasse
 * (modulo Gittertranslationen, mit Zentrierung), die die Elementarzelle [0, 1]² berühren, das
 * dem Ursprung nächste. Drehpunkte: Lage in [0, 1)², zuerst kleines x; Linien: kleinster
 * Abstand vom Ursprung. Dazu der Gittervektor t, um den das Element gegenüber dem
 * Vorbild verschoben ist. null, wenn das Element selbst das Vorbild ist.
 * Rückgabe { schluessel, element, op: Operation des Vorbilds, t }.
 */
export function model_(g: Group, el: ElementShape): { key_: string, element: Element, op: Op, t: Vec2 } | null {
  const h = derivation(g);
  const own = elementKey(el);
  const cls = classKeys(g, el);
  let best: { k: string, e: Derivation, rank: number[] } | null = null;
  for (const [k, e] of h.elemente) {
    const v = e.element;
    if (classKeys(g, v) !== cls) continue;
    let rank: number[];
    if (isRotation(v)) {
      if (v.punkt.some((x) => x < -EPS || x > 1 - EPS)) continue;
      rank = [v.punkt[0], v.punkt[1]];
    } else {
      // nur Linien, die die Zelle wenigstens berühren (z. B. x, −x in der Ecke); davon die mit
      // dem kleinsten Abstand vom Ursprung, dann die mit grösserem x des kanonischen Punkts
      if (!clipLinie(v.punkt, v.richtung, [0, 0, 1, 1])) continue;
      const d = v.richtung; const n = [-d[1], d[0]];
      const c = (n[0] * v.punkt[0] + n[1] * v.punkt[1]) / Math.hypot(...n);
      rank = [Math.abs(c), -v.punkt[0], -v.punkt[1]];
    }
    const b = best;
    const i = b ? rank.findIndex((x, j) => Math.abs(x - b.rank[j]) > 1e-9) : -1;
    if (!b || (i >= 0 && rank[i] < b.rank[i])) best = { k, e, rank };
  }
  if (!best || best.k === own) return null;
  const v = best.e.element;
  let t: Vec2;
  if (isRotation(el)) t = [el.punkt[0] - v.punkt[0], el.punkt[1] - v.punkt[1]];
  else {
    // kürzester Gittervektor (mit Zentrierung), der die Linie des Vorbilds auf die des Elements
    // schiebt; bei gleicher Länge zuerst entlang a, dann b
    const d = el.richtung; const n = [-d[1], d[0]];
    const delta = n[0] * (el.punkt[0] - v.punkt[0]) + n[1] * (el.punkt[1] - v.punkt[1]);
    let short: { w: Vec2, r: number[] } | null = null;
    for (const z of g.centr) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const w: Vec2 = [i + z[0], j + z[1]];
      if (!nearby(n[0] * w[0] + n[1] * w[1], delta)) continue;
      // Rang: Länge, Zahl der Komponenten, negative Komponenten, entlang b statt a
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
