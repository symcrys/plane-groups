// Zeichnungen der Ebenengruppen als SVG: Symmetriegerüst (Tafel A) und Muster (Tafel B).
// Ohne DOM, damit sich alles in Node testen lässt; die Farben kommen als Objekt herein.
//
// Achsen wie in ITA Vol. A (2006), Abschn. 2.2.6.1 und Part 6: b nach rechts, a im Winkel γ
// dazu nach unten (bei γ = 90° senkrecht nach unten), Ursprung oben links. Bildschirm-
// koordinaten: x nach rechts, y nach unten. Symbole der Symmetrieelemente wie in ITA:
// Drehpunkte als Linse (2), Dreieck (3), Raute (4), Sechseck (6); Spiegellinien durchgezogen,
// Gleitspiegellinien gestrichelt.

import { t } from 'crystallography-shared/js/language.ts';
import { group as groupOf, elements, applyTo, mod1, clipLine, compose, invers, translation } from './symmetry.ts';
import { SYMMETRY_DIRECTIONS } from './plane-groups.ts';
import { derivation, reasoning, classKeys, stepOf, elementOfOp, model_ } from './derivation.ts';
import { range } from './asymmetric-unit.ts';

import type { Vec2, Mat2, Degrees, Cartesian } from 'crystallography-shared/js/types.ts';
import type { Group, Op, RotationPoint, Line } from './symmetry.ts';
import type { System } from './plane-groups.ts';
import type { Element as OpElement } from './derivation.ts';
import type { AppState } from './state.ts';
/** Gitter: b/a und Winkel γ zwischen a und b. */
export type LatticeParams = { ba: number, gamma: Degrees };
/** Winkel in Grad (Kennzeichnung für die Typprüfung, gibt w unverändert zurück). */
export const degrees = (w: number) => (w as Degrees);
/** Gitter mit γ in Grad. */
export const lattice = (ba: number, gamma: number): LatticeParams => ({ ba, gamma: degrees(gamma) });
/**
 * Farben aus base.css (Werte der Variablen; dir: die drei Blickrichtungen).
 * fc: die Formfarben --fc0 … --fc5 (nur wo gebraucht, z. B. im Skript).
 */
export type Colors = { paper: string, ink: string, muted: string, line: string, accent: string, accent2: string, upper: string, crystal: string, dir: string[], fc3: string, fc4: string, fc?: string[] };
/** Rechteck x0, y0, x1, y1. */
export type Box = [number, number, number, number];
/** Drehpunkt in Tafel A, im Aufbau mit den sichtbaren Zähligkeiten und neu (gerade hinzugekommen). */
export type VisibleRotationPoint = RotationPoint & { orders?: number[], fresh?: boolean };
/** Linie in Tafel A, im Aufbau mit neu (gerade hinzugekommen). */
export type VisibleLine = Line & { fresh?: boolean };
/** Gezeigte Symmetrieelemente. */
export type ElementSelection = { rotationPoints: VisibleRotationPoint[], lines: VisibleLine[] };
/** Bild des Objekts: Stelle, Matrix, eigentlich (Drehung/Translation), Index der Operation in g.alle. */
export type Figure = { point: Vec2, R: Mat2, actually: boolean, index: number };
/** Weg des Fähnchens unter einer Operation (weg()). */
export type Path = { parts: Vec2[][], between: { p: Vec2, op: Op } | null };
/** Operation der ITA-Liste: nr (Nummer in der Liste), zentr (Zentrierungsvektor oder null). */
export type ItaOperation = { op: Op, no: number, centr: Vec2 | null };
/** Bild im Schritt für Schritt (schrittDaten()). */
export type StepImage = ItaOperation & { point: Vec2, index: number, equal: number | null, lattice: boolean };
/**
 * Erklärung eines Elements als C = A ∘ B (erklaerungsDaten()).
 */
export type ExplanationAB = { art?: undefined, key_: string, element: OpElement, depth: number, C: Op, A: Op, B: Op, chain: { c: Op, a: Op, b: Op, aTranslation: boolean }[], start: Vec2, paths: Record<string, Path>, generators: boolean };
/**
 * Erklärung einer Gitterkopie C = t ∘ V ∘ t⁻¹ (kopieDaten()).
 */
export type ExplanationCopy = { art: 'copy', key_: string, element: OpElement, depth: number, C: Op, V: Op, t: Vec2, T: Op, model_: { key_: string, element: OpElement }, chain: never[], start: Vec2, paths: Record<string, Path>, generators: false };
export type Explanation = ExplanationAB | ExplanationCopy;
/** Gittervektoren in Bildschirmrichtungen (a = 1). */
export type Metric = { a: Cartesian<Vec2>, b: Cartesian<Vec2> };
/**
 * Ansicht: Massstab s, Bildgrösse; zuBild: Bruchkoordinaten → Bildpunkt, vonBild umgekehrt.
 */
export type View = { s: number, size: number, toImage: (p: Vec2) => Vec2, fromImage: (q: Vec2) => Vec2, above?: Vec2 };

// ---------------------------------------------------------------------------------------------
// Metrik und Ansicht
// ---------------------------------------------------------------------------------------------

/** Gittervektoren in Bildschirmrichtungen (a = 1): a = (cos γ, sin γ), b = (b/a, 0). */
export function metric({ ba, gamma }: LatticeParams): Metric {
  const g = (gamma * Math.PI) / 180;
  return { a: ([Math.cos(g), Math.sin(g)] as Cartesian<Vec2>), b: ([ba, 0] as Cartesian<Vec2>) };
}

/** Bruchkoordinaten → kartesisch (Bildschirmrichtungen, ohne Massstab). */
export const cart: (M: Metric, p: Vec2) => Cartesian<Vec2> = (M, p) => ([p[0] * M.a[0] + p[1] * M.b[0], p[0] * M.a[1] + p[1] * M.b[1]] as Cartesian<Vec2>);

/** Kartesisch → Bruchkoordinaten. */
export function fractionOf(M: Metric, c: Cartesian<Vec2>): Vec2 {
  const d = M.a[0] * M.b[1] - M.b[0] * M.a[1];
  return [(c[0] * M.b[1] - M.b[0] * c[1]) / d, (M.a[0] * c[1] - c[0] * M.a[1]) / d];
}

/** Matrix R (Bruchkoordinaten) als kartesische Matrix C·R·C⁻¹. */
export function cartMatrix(M: Metric, R: Mat2): Mat2 {
  const C: Mat2 = [[M.a[0], M.b[0]], [M.a[1], M.b[1]]];
  const d = C[0][0] * C[1][1] - C[0][1] * C[1][0];
  const Ci: Mat2 = [[C[1][1] / d, -C[0][1] / d], [-C[1][0] / d, C[0][0] / d]];
  const mul: (A: Mat2, B: Mat2) => Mat2 = (A, B) => [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
    [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]];
  return mul(mul(C, R), Ci);
}

/**
 * Ansicht: bildet das kartesische Rechteck [x0, y0, x1, y1] zentriert in ein quadratisches
 * Bild der Grösse groesse ab (Rand rand). zuBild(p) und vonBild(s) rechnen zwischen
 * Bruchkoordinaten und Bildpunkten.
 */
export function view(M: Metric, box: [number, number, number, number], size: number = 520, edge: number = 46): View {
  const [x0, y0, x1, y1] = box;
  const s = (size - 2 * edge) / Math.max(x1 - x0, y1 - y0);
  const ox = (size - s * (x1 - x0)) / 2 - s * x0;
  const oy = (size - s * (y1 - y0)) / 2 - s * y0;
  return {
    s, size: size,
    toImage: (p) => { const c = cart(M, p); return [ox + s * c[0], oy + s * c[1]]; },
    fromImage: (q) => fractionOf(M, ([(q[0] - ox) / s, (q[1] - oy) / s] as Cartesian<Vec2>)),
  };
}

/**
 * Tafel B in einem nicht quadratischen Feld (Vollbild, vergrösserte Zeichnung): Die Ansicht bleibt wie im Quadrat,
 * das Bild steht auf zwei Seiten um `ueber` Bildpunkte über, und das Muster läuft dort weiter.
 * @param field Breite / Höhe des Felds
 * @returns rahmen: x, y, width, height des Ausschnitts (Attribute)
 */
export function fieldFrame(field: number): { above: Vec2, viewBox: string, frame: string } {
  const f = Math.min(2.5, Math.max(0.4, field));
  const above: Vec2 = [f > 1 ? 260 * (f - 1) : 0, f < 1 ? 260 * (1 / f - 1) : 0];
  const [dx, dy] = above;
  return {
    above,
    viewBox: `${f2(-dx)} ${f2(-dy)} ${f2(520 + 2 * dx)} ${f2(520 + 2 * dy)}`,
    frame: `x="${f2(10 - dx)}" y="${f2(10 - dy)}" width="${f2(500 + 2 * dx)}" height="${f2(500 + 2 * dy)}"`,
  };
}

/** Kartesisches Rechteck um die Zellen [0, n]². */
function cellBox(M: Metric, n: number, r: number = 0): Box {
  const corners = ([[-r, -r], [n + r, -r], [-r, n + r], [n + r, n + r]] as Vec2[]).map((p) => cart(M, p));
  const xs = corners.map((c) => c[0]); const ys = corners.map((c) => c[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

// ---------------------------------------------------------------------------------------------
// Symmetrieelemente
// ---------------------------------------------------------------------------------------------

export const f2 = (v: number) => (Math.round(v * 100) / 100).toString();
export const pt = (q: Vec2) => `${f2(q[0])},${f2(q[1])}`;

/**
 * Position im Hermann-Mauguin-Symbol (1: Drehpunkt, 2: zweite, 3: dritte Stelle) einer
 * (Gleit-)Spiegellinie mit der Normale n (ITA Tab. 2.2.4.1).
 */
export function viewDirection(system: System, normal_: Vec2) {
  const classes = SYMMETRY_DIRECTIONS[system] ?? [];
  const k = classes.findIndex((set_) => set_.some((r) => Math.abs(r[0] * normal_[1] - r[1] * normal_[0]) < 1e-9));
  if (k < 0) throw new Error(t(`Normale ${normal_} gehört zu keiner Symmetrierichtung (${system})`, `Normal ${normal_} belongs to no symmetry direction (${system})`));
  return k + 2;
}

/** Symmetrieelemente der Zellen [0, n]², Doppelte an gemeinsamen Kanten entfernt. */
export function elementsInRange(g: Group, n: number): { rotationPoints: RotationPoint[], lines: Line[] } {
  const e = elements(g);
  const rot: RotationPoint[] = [];
  const lines: Line[] = [];
  const key_ = new Set();
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    for (const d of e.rotationPoints) {
      const p: Vec2 = [d.point[0] + i, d.point[1] + j];
      const k = `d${p.map((v) => v.toFixed(6))}`;
      if (!key_.has(k)) { key_.add(k); rot.push({ ...d, point: p }); }
    }
    for (const l of e.lines) {
      const s = (l.segment.map((q) => [q[0] + i, q[1] + j]) as [Vec2, Vec2]);
      const k = `l${[...s].sort((u, v) => u[0] - v[0] || u[1] - v[1]).flat().map((v) => v.toFixed(6))}`;
      if (!key_.has(k)) { key_.add(k); lines.push({ ...l, segment: s, point: [l.point[0] + i, l.point[1] + j] }); }
    }
  }
  return { rotationPoints: rot, lines };
}

/**
 * SVG eines Drehpunkt-Symbols (ITA) der Zähligkeit n an der Bildstelle q, Grösse k (1 = normal), Randstärke s (1 = normal).
 */
export function rotSymbol(n: number, q: Vec2, color: string, edge: string, k: number = 1, s: number = 1) {
  const [x, y] = q;
  const style_ = `fill="${color}" stroke="${edge}" stroke-width="${f2(1.2 * s)}"`;
  if (n === 2) return `<ellipse cx="${f2(x)}" cy="${f2(y)}" rx="${f2(4.6 * k)}" ry="${f2(8.2 * k)}" ${style_}/>`;
  const poly = (r: number, m: number, phase: number) => Array.from({ length: m }, (_, i) => {
    const w = phase + (2 * Math.PI * i) / m;
    return `${f2(x + r * k * Math.cos(w))},${f2(y + r * k * Math.sin(w))}`;
  }).join(' ');
  if (n === 3) return `<polygon points="${poly(9, 3, -Math.PI / 2)}" ${style_}/>`;
  if (n === 4) return `<polygon points="${poly(8.5, 4, 0)}" ${style_}/>`;
  return `<polygon points="${poly(8.5, 6, 0)}" ${style_}/>`;
}

/**
 * Die in Tafel A sichtbaren Elemente der Zellen [0, n]²: ohne Aufbau alle, sonst die bis zum
 * Schritt aufbau; ein Drehpunkt trägt dann die grösste sichtbare Zähligkeit (Auswahl und
 * Erklärung gelten dieser, z. B. in p6 Schritt 1 der 3-zählige Punkt am Ursprung).
 */
export function visible(g: Group, n: number, buildUp: number): ElementSelection {
  if (!(buildUp > 0)) return elementsInRange(g, n);
  const a = buildUpElements(g, n, buildUp);
  return { rotationPoints: a.rotationPoints.map((d) => ({ ...d, n: Math.max(...d.orders) })), lines: a.lines };
}

/**
 * SVG einer Linie (Spiegel- oder Gleitspiegellinie) zwischen zwei Bildpunkten; k vergrössert Strich und Strichelung.
 */
function lineSVG(p: Vec2, q: Vec2, art: string, color: string, width: number | null = null, k: number = 1) {
  const b = f2((width ?? (art === 'mirror' ? 2.8 : 2)) * k);
  return art === 'mirror'
    ? `<line x1="${f2(p[0])}" y1="${f2(p[1])}" x2="${f2(q[0])}" y2="${f2(q[1])}" stroke="${color}" stroke-width="${b}" stroke-linecap="round"/>`
    : `<line x1="${f2(p[0])}" y1="${f2(p[1])}" x2="${f2(q[0])}" y2="${f2(q[1])}" stroke="${color}" stroke-width="${b}" stroke-dasharray="${f2(8 * k)} ${f2(5 * k)}"/>`;
}

/**
 * SVG der Symmetrieelemente (Linien zuerst, Drehpunkte darüber). Ein Element kann markiert
 * sein: neu: true (im Aufbau gerade hinzugekommen); Drehpunkte mit ordnungen: [3, 2] zeigen
 * mehrere Symbole an derselben Stelle. gedimmt: alles blasser (bei einer Erklärung). k: Grösse
 * der Symbole und Linien (1 in der App; das Skript vergrössert sie in kleinen Abbildungen).
 */
export function elementsSVG(g: Group, el: ElementSelection, A: View, colors: Colors, withColors: boolean | undefined, { dimmed = false, k = 1 }: { dimmed?: boolean, k?: number } = {}): string {
  const sys = g.data.system;
  const colorOf = (pos: number) => (withColors ? colors.dir[pos - 1] : colors.ink);
  const lines = el.lines.map((l) => {
    const [p, q] = l.segment.map(A.toImage);
    const c = colorOf(viewDirection(sys, l.normal));
    if (!l.fresh) return lineSVG(p, q, l.art, c, null, k);
    return `<g class="fresh">${lineSVG(p, q, 'mirror', colors.accent2, 9, k).replace('<line', '<line stroke-opacity="0.28"')}${lineSVG(p, q, l.art, c, null, k)}</g>`;
  });
  const rot = el.rotationPoints.map((d) => {
    const q = A.toImage(d.point);
    const order = [...(d.orders ?? [d.n])].sort((u, v) => v - u);
    const halo = d.fresh ? `<circle class="fresh" cx="${f2(q[0])}" cy="${f2(q[1])}" r="${f2(13 * k)}" fill="${colors.accent2}" fill-opacity="0.3"/>` : '';
    // mehrere Zähligkeiten am selben Punkt (Aufbau): die grösste vergrössert, die übrigen hell darin
    if (order.length === 1) return halo + rotSymbol(order[0], q, colorOf(1), colors.paper, k, k);
    return halo + rotSymbol(order[0], q, colorOf(1), colors.paper, 1.45 * k, k)
      + order.slice(1).map((n) => rotSymbol(n, [q[0], q[1] + (order[0] === 3 ? 1.5 * k : 0)], colors.paper, colorOf(1), 0.6 * k, k)).join('');
  });
  return `<g class="elements"${dimmed ? ' opacity="0.35"' : ''}>${lines.join('')}${rot.join('')}</g>`;
}

/** Echte Teiler > 1 und die Zahl selbst (Zähligkeiten an einem Drehpunkt): 6 → [6, 3, 2]. */
const divisor = (n: number) => [6, 4, 3, 2].filter((k) => k <= n && n % k === 0);

/**
 * Elemente der Zellen [0, n]² im Aufbau aus Erzeugenden bis zum Schritt schritt (derivation.ts).
 * An einem Drehpunkt erscheinen die Zähligkeiten, die bis dahin entstanden sind; eine, die
 * eine andere teilt, entfällt (2 und 3 → beide, 2 und 6 → 6). neu: genau in diesem Schritt.
 */
export function buildUpElements(g: Group, n: number, step: number): { rotationPoints: (RotationPoint & { orders: number[], fresh: boolean })[], lines: VisibleLine[] } {
  const e = elementsInRange(g, n);
  const h = derivation(g);
  const rotationPoints = [];
  for (const d of e.rotationPoints) {
    // jede Zähligkeit eines gezeichneten Drehpunkts hat eine Klasse in herkunft()
    const st = new Map(divisor(d.n).map((k) => [k, (h.classes.get(classKeys(g, { n: k, point: d.point })) as number)]));
    const there = [...st.keys()].filter((k) => (st.get(k) as number) <= step);
    const show = there.filter((k) => !there.some((m) => m !== k && m % k === 0));
    if (show.length) rotationPoints.push({ ...d, orders: show, fresh: show.some((k) => st.get(k) === step) });
  }
  const lines = [];
  for (const l of e.lines) {
    const s = (stepOf(g, l) as number); // jede gezeichnete Linie hat einen Schritt
    if (s <= step) lines.push({ ...l, fresh: s === step });
  }
  return { rotationPoints: rotationPoints, lines };
}

// ---------------------------------------------------------------------------------------------
// Objekt und seine Bilder
// ---------------------------------------------------------------------------------------------

/** Fähnchen in Bildpunkten, Fuss im Ursprung: Stange nach oben, Fahne nach rechts. */
const FLAG: { rod: Vec2[], flag: Vec2[] } = { rod: [[0, 0], [0, -22]], flag: [[0, -22], [11, -17], [0, -12]] };
/** Grösste Ausdehnung eines Objekts vom Fusspunkt, in Bildpunkten bei Massstab 1 (aus der Zeit der Ornamente als Form, bleibt, damit sich die Ansicht nicht ändert). */
const REACH = 30;
/** Umriss aller Formen des Objekts ungedreht, Fuss im Ursprung, in Bildpunkten bei Massstab 1: [x0, y0, x1, y1] (Treffer beim Ziehen). */
export const OBJECT_OUTLINE = ([-10, -27, 20, 4] as const);
/** Breite des Ausschnitts in Tafel B (Muster) bei Vergrösserung 1, in Einheiten der längeren Zellkante. */
const PATTERN_WIDTH = 4.4;
/**
 * Grösse des Objekts im Gitter: Länge (in Einheiten der längeren Zellkante) je Bildpunkt der
 * Zeichnung des Objekts bei Massstab 1. Das Objekt ist damit wie eine Zeichnung und die Motive der
 * Basis im Gitter festgelegt und steht in beiden Tafeln, bei 2 × 2 Zellen und mit Zoom im selben
 * Verhältnis zur Zelle. Wert: im Muster sind es bei Vergrösserung 1, Grösse 1 und k = 1 genau 0,8 Bildpunkte
 * je Bildpunkt der Zeichnung (500 Bildpunkte für MUSTER_BREITE).
 */
const OBJECT_LENGTH = (0.8 * PATTERN_WIDTH) / 500;

/**
 * Eine Erklärung im Symmetriegerüst ist aktiv: „Schritt für Schritt“, „Aufbau aus Erzeugenden“ oder
 * „Herkunft der Elemente“. Dann zeigt Tafel A das Objekt in fester Grösse (wie die Fähnchen der
 * Erklärungen), die eigene Zeichnung nicht, und der Zoom ruht.
 */
export const explaining = (z: Pick<AppState, 'step' | 'object' | 'buildUp' | 'elements' | 'derivation'>) => (z.step > 0 && z.object) || (z.buildUp > 0 && z.elements) || (z.derivation && z.elements);

/**
 * „Schritt für Schritt“ wirkt: gewählt und mit Objekt (die drei Erklärungen schliessen sich aus, state.ts).
 */
export const stepActs = (z: Pick<AppState, 'step' | 'object'>) => z.step > 0 && z.object;

/**
 * Massstab des Objekts (für objektSVG) in der Ansicht A: Grösse groesse (Regler, Link `og`) im Gitter
 * mit der Metrik M, mal k. In der App ist k = 1. In Tafel A gilt k nur für die Symbole (das Objekt
 * gehört zum Muster); Tafel B übergibt k (Quiz: K_MUSTER), dort wachsen Objekt und Symbole gemeinsam.
 */
export function objectScale(M: Metric, A: View, size: number = 1, k: number = 1) {
  return k * size * OBJECT_LENGTH * Math.max(Math.hypot(...M.a), Math.hypot(...M.b)) * A.s;
}

/** Alle Bilder des Punktes p in den Zellen [lo, hi]² mit Rand, je { punkt, R, eigentlich }. */
/**
 * Rand um die Zellen für „Bilder rund um die Zelle“, in Bruchteilen der Zelle. Mit ⅓
 * sind die Gruppen um die Elemente auf dem Zellrand vollständig, solange das Objekt höchstens ⅓
 * von ihnen entfernt liegt (Startpunkt 0,12; 0,31). ITA nennt keine Regel; die Diagramme der
 * allgemeinen Lage zeigen die Gruppen um die Ecken vollständig, mit einem Punkt nahe am Ursprung.
 */
export const NEIGHBOUR_MARGIN = 1 / 3;

/**
 * Alle Bilder des Punktes p in den Zellen [lo, hi]² mit Rand.
 */
export function images(g: Group, p: Vec2, lo: number, hi: number, edge: number = 0.08): Figure[] {
  const out: Figure[] = [];
  for (const [index, op] of g.all.entries()) {
    const q0 = applyTo(op, p).map(mod1);
    const d = op.R[0][0] * op.R[1][1] - op.R[0][1] * op.R[1][0];
    for (let i = Math.floor(lo - 1); i <= Math.ceil(hi); i++) for (let j = Math.floor(lo - 1); j <= Math.ceil(hi); j++) {
      const q: Vec2 = [q0[0] + i, q0[1] + j];
      if (q[0] < lo - edge || q[0] > hi + edge || q[1] < lo - edge || q[1] > hi + edge) continue;
      out.push({ point: q, R: op.R, actually: d > 0, index });
    }
  }
  return out;
}

/**
 * Pfade der Ornamentmotive (motifs.ts; Konzept §3.6): selbst gezeichnet, ohne eigene Symmetrie (chiral),
 * damit Spiegelbilder sichtbar bleiben. Pfade in Bildpunkten wie das Fähnchen, Fuss im Ursprung (als Motiv liegt die Mitte auf der Lage, ornamentMitte);
 * je Teil [Befehle, Art]: 'fill' gefüllt, 'stroke' Linie, 'loch' gefüllt in der Papierfarbe.
 * Befehle: [Buchstabe, ...Punkte] mit M, L, Q, C, Z.
 */
export const ORNAMENTS: Record<string, [[string, ...Vec2[]][], 'stroke' | 'fill' | 'ader' | 'hole'][]> = {
  leaf: [
    [[['M', [0, 0]], ['Q', [1, -6], [4, -9]]], 'stroke'],
    [[['M', [4, -9]], ['C', [-1, -15], [3, -23], [13, -26]], ['C', [14, -17], [11, -11], [4, -9]], ['Z']], 'fill'],
    [[['M', [4, -9]], ['Q', [8, -16], [13, -26]]], 'ader'],
  ],
  drop: [
    [[['M', [0, -1]], ['C', [-9, -4], [-9, -17], [0, -20]], ['C', [8, -22], [12, -13], [7, -7]], ['C', [5, -4], [5, -1], [9, 2]], ['C', [4, 3], [1, 1], [0, -1]], ['Z']], 'fill'],
    [[['M', [-1.5, -11]], ['C', [-1.5, -14], [3, -14], [3, -11]], ['C', [3, -8], [-1.5, -8], [-1.5, -11]], ['Z']], 'hole'],
  ],
  tendril: [
    [[['M', [0, 0]], ['C', [-1, -9], [4, -16], [11, -17]], ['C', [17, -18], [19, -11], [15, -9]], ['C', [12, -7], [10, -10], [12, -12]]], 'stroke'],
    [[['M', [3, -10]], ['C', [-4, -11], [-6, -17], [-3, -21]], ['C', [1, -18], [3, -14], [3, -10]], ['Z']], 'fill'],
  ],
};
/** Länge einer Einheit der lokalen Koordinaten eines Ornaments als Motiv (motifs.ts) in Bildpunkten der Pfade. */
export const ORNAMENT_UNIT = 13;

/**
 * Mitte eines Ornaments (Mitte des Rechtecks um alle Punkte seiner Pfade, in Bildpunkten der Pfade): Als Motiv
 * liegt sie auf der Lage, um sie dreht sich das Motiv (der Fuss im Ursprung wäre für die Drehung ungünstig).
 */
export function ornamentCentre(form: string): Vec2 {
  const ps = ORNAMENTS[form].flatMap(([commands]) => commands.flatMap(([, ...v]) => v));
  const x = ps.map((q) => q[0]); const y = ps.map((q) => q[1]);
  return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2];
}

/**
 * Ornament als SVG; T bildet einen Punkt der Pfade auf das Bild ab, massstab: Bildpunkte je Bildpunkt des Pfades
 * (für die Linienstärken).
 */
export function ornamentSVG(form: string, T: (v: Vec2) => Vec2, color: string, paper: string, scaleBar: number) {
  return ORNAMENTS[form].map(([commands, art]) => {
    const d = commands.map(([c, ...ps]) => c + ps.map((v) => pt(T(v))).join(' ')).join('');
    if (art === 'stroke') return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f2(2.2 * scaleBar)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (art === 'ader') return `<path d="${d}" fill="none" stroke="${paper}" stroke-width="${f2(0.9 * scaleBar)}" stroke-linecap="round" stroke-opacity="0.8"/>`;
    return `<path d="${d}" fill="${art === 'hole' ? paper : color}" fill-opacity="${art === 'hole' ? 1 : 0.9}" stroke="${art === 'hole' ? paper : color}" stroke-width="${f2(0.8 * scaleBar)}" stroke-linejoin="round"/>`;
  }).join('');
}

/** Formen des Objekts: Fähnchen und Kreis mit Komma (ITA). Die Ornamente gibt es nur als Motive (motifs.ts). */
export const SHAPES = ['flag', 'comma'];

/**
 * SVG eines Objekts (Fähnchen oder Kreis mit Komma) am Bildpunkt q, gedreht/gespiegelt mit Mc.
 */
export function objectSVG(form: string, q: Vec2, Mc: Mat2, actually: boolean, color: string, paper: string, scaleBar: number = 1) {
  const T = (v: Vec2): Vec2 => [q[0] + scaleBar * (Mc[0][0] * v[0] + Mc[0][1] * v[1]), q[1] + scaleBar * (Mc[1][0] * v[0] + Mc[1][1] * v[1])];
  if (form === 'comma') {
    const r = 7 * scaleBar;
    const comma = actually ? '' : (() => {
      // Komma im Kreis: Punkt mit Schwanz (ITA: Spiegelbild)
      const p0 = [q[0], q[1] - 0.5 * scaleBar]; const p1 = [q[0] - 1.6 * scaleBar, q[1] + 3.6 * scaleBar];
      return `<circle cx="${f2(p0[0])}" cy="${f2(p0[1])}" r="${f2(1.9 * scaleBar)}" fill="${color}"/><line x1="${f2(p0[0] + 1.2 * scaleBar)}" y1="${f2(p0[1])}" x2="${f2(p1[0])}" y2="${f2(p1[1])}" stroke="${color}" stroke-width="${f2(1.4 * scaleBar)}" stroke-linecap="round"/>`;
    })();
    return `<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${f2(r)}" fill="${paper}" stroke="${color}" stroke-width="${f2(1.5 * scaleBar)}"/>${comma}`;
  }
  const s = FLAG.rod.map(T); const f = FLAG.flag.map(T);
  return `<line x1="${f2(s[0][0])}" y1="${f2(s[0][1])}" x2="${f2(s[1][0])}" y2="${f2(s[1][1])}" stroke="${color}" stroke-width="${f2(2 * scaleBar)}" stroke-linecap="round"/>`
    + `<polygon points="${f.map(pt).join(' ')}" fill="${color}" fill-opacity="0.85" stroke="${color}" stroke-width="${f2(1 * scaleBar)}" stroke-linejoin="round"/>`
    + `<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${f2(2.3 * scaleBar)}" fill="${color}"/>`;
}

/**
 * Bilder des Objekts als SVG. farbeVon(bild): eigene Farbe je Bild (z. B. einfarbig bei der Tapete), sonst nach
 * Händigkeit.
 */
function objectsSVG(g: Group, M: Metric, A: View, p: Vec2, lo: number, hi: number, form: string, colors: Colors, scaleBar: number, edge: number | undefined = undefined, colorOf: ((b: Figure) => string) | null = null, visibleOnly: boolean = false) {
  const out = [];
  // nurSichtbar: Bilder ausserhalb des Bildes (mit Rand für die Grösse des Objekts) weglassen
  const pad = REACH * scaleBar;
  for (const b of images(g, p, lo, hi, edge)) {
    const q = A.toImage(b.point);
    const [dx, dy] = A.above ?? [0, 0];
    if (visibleOnly && (q[0] < -pad - dx || q[0] > A.size + pad + dx || q[1] < -pad - dy || q[1] > A.size + pad + dy)) continue;
    const Mc = cartMatrix(M, b.R);
    const color = colorOf ? colorOf(b) : b.actually ? colors.upper : colors.accent2;
    out.push(objectSVG(form, q, Mc, b.actually, color, colors.paper, scaleBar));
  }
  return out.join('');
}

// ---------------------------------------------------------------------------------------------
// Tafeln
// ---------------------------------------------------------------------------------------------

/**
 * Stelle des Ausgangsobjekts in den Zellen [0, n]²: der Punkt selbst, wenn er dort liegt
 * (auch in einer anderen als der ersten Zelle), sonst sein Bild in der ersten Zelle.
 * Ring in Tafel A und Trefferprüfung beim Ziehen verwenden dieselbe Stelle.
 */
export const startPlace = (p: Vec2, n: number): Vec2 => ((p.every((v) => v >= 0 && v <= n) ? [...p] : p.map(mod1)) as Vec2);

/** Zellumriss [i, i+1] × [j, j+1] als Polygon. */
const cellPoly = (A: View, i: number, j: number, n: number = 1) => ([[i, j], [i, j + n], [i + n, j + n], [i + n, j]] as Vec2[]).map((p) => pt(A.toImage(p))).join(' ');

/**
 * Gewählte Bedingungen der asymmetrischen Einheit (Nummern in g.aeBedingungen): der Bereich in
 * den Zellen, in dem alle erfüllt sind, schattiert (teil 'flaeche', unter den Elementen); die
 * Grenzlinien jeder Bedingung als Band (teil 'grenzen', über den Elementen).
 */
export function aePartsSVG(g: Group, selection: number[], A: View, n: number, colors: Colors, part: 'area' | 'bounds' = 'area') {
  const selected = selection.map((i) => g.aeConditions[i]).filter(Boolean);
  if (!selected.length) return '';
  const box: Box = [0, 0, n, n];
  const areaSVG = range(selected.flatMap((b) => b.halfPlanes), box);
  const parts = [`<g class="au-parts${part === 'area' ? '' : '-bounds'}">`];
  if (part === 'area' && areaSVG.length > 2) {
    parts.push(`<polygon points="${areaSVG.map((p) => pt(A.toImage(p))).join(' ')}" fill="${colors.accent2}" fill-opacity="0.22"/>`);
  }
  // Grenzlinien als Band über den Symmetrieelementen: sie liegen oft genau auf ihnen
  if (part === 'bounds') for (const b of selected) {
    for (const [cx, cy, c0] of b.halfPlanes) {
      // Grenzlinie cx·x + cy·y + c0 = 0: Punkt und Richtung
      const l = cx * cx + cy * cy;
      const s = clipLine([(-c0 * cx) / l, (-c0 * cy) / l], [-cy, cx], box);
      if (!s) continue;
      const [p, q] = s.map(A.toImage);
      parts.push(`<line x1="${f2(p[0])}" y1="${f2(p[1])}" x2="${f2(q[0])}" y2="${f2(q[1])}" stroke="${colors.accent2}" stroke-width="7" stroke-opacity="0.5" stroke-linecap="round"/>`);
    }
  }
  parts.push('</g>');
  return parts.join('');
}

// ---------------------------------------------------------------------------------------------
// Zeichnung im Entwurf: Striche (strichSVG in structure.ts) und die asymmetrische Einheit, vervielfältigt mit allen Operationen
// ---------------------------------------------------------------------------------------------

/** Grenzen für gezeichnete Striche (Bruchkoordinaten): Punkte je Zeichnung und Mindestabstand. */
export const STROKE_LIMIT = 1200;

/**
 * Strich vereinfachen (Ramer-Douglas-Peucker, Toleranz in Bruchteilen der Zelle) und auf drei
 * Stellen runden, damit das Muster auch mit vielen Kopien schnell bleibt.
 */
export function simplify(points: Vec2[], tol: number = 0.003): Vec2[] {
  const roundIt = (p: Vec2): Vec2 => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000];
  if (points.length <= 2) return points.map(roundIt);
  const distance = (p: Vec2, a: Vec2, b: Vec2) => {
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const l = Math.hypot(dx, dy);
    if (l < 1e-12) return Math.hypot(p[0] - a[0], p[1] - a[1]);
    return Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / l;
  };
  const keep: boolean[] = new Array(points.length).fill(false);
  keep[0] = true; keep[points.length - 1] = true;
  const pile: [number, number][] = [[0, points.length - 1]];
  while (pile.length) {
    const [i, j] = (pile.pop() as [number, number]);
    let max = -1; let k = -1;
    for (let m = i + 1; m < j; m++) { const d = distance(points[m], points[i], points[j]); if (d > max) { max = d; k = m; } }
    if (max > tol) { keep[k] = true; pile.push([i, k], [k, j]); }
  }
  return points.filter((_, i) => keep[i]).map(roundIt);
}

/**
 * Kopien einer Punktfolge unter allen Operationen der Gruppe und den Gittertranslationen, soweit
 * sie den Bereich [lo − rand, hi + rand]² berühren. Je Kopie: punkte, eigentlich (Drehung oder
 * Translation, sonst Spiegelbild), urbild (die Identität ohne Verschiebung).
 */
export function copies(g: Group, points: readonly Vec2[], lo: number, hi: number, edge: number = 0.1): { points: Vec2[], actually: boolean, preimage: boolean }[] {
  const out: { points: Vec2[], actually: boolean, preimage: boolean }[] = [];
  if (!points.length) return out;
  for (const op of g.all) {
    const image = points.map((p) => applyTo(op, p));
    const xs = image.map((p) => p[0]); const ys = image.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const actually = op.R[0][0] * op.R[1][1] - op.R[0][1] * op.R[1][0] > 0;
    const id = actually && op.R[0][0] === 1 && op.R[1][1] === 1 && !op.t[0] && !op.t[1];
    for (let i = Math.ceil(lo - edge - x1); i <= Math.floor(hi + edge - x0); i++) {
      for (let j = Math.ceil(lo - edge - y1); j <= Math.floor(hi + edge - y0); j++) {
        out.push({ points: image.map((p) => ([p[0] + i, p[1] + j] as Vec2)), actually, preimage: id && !i && !j });
      }
    }
  }
  return out;
}

/**
 * Radieren an der Stelle p (Bruchkoordinaten) mit dem Radius r (kartesisch, Metrik M). Weil jede
 * sichtbare Kopie ein Bild des Originals ist, wird an allen Urbildern von p unter den Operationen
 * der Gruppe (und Gittertranslationen) radiert. Ein Strich verliert genau die Stücke im Kreis und
 * zerfällt dabei, wo nötig, in mehrere Striche. Ergebnis: neue Liste der Striche.
 */
export function erase(strokes: Vec2[][], g: Group, M: Metric, p: Vec2, r: number): Vec2[][] {
  const C = (q: Vec2) => cart(M, q);
  // Urbilder von p: op⁻¹(p), um Gittervektoren verschoben, nahe bei den Strichen
  const preimages: Vec2[] = [];
  const all = strokes.flat();
  if (!all.length) return strokes;
  const xs = all.map((q) => q[0]); const ys = all.map((q) => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...ys) - 1, Math.max(...ys) + 1];
  for (const op of g.all) {
    const u = applyTo(invers(op), p);
    for (let i = Math.floor(x0 - u[0]); i <= Math.ceil(x1 - u[0]); i++) {
      for (let j = Math.floor(y0 - u[1]); j <= Math.ceil(y1 - u[1]); j++) preimages.push(C([u[0] + i, u[1] + j]));
    }
  }
  /** Teile der Strecke a–b (kartesisch) ausserhalb aller Kreise, als Parameterintervalle in [0, 1]. */
  const outside = (a: Vec2, b: Vec2) => {
    let free: [number, number][] = [[0, 1]];
    const d = [b[0] - a[0], b[1] - a[1]]; const dd = d[0] * d[0] + d[1] * d[1];
    for (const m of preimages) {
      const f = [a[0] - m[0], a[1] - m[1]];
      const B = 2 * (f[0] * d[0] + f[1] * d[1]); const Cc = f[0] * f[0] + f[1] * f[1] - r * r;
      if (dd < 1e-18) { if (Cc <= 0) free = []; continue; }
      const disk = B * B - 4 * dd * Cc;
      if (disk <= 0) continue;
      const w = Math.sqrt(disk);
      const t1 = (-B - w) / (2 * dd); const t2 = (-B + w) / (2 * dd);
      if (t2 <= 0 || t1 >= 1) continue;
      free = free.flatMap(([u, v]) => ([[u, Math.min(v, t1)], [Math.max(u, t2), v]] as [number, number][]).filter(([s0, s1]) => s1 - s0 > 1e-9));
      if (!free.length) break;
    }
    return free;
  };
  const out: Vec2[][] = [];
  for (const st of strokes) {
    let current: Vec2[] = [];
    const finish = () => { if (current.length >= 2) out.push(current); current = []; };
    for (let k = 0; k + 1 < st.length; k++) {
      const a = st[k]; const b = st[k + 1];
      const point = (t: number) => ([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])].map((v) => Math.round(v * 1000) / 1000) as Vec2);
      const parts = outside(C(a), C(b));
      if (!parts.length) finish();
      for (const [u, v] of parts) {
        const pu = point(u); const pv = point(v);
        const last_ = current[current.length - 1];
        if (!last_ || Math.abs(last_[0] - pu[0]) > 1e-9 || Math.abs(last_[1] - pu[1]) > 1e-9) { finish(); current.push(pu); }
        current.push(pv);
        if (v < 1 - 1e-9) finish();
      }
    }
    finish();
  }
  return out;
}

/**
 * Liegt eine Punktfolge (Bruchkoordinaten) zumindest teilweise im Bild der Ansicht A? Mit etwas Rand.
 */
function inImage(A: View, pts: Vec2[]) {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const p of pts) { const q = A.toImage(p); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  const [dx, dy] = A.above ?? [0, 0];
  return x1 >= -10 - dx && x0 <= A.size + 10 + dx && y1 >= -10 - dy && y0 <= A.size + 10 + dy;
}

/**
 * Die asymmetrische Einheit der Gruppe und ihre Bilder im Bereich [lo, hi]², als SVG-Elemente: Sie pflastern die
 * Ebene ohne Lücken und Überlappungen. Das Urbild ist kräftiger. Gleiche Händigkeit in `farben.upper`, Spiegelbilder
 * in `farben.accent2`, oder alle in einer Farbe (einfarbig, z. B. für die Tapete). Gemeinsam für „Ebenengruppen“
 * (zeichnungSVG) und „Gitter und Basis“ (structure.ts, dort mit der Ansicht der konventionellen Zelle). @param visibleOnly Kopien ganz ausserhalb des Bildes weglassen
 */
export function aeFilling(g: Group, A: View, lo: number, hi: number, colors: Colors, monochrome: string | null = null, visibleOnly: boolean = false): string[] {
  const parts: string[] = [];
  const path_ = (pts: Vec2[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${pt(A.toImage(p))}`).join('');
  for (const k of copies(g, g.au, lo, hi, 0)) {
    if (visibleOnly && !inImage(A, k.points)) continue;
    const color = monochrome ?? (k.actually ? colors.upper : colors.accent2);
    parts.push(`<path d="${path_(k.points)}Z" fill="${color}" fill-opacity="${k.preimage ? 0.45 : 0.16}" stroke="${color}" stroke-width="${k.preimage ? 2 : 0.8}" stroke-linejoin="round"/>`);
  }
  return parts;
}

/**
 * SVG der gefüllten asymmetrischen Einheit im Bereich [lo, hi]² (leer, wenn „Füllen“ aus ist).
 */
function drawingSVG(g: Group, A: View, z: AppState, lo: number, hi: number, colors: Colors, monochrome: string | null = null, visibleOnly: boolean = false) {
  if (!z.aeFill) return '';
  return `<g class="drawing">${aeFilling(g, A, lo, hi, colors, monochrome, visibleOnly).join('')}</g>`;
}

// ---------------------------------------------------------------------------------------------
// Schritt für Schritt: das Objekt mit jeder Operation der ITA-Liste, dann die Gittertranslationen
// ---------------------------------------------------------------------------------------------

/**
 * Operationen in der Reihenfolge der ITA-Seite, ohne Reduktion modulo Gitter: zuerst die Liste
 * für (0, 0)+, bei zentrierten Gruppen dann dieselbe Liste für (½, ½)+. nr: Nummer in der Liste.
 */
export function itaOperations(g: Group): ItaOperation[] {
  const out: ItaOperation[] = [];
  g.centr.forEach((z, zi) => g.ops.forEach((op, i) => out.push({ op: compose(translation(z), op), no: i + 1, centr: zi > 0 ? z : null })));
  return out;
}

/**
 * Schritt k (1 … N) wendet die Operationen 1 … k der ITA-Liste auf das Objekt p an; die Bilder
 * liegen dort, wo die Koordinaten der Liste hinzeigen (ohne Gittertranslation, also auch
 * ausserhalb der Zelle). Schritt N + 1: die Gittertranslationen. Je Bild: gleich = Index eines
 * früheren Bildes an derselben Stelle (exakt) oder, mit gitter: true, an einer um einen
 * Gittervektor verschobenen Stelle. verschieden: Zahl der Stellen bis auf Gittertranslationen.
 */
export function stepData(g: Group, p: Vec2, k: number) {
  const list = itaOperations(g);
  const N = list.length;
  const images: StepImage[] = [];
  list.slice(0, Math.min(Math.max(k, 0), N)).forEach((e, i) => {
    const q = applyTo(e.op, p);
    const diff = (b: StepImage) => [q[0] - b.point[0], q[1] - b.point[1]];
    let equal = images.findIndex((b) => diff(b).every((x) => Math.abs(x) < 1e-6));
    let lattice = false;
    if (equal < 0) {
      equal = images.findIndex((b) => diff(b).every((x) => Math.abs(x - Math.round(x)) < 1e-6));
      lattice = equal >= 0;
    }
    images.push({ ...e, point: q, index: i, equal: equal >= 0 ? equal : null, lattice: lattice });
  });
  return { list: list, images, N, k: Math.min(Math.max(k, 0), N + 1), different: images.filter((b) => b.equal === null).length, translations: k > N };
}

/** Kurzname einer Operation der Liste: „3“ bzw. „3′“ für dieselbe Operation mit (½, ½)+. */
export const opNumber = (e: { no: number, centr: Vec2 | null }) => `${e.no}${e.centr ? '′' : ''}`;

/**
 * Überlagerung „Schritt für Schritt“ in Tafel A (statt der Bilder des Objekts).
 */
function stepSVG(g: Group, M: Metric, A: View, s: Vec2, k: number, n: number, form: string, colors: Colors) {
  const d = stepData(g, s, k);
  const parts = ['<g class="step-overlay">'];
  const flag = (p: Vec2, R: Mat2, color: string, scale: number = 1) => objectSVG(form, A.toImage(p), cartMatrix(M, R), R[0][0] * R[1][1] - R[0][1] * R[1][0] > 0, color, colors.paper, scale);
  const mark = (p: Vec2, text: string, color: string) => {
    const q = A.toImage(p);
    return `<text x="${f2(q[0] + 13)}" y="${f2(q[1] + 15)}" font-family="IBM Plex Sans, sans-serif" font-size="11" font-weight="600" fill="${color}" stroke="${colors.paper}" stroke-width="3" paint-order="stroke">${text}</text>`;
  };
  if (d.translations) {
    // Gittertranslationen: jedes Bild in die Zelle (Pfeil), dann alle Bilder in den Zellen
    for (const b of d.images) {
      const z = (b.point.map(mod1) as Vec2);
      if (Math.hypot(z[0] - b.point[0], z[1] - b.point[1]) > 1e-6) {
        parts.push(`<g opacity="0.35">${flag(b.point, b.op.R, colors.muted)}</g>`);
        parts.push(pathSVG([A.toImage(b.point), A.toImage(z)], colors.muted));
      }
    }
    parts.push(objectsSVG(g, M, A, s, 0, n, form, colors, 1));
  } else {
    d.images.forEach((b, i) => {
      const now = i === d.images.length - 1;
      const actually = b.op.R[0][0] * b.op.R[1][1] - b.op.R[0][1] * b.op.R[1][0] > 0;
      if (now && i > 0) {
        parts.push(opElementSVG(g, b.op, A, colors.accent, colors.paper, n, true));
        const w = way(b.op, s, M);
        const image = w.parts.map((t) => t.map(A.toImage));
        if (w.between) parts.push(`<g opacity="0.45">${flag(w.between.p, w.between.op.R, colors.accent)}</g>`);
        parts.push(image.map((t) => pathSVG(t, colors.accent)).join(''));
      }
      parts.push(`<g${now ? '' : ' opacity="0.8"'}>${flag(b.point, b.op.R, actually ? colors.upper : colors.accent2)}</g>`);
      parts.push(mark(b.point, `(${opNumber(b)})`, now ? colors.accent : colors.muted));
      if (now) {
        const q = A.toImage(b.point);
        parts.push(`<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="18" fill="none" stroke="${colors.accent}" stroke-width="2.2"/>`);
      }
    });
  }
  parts.push('</g>');
  return parts.join('');
}

/**
 * Tafel A: Symmetriegerüst. Elementarzelle (oder 2 × 2 Zellen) mit den Symmetrieelementen,
 * dazu das Objekt mit allen Bildern und wahlweise die asymmetrische Einheit.
 * Ergebnis: { svg (Inhalt des <svg>), ansicht }.
 */
/** Zoom von Tafel A (#162): 1 zeigt die ganze Ansicht, höchstens 8-fach. */
export const ZOOM_A_RANGE = ([1, 8] as [number, number]);

/**
 * Ausschnitt von Tafel A mit Zoom (#162; vorher die Lupe mit fest 2): die ganze Ansicht (box samt Rand in Bildpunkten)
 * zoom-mal kleiner um die Mitte (Bruchkoordinaten), ohne Rand. Die Mitte wird so verschoben, dass der Ausschnitt in der
 * ganzen Ansicht bleibt (ist er grösser, liegt er in deren Mitte). Bei zoom 1 die ganze Ansicht unverändert.
 * Gemeinsam für Tafel A aller Modi. @param edge Rand der ganzen Ansicht in Bildpunkten
 */
export function zoomViewport(M: Metric, box: Box, edge: number, zoom: number, centre: Vec2): { box: Box, edge: number } {
  if (!(zoom > 1 + 1e-9)) return { box, edge };
  const e = (edge * Math.max(box[2] - box[0], box[3] - box[1])) / (520 - 2 * edge);
  const large = ([box[0] - e, box[1] - e, box[2] + e, box[3] + e] as Box);
  const c = cart(M, centre);
  const s0 = Math.max(large[2] - large[0], large[3] - large[1]) / zoom;
  const pos = (m: number, lo: number, hi: number) => (s0 >= hi - lo ? (lo + hi) / 2 : Math.min(Math.max(m, lo + s0 / 2), hi - s0 / 2));
  const mx = pos(c[0], large[0], large[2]); const my = pos(c[1], large[1], large[3]);
  return { box: [mx - s0 / 2, my - s0 / 2, mx + s0 / 2, my + s0 / 2], edge: 0 };
}

/**
 * Tafel A. Optionen: phase (Erklärung), k (Grösse der Symbole, Skript); mitte: Mitte des Ausschnitts bei Zoom
 * (Bruchkoordinaten; ohne Angabe die Stelle des Objekts), fest: Ansicht aus einem früheren Ergebnis, die während einer
 * Geste stehen bleibt. Der Zoom (z.zoomA) ruht während einer Erklärung.
 * @param optionen
 * Ergebnis: auch massObjekt, der Massstab des Objekts (objektMassstab), für den Treffer beim Ziehen, und zoom, der
 * wirksame Zoom.
 */
export function panelA(id: string, z: AppState, colors: Colors, { phase = 3, k = 1, centre = null, fixed = null }: { phase?: number, k?: number, centre?: Vec2 | null, fixed?: View | null } = {}): { svg: string, view: View, explanation: Explanation | null, zoom: number, scaleObject: number } {
  const g = groupOf(id);
  const sys = g.data.system;
  const M = metric(z.lattice[sys]);
  const n = z.cells;
  // das gewählte Element nur, solange „Herkunft der Elemente“ wirkt (ohne Symmetrieelemente ruht sie, Leitfaden 5.2)
  const explain = z.explain && z.derivation && z.elements ? explanationData(g, z.explain, z.point, n, M) : null;
  // Ansicht: Zellen, bei einer Erklärung auch die Stellen der Fähnchen
  // „Bilder rund um die Zelle“: Rand für die Bilder, die Ansicht etwas grösser für die Objekte
  const orbit = z.orbit && z.object && !explain ? NEIGHBOUR_MARGIN : 0;
  // Erklärung aktiv: Objekt in fester Grösse, keine eigene Zeichnung, der Zoom ruht
  const calm = explaining(z);
  const zoom = calm ? 1 : (z.zoomA ?? 1);
  let box = cellBox(M, n, orbit ? orbit + 0.06 : 0);
  // Schritt für Schritt: Ansicht mit allen Bildern der ITA-Liste (auch ausserhalb der Zelle)
  const step = stepActs(z) ? z.step : 0;
  const s0 = startPlace(z.point, n);
  if (step) {
    for (const e of itaOperations(g)) {
      const c = cart(M, applyTo(e.op, s0)); const r = 0.12 * Math.max(1, z.lattice[sys].ba);
      box = [Math.min(box[0], c[0] - r), Math.min(box[1], c[1] - r), Math.max(box[2], c[0] + r), Math.max(box[3], c[1] + r)];
    }
  }
  if (explain) {
    // alle Punkte der Wege (Bögen, Zwischenbilder) und die Stellen der Fähnchen
    for (const p of [explain.start, ...Object.values(explain.paths).flatMap((w) => w.parts.flat())]) {
      const c = cart(M, p); const r = 0.12 * Math.max(1, z.lattice[sys].ba);
      box = [Math.min(box[0], c[0] - r), Math.min(box[1], c[1] - r), Math.max(box[2], c[0] + r), Math.max(box[3], c[1] + r)];
    }
  }
  // hexagonal: die Zelle ist eine flache Raute, die das Bild nur in der Breite füllt; schmalerer Rand
  const edgeWhole = sys === 'hexagonal' ? 24 : 46;
  // Rand für das Objekt (im Gitter festgelegt, objektMassstab): Ein Objekt mit dem Fuss auf dem Rand der
  // Zellen bleibt ganz sichtbar. Reicht der Rand in Bildpunkten nicht, wird der Ausschnitt um p
  // grösser: rand / s + p ≥ Reichweite mit s = (520 − 2 rand) / (D + 2 p). Unabhängig von der Lage des
  // Objekts, damit sich die Ansicht beim Ziehen nicht ändert; während einer Erklärung (Objekt in
  // fester Grösse) kein Rand für das Objekt. Grenzen: Bilder knapp ausserhalb der Zelle (Rand von bilder()) können
  // angeschnitten werden, wie Zeichnungen.
  if (z.object && !calm) {
    const reach = REACH * OBJECT_LENGTH * Math.max(Math.hypot(...M.a), Math.hypot(...M.b)) * (z.objectSize ?? 1);
    const u = edgeWhole / (520 - 2 * edgeWhole); const D = Math.max(box[2] - box[0], box[3] - box[1]);
    const p = Math.max(0, (reach - u * D) / (1 + 2 * u));
    box = [box[0] - p, box[1] - p, box[2] + p, box[3] + p];
  }
  // Zoom: Ausschnitt zoom-mal kleiner um die Mitte, innerhalb der ganzen Ansicht (zoomAusschnitt); während einer
  // Geste bleibt die Ansicht stehen
  const viewport = zoomViewport(M, box, edgeWhole, zoom, centre ?? startPlace(z.point, n));
  const A = fixed ?? view(M, viewport.box, 520, viewport.edge);
  // Objekt im Gitter (objektMassstab), während einer Erklärung fest wie bei „Schritt für Schritt“ (k: Skript, Quiz)
  const scaleObject = calm ? k : objectScale(M, A, z.objectSize ?? 1);
  const parts = [`<rect width="520" height="520" fill="${colors.paper}"/>`];
  if (z.au) {
    const corners = g.au.map((p) => pt(A.toImage(p))).join(' ');
    parts.push(`<polygon class="au" points="${corners}" fill="${colors.crystal}" fill-opacity="0.55" stroke="${colors.accent}" stroke-width="1.6" stroke-dasharray="5 3"/>`);
  }
  if (z.aeParts?.length) parts.push(aePartsSVG(g, z.aeParts, A, n, colors));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    parts.push(`<polygon points="${cellPoly(A, i, j)}" fill="none" stroke="${colors.muted}" stroke-width="1.2"/>`);
  }
  if (!calm) parts.push(drawingSVG(g, A, z, -1, n + 1, colors));
  // Achsen: a und b am Ursprung beschriftet
  const o = A.toImage([0, 0]);
  const pa = A.toImage([n * 0.5, 0]); const pb = A.toImage([0, n * 0.5]);
  const from_ = (p: Vec2, d: Vec2): Vec2 => { const l = Math.hypot(d[0], d[1]); const r = 18 * Math.min(k, 1.4); return [p[0] + (r * d[0]) / l, p[1] + (r * d[1]) / l]; };
  const la = from_(pa, [-(M.a[1]), M.a[0]]); // links neben der a-Kante
  const lb = from_(pb, [M.b[1], -M.b[0]]); // über der b-Kante
  parts.push(`<g font-family="Source Serif 4, serif" font-style="italic" font-size="${f2(19 * Math.min(k, 1.4))}" fill="${colors.muted}" text-anchor="middle" dominant-baseline="middle"><text x="${f2(la[0])}" y="${f2(la[1])}">a</text><text x="${f2(lb[0])}" y="${f2(lb[1])}">b</text></g>`);
  parts.push(`<circle cx="${f2(o[0])}" cy="${f2(o[1])}" r="2.6" fill="${colors.muted}"/>`);
  if (z.elements) {
    const el = z.buildUp > 0 ? buildUpElements(g, n, z.buildUp) : elementsInRange(g, n);
    parts.push(elementsSVG(g, el, A, colors, z.colors, { dimmed: !!explain, k }));
  }
  if (z.aeParts?.length) parts.push(aePartsSVG(g, z.aeParts, A, n, colors, 'bounds'));
  if (step) parts.push(stepSVG(g, M, A, s0, step, n, z.form, colors));
  else if (z.object && !explain) parts.push(`<g class="objects">${objectsSVG(g, M, A, z.point, 0, n, z.form, colors, scaleObject, orbit || undefined)}</g>`);
  if (z.object && !explain) {
    const q = A.toImage(startPlace(z.point, n));
    parts.push(`<circle class="initial" cx="${f2(q[0])}" cy="${f2(q[1])}" r="${f2(15 * k)}" fill="none" stroke="${colors.accent}" stroke-width="${f2(1.8 * k)}" stroke-dasharray="${f2(3 * k)} ${f2(2.5 * k)}"/>`);
  }
  if (explain) parts.push(explanationSVG(g, M, A, explain, phase, colors, z.form, n));
  return { svg: parts.join(''), view: A, explanation: explain, zoom, scaleObject };
}

// ---------------------------------------------------------------------------------------------
// „Herkunft der Elemente“: ein Element als Verknüpfung C = A ∘ B
// ---------------------------------------------------------------------------------------------

/** Spiegelanteil {R, t − w} einer Gleitspiegelung (w = (t + R t)/2), sonst null. */
function mirrorPart(C: Op): Op | null {
  if (C.R[0][0] * C.R[1][1] - C.R[0][1] * C.R[1][0] > 0) return null;
  const w = [0, 1].map((i) => (C.t[i] + C.R[i][0] * C.t[0] + C.R[i][1] * C.t[1]) / 2);
  if (Math.abs(w[0]) < 1e-9 && Math.abs(w[1]) < 1e-9) return null;
  return { R: C.R, t: [C.t[0] - w[0], C.t[1] - w[1]] };
}

/**
 * Erklärung einer Gitterkopie: Das Element ist das Vorbild V, um den Gittervektor t verschoben,
 * C = t ∘ V ∘ t⁻¹. Fähnchen: V bringt 0 nach 1; t verschiebt beide nach 2 und 3; C bringt 2
 * nach 3. Wege: V, t (von 0 und von 1), C.
 */
function copyData(g: Group, key_: string, e: { element: OpElement, depth: number }, v: { key_: string, element: OpElement, op: Op, t: Vec2 }, p: Vec2, n: number, M: Metric): ExplanationCopy {
  const T = translation(v.t);
  const V = v.op;
  const C = compose(T, compose(V, invers(T)));
  const pathsFrom = (s: Vec2): Record<string, Path> => {
    const s1 = applyTo(V, s); const s2 = applyTo(T, s);
    return { V: way(V, s, M), T0: way(T, s, M), T1: way(T, s1, M), C: way(C, s2, M) };
  };
  const centre = cart(M, [n / 2, n / 2]);
  const p0 = p.map(mod1);
  let best: { s: Vec2, cost: number } | null = null;
  for (const z of g.centr) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const s: Vec2 = [p0[0] + i + z[0], p0[1] + j + z[1]];
    const points = [s];
    for (const w of Object.values(pathsFrom(s))) for (const t of w.parts) points.push(t[t.length - 1], t[Math.floor(t.length / 2)]);
    const cost = points.reduce((sum, q) => { const c = cart(M, q); return sum + (c[0] - centre[0]) ** 2 + (c[1] - centre[1]) ** 2; }, 0);
    if (!best || cost < best.cost - 1e-12) best = { s, cost };
  }
  const start = (best as { s: Vec2 }).s; // die Schleife läuft mindestens einmal
  return {
    art: 'copy', key_, element: e.element, depth: e.depth, C, V, t: v.t, T,
    model_: { key_: v.key_, element: v.element }, chain: [], start, paths: pathsFrom(start), generators: false,
  };
}

/**
 * Daten der Erklärung eines Elements (Schlüssel aus derivation.ts) in den Zellen [0, n]²:
 * C = A ∘ B (zuerst B, dann A), die Herleitungskette und der Startpunkt des Fähnchens. Der
 * Startpunkt ist ein Gitterbild des Objekts p, bei dem Start, B(Start) und C(Start) möglichst
 * nahe an der Mitte der Zellen liegen. null, wenn das Element nicht bekannt ist.
 */
export function explanationData(g: Group, key_: string, p: Vec2, n: number, M: Metric): Explanation | null {
  const e = derivation(g).elements.get(key_);
  if (!e) return null;
  const v = model_(g, e.element);
  if (v) return copyData(g, key_, e, v, p, n, M);
  const chain = reasoning(g, e.key_);
  const first_ = chain[0];
  const C = e.op; const A = first_.a; const B = first_.b;
  const generators = B.R[0][0] === 1 && B.R[1][1] === 1 && !B.R[0][1] && !B.R[1][0] && !B.t[0] && !B.t[1];
  const pathsFrom = (s: Vec2): Record<string, Path> => {
    const sB = applyTo(B, s);
    return generators ? { C: way(C, s, M) } : { B: way(B, s, M), A: way(A, sB, M), C: way(C, s, M) };
  };
  const centre = cart(M, [n / 2, n / 2]);
  const p0 = p.map(mod1);
  let best: { s: Vec2, cost: number } | null = null;
  for (const z of g.centr) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const s: Vec2 = [p0[0] + i + z[0], p0[1] + j + z[1]];
    // Stellen, Zwischenbilder und die Mitten der Wege möglichst nahe an der Mitte der Zellen
    const points = [s];
    for (const w of Object.values(pathsFrom(s))) {
      for (const t of w.parts) points.push(t[t.length - 1], t[Math.floor(t.length / 2)]);
    }
    const cost = points.reduce((sum, q) => {
      const c = cart(M, q); return sum + (c[0] - centre[0]) ** 2 + (c[1] - centre[1]) ** 2;
    }, 0);
    if (!best || cost < best.cost - 1e-12) best = { s, cost };
  }
  const start = (best as { s: Vec2 }).s; // die Schleife läuft mindestens einmal
  return { key_, element: e.element, depth: e.depth, C, A, B, chain, start, paths: pathsFrom(start), generators };
}

/**
 * Element einer Operation als SVG (Drehpunkt oder Linie über den sichtbaren Bereich).
 */
function opElementSVG(g: Group, op: Op, A: View, color: string, paper: string, n: number, wide: boolean = false) {
  const el = elementOfOp(g, op);
  if (!el) return '';
  if (el.type === 'rot') {
    const q = A.toImage(el.point);
    return `<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${wide ? 17 : 14}" fill="none" stroke="${color}" stroke-width="3"/>${rotSymbol(el.n, q, color, paper)}`;
  }
  const s = clipLine(el.point, el.direction, [-1.5, -1.5, n + 1.5, n + 1.5]);
  if (!s) return '';
  const [p, q] = s.map(A.toImage);
  return `${lineSVG(p, q, 'mirror', color, wide ? 11 : 8).replace('<line', '<line stroke-opacity="0.25"')}${lineSVG(p, q, el.type, color, 3)}`;
}

/** Gestrichelter Weg durch Bildpunkte mit Pfeilspitze am Ende (Spitze etwas vor dem Ziel). */
function pathSVG(points: Vec2[], color: string) {
  const z = points[points.length - 1];
  let i = points.length - 2;
  while (i > 0 && Math.hypot(z[0] - points[i][0], z[1] - points[i][1]) < 14) i--;
  const v = [z[0] - points[i][0], z[1] - points[i][1]]; const l = Math.hypot(...v);
  if (l < 4) return '';
  const ux = v[0] / l; const uy = v[1] / l;
  const e = [z[0] - 8 * ux, z[1] - 8 * uy];
  const tip: Vec2[] = [[e[0], e[1]], [e[0] - 9 * ux + 4.5 * uy, e[1] - 9 * uy - 4.5 * ux], [e[0] - 9 * ux - 4.5 * uy, e[1] - 9 * uy + 4.5 * ux]];
  const line: Vec2[] = [...points.slice(0, i + 1), [e[0] - 6 * ux, e[1] - 6 * uy]];
  return `<polyline points="${line.map(pt).join(' ')}" fill="none" stroke="${color}" stroke-width="2.2" stroke-dasharray="5 4"/>`
    + `<polygon points="${tip.map(pt).join(' ')}" fill="${color}"/>`;
}

/**
 * Weg des Fähnchens von s unter einer Operation, so wie sie wirkt (Bruchkoordinaten):
 * Translation gerade; Drehung als Bogen um den Drehpunkt; Spiegelung senkrecht zur Linie;
 * Gleitspiegelung in zwei Teilen, zuerst gespiegelt (Zwischenbild), dann um die
 * Gleitkomponente parallel zur Linie verschoben. teile: Liste von Punktfolgen;
 * zwischen: { p, op } Zwischenbild der Gleitspiegelung oder null.
 */
export function way(op: Op, s: Vec2, M: Metric): Path {
  const target_ = applyTo(op, s);
  const det = op.R[0][0] * op.R[1][1] - op.R[0][1] * op.R[1][0];
  if (det < 0) {
    const m = mirrorPart(op);
    if (!m) return { parts: [[s, target_]], between: null };
    const sm = applyTo(m, s);
    return { parts: [[s, sm], [sm, target_]], between: { p: sm, op: m } };
  }
  const isT = op.R[0][0] === 1 && op.R[1][1] === 1 && !op.R[0][1] && !op.R[1][0];
  if (isT) return { parts: [[s, target_]], between: null };
  // Drehpunkt: (I − R) c = t; Bogen kartesisch um den Drehwinkel
  const a = 1 - op.R[0][0]; const b = -op.R[0][1]; const c = -op.R[1][0]; const d = 1 - op.R[1][1];
  const D = a * d - b * c;
  const cc = cart(M, [(d * op.t[0] - b * op.t[1]) / D, (a * op.t[1] - c * op.t[0]) / D]);
  const cs = cart(M, s);
  const K = cartMatrix(M, op.R);
  const theta = Math.atan2(K[1][0], K[0][0]);
  const N = 32;
  const arc = Array.from({ length: N + 1 }, (_, k) => {
    if (k === N) return target_;
    const w = (theta * k) / N; const x = cs[0] - cc[0]; const y = cs[1] - cc[1];
    return fractionOf(M, ([cc[0] + Math.cos(w) * x - Math.sin(w) * y, cc[1] + Math.sin(w) * x + Math.cos(w) * y] as Cartesian<Vec2>));
  });
  return { parts: [arc], between: null };
}

/** Marke auf halber Länge eines Weges (Bildpunkte): Kreis mit Buchstabe der Operation. */
function pathMarker(parts: Vec2[][], color: string, paper: string, text: string) {
  const pts_ = parts.flat();
  const seg = pts_.slice(1).map((q, i) => Math.hypot(q[0] - pts_[i][0], q[1] - pts_[i][1]));
  let rest = seg.reduce((x, y) => x + y, 0) / 2;
  let m = pts_[0];
  for (let i = 0; i < seg.length; i++) {
    if (rest <= seg[i] && seg[i] > 0) { const u = rest / seg[i]; m = [pts_[i][0] + u * (pts_[i + 1][0] - pts_[i][0]), pts_[i][1] + u * (pts_[i + 1][1] - pts_[i][1])]; break; }
    rest -= seg[i];
  }
  return `<circle cx="${f2(m[0])}" cy="${f2(m[1])}" r="10" fill="${paper}" stroke="${color}" stroke-width="1.6"/><text x="${f2(m[0])}" y="${f2(m[1] + 0.5)}" font-family="IBM Plex Sans, sans-serif" font-size="12" font-weight="700" fill="${color}" text-anchor="middle" dominant-baseline="middle">${text}</text>`;
}

/**
 * Überlagerung der Erklärung in Tafel A. phase 0: Ausgangsobjekt; 1: zuerst B; 2: dann A;
 * 3: zusammen: C. Die Wege zeigen, wie die Operation wirkt (weg), beschriftet mit dem
 * Buchstaben der Operation; die Stellen des Fähnchens sind nummeriert: 0 Ausgangsobjekt,
 * 1 nach B, 2 nach A (bei einer Erzeugenden: 1 nach C).
 */
function explanationSVG(g: Group, M: Metric, A: View, d: Explanation, phase: number, colors: Colors, form: string, n: number) {
  if (d.art === 'copy') return copySVG(g, M, A, d, phase, colors, form, n);
  const parts = ['<g class="explanation">'];
  const fB = colors.fc3; const fA = colors.fc4; const fC = colors.accent;
  // Elemente: C hervorgehoben, A und B in ihren Farben (Translationen als Pfeil)
  parts.push(opElementSVG(g, d.C, A, fC, colors.paper, n, true));
  if (phase >= 1 && !d.generators) parts.push(opElementSVG(g, d.B, A, fB, colors.paper, n));
  if (phase >= 2 && !d.generators) parts.push(opElementSVG(g, d.A, A, fA, colors.paper, n));
  const s = d.start; const sB = applyTo(d.B, s); const sC = applyTo(d.C, s);
  const flag = (p: Vec2, op: Op, color: string) => objectSVG(form, A.toImage(p), cartMatrix(M, op.R), op.R[0][0] * op.R[1][1] - op.R[0][1] * op.R[1][0] > 0, color, colors.paper, 1.15);
  const id: Op = { R: [[1, 0], [0, 1]], t: [0, 0] };
  // Weg einer Operation: Zwischenbild blass, Teilwege mit Pfeil, Buchstabe auf halber Länge. Abgeblendet (blass)
  // wird nur der Weg; der Buchstabe bleibt lesbar (Kontrast, Leitfaden Abschn. 5.4, #114).
  const pathSVGfrom = (w: Path, color: string, name: string, pale: boolean = false) => {
    const image = w.parts.map((t) => t.map(A.toImage));
    const way = `${w.between ? `<g opacity="0.45">${flag(w.between.p, w.between.op, color)}</g>` : ''}${image.map((t) => pathSVG(t, color)).join('')}`;
    return `<g class="way way-${name.toLowerCase()}">${pale ? `<g opacity="0.35">${way}</g>` : way}${pathMarker(image, color, colors.paper, name)}</g>`;
  };
  // Nummer einer Stelle, links oberhalb des Fähnchens
  const number_ = (p: Vec2, text: string, color: string) => {
    const q = A.toImage(p); const x = q[0] - 22; const y = q[1] - 20;
    return `<g class="spot"><circle cx="${f2(x)}" cy="${f2(y)}" r="8.5" fill="${color}"/><text x="${f2(x)}" y="${f2(y + 0.5)}" font-family="IBM Plex Sans, sans-serif" font-size="11" font-weight="700" fill="${colors.paper}" text-anchor="middle" dominant-baseline="middle">${text}</text></g>`;
  };
  // in der Gesamtansicht treten die Wege von B und A hinter den Weg unter C zurück
  if (phase >= 1 && !d.generators) parts.push(pathSVGfrom(d.paths.B, fB, 'B', phase >= 3));
  if (phase >= 2 && !d.generators) parts.push(pathSVGfrom(d.paths.A, fA, 'A', phase >= 3));
  if (phase >= 3) parts.push(pathSVGfrom(d.paths.C, fC, 'C'));
  // Fähnchen und Stellen
  parts.push(flag(s, id, colors.ink));
  const q0 = A.toImage(s);
  parts.push(`<circle cx="${f2(q0[0])}" cy="${f2(q0[1])}" r="16" fill="none" stroke="${colors.ink}" stroke-width="1.5" stroke-dasharray="3 2.5"/>`);
  parts.push(number_(s, '0', colors.ink));
  if (phase >= 1 && !d.generators) { parts.push(flag(sB, d.B, fB)); parts.push(number_(sB, '1', fB)); }
  if (d.generators ? phase >= 3 : phase >= 2) {
    parts.push(flag(sC, d.C, d.generators ? fC : fA));
    parts.push(number_(sC, d.generators ? '1' : '2', d.generators ? fC : fA));
  }
  if (phase >= 3) {
    const qc = A.toImage(sC);
    parts.push(`<circle cx="${f2(qc[0])}" cy="${f2(qc[1])}" r="18" fill="none" stroke="${fC}" stroke-width="2.2"/>`);
  }
  parts.push('</g>');
  return parts.join('');
}

/**
 * Überlagerung für eine Gitterkopie. phase 0: Ausgangsobjekt; 1: Vorbild V (0 → 1);
 * 2: um t verschoben (0 → 2, 1 → 3); 3: C bringt 2 nach 3.
 */
function copySVG(g: Group, M: Metric, A: View, d: ExplanationCopy, phase: number, colors: Colors, form: string, n: number) {
  const parts = ['<g class="explanation">'];
  const fV = colors.fc3; const fT = colors.fc4; const fC = colors.accent;
  parts.push(opElementSVG(g, d.C, A, fC, colors.paper, n, true));
  if (phase >= 1) parts.push(opElementSVG(g, d.V, A, fV, colors.paper, n));
  const s0 = d.start; const s1 = applyTo(d.V, s0); const s2 = applyTo(d.T, s0); const s3 = applyTo(d.T, s1);
  const id: Op = { R: [[1, 0], [0, 1]], t: [0, 0] };
  const flag = (p: Vec2, op: Op, color: string) => objectSVG(form, A.toImage(p), cartMatrix(M, op.R), op.R[0][0] * op.R[1][1] - op.R[0][1] * op.R[1][0] > 0, color, colors.paper, 1.15);
  // abgeblendet (blass) wird nur der Weg, nicht der Buchstabe (wie in erklaerungSVG)
  const pathSVGfrom = (w: Path, color: string, name: string, cls: string, pale: boolean = false) => {
    const image = w.parts.map((t) => t.map(A.toImage));
    const way = `${w.between ? `<g opacity="0.45">${flag(w.between.p, w.between.op, color)}</g>` : ''}${image.map((t) => pathSVG(t, color)).join('')}`;
    return `<g class="way way-${cls}">${pale ? `<g opacity="0.35">${way}</g>` : way}${pathMarker(image, color, colors.paper, name)}</g>`;
  };
  const number_ = (p: Vec2, text: string, color: string) => {
    const q = A.toImage(p); const x = q[0] - 22; const y = q[1] - 20;
    return `<g class="spot"><circle cx="${f2(x)}" cy="${f2(y)}" r="8.5" fill="${color}"/><text x="${f2(x)}" y="${f2(y + 0.5)}" font-family="IBM Plex Sans, sans-serif" font-size="11" font-weight="700" fill="${colors.paper}" text-anchor="middle" dominant-baseline="middle">${text}</text></g>`;
  };
  const dim = phase >= 3;
  if (phase >= 1) parts.push(pathSVGfrom(d.paths.V, fV, 'V', 'v', dim));
  if (phase >= 2) { parts.push(pathSVGfrom(d.paths.T0, fT, 't', 't', dim)); parts.push(pathSVGfrom(d.paths.T1, fT, 't', 't', dim)); }
  if (phase >= 3) parts.push(pathSVGfrom(d.paths.C, fC, 'C', 'c'));
  parts.push(flag(s0, id, colors.ink));
  const q0 = A.toImage(s0);
  parts.push(`<circle cx="${f2(q0[0])}" cy="${f2(q0[1])}" r="16" fill="none" stroke="${colors.ink}" stroke-width="1.5" stroke-dasharray="3 2.5"/>`);
  parts.push(number_(s0, '0', colors.ink));
  if (phase >= 1) { parts.push(flag(s1, d.V, fV)); parts.push(number_(s1, '1', fV)); }
  if (phase >= 2) {
    parts.push(flag(s2, id, fT)); parts.push(number_(s2, '2', fT));
    parts.push(flag(s3, d.V, fT)); parts.push(number_(s3, '3', fT));
  }
  if (phase >= 3) {
    const q3 = A.toImage(s3);
    parts.push(`<circle cx="${f2(q3[0])}" cy="${f2(q3[1])}" r="18" fill="none" stroke="${fC}" stroke-width="2.2"/>`);
  }
  parts.push('</g>');
  return parts.join('');
}

/**
 * Tafel B: Muster. Ein quadratischer Ausschnitt des unendlichen Musters, die Elementarzelle
 * hervorgehoben, Symmetrieelemente wahlweise.
 * @param optionen feld: Breite / Höhe, siehe feldRahmen
 */
export function panelB(id: string, z: AppState, colors: Colors, { k = 1, field: field = 1 }: { k?: number, field?: number } = {}): { svg: string, view: View, viewBox: string } {
  const g = groupOf(id);
  const sys = g.data.system;
  const M = metric(z.lattice[sys]);
  const centre = cart(M, [0.5, 0.5]);
  // Tapete: ohne Zelle und Elemente, alles in einer Farbe; Ausschnitt und Grösse wie sonst, damit
  // das Umschalten nichts verschiebt (mehr zeigen: Vergrösserung unter 1)
  const wallpaper = !!z.wallpaper;
  // Vergrösserung zoomB: kleinerer Ausschnitt, Objekte im selben Verhältnis grösser
  const zoom = z.zoomB ?? 1;
  const w = (PATTERN_WIDTH * Math.max(1, z.lattice[sys].ba)) / zoom;
  const box: Box = [centre[0] - w / 2, centre[1] - w / 2, centre[0] + w / 2, centre[1] + w / 2];
  const { above, viewBox, frame } = fieldFrame(field);
  const A = { ...view(M, box, 520, 10), above };
  const scaleObject = objectScale(M, A, z.objectSize ?? 1, k);
  // Bruchkoordinaten der Ecken des Ausschnitts: ganzzahliger Bereich, der ihn abdeckt, erweitert um
  // die Grösse des Objekts (ein Objekt mit Fuss ausserhalb kann ins Bild ragen)
  const r = (REACH * scaleObject) / A.s;
  const ext = [fractionOf(M, ([r, 0] as Cartesian<Vec2>)), fractionOf(M, ([0, r] as Cartesian<Vec2>))].reduce((m, v) => Math.max(m, Math.abs(v[0]), Math.abs(v[1])), 0) * 2;
  const [ux, uy] = [above[0] / A.s, above[1] / A.s];
  const corners = ([[box[0] - ux, box[1] - uy], [box[2] + ux, box[1] - uy], [box[0] - ux, box[3] + uy], [box[2] + ux, box[3] + uy]] as Cartesian<Vec2>[]).map((c) => fractionOf(M, c));
  const lo = Math.floor(Math.min(...corners.flat()) - ext) - 1; const hi = Math.ceil(Math.max(...corners.flat()) + ext) + 1;
  const parts = [`<defs><clipPath id="viewport"><rect ${frame} rx="6"/></clipPath></defs>`,
    `<rect x="${f2(-above[0])}" y="${f2(-above[1])}" width="${f2(520 + 2 * above[0])}" height="${f2(520 + 2 * above[1])}" fill="${colors.paper}"/>`, '<g clip-path="url(#viewport)">'];
  if (!wallpaper) parts.push(`<polygon points="${cellPoly(A, 0, 0)}" fill="${colors.crystal}" fill-opacity="0.35" stroke="${colors.accent}" stroke-width="2"/>`);
  if (z.patternElements && !wallpaper) {
    const e = elementsInRange(g, 1);
    const all: ElementSelection = { rotationPoints: [], lines: [] };
    for (let i = lo; i < hi; i++) for (let j = lo; j < hi; j++) {
      for (const d of e.rotationPoints) all.rotationPoints.push({ ...d, point: [d.point[0] + i, d.point[1] + j] });
      for (const l of e.lines) all.lines.push({ ...l, segment: (l.segment.map((q) => [q[0] + i, q[1] + j]) as [Vec2, Vec2]) });
    }
    parts.push(elementsSVG(g, all, A, colors, z.colors, { k }));
  }
  const monochrome = wallpaper ? colors.upper : null;
  parts.push(drawingSVG(g, A, z, lo, hi, colors, monochrome, true));
  if (z.object) parts.push(objectsSVG(g, M, A, z.point, lo, hi, z.form, colors, scaleObject, undefined, wallpaper ? () => (monochrome as string) : null, true));
  parts.push('</g>');
  parts.push(`<rect ${frame} rx="6" fill="none" stroke="${colors.line}" stroke-width="1"/>`);
  return { svg: parts.join(''), view: A, viewBox };
}
