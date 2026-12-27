// Modi „Gitter und Basis“ (Konzept §3.2) und „Muster entwerfen“ (Konzept „Muster entwerfen“, Abschn. 3.3): Tafeln und
// Kenndaten, ohne DOM.
// Struktur = Gitter (b/a, γ wie metrik()) und Basis aus Motiven (motive.ts). Die Symmetrie wird
// mit bestimme() (bestimmung.ts) bestimmt; Tafel A zeigt die Struktur mit konventioneller Zelle,
// Symmetrieelementen und asymmetrischer Einheit der gefundenen Gruppe, Tafel B einen grösseren
// Ausschnitt.

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { metric, cart, fractionOf, view, elementsInRange, elementsSVG, aeFilling, copies, zoomViewport, ornamentSVG, ornamentCentre, ORNAMENT_UNIT, f2, pt, fieldFrame } from './zeichnung.ts';
import { group, pos, mod1 } from './symmetrie.ts';
import { determine } from './bestimmung.ts';
import { MOTIFS, motifCart, localCart, structurePoints } from './motive.ts';
import { notFittingPosition, imagesWithOperation, overlay } from './bahnen.ts';
import { vectorText } from './herkunft-text.ts';
import { coordText, posHTML, symbolHTML } from './text.ts';
import { schoenfliesHTML } from './symbole.ts';
import { SYSTEMS, BRAVAIS } from './ebenengruppen.ts';

import type { Vec2, Mat2, Cartesian, Degrees } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Metric, View, Colors } from './zeichnung.ts';
import type { BasisEntry, Structure } from './motive.ts';
import type { Determination } from './bestimmung.ts';
/** Bereich [[lo, hi], [lo, hi]] in Bruchkoordinaten. */
export type Area = [[number, number], [number, number]];
/**
 * Was Tafel A zeigt; farben: Symmetrieelemente in den Farben der Blickrichtungen, k: Grösse der Symbole, fuell: die
 * asymmetrische Einheit der bestimmten Gruppe mit allen Bildern gefüllt, zoom: Zoom von Tafel A mit der Mitte des
 * Ausschnitts (Bruchkoordinaten der gegebenen Zelle; ohne Angabe die ganze Ansicht, #162).
 */
export type Display = { elemente?: boolean, zelle?: boolean, ae?: boolean, bindungen?: boolean, farben?: boolean, k?: number, fuell?: boolean, zoom?: { factor: number, centre: Vec2 } | null };


/** Farben der Atomsorten (Motivfarben). */
export const motifColors = (f: Colors) => [f.upper, f.accent2, f.dir[1], f.dir[0]];

/**
 * Die gezeichneten Striche des Entwurfs mit allen Operationen der Gruppe im Bereich [lo, hi]², je in der Farbe ihrer
 * Atomsorte (wie die Motive); Spiegelbilder bekommen keine eigene Farbe. A: Ansicht der Zelle, in der g gilt. @param width Strichbreite in Bildpunkten
 */
export function strokeSVG(g: import('./symmetrie.ts').Group, A: View, strokes: import('./motive.ts').Stroke[], lo: number, hi: number, colors: Colors, width: number) {
  const cs = motifColors(colors);
  const parts: string[] = [];
  for (const s of strokes) {
    if (s.points.length < 2) continue;
    for (const k of copies(g, s.points, lo, hi)) {
      const d = k.points.map((p, i) => `${i ? 'L' : 'M'}${pt(A.toImage(p))}`).join('');
      parts.push(`<path d="${d}" fill="none" stroke="${cs[s.farbe] ?? cs[0]}" stroke-width="${f2(width)}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  }
  return parts.length ? `<g class="striche">${parts.join('')}</g>` : '';
}

/** Symmetrie der Struktur st = { ba, gamma, basis }: Ergebnis von bestimme() oder null. */
export function structureSymmetry(st: Structure) {
  if (!st.basis.length) return null;
  // Zwischenspeicher: dieselbe Struktur wird je Änderung mehrfach bestimmt (Tafel, Kenndaten, Bedienung); die
  // Bestimmung ist der teuerste Schritt (docs/entscheidungen-bis-2026-12.md, „Muster entwerfen“, Grenze)
  const key_ = JSON.stringify([st.ba, st.gamma, st.basis]);
  const alt = LAST.find((x) => x.key_ === key_);
  if (alt) return alt.r;
  const M = metric(st);
  const r = determine({ a: M.a, b: M.b, points: structurePoints(st) });
  LAST.unshift({ key_, r });
  LAST.length = Math.min(LAST.length, 4);
  return r;
}
/**
 * Die gewählte Gruppe eines Entwurfs als Ergebnis wie von bestimme(): konventionelle Zelle = gegebene Zelle, Ursprung
 * bei 0, 0 (die Gruppe steht im Entwurf in der Aufstellung nach ITA). Damit zeichnen Tafel A und B den Entwurf mit
 * denselben Bausteinen wie eine bestimmte Struktur; die Punkte der Struktur fehlen (nichts wird bestimmt).
 */
export function fixedDetermination(en: { ba: number, gamma: Degrees, gruppe: string }): Determination {
  const g = group(en.gruppe); const M = metric(en);
  return { symbol: en.gruppe, gruppe: g.data, ordering: g.ordering, system: g.data.system, a: M.a, b: M.b, zelle: [[1, 0], [0, 1]], origin: [0, 0], points: [], primitive: 1 };
}
/** Zuletzt bestimmte Strukturen (höchstens 4). Das Ergebnis wird nirgends verändert. */
const LAST: { key_: string, r: Determination | null }[] = [];

/** Bruchkoordinaten (gegebene Zelle) eines Punktes x in der konventionellen Zelle des Ergebnisses. */
export const fromConventional: (r: Determination, x: Vec2) => Vec2 = (r, x) => [r.origin[0] + r.zelle[0][0] * x[0] + r.zelle[0][1] * x[1], r.origin[1] + r.zelle[1][0] * x[0] + r.zelle[1][1] * x[1]];
/** Umgekehrt: Punkt p (gegebene Zelle) in Bruchkoordinaten der konventionellen Zelle, ohne Reduktion auf [0, 1). */
function convRaw(r: Determination, p: Vec2): Vec2 {
  const Z = r.zelle; const d = Z[0][0] * Z[1][1] - Z[0][1] * Z[1][0];
  const v = [p[0] - r.origin[0], p[1] - r.origin[1]];
  return [(Z[1][1] * v[0] - Z[0][1] * v[1]) / d, (-Z[1][0] * v[0] + Z[0][0] * v[1]) / d];
}
/** Umgekehrt: Lage p (gegebene Zelle) in der konventionellen Zelle, in [0, 1). */
export function inConventional(r: Determination, p: Vec2): Vec2 {
  return (convRaw(r, p).map(mod1) as Vec2);
}
/**
 * Bereich [lo, hi]² in Bruchkoordinaten der konventionellen Zelle, der das ganze Bild der Ansicht A (gegebene Zelle)
 * abdeckt; für die Bilder der asymmetrischen Einheit.
 */
function convRange(r: Determination, A: View): [number, number] {
  const [dx, dy] = A.above ?? [0, 0];
  const all = ([[-dx, -dy], [A.groesse + dx, -dy], [-dx, A.groesse + dy], [A.groesse + dx, A.groesse + dy]] as Vec2[]).flatMap((q) => convRaw(r, A.fromImage(q)));
  return [Math.floor(Math.min(...all)) - 1, Math.ceil(Math.max(...all)) + 1];
}

/**
 * Ein Motiv als SVG, an der Lage p (Bruchkoordinaten der gegebenen Zelle).
 */
export function motifSVG(e: BasisEntry, p: Vec2, A: View, M: Metric, color: string, paper: string, { auswahl: selection = false }: { auswahl?: boolean } = {}) {
  const d = MOTIFS[e.motiv];
  const image = (c: Cartesian<Vec2>) => { const f = fractionOf(M, c); return A.toImage([p[0] + f[0], p[1] + f[1]]); };
  const q = motifCart(e).map((x) => image(x.c));
  const centre = A.toImage(p);
  const s = (e.groesse ?? d.groesse) * A.s;
  let svg;
  if (d.form === 'kreis') svg = `<circle cx="${f2(centre[0])}" cy="${f2(centre[1])}" r="${f2(s)}" fill="${color}" stroke="${paper}" stroke-width="1"/>`;
  else if (d.form === 'fahne') {
    svg = `<line x1="${f2(q[0][0])}" y1="${f2(q[0][1])}" x2="${f2(q[1][0])}" y2="${f2(q[1][1])}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>`
      + `<polygon points="${[q[1], q[2], q[3]].map(pt).join(' ')}" fill="${color}"/>`;
  } else if (d.form === 'ornament') {
    // Pfade des Ornaments: Bildpunkte um dessen Mitte, in lokale Einheiten, dann wie die Punkte des Motivs
    const [mx, my] = ornamentCentre((d.ornament as string));
    svg = ornamentSVG((d.ornament as string), ([x, y]) => image(localCart(e, [(x - mx) / ORNAMENT_UNIT, (y - my) / ORNAMENT_UNIT])), color, paper, s / ORNAMENT_UNIT);
  } else if (d.form === 'stab') {
    // Abgerundetes Stäbchen durch die Endpunkte (lokal ±1, 0) und die Seiten (0, ±0,32): Halbkreise mit Radius 0,32
    // um (±0,68, 0), dazwischen gerade Seiten
    const rad = ((e.winkel ?? 0) * Math.PI) / 180; const g = e.groesse ?? d.groesse;
    const r = 0.32; const n = 14;
    const local: [number, number][] = [];
    for (const [cx, w0] of ([[1 - r, -Math.PI / 2], [-(1 - r), Math.PI / 2]] as [number, number][])) {
      for (let k = 0; k <= n; k++) { const w = w0 + (Math.PI * k) / n; local.push([cx + r * Math.cos(w), r * Math.sin(w)]); }
    }
    const outline_ = local.map(([u, v]) => image(([g * (Math.cos(rad) * u - Math.sin(rad) * v), g * (Math.sin(rad) * u + Math.cos(rad) * v)] as Cartesian<Vec2>)));
    svg = `<polygon points="${outline_.map(pt).join(' ')}" fill="${color}" fill-opacity="0.9" stroke="${paper}" stroke-width="0.8"/>`;
  } else svg = `<polygon points="${q.map(pt).join(' ')}" fill="${color}" fill-opacity="${d.opacity ?? 0.9}" stroke="${paper}" stroke-width="0.8" stroke-linejoin="round"/>`;
  if (selection) svg += `<circle cx="${f2(centre[0])}" cy="${f2(centre[1])}" r="${f2(Math.max(14, s * 1.35))}" fill="none" stroke="${color}" stroke-width="1.8" stroke-dasharray="3 2.5"/>`;
  return svg;
}

/**
 * Kleines Bild eines Motivs für die Motivauswahl (quadratisch, Seitenlänge SYMBOL px), in der Grösse so, dass jedes
 * Motiv das Feld füllt; die Farben dürfen CSS-Variablen sein.
 */
export function motifSymbol(motif: string, color: string, paper: string) {
  const M = metric({ ba: 1, gamma: (90 as Degrees) });
  const A = view(M, [0, 0, 1, 1], SYMBOL, 0);
  // das Atom ist ein Kreis mit Radius groesse · s, die übrigen Motive reichen etwa eine Einheit weit
  const size = MOTIFS[motif].form === 'kreis' ? 0.2 : 0.4;
  // die Mitte des Rechtecks um die Punkte in die Mitte des Felds: Das Fähnchen liegt mit dem Fuss auf der Lage und ragt
  // zwei Einheiten nach oben; auf die Mitte gesetzt, läge die Fahne ausserhalb des Felds
  const f = motifCart({ motiv: motif, groesse: size }).map((q) => fractionOf(M, q.c));
  const means = (i: number) => (Math.min(...f.map((q) => q[i])) + Math.max(...f.map((q) => q[i]))) / 2;
  const p = ([0.5 - means(0), 0.5 - means(1)] as Vec2);
  return `<svg class="motivsym" width="${SYMBOL}" height="${SYMBOL}" viewBox="0 0 ${SYMBOL} ${SYMBOL}" aria-hidden="true" focusable="false">${motifSVG({ motiv: motif, p, groesse: size }, p, A, M, color, paper)}</svg>`;
}
/** Seitenlänge des Symbols eines Motivs in der Auswahl, in Bildpunkten. */
const SYMBOL = 30;

/** Bereich der Bruchkoordinaten (gegebene Zelle), den das Bild der Ansicht A zeigt, mit Rand. */
function imageRange(A: View, edge = 0.3): Area {
  const corners = ([[0, 0], [A.groesse, 0], [0, A.groesse], [A.groesse, A.groesse]] as Vec2[]).map((q) => A.fromImage(q));
  return ([0, 1].map((i) => [Math.min(...corners.map((e) => e[i])) - edge, Math.max(...corners.map((e) => e[i])) + edge]) as Area);
}

/**
 * Alle Gitterbilder der Basis im Bereich [[lo, hi], [lo, hi]] (Bruchkoordinaten der gegebenen Zelle).
 * @param selection Nummer des ausgewählten Basiseintrags
 */
function basisSVG(st: Structure, A: View, M: Metric, range: Area, colors: Colors, selection: number | null = null) {
  const f = motifColors(colors);
  const [[lo0, hi0], [lo1, hi1]] = range;
  const out: string[] = [];
  st.basis.forEach((e, k) => {
    const p0 = e.p.map(mod1);
    // Ausdehnung des Motivs in Bruchkoordinaten: Kopien, deren Mitte knapp ausserhalb liegt,
    // ragen bei grossen Motiven (z. B. Ziegel) noch ins Bild
    const r = [0, 1].map((n) => Math.max(0, ...motifCart(e).map((q) => Math.abs(fractionOf(M, q.c)[n]))));
    const [a0, b0, a1, b1] = [lo0 - r[0], hi0 + r[0], lo1 - r[1], hi1 + r[1]];
    for (let i = Math.floor(a0) - 1; i <= Math.ceil(b0); i++) for (let j = Math.floor(a1) - 1; j <= Math.ceil(b1); j++) {
      const p: Vec2 = [p0[0] + i, p0[1] + j];
      if (p[0] < a0 || p[0] > b0 || p[1] < a1 || p[1] > b1) continue;
      out.push(motifSVG(e, p, A, M, f[(e.farbe ?? 0) % f.length], colors.paper, { auswahl: selection === k && !i && !j }));
    }
  });
  return out.join('');
}

/**
 * Bindungen zwischen nächsten Nachbarn: Linien zwischen den Mitten der Atome (Motiv „Atom“),
 * deren Abstand höchstens 5 % über dem kleinsten Abstand zweier Atome liegt. Die Bindungen werden
 * einmal in der periodischen Zelle bestimmt (je Atom der Basis die Partner mit Gitterverschiebung)
 * und dann auf die Gitterbilder im Bereich übertragen; der Aufwand wächst so nur linear mit der
 * Zahl der Atome im Bild.
 */
export function bondsBasis(st: Structure, M: Metric): { k: number, l: number, t: Vec2, from: number[], nach: number[] }[] {
  const atoms = st.basis.filter((e) => e.motiv === 'atom').map((e) => e.p.map(mod1));
  if (!atoms.length) return [];
  const a = cart(M, [1, 0]); const b = cart(M, [0, 1]);
  const area = Math.abs(a[0] * b[1] - a[1] * b[0]);
  if (!(area > 1e-12)) return [];
  const distance = (k: number, l: number, t: Vec2) => {
    const c = cart(M, [atoms[l][0] + t[0] - atoms[k][0], atoms[l][1] + t[1] - atoms[k][1]]);
    return Math.hypot(c[0], c[1]);
  };
  // obere Schranke für den kleinsten Abstand: kürzester Gittervektor unter (±1, ±1)
  const L = Math.min(Math.hypot(...a), Math.hypot(...b), Math.hypot(a[0] + b[0], a[1] + b[1]), Math.hypot(a[0] - b[0], a[1] - b[1]));
  // Bindungen sind höchstens 1,05 L lang; |Bruchkoordinate| ≤ Länge · |reziproker Vektor|, Basisdifferenzen < 1
  const D = 1.05 * L + 1e-9;
  const R = [Math.ceil((D * Math.hypot(...b)) / area) + 1, Math.ceil((D * Math.hypot(...a)) / area) + 1];
  const candidates: { k: number, l: number, t: Vec2, d: number }[] = [];
  for (let k = 0; k < atoms.length; k++) for (let l = k; l < atoms.length; l++) {
    for (let i = -R[0]; i <= R[0]; i++) for (let j = -R[1]; j <= R[1]; j++) {
      // jede Bindung nur einmal: (k, l, t) und (l, k, −t) sind dieselbe
      if (k === l && (i < 0 || (i === 0 && j <= 0))) continue;
      const d = distance(k, l, [i, j]);
      if (d > 1e-6 && d <= D) candidates.push({ k, l, t: [i, j], d });
    }
  }
  const dmin = Math.min(...candidates.map((x) => x.d));
  return candidates.filter((x) => x.d <= dmin * 1.05).map(({ k, l, t }) => ({ k, l, t, from: atoms[k], nach: atoms[l] }));
}

function bondsSVG(st: Structure, A: View, M: Metric, range: Area, color: string) {
  const [[lo0, hi0], [lo1, hi1]] = range;
  const inside = (p: Vec2) => p[0] >= lo0 && p[0] <= hi0 && p[1] >= lo1 && p[1] <= hi1;
  const out: string[] = [];
  for (const { t, from, nach: after_ } of bondsBasis(st, M)) {
    for (let i = Math.floor(lo0) - 1; i <= Math.ceil(hi0); i++) for (let j = Math.floor(lo1) - 1; j <= Math.ceil(hi1); j++) {
      const p: Vec2 = [from[0] + i, from[1] + j];
      const q: Vec2 = [after_[0] + t[0] + i, after_[1] + t[1] + j];
      if (!inside(p) || !inside(q)) continue;
      const u = A.toImage(p); const v = A.toImage(q);
      out.push(`M${f2(u[0])} ${f2(u[1])}L${f2(v[0])} ${f2(v[1])}`);
    }
  }
  return out.length ? `<path d="${out.join('')}" stroke="${color}" stroke-width="1.6" stroke-linecap="round" fill="none"/>` : '';
}

/** Ansicht der konventionellen Zelle: Bruchkoordinaten der konventionellen Zelle → Bild. */
const convView: (A: View, r: Determination) => View = (A, r) => ({ ...A, toImage: (x) => A.toImage(fromConventional(r, x)) });

/**
 * Ist die konventionelle Zelle die gegebene (gleiche Achsen, Ursprung bei 0, 0)? Mit Toleranz: Bei zentrierten
 * Gittern entsteht die Zelle aus der primitiven und trägt Rundungsfehler (z. B. 0,9999999999999999).
 */
export const isGiven = (r: Determination) => [[1, 0], [0, 1]].every((z, i) => z.every((x, j) => Math.abs(r.zelle[i][j] - x) < 1e-9))
  && Math.abs(r.origin[0]) < 1e-9 && Math.abs(r.origin[1]) < 1e-9;

/**
 * Beschriftung der Achsen einer Zelle (Ansicht Az der Zelle): ausserhalb, an den Kantenmitten. Ein Hof in der
 * Papierfarbe hält sie lesbar, wo sie auf Motiven liegen (Kontrast, Leitfaden Abschn. 5.4, #114).
 */
function axesSVG(Az: View, namen: [string, string], color: string, paper: string, size: string) {
  const m = Az.toImage([0.5, 0.5]);
  const mark = (p: Vec2, text: string) => {
    const q = Az.toImage(p); const v = [q[0] - m[0], q[1] - m[1]]; const l = Math.hypot(...v) || 1;
    return `<text x="${f2(q[0] + (14 * v[0]) / l)}" y="${f2(q[1] + (14 * v[1]) / l)}">${text}</text>`;
  };
  const o = Az.toImage([0, 0]);
  return `<g font-family="Source Serif 4, serif" font-style="italic" font-size="${size}" fill="${color}" stroke="${paper}" stroke-width="${f2(Number(size) / 4)}" stroke-linejoin="round" paint-order="stroke" text-anchor="middle" dominant-baseline="middle">${mark([0.36, 0], namen[0])}${mark([0, 0.36], namen[1])}</g>`
    + `<circle cx="${f2(o[0])}" cy="${f2(o[1])}" r="2.6" fill="${color}"/>`;
}

/**
 * Tafel A: die gegebene und die konventionelle Zelle mit der Struktur ringsum, darüber
 * Symmetrieelemente und asymmetrische Einheit der gefundenen Gruppe (in der konventionellen
 * Zelle, wie in ITA). fest: Ansicht, die beim Ziehen gleich bleibt. Rückgabe { svg, ansicht, ergebnis }.
 * @param selection Nummer des ausgewählten Basiseintrags
 * @param given Ergebnis, das statt der Bestimmung gilt (Entwurf: festeBestimmung)
 */
export function structurePanelA(st: Structure, display: Display, colors: Colors, selection: number | null = null, fixed: View | null = null, given: Determination | null | undefined = undefined): { svg: string, view: View, ergebnis: Determination | null } {
  const M = metric(st);
  const r = given === undefined ? structureSymmetry(st) : given;
  let A0 = fixed;
  if (!A0) {
    const corners: Vec2[] = [[0, 0], [1, 0], [0, 1], [1, 1]];
    if (r) for (const c of ([[0, 0], [1, 0], [0, 1], [1, 1]] as Vec2[])) corners.push(fromConventional(r, c));
    const cs = corners.map((p) => cart(M, p));
    const edge = 0.3;
    const box: [number, number, number, number] = [Math.min(...cs.map((c) => c[0])) - edge, Math.min(...cs.map((c) => c[1])) - edge, Math.max(...cs.map((c) => c[0])) + edge, Math.max(...cs.map((c) => c[1])) + edge];
    // Zoom: der Ausschnitt zoom-mal kleiner um die Mitte, ohne Rand (wie Tafel A von „Ebenengruppen“)
    const from_ = display.zoom ? zoomViewport(M, box, 20, display.zoom.factor, display.zoom.centre) : { box, edge: 20 };
    A0 = view(M, from_.box, 520, from_.edge);
  }
  const A = A0;
  const isCell = r && isGiven(r);
  const parts = [`<rect width="520" height="520" fill="${colors.paper}"/>`];
  // Gitter der gegebenen Zellen (dünn) im ganzen Bild
  const [[lo0, hi0], [lo1, hi1]] = imageRange(A, 1);
  const line = (p: Vec2, q: Vec2) => { const [a, b] = [A.toImage(p), A.toImage(q)]; return `<line x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="${colors.line}" stroke-width="1"/>`; };
  for (let i = Math.floor(lo0); i <= Math.ceil(hi0); i++) parts.push(line([i, lo1], [i, hi1]));
  for (let j = Math.floor(lo1); j <= Math.ceil(hi1); j++) parts.push(line([lo0, j], [hi0, j]));
  if (!isCell) {
    // gestrichelt neben der konventionellen Zelle; ohne sie ist die gegebene Zelle die einzige
    const poly = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Vec2[]).map((p) => pt(A.toImage(p))).join(' ');
    parts.push(display.zelle || !r
      ? `<polygon points="${poly}" fill="none" stroke="${colors.muted}" stroke-width="1.4" stroke-dasharray="4 3"/>`
      : `<polygon points="${poly}" fill="none" stroke="${colors.accent}" stroke-width="2.2"/>`);
  }
  if (r) {
    const Ak = convView(A, r);
    const cell = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Vec2[]).map((p) => pt(Ak.toImage(p))).join(' ');
    if (display.ae) {
      const ae = group(r.symbol).ae.map((p) => pt(Ak.toImage(p))).join(' ');
      parts.push(`<polygon points="${ae}" fill="${colors.crystal}" fill-opacity="0.6" stroke="${colors.accent}" stroke-width="1.4" stroke-dasharray="5 3"/>`);
    }
    if (display.fuell) {
      const [lo, hi] = convRange(r, A);
      parts.push(...aeFilling(group(r.symbol), Ak, lo, hi, colors, null, true));
    }
    if (display.zelle) parts.push(`<polygon class="konv-zelle" points="${cell}" fill="none" stroke="${colors.accent}" stroke-width="2.2"/>`);
  }
  if (display.bindungen) parts.push(bondsSVG(st, A, M, imageRange(A), colors.muted));
  if (r && st.striche?.length) {
    const [[a0, a1], [b0, b1]] = imageRange(A);
    parts.push(strokeSVG(group(r.symbol), convView(A, r), st.striche, Math.floor(Math.min(a0, b0)), Math.ceil(Math.max(a1, b1)), colors, 2.6 * Math.min(display.k ?? 1, 1.4)));
  }
  parts.push(basisSVG(st, A, M, imageRange(A), colors, selection));
  // Symmetrieelemente über den Motiven, damit Drehpunkte auf Atomen sichtbar bleiben
  if (r && display.elemente) parts.push(elementsSVG(group(r.symbol), elementsInRange(group(r.symbol), 1), convView(A, r), colors, display.farben, { k: display.k ?? 1 }));
  // Achsen: gegebene Zelle a, b; konventionelle a′, b′ (nur wenn verschieden)
  // Beschriftung der Achsen wie in Tafel A der Ebenengruppen (zeichnung.ts): wächst mit der Symbolgrösse k
  const font = f2(19 * Math.min(display.k ?? 1, 1.4));
  parts.push(axesSVG(A, ['a', 'b'], isCell || !display.zelle ? colors.accent : colors.muted, colors.paper, font));
  if (r && !isCell && display.zelle) parts.push(axesSVG(convView(A, r), ['a′', 'b′'], colors.accent, colors.paper, font));
  return { svg: parts.join(''), view: A, ergebnis: r };
}

/**
 * Tafel B: grösserer Ausschnitt der Struktur, konventionelle Zelle hervorgehoben; zoom > 1 zeigt einen kleineren Ausschnitt grösser.
 * Zelle weglassen (zelle) und Symmetrieelemente über das ganze Muster legen (elemente, im Skript Kap. 8 und mit
 * „Symmetrieelemente im Muster“ der App); richtungsfarben: die Elemente in den Farben ihrer Blickrichtung; fuell: die
 * asymmetrische Einheit der bestimmten Gruppe mit allen Bildern gefüllt, einfarbig (Tapete) in einer Farbe.
 */
export function structurePanelB(st: Structure, colors: Colors, r: Determination | null, zoom: number = 1, { zelle: withCell = true, elemente: elements = false, directionColors = false, fuell: fill = false, monochrome = false, feld: field = 1 }: { zelle?: boolean, elemente?: boolean, directionColors?: boolean, fuell?: boolean, monochrome?: boolean, feld?: number } = {}): { svg: string, view: View, viewBox: string } {
  const M = metric(st);
  const centre = cart(M, [0.5, 0.5]);
  const w = (4.4 * Math.max(1, st.ba)) / zoom;
  const box: [number, number, number, number] = [centre[0] - w / 2, centre[1] - w / 2, centre[0] + w / 2, centre[1] + w / 2];
  const { above, viewBox, frame } = fieldFrame(field);
  const [dx, dy] = above;
  const A = { ...view(M, box, 520, 10), above };
  // Ecken des Ausschnitts (kartesisch) in Bruchkoordinaten, mit dem Überstand des Felds
  const [ux, uy] = [dx / A.s, dy / A.s];
  const corners = ([[box[0] - ux, box[1] - uy], [box[2] + ux, box[1] - uy], [box[0] - ux, box[3] + uy], [box[2] + ux, box[3] + uy]] as Cartesian<Vec2>[]).map((c) => fractionOf(M, c));
  const lo = Math.floor(Math.min(...corners.flat())) - 1; const hi = Math.ceil(Math.max(...corners.flat())) + 1;
  const parts = [`<defs><clipPath id="ausschnitt-s"><rect ${frame} rx="6"/></clipPath></defs>`,
    `<rect x="${-dx}" y="${-dy}" width="${520 + 2 * dx}" height="${520 + 2 * dy}" fill="${colors.paper}"/>`, '<g clip-path="url(#ausschnitt-s)">'];
  if (r && withCell) {
    const Ak = convView(A, r);
    const cell = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Vec2[]).map((p) => pt(Ak.toImage(p))).join(' ');
    parts.push(`<polygon points="${cell}" fill="${colors.crystal}" fill-opacity="0.35" stroke="${colors.accent}" stroke-width="2"/>`);
  }
  if (r && fill) {
    const [lo1, hi1] = convRange(r, A);
    parts.push(...aeFilling(group(r.symbol), convView(A, r), lo1, hi1, colors, monochrome ? colors.upper : null, true));
  }
  if (st.bindungen !== false) parts.push(bondsSVG(st, A, M, [[lo, hi], [lo, hi]], colors.muted));
  if (r && st.striche?.length) parts.push(strokeSVG(group(r.symbol), convView(A, r), st.striche, lo, hi, colors, 2));
  parts.push(basisSVG(st, A, M, [[lo, hi], [lo, hi]], colors));
  if (r && elements) {
    // Elemente einer konventionellen Zelle, über den ganzen Ausschnitt wiederholt (der Ausschnitt schneidet ab)
    const g = group(r.symbol);
    const e = elementsInRange(g, 1);
    const all: { drehpunkte: typeof e.drehpunkte, lines: typeof e.lines } = { drehpunkte: [], lines: [] };
    const Ak = convView(A, r);
    const n = Math.ceil(hi - lo) + 2;
    // nur, was ins Bild reicht (mit Rand für die Symbole)
    const inImage = (q: Vec2) => { const b = Ak.toImage(q); return b[0] > -40 - dx && b[0] < 560 + dx && b[1] > -40 - dy && b[1] < 560 + dy; };
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      for (const d of e.drehpunkte) {
        const q: Vec2 = [d.punkt[0] + i, d.punkt[1] + j];
        if (inImage(q)) all.drehpunkte.push({ ...d, punkt: q });
      }
      for (const l of e.lines) {
        const st = (l.segment.map((q) => [q[0] + i, q[1] + j]) as [Vec2, Vec2]);
        if (inImage(st[0]) || inImage(st[1]) || inImage([(st[0][0] + st[1][0]) / 2, (st[0][1] + st[1][1]) / 2])) all.lines.push({ ...l, segment: st });
      }
    }
    parts.push(elementsSVG(g, all, Ak, colors, directionColors));
  }
  parts.push('</g>');
  parts.push(`<rect ${frame} rx="6" fill="none" stroke="${colors.line}" stroke-width="1"/>`);
  return { svg: parts.join(''), view: A, viewBox };
}

/**
 * Lage jedes Basiseintrags in der gefundenen Gruppe (Wyckoff-Lage der Motivmitte).
 */
export function basisPositions(st: Structure, r: Determination | null): { x: Vec2, zaehligkeit: number, letter: string, symbol: string }[] {
  if (!r) return [];
  const g = group(r.symbol);
  return st.basis.map((e) => {
    const x = inConventional(r, (e.p.map(mod1) as Vec2));
    const l = pos(g, x, 1e-4);
    return { x, zaehligkeit: l.zaehligkeit, letter: l.letter, symbol: l.symbol };
  });
}

/** Konventionelle Zelle in a, b; null, wenn sie (bis auf Vorzeichen) die gegebene ist. */
export function cellText(z: Mat2) {
  const a: Vec2 = [z[0][0], z[1][0]];
  const b: Vec2 = [z[0][1], z[1][1]];
  const equal = (u: Vec2, v: Vec2) => Math.abs(Math.abs(u[0]) - v[0]) < 1e-9 && Math.abs(Math.abs(u[1]) - v[1]) < 1e-9;
  if (equal(a, [1, 0]) && equal(b, [0, 1])) return null;
  return `<i>a</i>′ = ${vectorText(a)}, <i>b</i>′ = ${vectorText(b)}`;
}

/**
 * Kenndaten im Modus „Muster entwerfen“ (HTML), wie eine Atomliste: die gewählte Gruppe, je Motiv seine Lage (Wyckoff-Lage,
 * Zähligkeit, Lagesymmetrie) und die Zahl seiner Bilder. Überlagern sich Bilder, weil dem Motiv die Lagesymmetrie in seiner
 * Ausrichtung fehlt, steht dabei, wie viele verschiedene an jeder Stelle liegen (in einem Kristall wäre das Fehlordnung).
 * Es wird nichts bestimmt: Was das Muster tatsächlich für eine Symmetrie hat, zeigt „Gitter und Basis“.
 * @param conversion nach dem Übergang aus „Gitter und Basis“: die neue
 * Zelle in Vielfachen der vorherigen und der neue Ursprung
 */
export function designHTML(en: import('./zustand.ts').DesignState, colors: Colors, conversion: { zelle: Mat2 | null, origin: Vec2 | null } | null = null) {
  const g = group(en.gruppe); const d = g.data; const M = metric(en);
  const f = motifColors(colors);
  const parts = [t(`
    <div class="info-head">
      <div class="hm-big">${symbolHTML(en.gruppe)}</div>
      <div class="hm-meta"><span>Ebenengruppe Nr. ${d.nr} · ${SYSTEMS[d.system].name}</span><span>gewählt, nicht bestimmt · <button class="linkbtn" type="button" data-zu-eg="${en.gruppe}" data-tip="Die Gruppe mit Symmetriegerüst, Lagen und Operationen ansehen.">im Modus „Ebenengruppen“ ansehen</button></span></div>
    </div>`, `
    <div class="info-head">
      <div class="hm-big">${symbolHTML(en.gruppe)}</div>
      <div class="hm-meta"><span>Plane group No. ${d.nr} · ${SYSTEMS[d.system].name}</span><span>chosen, not determined · <button class="linkbtn" type="button" data-zu-eg="${en.gruppe}" data-tip="See the group with its symmetry diagram, positions and operations.">view in the mode “Plane groups”</button></span></div>
    </div>`)];
  if (conversion && (conversion.zelle || conversion.origin)) {
    const cell = conversion.zelle ? cellText(conversion.zelle) : null;
    parts.push(t(`<p class="note">Beim Übergang auf die konventionelle Zelle nach ITA umgestellt: ${[
      cell ? `${cell} der vorherigen Zelle` : '',
      conversion.origin ? `neuer Ursprung bei ${coordText(conversion.origin)} der vorherigen Zelle` : '',
    ].filter(Boolean).join(', ')}. ${cell ? 'Das Bild ist dabei gedreht, weil <i>b</i>′ waagrecht liegt.' : 'Das Bild ist dabei nur verschoben.'}</p>`, `<p class="note">Converted to the conventional cell of ITA: ${[
      cell ? `${cell} of the previous cell` : '',
      conversion.origin ? `new origin at ${coordText(conversion.origin)} of the previous cell` : '',
    ].filter(Boolean).join(', ')}. ${cell ? 'The picture is rotated in the process, because <i>b</i>′ lies horizontally.' : 'The picture is only shifted in the process.'}</p>`));
  }
  parts.push(t(`<dl class="facts">
      <div><dt>Bravais-Gitter</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Punktgruppe</dt><dd>${symbolHTML(d.punktgruppe)} <span class="muted" title="Schoenflies-Symbol der Punktgruppe">(${schoenfliesHTML(d.punktgruppe)})</span></dd></div>
      <div><dt>Operationen je Zelle</dt><dd class="num">${g.ordering}</dd></div>
    </dl>`, `<dl class="facts">
      <div><dt>Bravais lattice</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Point group</dt><dd>${symbolHTML(d.punktgruppe)} <span class="muted" title="Schoenflies symbol of the point group">(${schoenfliesHTML(d.punktgruppe)})</span></dd></div>
      <div><dt>Operations per cell</dt><dd class="num">${g.ordering}</dd></div>
    </dl>`));
  if (!en.basis.length) {
    parts.push(t('<p>Der Entwurf ist leer: Mit „Hinzufügen“ ein Motiv in die Zelle setzen. Es erscheint mit allen Operationen der Gruppe.</p>', '<p>The design is empty: place a motif in the cell with “Add”. It appears with all operations of the group.</p>'));
    return parts.join('');
  }
  const rows = en.basis.map((e) => {
    const l = pos(g, e.p, 1e-4);
    const images = imagesWithOperation(g, M, e).length;
    const mehr = overlay(g, M, e);
    return `<tr><td><i class="sw" style="background:${f[(e.farbe ?? 0) % f.length]}"></i> ${MOTIFS[e.motiv].name}${e.spiegel ? t(' (gespiegelt)', ' (mirrored)') : ''}</td><td data-titel="${t('Eigene Symmetrie', 'Own symmetry')}">${posHTML(MOTIFS[e.motiv].symmetry)}</td>
      <td data-titel="${t('Lage (x, y)', 'Position (x, y)')}">${coordText(e.p.map(mod1))}</td><td class="num" data-titel="${t('Wyckoff-Lage', 'Wyckoff position')}">${l.zaehligkeit} <span class="wy">${l.letter}</span></td><td data-titel="${t('Lagesymmetrie', 'Site symmetry')}">${posHTML(l.symbol)}</td>
      <td class="num" data-titel="${t('Bilder je Zelle', 'Images per cell')}">${images}${mehr > 1 ? t(`, davon ${mehr} überlagert`, `, ${mehr} of them superimposed`) : ''}</td></tr>`;
  }).join('');
  parts.push(t(`<h3>Motive</h3>
    <div class="tabwrap"><table class="itatab bloecke"><thead><tr><th>Motiv</th><th>Eigene Symmetrie</th><th>Lage (<i>x</i>, <i>y</i>)</th><th>Wyckoff-Lage</th><th>Lagesymmetrie</th><th>Bilder je Zelle</th></tr></thead><tbody>${rows}</tbody></table></div>`, `<h3>Motifs</h3>
    <div class="tabwrap"><table class="itatab bloecke"><thead><tr><th>Motif</th><th>Own symmetry</th><th>Position (<i>x</i>, <i>y</i>)</th><th>Wyckoff position</th><th>Site symmetry</th><th>Images per cell</th></tr></thead><tbody>${rows}</tbody></table></div>`));
  const unfitting = en.basis.filter((e) => notFittingPosition(g, M, e));
  if (unfitting.length) {
    const list = unfitting.map((e) => t(`<li>${MOTIFS[e.motiv].name}${e.spiegel ? ', gespiegelt' : ''}: ${overlay(g, M, e)} verschiedene Bilder an derselben Stelle</li>`, `<li>${MOTIFS[e.motiv].name}${e.spiegel ? ', mirrored' : ''}: ${overlay(g, M, e)} different images at the same place</li>`)).join('');
    parts.push(t(`<div class="erklaerbox"><strong>Überlagerte Bilder.</strong> Diese Motive haben die Lagesymmetrie ihrer Lage nicht in ihrer Ausrichtung:<ul>${list}</ul>Ihre Bilder fallen auf dieselbe Stelle, aber nicht aufeinander; in einem Kristall wäre das Fehlordnung. Ein Motiv mit mindestens der Lagesymmetrie, passend ausgerichtet, erscheint dort nur einmal.</div>`, `<div class="erklaerbox"><strong>Superimposed images.</strong> These motifs do not have the site symmetry of their position in their orientation:<ul>${list}</ul>Their images fall on the same place but not onto each other; in a crystal this would be disorder. A motif with at least the site symmetry, suitably oriented, appears there only once.</div>`));
  }
  parts.push(t('<p class="note">Gruppe und Zelle bleiben fest, die App bestimmt die Symmetrie des Musters nicht. Was ein Muster tatsächlich für eine Symmetrie hat, zeigt der Modus „Gitter und Basis“.</p>', '<p class="note">Group and cell stay fixed, the app does not determine the symmetry of the pattern. The mode “Lattice and basis” shows which symmetry a pattern really has.</p>'));
  return parts.join('');
}

/**
 * Kenndaten (HTML). st: Struktur; r: Ergebnis; vorher: Symbol vor der letzten Änderung (oder
 * null); farben: Motivfarben. Knopf data-zu-eg öffnet die Gruppe im Modus „Ebenengruppen“; weiter: der Übergang
 * „In ‚Muster entwerfen‘ weiterbearbeiten“ mit Grund und Folge (HTML, struktur-ui.ts), bei der bestimmten Gruppe
 * (Leitfaden Abschn. 5.1, #162).
 */
export function structureHTML(st: Structure, r: Determination | null, previous: string | null, colors: Colors, next_: { knopf: string, note_: string } = { knopf: '', note_: '' }) {
  if (!r) return t('<p>Die Basis ist leer: Mit „Hinzufügen“ ein Motiv in die Struktur setzen.</p>', '<p>The basis is empty: place a motif in the structure with “Add”.</p>');
  const d = r.gruppe;
  const f = motifColors(colors);
  const positions = basisPositions(st, r);
  const cell = cellText(r.zelle);
  const modification = previous && previous !== r.symbol
    ? t(`<div class="erklaerbox"><strong>Geändert: ${symbolHTML(previous)} → ${symbolHTML(r.symbol)}</strong> (Operationen je Zelle ${group(previous).ordering} → ${r.ordering})</div>`, `<div class="erklaerbox"><strong>Changed: ${symbolHTML(previous)} → ${symbolHTML(r.symbol)}</strong> (operations per cell ${group(previous).ordering} → ${r.ordering})</div>`) : '';
  const rows = st.basis.map((e, k) => {
    const l = positions[k];
    return `<tr><td><i class="sw" style="background:${f[(e.farbe ?? 0) % f.length]}"></i> ${MOTIFS[e.motiv].name}${e.spiegel ? t(' (gespiegelt)', ' (mirrored)') : ''}</td><td data-titel="${t('Eigene Symmetrie', 'Own symmetry')}">${posHTML(MOTIFS[e.motiv].symmetry)}</td>
      <td data-titel="${t('Lage (a, b)', 'Position (a, b)')}">${coordText(e.p.map(mod1))}</td><td data-titel="${t('Lage (a′, b′)', 'Position (a′, b′)')}">${coordText(l.x)}</td>
      <td class="num" data-titel="${t('Wyckoff-Lage', 'Wyckoff position')}">${l.zaehligkeit} <span class="wy">${l.letter}</span></td><td data-titel="${t('Lagesymmetrie', 'Site symmetry')}">${posHTML(l.symbol)}</td></tr>`;
  }).join('');
  return t(`
    <div class="info-head">
      <div class="hm-big">${symbolHTML(r.symbol)}</div>
      <div class="hm-meta"><span>Ebenengruppe Nr. ${d.nr} · ${SYSTEMS[d.system].name}</span><span>bestimmt aus Gitter und Basis · <button class="linkbtn" type="button" data-zu-eg="${r.symbol}" data-tip="Die Gruppe mit Symmetriegerüst, Lagen und Operationen ansehen.">im Modus „Ebenengruppen“ ansehen</button>${next_.knopf ? ` · ${next_.knopf}` : ''}</span></div>
    </div>
    ${next_.note_}
    ${modification}
    <dl class="facts">
      <div><dt>Bravais-Gitter</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Punktgruppe</dt><dd>${symbolHTML(d.punktgruppe)} <span class="muted" title="Schoenflies-Symbol der Punktgruppe">(${schoenfliesHTML(d.punktgruppe)})</span></dd></div>
      <div><dt>Operationen je Zelle</dt><dd class="num">${r.ordering}</dd></div>
      <div class="wide"><dt>Konventionelle Zelle nach ITA</dt><dd>${cell ?? 'die gegebene Zelle (<i>a</i>, <i>b</i>)'}${r.primitive > 1 ? `; die gegebene Zelle enthält ${r.primitive} Gitterpunkte, die kleinste Zelle ist ${r.primitive}-mal kleiner` : ''}</dd></div>
      <div class="wide"><dt>Ursprung nach ITA</dt><dd>bei ${coordText(r.origin)} der gegebenen Zelle</dd></div>
    </dl>
    <h3>Basis</h3>
    <div class="tabwrap"><table class="itatab bloecke"><thead><tr><th>Motiv</th><th>Eigene Symmetrie</th><th>Lage (<i>a</i>, <i>b</i>)</th><th>Lage (<i>a</i>′, <i>b</i>′)</th><th>Wyckoff-Lage</th><th>Lagesymmetrie</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="note">Die Lagesymmetrie einer Motivmitte ist höchstens so hoch wie die eigene Symmetrie des Motivs. Ist sie kleiner, nutzt die Struktur nicht die ganze Symmetrie des Motivs.</p>`, `
    <div class="info-head">
      <div class="hm-big">${symbolHTML(r.symbol)}</div>
      <div class="hm-meta"><span>Plane group No. ${d.nr} · ${SYSTEMS[d.system].name}</span><span>determined from lattice and basis · <button class="linkbtn" type="button" data-zu-eg="${r.symbol}" data-tip="See the group with its symmetry diagram, positions and operations.">view in the mode “Plane groups”</button>${next_.knopf ? ` · ${next_.knopf}` : ''}</span></div>
    </div>
    ${next_.note_}
    ${modification}
    <dl class="facts">
      <div><dt>Bravais lattice</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Point group</dt><dd>${symbolHTML(d.punktgruppe)} <span class="muted" title="Schoenflies symbol of the point group">(${schoenfliesHTML(d.punktgruppe)})</span></dd></div>
      <div><dt>Operations per cell</dt><dd class="num">${r.ordering}</dd></div>
      <div class="wide"><dt>Conventional cell of ITA</dt><dd>${cell ?? 'the given cell (<i>a</i>, <i>b</i>)'}${r.primitive > 1 ? `; the given cell contains ${r.primitive} lattice points, the smallest cell is ${r.primitive} times smaller` : ''}</dd></div>
      <div class="wide"><dt>Origin of ITA</dt><dd>at ${coordText(r.origin)} of the given cell</dd></div>
    </dl>
    <h3>Basis</h3>
    <div class="tabwrap"><table class="itatab bloecke"><thead><tr><th>Motif</th><th>Own symmetry</th><th>Position (<i>a</i>, <i>b</i>)</th><th>Position (<i>a</i>′, <i>b</i>′)</th><th>Wyckoff position</th><th>Site symmetry</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="note">The site symmetry of a motif centre is at most as high as the motif’s own symmetry. If it is lower, the structure does not use the whole symmetry of the motif.</p>`);
}
