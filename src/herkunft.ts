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
  art, verknuepfen, translation, erzeugende, bruch, mod1, clipLinie,
} from './symmetrie.ts';
import { kernLinie } from './kern.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Op, Gruppe, Drehpunkt, Linie } from './symmetrie.ts';
/** Drehpunkt als Element einer Operation. */
export type DrehElement = { typ: 'dreh', n: number, punkt: Vec2, sinn: '+' | '-' | '' };
/**
 * Spiegel- oder Gleitspiegellinie als Element einer Operation: punkt kanonisch, gleit reduziert,
 * gleitRoh die Gleitkomponente der Operation.
 */
export type LinienElement = { typ: 'spiegel' | 'gleit', punkt: Vec2, richtung: Vec2, normale: Vec2, gleit: Vec2, gleitRoh: Vec2 };
/** Element einer Operation (elementVonOp()). */
export type Element = DrehElement | LinienElement;
/** Element aus elementVonOp() oder gezeichnet (elemente(), elementeImBereich()). */
export type Elementform = Element | Drehpunkt | Linie;
/** Knoten der Suche: Operation, Schritt, Erzeugende a und Schlüssel des Vorgängers b. */
export type Knoten = { op: Op, tiefe: number, a: Op | null, b: string | null };
/** Erste Herkunft eines Elements. */
export type Herkunft = { op: Op, tiefe: number, schluessel: string, element: Element, rest: number };
export type Herkunftsdaten = { knoten: Map<string, Knoten>, elemente: Map<string, Herkunft>, klassen: Map<string, number>, maxTiefe: number };

/** Bereich der Translationsanteile, in dem gesucht wird (deckt 2 × 2 Zellen mit Rand ab). */
const SCHRANKE = [-4, 5];
const EPS = 1e-9;
const nahe = (a: number, b: number) => Math.abs(a - b) < 1e-7;
const b0 = (v: number) => bruch(Math.abs(v) < EPS ? 0 : v);

/**
 * Schlüssel einer Operation (exakt, ohne Reduktion modulo Gitter). Translationsanteile der
 * Ebenengruppen sind Vielfache von 1/2 (Erzeugende, Zentrierung), also ganzzahlig in 1/12.
 */
const opSchluessel = (op: Op) => `${op.R[0][0]},${op.R[0][1]},${op.R[1][0]},${op.R[1][1]},${Math.round(op.t[0] * 12)},${Math.round(op.t[1] * 12)}`;

/** Kanonischer Punkt einer Linie: Schnitt mit y = 0, bei Linien ∥ a (d = [1, 0]) der mit x = 0. */
function kanonisch(punkt: Vec2, d: Vec2): Vec2 {
  if (d[1] !== 0) { const s = -punkt[1] / d[1]; return [punkt[0] + s * d[0] + 0, 0]; }
  return [0, punkt[1] + 0];
}

const istTranslation = (op: Op) => op.R[0][0] === 1 && op.R[1][1] === 1 && op.R[0][1] === 0 && op.R[1][0] === 0;

/**
 * Element einer Operation (null für Identität und Translation):
 *   { typ: 'dreh', n, punkt, sinn } oder
 *   { typ: 'spiegel'|'gleit', punkt (kanonisch), richtung, normale, gleit (reduziert), gleitRoh }
 */
export function elementVonOp(g: Gruppe, op: Op): Element | null {
  const a = art(op);
  if (a.art === 'dreh') return { typ: 'dreh', n: a.n, punkt: a.punkt, sinn: a.sinn };
  if (a.art !== 'spiegel' && a.art !== 'gleit') return null;
  const l = kernLinie(g.daten.symbol, a.punkt, a.richtung, a.normale);
  return {
    typ: l.art, punkt: kanonisch(a.punkt, a.richtung), richtung: a.richtung, normale: a.normale,
    gleit: [l.gleit[0], l.gleit[1]], gleitRoh: a.gleit,
  };
}

/**
 * Drehpunkt (aus elementVonOp() mit typ, gezeichnet mit n und ohne richtung)?
 */
const istDreh = (el: Elementform): el is DrehElement | Drehpunkt => {
  const e = (el as { typ?: string, n?: number, richtung?: Vec2 });
  return e.typ === 'dreh' || (e.n !== undefined && !e.richtung);
};
const linienArt = (el: Elementform) => {
  const e = (el as { typ?: string, art?: string });
  return (e.typ ?? e.art) === 'spiegel' ? 'm' : 'g';
};

/** Schlüssel eines Elements, auch für die Link-Adresse: „4;1/2,1/2“ oder „m;1/4,0;0,1“. */
export function elementSchluessel(el: Elementform) {
  if (istDreh(el)) return `${el.n};${b0(el.punkt[0])},${b0(el.punkt[1])}`;
  const p = kanonisch(el.punkt, el.richtung);
  return `${linienArt(el)};${b0(p[0])},${b0(p[1])};${el.richtung[0]},${el.richtung[1]}`;
}

/**
 * Schlüssel der Klasse eines Elements modulo Gittertranslationen (mit Zentrierung):
 * Drehpunkte modulo Gitter, Linien über ihren Abstand e·p modulo der Periode der Schar.
 */
export function klassenSchluessel(g: Gruppe, el: Elementform) {
  if (istDreh(el)) {
    const kand = g.zentr.map((z) => [mod1(el.punkt[0] + z[0]), mod1(el.punkt[1] + z[1])]);
    kand.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    return `${el.n};${b0(kand[0][0])},${b0(kand[0][1])}`;
  }
  const d = el.richtung; const e = [-d[1], d[0]];
  // Verschiebungen von e·p durch Gittervektoren: ganze Zahlen, mit Zentrierung evtl. Halbe
  let per = 1;
  for (const z of g.zentr) { const s = mod1(e[0] * z[0] + e[1] * z[1]); if (s > EPS) per = Math.min(per, s); }
  const c = e[0] * el.punkt[0] + e[1] * el.punkt[1];
  const r = c / per - Math.floor(c / per + EPS);
  return `${linienArt(el)};${d[0]},${d[1]};${b0(Math.abs(r) < 1e-7 ? 0 : r * per)}`;
}

const cache: Map<number, Herkunftsdaten> = new Map();

/**
 * Herkunft aller Operationen und Elemente der Gruppe g.
 * Ergebnis: {
 *   knoten:   Map Operationsschlüssel → { op, tiefe, a, b (Schlüssel) },
 *   elemente: Map Elementschlüssel → { op, tiefe, schluessel, element },
 *   klassen:  Map Klassenschlüssel → kleinste Tiefe,
 *   maxTiefe: grösste Tiefe einer Klasse
 * }
 */
export function herkunft(g: Gruppe): Herkunftsdaten {
  const da = cache.get(g.daten.nr);
  if (da) return da;
  const punktErz = erzeugende(g).filter((op) => !istTranslation(op));
  // Gittertranslationen als eine Erzeugende je Vektor, kurze zuerst
  const transErz: Op[] = [];
  const r = SCHRANKE[1] - SCHRANKE[0];
  for (const z of g.zentr) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
    if (!i && !j && !z[0] && !z[1]) continue;
    transErz.push(translation([i + z[0], j + z[1]]));
  }
  transErz.sort((u, v) => Math.hypot(...u.t) - Math.hypot(...v.t) || u.t[0] - v.t[0] || u.t[1] - v.t[1]);
  const imBereich = (op: Op) => op.t.every((v) => v >= SCHRANKE[0] - EPS && v <= SCHRANKE[1] + EPS);

  const id = translation([0, 0]);
  const knoten: Map<string, Knoten> = new Map([[opSchluessel(id), { op: id, tiefe: 0, a: null, b: null }]]);
  let front = [opSchluessel(id)];
  for (let tiefe = 1; front.length; tiefe++) {
    const neu: string[] = [];
    for (const erz of [transErz, punktErz]) {
      for (const k of front) {
        const B = (knoten.get(k) as Knoten).op; // front enthält nur Schlüssel aus knoten
        // Translation nach einer Translation bringt nichts Neues (eine Translation genügt)
        if (erz === transErz && istTranslation(B) && tiefe > 1) continue;
        for (const A of erz) {
          const C = verknuepfen(A, B);
          if (!imBereich(C)) continue;
          const kc = opSchluessel(C);
          if (knoten.has(kc)) continue;
          knoten.set(kc, { op: C, tiefe, a: A, b: k });
          neu.push(kc);
        }
      }
    }
    front = neu;
  }

  // Elemente: je Element die Operation mit der kleinsten Tiefe; bei gleicher Tiefe die ohne
  // zusätzliche Translation entlang der Linie (kleinste Gleitkomponente)
  const elemente: Map<string, Herkunft> = new Map();
  const klassen: Map<string, number> = new Map();
  for (const [k, kn] of knoten) {
    const el = elementVonOp(g, kn.op);
    if (!el) continue;
    const s = elementSchluessel(el);
    const rest = 'gleitRoh' in el && el.gleitRoh ? Math.hypot(el.gleitRoh[0] - el.gleit[0], el.gleitRoh[1] - el.gleit[1]) : 0;
    const alt = elemente.get(s);
    if (!alt || kn.tiefe < alt.tiefe || (kn.tiefe === alt.tiefe && rest < alt.rest - EPS)) {
      elemente.set(s, { op: kn.op, tiefe: kn.tiefe, schluessel: k, element: el, rest });
    }
    const ks = klassenSchluessel(g, el);
    klassen.set(ks, Math.min(klassen.get(ks) ?? Infinity, kn.tiefe));
  }
  const h = { knoten, elemente, klassen, maxTiefe: Math.max(0, ...klassen.values()) };
  cache.set(g.daten.nr, h);
  return h;
}

/**
 * Herleitung einer Operation aus den Erzeugenden: Liste der Schritte { c, a, b }, beginnend mit
 * der gesuchten Operation c = a ∘ b, dann b = a' ∘ b' usw. bis zu einer Erzeugenden (b = 1).
 */
export function herleitung(g: Gruppe, opKey: string): { c: Op, a: Op, b: Op, aTranslation: boolean }[] {
  const { knoten } = herkunft(g);
  const out: { c: Op, a: Op, b: Op, aTranslation: boolean }[] = [];
  let k: string | null = opKey;
  while (k) {
    const kn = knoten.get(k);
    if (!kn || kn.tiefe === 0) break;
    // ab Tiefe 1 hat jeder Knoten eine Erzeugende a und einen Vorgänger b
    const a = (kn.a as Op);
    const b = (knoten.get((kn.b as string)) as Knoten);
    out.push({ c: kn.op, a, b: b.op, aTranslation: istTranslation(a) });
    k = b.tiefe === 0 ? null : kn.b;
  }
  return out;
}

/** Herkunft eines gezeichneten Elements (aus elemente() bzw. elementeImBereich()). */
export function herkunftVon(g: Gruppe, el: Elementform) {
  return herkunft(g).elemente.get(elementSchluessel(el));
}

/** Schritt eines gezeichneten Elements im Aufbau (Klasse modulo Gitter). */
export function schrittVon(g: Gruppe, el: Elementform) {
  return herkunft(g).klassen.get(klassenSchluessel(g, el));
}

/**
 * Vorbild eines Elements, das nur eine Gitterkopie ist: unter den Elementen derselben Klasse
 * (modulo Gittertranslationen, mit Zentrierung), die die Elementarzelle [0, 1]² berühren, das
 * dem Ursprung nächste. Drehpunkte: Lage in [0, 1)², zuerst kleines x; Linien: kleinster
 * Abstand vom Ursprung. Dazu der Gittervektor t, um den das Element gegenüber dem
 * Vorbild verschoben ist. null, wenn das Element selbst das Vorbild ist.
 * Rückgabe { schluessel, element, op: Operation des Vorbilds, t }.
 */
export function vorbild(g: Gruppe, el: Elementform): { schluessel: string, element: Element, op: Op, t: Vec2 } | null {
  const h = herkunft(g);
  const eigen = elementSchluessel(el);
  const klasse = klassenSchluessel(g, el);
  let best: { k: string, e: Herkunft, rang: number[] } | null = null;
  for (const [k, e] of h.elemente) {
    const v = e.element;
    if (klassenSchluessel(g, v) !== klasse) continue;
    let rang: number[];
    if (istDreh(v)) {
      if (v.punkt.some((x) => x < -EPS || x > 1 - EPS)) continue;
      rang = [v.punkt[0], v.punkt[1]];
    } else {
      // nur Linien, die die Zelle wenigstens berühren (z. B. x, −x in der Ecke); davon die mit
      // dem kleinsten Abstand vom Ursprung, dann die mit grösserem x des kanonischen Punkts
      if (!clipLinie(v.punkt, v.richtung, [0, 0, 1, 1])) continue;
      const d = v.richtung; const n = [-d[1], d[0]];
      const c = (n[0] * v.punkt[0] + n[1] * v.punkt[1]) / Math.hypot(...n);
      rang = [Math.abs(c), -v.punkt[0], -v.punkt[1]];
    }
    const b = best;
    const i = b ? rang.findIndex((x, j) => Math.abs(x - b.rang[j]) > 1e-9) : -1;
    if (!b || (i >= 0 && rang[i] < b.rang[i])) best = { k, e, rang };
  }
  if (!best || best.k === eigen) return null;
  const v = best.e.element;
  let t: Vec2;
  if (istDreh(el)) t = [el.punkt[0] - v.punkt[0], el.punkt[1] - v.punkt[1]];
  else {
    // kürzester Gittervektor (mit Zentrierung), der die Linie des Vorbilds auf die des Elements
    // schiebt; bei gleicher Länge zuerst entlang a, dann b
    const d = el.richtung; const n = [-d[1], d[0]];
    const delta = n[0] * (el.punkt[0] - v.punkt[0]) + n[1] * (el.punkt[1] - v.punkt[1]);
    let kurz: { w: Vec2, r: number[] } | null = null;
    for (const z of g.zentr) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const w: Vec2 = [i + z[0], j + z[1]];
      if (!nahe(n[0] * w[0] + n[1] * w[1], delta)) continue;
      // Rang: Länge, Zahl der Komponenten, negative Komponenten, entlang b statt a
      const r = [w[0] * w[0] + w[1] * w[1], Number(w[0] !== 0) + Number(w[1] !== 0), Number(w[0] < 0) + Number(w[1] < 0), w[1] !== 0 ? 1 : 0];
      const kz = kurz;
      const m = kz ? r.findIndex((x, k) => Math.abs(x - kz.r[k]) > EPS) : -1;
      if (!kz || (m >= 0 && r[m] < kz.r[m])) kurz = { w, r };
    }
    if (!kurz) return null;
    t = kurz.w;
  }
  return { schluessel: best.k, element: v, op: best.e.op, t };
}
