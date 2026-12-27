// Modus „Muster entwerfen“ (#136; vorher „Symmetrie festhalten“ in „Gitter und Basis“, #121): Bahnen von Motiven unter
// einer Ebenengruppe, Vertreter je Bahn und Umrechnung auf die konventionelle Zelle einer bestimmten Gruppe (Übergang
// aus „Gitter und Basis“). Entscheidungen in GUIDE.md („Muster entwerfen“) und im Konzept.
//
// Die Gruppe steht in der gegebenen Zelle in der Aufstellung nach ITA. Orientierung eines Motivs:
// O = D(winkel) · S^spiegel mit der Drehung D (im Uhrzeigersinn, y nach unten, wie motivKart) und der
// Spiegelung S an der eigenen y-Achse (x → −x). Das Bild unter einer Operation mit kartesischem
// Drehanteil C hat die Orientierung C · O.

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { applyTo, mod1, pos, group } from './symmetrie.ts';
import { planeGroup } from './ebenengruppen.ts';
import { TOL as TOL_BESTIMMUNG } from './bestimmung.ts';
import { metric, cart, cartMatrix, degrees } from './zeichnung.ts';
import { MOTIFS, motifCart, chiral } from './motive.ts';
import { LATTICE_START, latticeForGroup } from './zustand.ts';

import type { Vec2, Mat2, Degrees } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Group, Op } from './symmetrie.ts';
import type { Metric } from './zeichnung.ts';
import type { BasisEntry } from './motive.ts';
import type { Determination } from './bestimmung.ts';

/** Orientierung als Matrix (kartesisch). */
export function orientation(e: Pick<BasisEntry, 'winkel' | 'spiegel'>): Mat2 {
  const w = ((e.winkel ?? 0) * Math.PI) / 180;
  const c = Math.cos(w); const n = Math.sin(w); const sx = e.spiegel ? -1 : 1;
  return [[c * sx, -n], [n * sx, c]];
}

/**
 * Winkel und Spiegelung zu einer orthogonalen Matrix N (Umkehrung von orientierung()). Bei einem
 * achiralen Motiv entfällt die Spiegelung: Es ist zu seiner y-Achse symmetrisch, D · S wirkt wie D.
 */
export function fromOrientation(N: Mat2, motif: string): { winkel: Degrees, spiegel?: true } {
  const mirrored = N[0][0] * N[1][1] - N[0][1] * N[1][0] < 0;
  // D = N · S, falls gespiegelt (S² = 1); Winkel aus der ersten Spalte von D
  const d0 = mirrored ? -N[0][0] : N[0][0]; const d1 = mirrored ? -N[1][0] : N[1][0];
  const w = Math.round(((Math.atan2(d1, d0) * 180) / Math.PI) * 1e9) / 1e9;
  return { winkel: degrees(wrapAngle(w)), ...(mirrored && chiral(motif) ? { spiegel: (true as const) } : {}) };
}

/** Winkel in 0° bis unter 360° (wie umlauf() in zustand.ts, hier ohne dessen Abhängigkeiten). */
const wrapAngle = (w: number) => { const r = ((w % 360) + 360) % 360; return r >= 360 ? 0 : r; };

const times: (A: Mat2, B: Mat2) => Mat2 = (A, B) => [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]];

/** Abstand modulo Gitter (komponentenweise, Bruchkoordinaten). */
const distanceMod = (p: Vec2, q: Vec2) => Math.max(...[0, 1].map((i) => { const d = p[i] - q[i]; return Math.abs(d - Math.round(d)); }));

/**
 * Bahn eines Motivs: seine Bilder unter den Operationen der Gruppe, Lagen in [0, 1)². Bilder, die zusammenfallen
 * (gleichesMotiv(): gleiches Motiv, gleiche Lage, gleiche Orientierung, mit der Toleranz der Bestimmung), kommen nur
 * einmal vor, das erste in der Reihenfolge von g.alle (die Identität zuerst, also der Vertreter). Bilder auf derselben
 * Lage, die sich in der Orientierung unterscheiden, bleiben alle: Sie überlagern sich (Konzept „Muster entwerfen“,
 * Abschn. 2, Punkt 14). Das erste Bild ist der Eintrag selbst, mit seiner Lage in [0, 1)². Das Gitter M muss zum
 * System der Gruppe passen, sonst ein Fehler.
 */
export const motifOrbit: (g: Group, M: Metric, e: BasisEntry) => BasisEntry[] = (g, M, e) => imagesWithOperation(g, M, e).map((b) => b.bild);

/**
 * Bild eines Motivs unter einer Operation (Lage in [0, 1)²), ohne Prüfung auf Zusammenfallen. @param name Symbol der Gruppe, für die Fehlermeldung
 */
export function imageBelow(op: Op, M: Metric, e: BasisEntry, name: string = ''): BasisEntry {
  const K = cartMatrix(M, op.R);
  // nur, wenn das Gitter zum System der Gruppe passt (sorgt der Aufrufer dafür); sonst wäre K keine Drehung
  if (Math.abs(K[0][0] * K[0][0] + K[1][0] * K[1][0] - 1) > 1e-6 || Math.abs(K[0][0] * K[0][1] + K[1][0] * K[1][1]) > 1e-6) {
    throw new Error(t(`Gitter passt nicht zur Gruppe${name ? ` ${name}` : ''}`, `lattice does not fit the group${name ? ` ${name}` : ''}`));
  }
  const image: BasisEntry = { motiv: e.motiv, p: (applyTo(op, e.p).map(mod1) as Vec2), ...fromOrientation(times(K, orientation(e)), e.motiv) };
  if (e.farbe !== undefined) image.farbe = e.farbe;
  if (e.groesse !== undefined) image.groesse = e.groesse;
  if (e.fuge) image.fuge = true;
  return image;
}

/**
 * Wie motivBahn(), mit der Nummer der Operation in g.alle je Bild (zum Ziehen und Bearbeiten eines Bildes).
 */
export function imagesWithOperation(g: Group, M: Metric, e: BasisEntry): { bild: BasisEntry, op: number }[] {
  const out: { bild: BasisEntry, op: number }[] = [];
  g.alle.forEach((op, i) => {
    const image = imageBelow(op, M, e, g.data.symbol);
    if (out.some((b) => sameMotif(b.bild, image))) return;
    out.push({ bild: image, op: i });
  });
  return out;
}

/**
 * Vertreter, dessen Bild unter der Operation op das Motiv b ist (Umkehrung von bildUnter(); Lage in [0, 1)²).
 * Damit gehen Ziehen und Bearbeiten eines Bildes an den Vertreter (GUIDE.md, „Muster entwerfen“).
 */
export function representativeOf(op: Op, M: Metric, b: BasisEntry): BasisEntry {
  const d = op.R[0][0] * op.R[1][1] - op.R[0][1] * op.R[1][0];
  const inv: Op = { R: [[op.R[1][1] / d, -op.R[0][1] / d], [-op.R[1][0] / d, op.R[0][0] / d]], t: [0, 0] };
  const t = [inv.R[0][0] * op.t[0] + inv.R[0][1] * op.t[1], inv.R[1][0] * op.t[0] + inv.R[1][1] * op.t[1]];
  inv.t = [-t[0], -t[1]];
  return imageBelow(inv, M, b);
}

/**
 * Passt das Motiv eines Vertreters nicht zur Lagesymmetrie? Dann bildet eine Operation seine Lage auf sich ab,
 * aber das Motiv auf ein anderes; seine Bilder überlagern sich (GUIDE.md, „Muster entwerfen“, Zusammenfallende Bilder).
 */
export function notFittingPosition(g: Group, M: Metric, e: BasisEntry) {
  const p = (e.p.map(mod1) as Vec2);
  return g.alle.some((op) => {
    const q = (applyTo(op, p).map(mod1) as Vec2);
    return distanceMod(q, p) < TOL_BESTIMMUNG && !sameMotif(imageBelow(op, M, { ...e, p }), { ...e, p });
  });
}

/**
 * Wie viele verschiedene Bilder eines Vertreters liegen an seiner Lage? 1, ausser das Motiv passt nicht zur
 * Lagesymmetrie: dann überlagern sich mehrere (in einem Kristall wäre das Fehlordnung); für die Kenndaten.
 */
export function overlay(g: Group, M: Metric, e: BasisEntry) {
  const p = (e.p.map(mod1) as Vec2);
  return imagesWithOperation(g, M, e).filter((b) => distanceMod(b.bild.p, p) < TOL_BESTIMMUNG).length;
}

/** Alle Motive der Struktur: die Bahnen der Vertreter nacheinander. */
export const writeOut = (g: Group, M: Metric, representative: BasisEntry[]) => representative.flatMap((e) => motifOrbit(g, M, e));

/**
 * Gleiche Motive: Motiv, Farbe und Grösse gleich, Lage gleich modulo Gitter und dieselben Punkte
 * (die eigene Symmetrie zählt: ein um 90° gedrehtes Quadrat ist dasselbe).
 */
export function sameMotif(a: BasisEntry, b: BasisEntry, tol: number = TOL_BESTIMMUNG) {
  if (a.motiv !== b.motiv || (a.farbe ?? 0) !== (b.farbe ?? 0) || Boolean(a.fuge) !== Boolean(b.fuge)) return false;
  const ga = a.groesse ?? MOTIFS[a.motiv].groesse; const gb = b.groesse ?? MOTIFS[b.motiv].groesse;
  if (Math.abs(ga - gb) > 1e-9 || distanceMod(a.p, b.p) >= tol) return false;
  // Punkte relativ zur Mitte (kartesisch, |a| = 1), mit derselben Toleranz wie die Lage, mindestens 1e-6 der Grösse
  const pa = motifCart(a); const pb = motifCart(b);
  const t = Math.max(1e-6 * ga, tol);
  return pa.every((x) => pb.some((y) => x.art === y.art && Math.hypot(x.c[0] - y.c[0], x.c[1] - y.c[1]) < t));
}

/**
 * Vertreter je Bahn (beim Übergang aus „Gitter und Basis“, uebernahmeVon): Jedes Motiv wird Vertreter, ausser
 * es ist schon Bild eines früheren Vertreters (gleichesMotiv()). Verglichen wird mit der Toleranz der
 * Bestimmung, und ein Vertreter rastet mit ihr auf eine spezielle Lage ein: Was die Bestimmung als
 * symmetrisch erkennt, fällt so ganz zusammen. Bei der bestimmten Gruppe einer Struktur bleibt je Bahn
 * genau ein Motiv.
 */
export function representative(g: Group, M: Metric, basis: BasisEntry[], tol: number = TOL_BESTIMMUNG): BasisEntry[] {
  const out: BasisEntry[] = [];
  const images: BasisEntry[] = [];
  for (const e of basis) {
    if (images.some((b) => sameMotif(b, e, tol))) continue;
    const v = { ...e, p: pos(g, e.p, tol).punkt };
    out.push(v);
    images.push(...motifOrbit(g, M, v));
  }
  return out;
}

/**
 * Konventionelle Zelle mit derselben Händigkeit wie die gegebene (det > 0). bestimme() wählt unter
 * gleichwertigen Zellen die, die der gegebenen am nächsten liegt; das kann eine linkshändige sein (z. B.
 * −a, b). Da metrik() jede Zelle gleich händig darstellt, ergäbe die Umrechnung dann ein Spiegelbild.
 * Abhilfe ohne Wechsel der Aufstellung, Ursprung fest: a′ → −a′ (schiefwinklig, rechteckig, quadratisch;
 * die Spiegelung x → −x gehört zum Normalisator dieser Gruppen) bzw. a′ ↔ b′ (hexagonal, γ bleibt 120°).
 * tests/bahnen.test.ts prüft, dass die Gruppe danach in der neuen Zelle in der Aufstellung nach ITA steht.
 * @param Z Spalten: konventionelle a′, b′ in Bruchkoordinaten der gegebenen Zelle
 */
export function rightHanded(Z: Mat2, system: import('./ebenengruppen.ts').System): Mat2 {
  if (Z[0][0] * Z[1][1] - Z[0][1] * Z[1][0] > 0) return Z;
  return system === 'hexagonal' ? [[Z[0][1], Z[0][0]], [Z[1][1], Z[1][0]]] : [[-Z[0][0], Z[0][1]], [-Z[1][0], Z[1][1]]];
}

/**
 * Struktur auf die konventionelle Zelle und den Ursprung nach ITA einer Bestimmung r umrechnen
 * (Übernahme der bestimmten Gruppe). Die neue Zelle wird wie jede gegebene Zelle mit |a| = 1 und b
 * waagrecht dargestellt (metrik()); das Bild dreht sich also mit, Motive drehen und skalieren gleich.
 * Die Zelle wird vorher rechtshändig gemacht (rechtshaendig()), damit das Bild nur gedreht, nicht gespiegelt wird.
 * Ergebnis: neue Metrik und die Motive mit Lagen in der neuen Zelle, ohne Doppelte (ist die gegebene Zelle
 * grösser, fallen Motive zusammen). Noch nicht auf Vertreter reduziert; ist die neue Zelle zentriert und
 * grösser als die gegebene, fehlen die Bilder unter der Zentrierung, bis vertreter() und ausschreiben() sie ergänzen.
 */
export function convert(st: { ba: number, gamma: Degrees, basis: BasisEntry[] }, r: Determination): { ba: number, gamma: Degrees, basis: BasisEntry[] } {
  const M = metric(st);
  const Z = rightHanded(r.zelle, r.gruppe.system);
  const a = cart(M, [Z[0][0], Z[1][0]]); const b = cart(M, [Z[0][1], Z[1][1]]);
  const la = Math.hypot(...a); const lb = Math.hypot(...b);
  // exakt nach dem System der Gruppe (sonst entscheiden Rundungsfehler, welche der gleichwertigen Zellen die
  // Bestimmung danach wählt, z. B. γ = 120,00000000000001); sonst auf 1e-9 gerundet
  const sys = r.gruppe.system;
  const round_ = (x: number) => Math.round(x * 1e9) / 1e9;
  const ba = sys === 'quadratisch' || sys === 'hexagonal' ? 1 : round_(lb / la);
  const gamma = sys === 'hexagonal' ? 120 : sys === 'schiefwinklig'
    ? round_((Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (la * lb)))) * 180) / Math.PI) : 90;
  const M2 = metric({ ba, gamma: degrees(gamma) });
  // T bildet die alten kartesischen Koordinaten auf die neuen ab: T · a = M2.a, T · b = M2.b
  const alt: Mat2 = [[a[0], b[0]], [a[1], b[1]]];
  const d = alt[0][0] * alt[1][1] - alt[0][1] * alt[1][0];
  const oldInv: Mat2 = [[alt[1][1] / d, -alt[0][1] / d], [-alt[1][0] / d, alt[0][0] / d]];
  const T = times([[M2.a[0], M2.b[0]], [M2.a[1], M2.b[1]]], oldInv);
  const s = 1 / la; // Massstab: |a′| wird 1
  const Q: Mat2 = [[T[0][0] / s, T[0][1] / s], [T[1][0] / s, T[1][1] / s]]; // Drehung (Zelle rechtshändig)
  const dz = Z[0][0] * Z[1][1] - Z[0][1] * Z[1][0];
  const Zi = [[Z[1][1] / dz, -Z[0][1] / dz], [-Z[1][0] / dz, Z[0][0] / dz]];
  const basis: BasisEntry[] = [];
  for (const e of st.basis) {
    const v = [e.p[0] - r.origin[0], e.p[1] - r.origin[1]];
    const p: Vec2 = [mod1(Zi[0][0] * v[0] + Zi[0][1] * v[1]), mod1(Zi[1][0] * v[0] + Zi[1][1] * v[1])];
    const fresh_: BasisEntry = { motiv: e.motiv, p, ...fromOrientation(times(Q, orientation(e)), e.motiv), groesse: (e.groesse ?? MOTIFS[e.motiv].groesse) * s };
    if (e.farbe !== undefined) fresh_.farbe = e.farbe;
    if (e.fuge) fresh_.fuge = true;
    // ist die gegebene Zelle eine Überzelle der konventionellen, fallen Motive modulo des neuen Gitters zusammen
    if (!basis.some((x) => sameMotif(x, fresh_, TOL_BESTIMMUNG))) basis.push(fresh_);
  }
  return { ba, gamma: degrees(gamma), basis };
}

/**
 * Lässt sich eine umgerechnete Struktur mit den Reglern von „Gitter und Basis“ darstellen? Sonst ist die
 * Übernahme gesperrt (GUIDE.md, „Muster entwerfen“): Metrik und Grösse jedes Motivs im Bereich.
 * @param range (STRUKTUR_BEREICH)
 */
export function representable(u: { ba: number, gamma: number, basis: BasisEntry[] }, range: { ba: [number, number], gamma: [number, number], groesse: [number, number] }) {
  const inside: (x: number, b: [number, number]) => boolean = (x, [lo, hi]) => x >= lo - 1e-9 && x <= hi + 1e-9;
  return inside(u.ba, range.ba) && inside(u.gamma, range.gamma)
    && u.basis.every((e) => inside(e.groesse ?? MOTIFS[e.motiv].groesse, range.groesse));
}

/**
 * Entwurf zum Zeichnen: die Bahnen der Vertreter ausgeschrieben. Das Gitter passt zum System der Gruppe
 * (pruefeEntwurf, gitterZurGruppe in zustand.ts).
 */
export function writtenOut<S extends { ba: number, gamma: Degrees, basis: BasisEntry[], gruppe: string }>(st: S): S {
  return { ...st, basis: writeOut(group(st.gruppe), metric(st), st.basis) };
}

// ---------------------------------------------------------------- Bedienung (struktur-ui.ts), testbar ohne Seite

/**
 * Operation, unter der das Bild eines Vertreters gezeichnet ist, das mit dem Bild unter op zusammenfällt. Fallen
 * Bilder zusammen, ist nur das erste gezeichnet (motivBahn); eine Auswahl muss dieses zeigen, sonst zeigten die Regler
 * ein unsichtbares Bild. Das erste ist der Vertreter, wenn er darunter ist, sonst das mit der ersten Operation der ITA. @param op Nummer in g.alle
 */
export function visibleOp(g: Group, M: Metric, e: BasisEntry, op: number) {
  const image = imageBelow(g.alle[op], M, e);
  return imagesWithOperation(g, M, e).find((b) => sameMotif(b.bild, image))?.op ?? op;
}

/**
 * Wahl einer anderen Gruppe sym im Entwurf (Konzept „Muster entwerfen“, Abschn. 3.3): Die Vertreter bleiben mit
 * Bruchkoordinaten, Motiv, Winkel und Farbe erhalten, ihre Bilder entstehen unter der neuen Gruppe neu. Das Gitter
 * bleibt, wenn es zum System passt (gitterZurGruppe), sonst gilt das Startgitter des Systems. null, wenn die Grenze
 * überschritten würde.
 */
export function switchGroup(design: { ba: number, gamma: number, basis: BasisEntry[] }, sym: string, limit: number): { ba: number, gamma: Degrees, basis: BasisEntry[], gruppe: string } | null {
  const latticeP = latticeForGroup(design.ba, design.gamma, sym) ?? LATTICE_START[planeGroup(sym).system];
  if (design.basis.length * group(sym).ordering > limit) return null;
  return { ba: latticeP.ba, gamma: degrees(latticeP.gamma), basis: design.basis, gruppe: sym };
}

/**
 * Übergang aus „Gitter und Basis“ in „Muster entwerfen“ mit der bestimmten Gruppe r: falls nötig umgerechnet auf
 * konventionelle Zelle und Ursprung nach ITA, dann je Bahn ein Vertreter. Mit der Umstellung für die Kenndaten
 * (zelle: Zelle in Vielfachen der vorherigen oder '', ursprung: neuer Ursprung oder null), oder { grund }.
 */
export function adoptionFrom(drawn: { ba: number, gamma: Degrees, basis: BasisEntry[] }, r: Determination | null, range: { ba: [number, number], gamma: [number, number], groesse: [number, number] }, limit: number): { struktur: { ba: number, gamma: Degrees, basis: BasisEntry[], gruppe: string }, conversion: { zelle: Mat2 | null, origin: Vec2 | null } } | { grund: string } {
  if (!r) return { grund: t('Die Basis ist leer.', 'The basis is empty.') };
  let u = { ba: drawn.ba, gamma: drawn.gamma, basis: drawn.basis };
  const conversion: { zelle: Mat2 | null, origin: Vec2 | null } = { zelle: null, origin: null };
  const Z = rightHanded(r.zelle, r.gruppe.system);
  const sameCell = [[1, 0], [0, 1]].every((z, i) => z.every((x, j) => Math.abs(Z[i][j] - x) < 1e-9));
  const shifted = Math.abs(r.origin[0]) > 1e-9 || Math.abs(r.origin[1]) > 1e-9;
  if (!sameCell || shifted) {
    u = convert(drawn, r);
    if (!representable(u, range)) return { grund: t('Die konventionelle Zelle der bestimmten Gruppe liesse sich mit den Reglern nicht darstellen (Gitter oder Grösse eines Motivs ausserhalb des Bereichs).', 'The conventional cell of the determined group could not be represented with the sliders (lattice or size of a motif outside the range).') };
    if (!sameCell) conversion.zelle = Z;
    if (shifted) conversion.origin = r.origin;
  }
  const g = group(r.symbol);
  const basis = representative(g, metric(u), u.basis);
  if (basis.length * g.ordering > limit) return { grund: t(`Im Entwurf wären es mehr als ${limit} Motive (jede Bahn zählt mit der Zähligkeit der allgemeinen Lage).`, `In the design there would be more than ${limit} motifs (each orbit counts with the multiplicity of the general position).`) };
  return { struktur: { ba: u.ba, gamma: u.gamma, basis, gruppe: r.symbol }, conversion };
}
