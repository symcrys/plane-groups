// Modi „Gitter und Basis“ (Konzept §3.2) und „Muster entwerfen“ (Konzept „Muster entwerfen“, Abschn. 3.3): Tafeln und
// Kenndaten, ohne DOM.
// Struktur = Gitter (b/a, γ wie metrik()) und Basis aus Motiven (motive.ts). Die Symmetrie wird
// mit bestimme() (bestimmung.ts) bestimmt; Tafel A zeigt die Struktur mit konventioneller Zelle,
// Symmetrieelementen und asymmetrischer Einheit der gefundenen Gruppe, Tafel B einen grösseren
// Ausschnitt.

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { metrik, kart, bruchVon, ansicht, elementeImBereich, elementeSVG, aeFuellung, kopien, zoomAusschnitt, ornamentSVG, ornamentMitte, ORNAMENT_EINHEIT, f2, pt, feldRahmen } from './zeichnung.ts';
import { gruppe, lage, mod1 } from './symmetrie.ts';
import { bestimme } from './bestimmung.ts';
import { MOTIVE, motivKart, lokalKart, strukturPunkte } from './motive.ts';
import { passtNichtZurLage, bilderMitOperation, ueberlagerung } from './bahnen.ts';
import { vektorText } from './herkunft-text.ts';
import { koordText, lageHTML, symbolHTML } from './text.ts';
import { schoenfliesHTML } from './symbole.ts';
import { SYSTEME, BRAVAIS } from './ebenengruppen.ts';

import type { Vec2, Mat2, Kartesisch, Grad } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Metrik, Ansicht, Farben } from './zeichnung.ts';
import type { Basiseintrag, Struktur } from './motive.ts';
import type { Bestimmung } from './bestimmung.ts';
/** Bereich [[lo, hi], [lo, hi]] in Bruchkoordinaten. */
export type Bereich = [[number, number], [number, number]];
/**
 * Was Tafel A zeigt; farben: Symmetrieelemente in den Farben der Blickrichtungen, k: Grösse der Symbole, fuell: die
 * asymmetrische Einheit der bestimmten Gruppe mit allen Bildern gefüllt, zoom: Zoom von Tafel A mit der Mitte des
 * Ausschnitts (Bruchkoordinaten der gegebenen Zelle; ohne Angabe die ganze Ansicht, #162).
 */
export type Anzeige = { elemente?: boolean, zelle?: boolean, ae?: boolean, bindungen?: boolean, farben?: boolean, k?: number, fuell?: boolean, zoom?: { faktor: number, mitte: Vec2 } | null };


/** Farben der Atomsorten (Motivfarben). */
export const motivFarben = (f: Farben) => [f.upper, f.accent2, f.dir[1], f.dir[0]];

/**
 * Die gezeichneten Striche des Entwurfs mit allen Operationen der Gruppe im Bereich [lo, hi]², je in der Farbe ihrer
 * Atomsorte (wie die Motive); Spiegelbilder bekommen keine eigene Farbe. A: Ansicht der Zelle, in der g gilt. @param breite Strichbreite in Bildpunkten
 */
export function strichSVG(g: import('./symmetrie.ts').Gruppe, A: Ansicht, striche: import('./motive.ts').Strich[], lo: number, hi: number, farben: Farben, breite: number) {
  const cs = motivFarben(farben);
  const teile: string[] = [];
  for (const s of striche) {
    if (s.punkte.length < 2) continue;
    for (const k of kopien(g, s.punkte, lo, hi)) {
      const d = k.punkte.map((p, i) => `${i ? 'L' : 'M'}${pt(A.zuBild(p))}`).join('');
      teile.push(`<path d="${d}" fill="none" stroke="${cs[s.farbe] ?? cs[0]}" stroke-width="${f2(breite)}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  }
  return teile.length ? `<g class="striche">${teile.join('')}</g>` : '';
}

/** Symmetrie der Struktur st = { ba, gamma, basis }: Ergebnis von bestimme() oder null. */
export function strukturSymmetrie(st: Struktur) {
  if (!st.basis.length) return null;
  // Zwischenspeicher: dieselbe Struktur wird je Änderung mehrfach bestimmt (Tafel, Kenndaten, Bedienung); die
  // Bestimmung ist der teuerste Schritt (docs/entscheidungen-bis-2026-12.md, „Muster entwerfen“, Grenze)
  const schluessel = JSON.stringify([st.ba, st.gamma, st.basis]);
  const alt = ZULETZT.find((x) => x.schluessel === schluessel);
  if (alt) return alt.r;
  const M = metrik(st);
  const r = bestimme({ a: M.a, b: M.b, punkte: strukturPunkte(st) });
  ZULETZT.unshift({ schluessel, r });
  ZULETZT.length = Math.min(ZULETZT.length, 4);
  return r;
}
/**
 * Die gewählte Gruppe eines Entwurfs als Ergebnis wie von bestimme(): konventionelle Zelle = gegebene Zelle, Ursprung
 * bei 0, 0 (die Gruppe steht im Entwurf in der Aufstellung nach ITA). Damit zeichnen Tafel A und B den Entwurf mit
 * denselben Bausteinen wie eine bestimmte Struktur; die Punkte der Struktur fehlen (nichts wird bestimmt).
 */
export function festeBestimmung(en: { ba: number, gamma: Grad, gruppe: string }): Bestimmung {
  const g = gruppe(en.gruppe); const M = metrik(en);
  return { symbol: en.gruppe, gruppe: g.daten, ordnung: g.ordnung, system: g.daten.system, a: M.a, b: M.b, zelle: [[1, 0], [0, 1]], ursprung: [0, 0], punkte: [], primitiv: 1 };
}
/** Zuletzt bestimmte Strukturen (höchstens 4). Das Ergebnis wird nirgends verändert. */
const ZULETZT: { schluessel: string, r: Bestimmung | null }[] = [];

/** Bruchkoordinaten (gegebene Zelle) eines Punktes x in der konventionellen Zelle des Ergebnisses. */
export const ausKonventionell: (r: Bestimmung, x: Vec2) => Vec2 = (r, x) => [r.ursprung[0] + r.zelle[0][0] * x[0] + r.zelle[0][1] * x[1], r.ursprung[1] + r.zelle[1][0] * x[0] + r.zelle[1][1] * x[1]];
/** Umgekehrt: Punkt p (gegebene Zelle) in Bruchkoordinaten der konventionellen Zelle, ohne Reduktion auf [0, 1). */
function konvRoh(r: Bestimmung, p: Vec2): Vec2 {
  const Z = r.zelle; const d = Z[0][0] * Z[1][1] - Z[0][1] * Z[1][0];
  const v = [p[0] - r.ursprung[0], p[1] - r.ursprung[1]];
  return [(Z[1][1] * v[0] - Z[0][1] * v[1]) / d, (-Z[1][0] * v[0] + Z[0][0] * v[1]) / d];
}
/** Umgekehrt: Lage p (gegebene Zelle) in der konventionellen Zelle, in [0, 1). */
export function inKonventionell(r: Bestimmung, p: Vec2): Vec2 {
  return (konvRoh(r, p).map(mod1) as Vec2);
}
/**
 * Bereich [lo, hi]² in Bruchkoordinaten der konventionellen Zelle, der das ganze Bild der Ansicht A (gegebene Zelle)
 * abdeckt; für die Bilder der asymmetrischen Einheit.
 */
function konvBereich(r: Bestimmung, A: Ansicht): [number, number] {
  const [dx, dy] = A.ueber ?? [0, 0];
  const alle = ([[-dx, -dy], [A.groesse + dx, -dy], [-dx, A.groesse + dy], [A.groesse + dx, A.groesse + dy]] as Vec2[]).flatMap((q) => konvRoh(r, A.vonBild(q)));
  return [Math.floor(Math.min(...alle)) - 1, Math.ceil(Math.max(...alle)) + 1];
}

/**
 * Ein Motiv als SVG, an der Lage p (Bruchkoordinaten der gegebenen Zelle).
 */
export function motivSVG(e: Basiseintrag, p: Vec2, A: Ansicht, M: Metrik, farbe: string, papier: string, { auswahl = false }: { auswahl?: boolean } = {}) {
  const d = MOTIVE[e.motiv];
  const bild = (c: Kartesisch<Vec2>) => { const f = bruchVon(M, c); return A.zuBild([p[0] + f[0], p[1] + f[1]]); };
  const q = motivKart(e).map((x) => bild(x.c));
  const mitte = A.zuBild(p);
  const s = (e.groesse ?? d.groesse) * A.s;
  let svg;
  if (d.form === 'kreis') svg = `<circle cx="${f2(mitte[0])}" cy="${f2(mitte[1])}" r="${f2(s)}" fill="${farbe}" stroke="${papier}" stroke-width="1"/>`;
  else if (d.form === 'fahne') {
    svg = `<line x1="${f2(q[0][0])}" y1="${f2(q[0][1])}" x2="${f2(q[1][0])}" y2="${f2(q[1][1])}" stroke="${farbe}" stroke-width="2.4" stroke-linecap="round"/>`
      + `<polygon points="${[q[1], q[2], q[3]].map(pt).join(' ')}" fill="${farbe}"/>`;
  } else if (d.form === 'ornament') {
    // Pfade des Ornaments: Bildpunkte um dessen Mitte, in lokale Einheiten, dann wie die Punkte des Motivs
    const [mx, my] = ornamentMitte((d.ornament as string));
    svg = ornamentSVG((d.ornament as string), ([x, y]) => bild(lokalKart(e, [(x - mx) / ORNAMENT_EINHEIT, (y - my) / ORNAMENT_EINHEIT])), farbe, papier, s / ORNAMENT_EINHEIT);
  } else if (d.form === 'stab') {
    // Abgerundetes Stäbchen durch die Endpunkte (lokal ±1, 0) und die Seiten (0, ±0,32): Halbkreise mit Radius 0,32
    // um (±0,68, 0), dazwischen gerade Seiten
    const rad = ((e.winkel ?? 0) * Math.PI) / 180; const g = e.groesse ?? d.groesse;
    const r = 0.32; const n = 14;
    const lokal: [number, number][] = [];
    for (const [cx, w0] of ([[1 - r, -Math.PI / 2], [-(1 - r), Math.PI / 2]] as [number, number][])) {
      for (let k = 0; k <= n; k++) { const w = w0 + (Math.PI * k) / n; lokal.push([cx + r * Math.cos(w), r * Math.sin(w)]); }
    }
    const umriss = lokal.map(([u, v]) => bild(([g * (Math.cos(rad) * u - Math.sin(rad) * v), g * (Math.sin(rad) * u + Math.cos(rad) * v)] as Kartesisch<Vec2>)));
    svg = `<polygon points="${umriss.map(pt).join(' ')}" fill="${farbe}" fill-opacity="0.9" stroke="${papier}" stroke-width="0.8"/>`;
  } else svg = `<polygon points="${q.map(pt).join(' ')}" fill="${farbe}" fill-opacity="${d.deckkraft ?? 0.9}" stroke="${papier}" stroke-width="0.8" stroke-linejoin="round"/>`;
  if (auswahl) svg += `<circle cx="${f2(mitte[0])}" cy="${f2(mitte[1])}" r="${f2(Math.max(14, s * 1.35))}" fill="none" stroke="${farbe}" stroke-width="1.8" stroke-dasharray="3 2.5"/>`;
  return svg;
}

/**
 * Kleines Bild eines Motivs für die Motivauswahl (quadratisch, Seitenlänge SYMBOL px), in der Grösse so, dass jedes
 * Motiv das Feld füllt; die Farben dürfen CSS-Variablen sein.
 */
export function motivSymbol(motiv: string, farbe: string, papier: string) {
  const M = metrik({ ba: 1, gamma: (90 as Grad) });
  const A = ansicht(M, [0, 0, 1, 1], SYMBOL, 0);
  // das Atom ist ein Kreis mit Radius groesse · s, die übrigen Motive reichen etwa eine Einheit weit
  const groesse = MOTIVE[motiv].form === 'kreis' ? 0.2 : 0.4;
  // die Mitte des Rechtecks um die Punkte in die Mitte des Felds: Das Fähnchen liegt mit dem Fuss auf der Lage und ragt
  // zwei Einheiten nach oben; auf die Mitte gesetzt, läge die Fahne ausserhalb des Felds
  const f = motivKart({ motiv, groesse }).map((q) => bruchVon(M, q.c));
  const mittel = (i: number) => (Math.min(...f.map((q) => q[i])) + Math.max(...f.map((q) => q[i]))) / 2;
  const p = ([0.5 - mittel(0), 0.5 - mittel(1)] as Vec2);
  return `<svg class="motivsym" width="${SYMBOL}" height="${SYMBOL}" viewBox="0 0 ${SYMBOL} ${SYMBOL}" aria-hidden="true" focusable="false">${motivSVG({ motiv, p, groesse }, p, A, M, farbe, papier)}</svg>`;
}
/** Seitenlänge des Symbols eines Motivs in der Auswahl, in Bildpunkten. */
const SYMBOL = 30;

/** Bereich der Bruchkoordinaten (gegebene Zelle), den das Bild der Ansicht A zeigt, mit Rand. */
function bildBereich(A: Ansicht, rand = 0.3): Bereich {
  const ecken = ([[0, 0], [A.groesse, 0], [0, A.groesse], [A.groesse, A.groesse]] as Vec2[]).map((q) => A.vonBild(q));
  return ([0, 1].map((i) => [Math.min(...ecken.map((e) => e[i])) - rand, Math.max(...ecken.map((e) => e[i])) + rand]) as Bereich);
}

/**
 * Alle Gitterbilder der Basis im Bereich [[lo, hi], [lo, hi]] (Bruchkoordinaten der gegebenen Zelle).
 * @param auswahl Nummer des ausgewählten Basiseintrags
 */
function basisSVG(st: Struktur, A: Ansicht, M: Metrik, bereich: Bereich, farben: Farben, auswahl: number | null = null) {
  const f = motivFarben(farben);
  const [[lo0, hi0], [lo1, hi1]] = bereich;
  const out: string[] = [];
  st.basis.forEach((e, k) => {
    const p0 = e.p.map(mod1);
    // Ausdehnung des Motivs in Bruchkoordinaten: Kopien, deren Mitte knapp ausserhalb liegt,
    // ragen bei grossen Motiven (z. B. Ziegel) noch ins Bild
    const r = [0, 1].map((n) => Math.max(0, ...motivKart(e).map((q) => Math.abs(bruchVon(M, q.c)[n]))));
    const [a0, b0, a1, b1] = [lo0 - r[0], hi0 + r[0], lo1 - r[1], hi1 + r[1]];
    for (let i = Math.floor(a0) - 1; i <= Math.ceil(b0); i++) for (let j = Math.floor(a1) - 1; j <= Math.ceil(b1); j++) {
      const p: Vec2 = [p0[0] + i, p0[1] + j];
      if (p[0] < a0 || p[0] > b0 || p[1] < a1 || p[1] > b1) continue;
      out.push(motivSVG(e, p, A, M, f[(e.farbe ?? 0) % f.length], farben.paper, { auswahl: auswahl === k && !i && !j }));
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
export function bindungenBasis(st: Struktur, M: Metrik): { k: number, l: number, t: Vec2, von: number[], nach: number[] }[] {
  const atome = st.basis.filter((e) => e.motiv === 'atom').map((e) => e.p.map(mod1));
  if (!atome.length) return [];
  const a = kart(M, [1, 0]); const b = kart(M, [0, 1]);
  const flaeche = Math.abs(a[0] * b[1] - a[1] * b[0]);
  if (!(flaeche > 1e-12)) return [];
  const abstand = (k: number, l: number, t: Vec2) => {
    const c = kart(M, [atome[l][0] + t[0] - atome[k][0], atome[l][1] + t[1] - atome[k][1]]);
    return Math.hypot(c[0], c[1]);
  };
  // obere Schranke für den kleinsten Abstand: kürzester Gittervektor unter (±1, ±1)
  const L = Math.min(Math.hypot(...a), Math.hypot(...b), Math.hypot(a[0] + b[0], a[1] + b[1]), Math.hypot(a[0] - b[0], a[1] - b[1]));
  // Bindungen sind höchstens 1,05 L lang; |Bruchkoordinate| ≤ Länge · |reziproker Vektor|, Basisdifferenzen < 1
  const D = 1.05 * L + 1e-9;
  const R = [Math.ceil((D * Math.hypot(...b)) / flaeche) + 1, Math.ceil((D * Math.hypot(...a)) / flaeche) + 1];
  const kandidaten: { k: number, l: number, t: Vec2, d: number }[] = [];
  for (let k = 0; k < atome.length; k++) for (let l = k; l < atome.length; l++) {
    for (let i = -R[0]; i <= R[0]; i++) for (let j = -R[1]; j <= R[1]; j++) {
      // jede Bindung nur einmal: (k, l, t) und (l, k, −t) sind dieselbe
      if (k === l && (i < 0 || (i === 0 && j <= 0))) continue;
      const d = abstand(k, l, [i, j]);
      if (d > 1e-6 && d <= D) kandidaten.push({ k, l, t: [i, j], d });
    }
  }
  const dmin = Math.min(...kandidaten.map((x) => x.d));
  return kandidaten.filter((x) => x.d <= dmin * 1.05).map(({ k, l, t }) => ({ k, l, t, von: atome[k], nach: atome[l] }));
}

function bindungenSVG(st: Struktur, A: Ansicht, M: Metrik, bereich: Bereich, farbe: string) {
  const [[lo0, hi0], [lo1, hi1]] = bereich;
  const drin = (p: Vec2) => p[0] >= lo0 && p[0] <= hi0 && p[1] >= lo1 && p[1] <= hi1;
  const out: string[] = [];
  for (const { t, von, nach } of bindungenBasis(st, M)) {
    for (let i = Math.floor(lo0) - 1; i <= Math.ceil(hi0); i++) for (let j = Math.floor(lo1) - 1; j <= Math.ceil(hi1); j++) {
      const p: Vec2 = [von[0] + i, von[1] + j];
      const q: Vec2 = [nach[0] + t[0] + i, nach[1] + t[1] + j];
      if (!drin(p) || !drin(q)) continue;
      const u = A.zuBild(p); const v = A.zuBild(q);
      out.push(`M${f2(u[0])} ${f2(u[1])}L${f2(v[0])} ${f2(v[1])}`);
    }
  }
  return out.length ? `<path d="${out.join('')}" stroke="${farbe}" stroke-width="1.6" stroke-linecap="round" fill="none"/>` : '';
}

/** Ansicht der konventionellen Zelle: Bruchkoordinaten der konventionellen Zelle → Bild. */
const konvAnsicht: (A: Ansicht, r: Bestimmung) => Ansicht = (A, r) => ({ ...A, zuBild: (x) => A.zuBild(ausKonventionell(r, x)) });

/**
 * Ist die konventionelle Zelle die gegebene (gleiche Achsen, Ursprung bei 0, 0)? Mit Toleranz: Bei zentrierten
 * Gittern entsteht die Zelle aus der primitiven und trägt Rundungsfehler (z. B. 0,9999999999999999).
 */
export const istGegeben = (r: Bestimmung) => [[1, 0], [0, 1]].every((z, i) => z.every((x, j) => Math.abs(r.zelle[i][j] - x) < 1e-9))
  && Math.abs(r.ursprung[0]) < 1e-9 && Math.abs(r.ursprung[1]) < 1e-9;

/**
 * Beschriftung der Achsen einer Zelle (Ansicht Az der Zelle): ausserhalb, an den Kantenmitten. Ein Hof in der
 * Papierfarbe hält sie lesbar, wo sie auf Motiven liegen (Kontrast, Leitfaden Abschn. 5.4, #114).
 */
function achsenSVG(Az: Ansicht, namen: [string, string], farbe: string, papier: string, groesse: string) {
  const m = Az.zuBild([0.5, 0.5]);
  const marke = (p: Vec2, text: string) => {
    const q = Az.zuBild(p); const v = [q[0] - m[0], q[1] - m[1]]; const l = Math.hypot(...v) || 1;
    return `<text x="${f2(q[0] + (14 * v[0]) / l)}" y="${f2(q[1] + (14 * v[1]) / l)}">${text}</text>`;
  };
  const o = Az.zuBild([0, 0]);
  return `<g font-family="Source Serif 4, serif" font-style="italic" font-size="${groesse}" fill="${farbe}" stroke="${papier}" stroke-width="${f2(Number(groesse) / 4)}" stroke-linejoin="round" paint-order="stroke" text-anchor="middle" dominant-baseline="middle">${marke([0.36, 0], namen[0])}${marke([0, 0.36], namen[1])}</g>`
    + `<circle cx="${f2(o[0])}" cy="${f2(o[1])}" r="2.6" fill="${farbe}"/>`;
}

/**
 * Tafel A: die gegebene und die konventionelle Zelle mit der Struktur ringsum, darüber
 * Symmetrieelemente und asymmetrische Einheit der gefundenen Gruppe (in der konventionellen
 * Zelle, wie in ITA). fest: Ansicht, die beim Ziehen gleich bleibt. Rückgabe { svg, ansicht, ergebnis }.
 * @param auswahl Nummer des ausgewählten Basiseintrags
 * @param gegeben Ergebnis, das statt der Bestimmung gilt (Entwurf: festeBestimmung)
 */
export function strukturTafelA(st: Struktur, anzeige: Anzeige, farben: Farben, auswahl: number | null = null, fest: Ansicht | null = null, gegeben: Bestimmung | null | undefined = undefined): { svg: string, ansicht: Ansicht, ergebnis: Bestimmung | null } {
  const M = metrik(st);
  const r = gegeben === undefined ? strukturSymmetrie(st) : gegeben;
  let A0 = fest;
  if (!A0) {
    const ecken: Vec2[] = [[0, 0], [1, 0], [0, 1], [1, 1]];
    if (r) for (const c of ([[0, 0], [1, 0], [0, 1], [1, 1]] as Vec2[])) ecken.push(ausKonventionell(r, c));
    const cs = ecken.map((p) => kart(M, p));
    const rand = 0.3;
    const box: [number, number, number, number] = [Math.min(...cs.map((c) => c[0])) - rand, Math.min(...cs.map((c) => c[1])) - rand, Math.max(...cs.map((c) => c[0])) + rand, Math.max(...cs.map((c) => c[1])) + rand];
    // Zoom: der Ausschnitt zoom-mal kleiner um die Mitte, ohne Rand (wie Tafel A von „Ebenengruppen“)
    const aus = anzeige.zoom ? zoomAusschnitt(M, box, 20, anzeige.zoom.faktor, anzeige.zoom.mitte) : { box, rand: 20 };
    A0 = ansicht(M, aus.box, 520, aus.rand);
  }
  const A = A0;
  const istZelle = r && istGegeben(r);
  const teile = [`<rect width="520" height="520" fill="${farben.paper}"/>`];
  // Gitter der gegebenen Zellen (dünn) im ganzen Bild
  const [[lo0, hi0], [lo1, hi1]] = bildBereich(A, 1);
  const linie = (p: Vec2, q: Vec2) => { const [a, b] = [A.zuBild(p), A.zuBild(q)]; return `<line x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="${farben.line}" stroke-width="1"/>`; };
  for (let i = Math.floor(lo0); i <= Math.ceil(hi0); i++) teile.push(linie([i, lo1], [i, hi1]));
  for (let j = Math.floor(lo1); j <= Math.ceil(hi1); j++) teile.push(linie([lo0, j], [hi0, j]));
  if (!istZelle) {
    // gestrichelt neben der konventionellen Zelle; ohne sie ist die gegebene Zelle die einzige
    const poly = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Vec2[]).map((p) => pt(A.zuBild(p))).join(' ');
    teile.push(anzeige.zelle || !r
      ? `<polygon points="${poly}" fill="none" stroke="${farben.muted}" stroke-width="1.4" stroke-dasharray="4 3"/>`
      : `<polygon points="${poly}" fill="none" stroke="${farben.accent}" stroke-width="2.2"/>`);
  }
  if (r) {
    const Ak = konvAnsicht(A, r);
    const zelle = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Vec2[]).map((p) => pt(Ak.zuBild(p))).join(' ');
    if (anzeige.ae) {
      const ae = gruppe(r.symbol).ae.map((p) => pt(Ak.zuBild(p))).join(' ');
      teile.push(`<polygon points="${ae}" fill="${farben.crystal}" fill-opacity="0.6" stroke="${farben.accent}" stroke-width="1.4" stroke-dasharray="5 3"/>`);
    }
    if (anzeige.fuell) {
      const [lo, hi] = konvBereich(r, A);
      teile.push(...aeFuellung(gruppe(r.symbol), Ak, lo, hi, farben, null, true));
    }
    if (anzeige.zelle) teile.push(`<polygon class="konv-zelle" points="${zelle}" fill="none" stroke="${farben.accent}" stroke-width="2.2"/>`);
  }
  if (anzeige.bindungen) teile.push(bindungenSVG(st, A, M, bildBereich(A), farben.muted));
  if (r && st.striche?.length) {
    const [[a0, a1], [b0, b1]] = bildBereich(A);
    teile.push(strichSVG(gruppe(r.symbol), konvAnsicht(A, r), st.striche, Math.floor(Math.min(a0, b0)), Math.ceil(Math.max(a1, b1)), farben, 2.6 * Math.min(anzeige.k ?? 1, 1.4)));
  }
  teile.push(basisSVG(st, A, M, bildBereich(A), farben, auswahl));
  // Symmetrieelemente über den Motiven, damit Drehpunkte auf Atomen sichtbar bleiben
  if (r && anzeige.elemente) teile.push(elementeSVG(gruppe(r.symbol), elementeImBereich(gruppe(r.symbol), 1), konvAnsicht(A, r), farben, anzeige.farben, { k: anzeige.k ?? 1 }));
  // Achsen: gegebene Zelle a, b; konventionelle a′, b′ (nur wenn verschieden)
  // Beschriftung der Achsen wie in Tafel A der Ebenengruppen (zeichnung.ts): wächst mit der Symbolgrösse k
  const schrift = f2(19 * Math.min(anzeige.k ?? 1, 1.4));
  teile.push(achsenSVG(A, ['a', 'b'], istZelle || !anzeige.zelle ? farben.accent : farben.muted, farben.paper, schrift));
  if (r && !istZelle && anzeige.zelle) teile.push(achsenSVG(konvAnsicht(A, r), ['a′', 'b′'], farben.accent, farben.paper, schrift));
  return { svg: teile.join(''), ansicht: A, ergebnis: r };
}

/**
 * Tafel B: grösserer Ausschnitt der Struktur, konventionelle Zelle hervorgehoben; zoom > 1 zeigt einen kleineren Ausschnitt grösser.
 * Zelle weglassen (zelle) und Symmetrieelemente über das ganze Muster legen (elemente, im Skript Kap. 8 und mit
 * „Symmetrieelemente im Muster“ der App); richtungsfarben: die Elemente in den Farben ihrer Blickrichtung; fuell: die
 * asymmetrische Einheit der bestimmten Gruppe mit allen Bildern gefüllt, einfarbig (Tapete) in einer Farbe.
 */
export function strukturTafelB(st: Struktur, farben: Farben, r: Bestimmung | null, zoom: number = 1, { zelle: mitZelle = true, elemente = false, richtungsfarben = false, fuell = false, einfarbig = false, feld = 1 }: { zelle?: boolean, elemente?: boolean, richtungsfarben?: boolean, fuell?: boolean, einfarbig?: boolean, feld?: number } = {}): { svg: string, ansicht: Ansicht, viewBox: string } {
  const M = metrik(st);
  const mitte = kart(M, [0.5, 0.5]);
  const w = (4.4 * Math.max(1, st.ba)) / zoom;
  const box: [number, number, number, number] = [mitte[0] - w / 2, mitte[1] - w / 2, mitte[0] + w / 2, mitte[1] + w / 2];
  const { ueber, viewBox, rahmen } = feldRahmen(feld);
  const [dx, dy] = ueber;
  const A = { ...ansicht(M, box, 520, 10), ueber };
  // Ecken des Ausschnitts (kartesisch) in Bruchkoordinaten, mit dem Überstand des Felds
  const [ux, uy] = [dx / A.s, dy / A.s];
  const ecken = ([[box[0] - ux, box[1] - uy], [box[2] + ux, box[1] - uy], [box[0] - ux, box[3] + uy], [box[2] + ux, box[3] + uy]] as Kartesisch<Vec2>[]).map((c) => bruchVon(M, c));
  const lo = Math.floor(Math.min(...ecken.flat())) - 1; const hi = Math.ceil(Math.max(...ecken.flat())) + 1;
  const teile = [`<defs><clipPath id="ausschnitt-s"><rect ${rahmen} rx="6"/></clipPath></defs>`,
    `<rect x="${-dx}" y="${-dy}" width="${520 + 2 * dx}" height="${520 + 2 * dy}" fill="${farben.paper}"/>`, '<g clip-path="url(#ausschnitt-s)">'];
  if (r && mitZelle) {
    const Ak = konvAnsicht(A, r);
    const zelle = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Vec2[]).map((p) => pt(Ak.zuBild(p))).join(' ');
    teile.push(`<polygon points="${zelle}" fill="${farben.crystal}" fill-opacity="0.35" stroke="${farben.accent}" stroke-width="2"/>`);
  }
  if (r && fuell) {
    const [lo1, hi1] = konvBereich(r, A);
    teile.push(...aeFuellung(gruppe(r.symbol), konvAnsicht(A, r), lo1, hi1, farben, einfarbig ? farben.upper : null, true));
  }
  if (st.bindungen !== false) teile.push(bindungenSVG(st, A, M, [[lo, hi], [lo, hi]], farben.muted));
  if (r && st.striche?.length) teile.push(strichSVG(gruppe(r.symbol), konvAnsicht(A, r), st.striche, lo, hi, farben, 2));
  teile.push(basisSVG(st, A, M, [[lo, hi], [lo, hi]], farben));
  if (r && elemente) {
    // Elemente einer konventionellen Zelle, über den ganzen Ausschnitt wiederholt (der Ausschnitt schneidet ab)
    const g = gruppe(r.symbol);
    const e = elementeImBereich(g, 1);
    const alle: { drehpunkte: typeof e.drehpunkte, linien: typeof e.linien } = { drehpunkte: [], linien: [] };
    const Ak = konvAnsicht(A, r);
    const n = Math.ceil(hi - lo) + 2;
    // nur, was ins Bild reicht (mit Rand für die Symbole)
    const imBild = (q: Vec2) => { const b = Ak.zuBild(q); return b[0] > -40 - dx && b[0] < 560 + dx && b[1] > -40 - dy && b[1] < 560 + dy; };
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      for (const d of e.drehpunkte) {
        const q: Vec2 = [d.punkt[0] + i, d.punkt[1] + j];
        if (imBild(q)) alle.drehpunkte.push({ ...d, punkt: q });
      }
      for (const l of e.linien) {
        const st = (l.strecke.map((q) => [q[0] + i, q[1] + j]) as [Vec2, Vec2]);
        if (imBild(st[0]) || imBild(st[1]) || imBild([(st[0][0] + st[1][0]) / 2, (st[0][1] + st[1][1]) / 2])) alle.linien.push({ ...l, strecke: st });
      }
    }
    teile.push(elementeSVG(g, alle, Ak, farben, richtungsfarben));
  }
  teile.push('</g>');
  teile.push(`<rect ${rahmen} rx="6" fill="none" stroke="${farben.line}" stroke-width="1"/>`);
  return { svg: teile.join(''), ansicht: A, viewBox };
}

/**
 * Lage jedes Basiseintrags in der gefundenen Gruppe (Wyckoff-Lage der Motivmitte).
 */
export function basisLagen(st: Struktur, r: Bestimmung | null): { x: Vec2, zaehligkeit: number, buchstabe: string, symbol: string }[] {
  if (!r) return [];
  const g = gruppe(r.symbol);
  return st.basis.map((e) => {
    const x = inKonventionell(r, (e.p.map(mod1) as Vec2));
    const l = lage(g, x, 1e-4);
    return { x, zaehligkeit: l.zaehligkeit, buchstabe: l.buchstabe, symbol: l.symbol };
  });
}

/** Konventionelle Zelle in a, b; null, wenn sie (bis auf Vorzeichen) die gegebene ist. */
export function zellText(z: Mat2) {
  const a: Vec2 = [z[0][0], z[1][0]];
  const b: Vec2 = [z[0][1], z[1][1]];
  const gleich = (u: Vec2, v: Vec2) => Math.abs(Math.abs(u[0]) - v[0]) < 1e-9 && Math.abs(Math.abs(u[1]) - v[1]) < 1e-9;
  if (gleich(a, [1, 0]) && gleich(b, [0, 1])) return null;
  return `<i>a</i>′ = ${vektorText(a)}, <i>b</i>′ = ${vektorText(b)}`;
}

/**
 * Kenndaten im Modus „Muster entwerfen“ (HTML), wie eine Atomliste: die gewählte Gruppe, je Motiv seine Lage (Wyckoff-Lage,
 * Zähligkeit, Lagesymmetrie) und die Zahl seiner Bilder. Überlagern sich Bilder, weil dem Motiv die Lagesymmetrie in seiner
 * Ausrichtung fehlt, steht dabei, wie viele verschiedene an jeder Stelle liegen (in einem Kristall wäre das Fehlordnung).
 * Es wird nichts bestimmt: Was das Muster tatsächlich für eine Symmetrie hat, zeigt „Gitter und Basis“.
 * @param umstellung nach dem Übergang aus „Gitter und Basis“: die neue
 * Zelle in Vielfachen der vorherigen und der neue Ursprung
 */
export function entwurfHTML(en: import('./zustand.ts').EntwurfZustand, farben: Farben, umstellung: { zelle: Mat2 | null, ursprung: Vec2 | null } | null = null) {
  const g = gruppe(en.gruppe); const d = g.daten; const M = metrik(en);
  const f = motivFarben(farben);
  const teile = [t(`
    <div class="info-head">
      <div class="hm-big">${symbolHTML(en.gruppe)}</div>
      <div class="hm-meta"><span>Ebenengruppe Nr. ${d.nr} · ${SYSTEME[d.system].name}</span><span>gewählt, nicht bestimmt · <button class="linkbtn" type="button" data-zu-eg="${en.gruppe}" data-tip="Die Gruppe mit Symmetriegerüst, Lagen und Operationen ansehen.">im Modus „Ebenengruppen“ ansehen</button></span></div>
    </div>`, `
    <div class="info-head">
      <div class="hm-big">${symbolHTML(en.gruppe)}</div>
      <div class="hm-meta"><span>Plane group No. ${d.nr} · ${SYSTEME[d.system].name}</span><span>chosen, not determined · <button class="linkbtn" type="button" data-zu-eg="${en.gruppe}" data-tip="See the group with its symmetry diagram, positions and operations.">view in the mode “Plane groups”</button></span></div>
    </div>`)];
  if (umstellung && (umstellung.zelle || umstellung.ursprung)) {
    const zelle = umstellung.zelle ? zellText(umstellung.zelle) : null;
    teile.push(t(`<p class="note">Beim Übergang auf die konventionelle Zelle nach ITA umgestellt: ${[
      zelle ? `${zelle} der vorherigen Zelle` : '',
      umstellung.ursprung ? `neuer Ursprung bei ${koordText(umstellung.ursprung)} der vorherigen Zelle` : '',
    ].filter(Boolean).join(', ')}. ${zelle ? 'Das Bild ist dabei gedreht, weil <i>b</i>′ waagrecht liegt.' : 'Das Bild ist dabei nur verschoben.'}</p>`, `<p class="note">Converted to the conventional cell of ITA: ${[
      zelle ? `${zelle} of the previous cell` : '',
      umstellung.ursprung ? `new origin at ${koordText(umstellung.ursprung)} of the previous cell` : '',
    ].filter(Boolean).join(', ')}. ${zelle ? 'The picture is rotated in the process, because <i>b</i>′ lies horizontally.' : 'The picture is only shifted in the process.'}</p>`));
  }
  teile.push(t(`<dl class="facts">
      <div><dt>Bravais-Gitter</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Punktgruppe</dt><dd>${symbolHTML(d.punktgruppe)} <span class="muted" title="Schoenflies-Symbol der Punktgruppe">(${schoenfliesHTML(d.punktgruppe)})</span></dd></div>
      <div><dt>Operationen je Zelle</dt><dd class="num">${g.ordnung}</dd></div>
    </dl>`, `<dl class="facts">
      <div><dt>Bravais lattice</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Point group</dt><dd>${symbolHTML(d.punktgruppe)} <span class="muted" title="Schoenflies symbol of the point group">(${schoenfliesHTML(d.punktgruppe)})</span></dd></div>
      <div><dt>Operations per cell</dt><dd class="num">${g.ordnung}</dd></div>
    </dl>`));
  if (!en.basis.length) {
    teile.push(t('<p>Der Entwurf ist leer: Mit „Hinzufügen“ ein Motiv in die Zelle setzen. Es erscheint mit allen Operationen der Gruppe.</p>', '<p>The design is empty: place a motif in the cell with “Add”. It appears with all operations of the group.</p>'));
    return teile.join('');
  }
  const zeilen = en.basis.map((e) => {
    const l = lage(g, e.p, 1e-4);
    const bilder = bilderMitOperation(g, M, e).length;
    const mehr = ueberlagerung(g, M, e);
    return `<tr><td><i class="sw" style="background:${f[(e.farbe ?? 0) % f.length]}"></i> ${MOTIVE[e.motiv].name}${e.spiegel ? t(' (gespiegelt)', ' (mirrored)') : ''}</td><td data-titel="${t('Eigene Symmetrie', 'Own symmetry')}">${lageHTML(MOTIVE[e.motiv].symmetrie)}</td>
      <td data-titel="${t('Lage (x, y)', 'Position (x, y)')}">${koordText(e.p.map(mod1))}</td><td class="num" data-titel="${t('Wyckoff-Lage', 'Wyckoff position')}">${l.zaehligkeit} <span class="wy">${l.buchstabe}</span></td><td data-titel="${t('Lagesymmetrie', 'Site symmetry')}">${lageHTML(l.symbol)}</td>
      <td class="num" data-titel="${t('Bilder je Zelle', 'Images per cell')}">${bilder}${mehr > 1 ? t(`, davon ${mehr} überlagert`, `, ${mehr} of them superimposed`) : ''}</td></tr>`;
  }).join('');
  teile.push(t(`<h3>Motive</h3>
    <div class="tabwrap"><table class="itatab bloecke"><thead><tr><th>Motiv</th><th>Eigene Symmetrie</th><th>Lage (<i>x</i>, <i>y</i>)</th><th>Wyckoff-Lage</th><th>Lagesymmetrie</th><th>Bilder je Zelle</th></tr></thead><tbody>${zeilen}</tbody></table></div>`, `<h3>Motifs</h3>
    <div class="tabwrap"><table class="itatab bloecke"><thead><tr><th>Motif</th><th>Own symmetry</th><th>Position (<i>x</i>, <i>y</i>)</th><th>Wyckoff position</th><th>Site symmetry</th><th>Images per cell</th></tr></thead><tbody>${zeilen}</tbody></table></div>`));
  const unpassend = en.basis.filter((e) => passtNichtZurLage(g, M, e));
  if (unpassend.length) {
    const liste = unpassend.map((e) => t(`<li>${MOTIVE[e.motiv].name}${e.spiegel ? ', gespiegelt' : ''}: ${ueberlagerung(g, M, e)} verschiedene Bilder an derselben Stelle</li>`, `<li>${MOTIVE[e.motiv].name}${e.spiegel ? ', mirrored' : ''}: ${ueberlagerung(g, M, e)} different images at the same place</li>`)).join('');
    teile.push(t(`<div class="erklaerbox"><strong>Überlagerte Bilder.</strong> Diese Motive haben die Lagesymmetrie ihrer Lage nicht in ihrer Ausrichtung:<ul>${liste}</ul>Ihre Bilder fallen auf dieselbe Stelle, aber nicht aufeinander; in einem Kristall wäre das Fehlordnung. Ein Motiv mit mindestens der Lagesymmetrie, passend ausgerichtet, erscheint dort nur einmal.</div>`, `<div class="erklaerbox"><strong>Superimposed images.</strong> These motifs do not have the site symmetry of their position in their orientation:<ul>${liste}</ul>Their images fall on the same place but not onto each other; in a crystal this would be disorder. A motif with at least the site symmetry, suitably oriented, appears there only once.</div>`));
  }
  teile.push(t('<p class="note">Gruppe und Zelle bleiben fest, die App bestimmt die Symmetrie des Musters nicht. Was ein Muster tatsächlich für eine Symmetrie hat, zeigt der Modus „Gitter und Basis“.</p>', '<p class="note">Group and cell stay fixed, the app does not determine the symmetry of the pattern. The mode “Lattice and basis” shows which symmetry a pattern really has.</p>'));
  return teile.join('');
}

/**
 * Kenndaten (HTML). st: Struktur; r: Ergebnis; vorher: Symbol vor der letzten Änderung (oder
 * null); farben: Motivfarben. Knopf data-zu-eg öffnet die Gruppe im Modus „Ebenengruppen“; weiter: der Übergang
 * „In ‚Muster entwerfen‘ weiterbearbeiten“ mit Grund und Folge (HTML, struktur-ui.ts), bei der bestimmten Gruppe
 * (Leitfaden Abschn. 5.1, #162).
 */
export function strukturHTML(st: Struktur, r: Bestimmung | null, vorher: string | null, farben: Farben, weiter: { knopf: string, hinweis: string } = { knopf: '', hinweis: '' }) {
  if (!r) return t('<p>Die Basis ist leer: Mit „Hinzufügen“ ein Motiv in die Struktur setzen.</p>', '<p>The basis is empty: place a motif in the structure with “Add”.</p>');
  const d = r.gruppe;
  const f = motivFarben(farben);
  const lagen = basisLagen(st, r);
  const zelle = zellText(r.zelle);
  const aenderung = vorher && vorher !== r.symbol
    ? t(`<div class="erklaerbox"><strong>Geändert: ${symbolHTML(vorher)} → ${symbolHTML(r.symbol)}</strong> (Operationen je Zelle ${gruppe(vorher).ordnung} → ${r.ordnung})</div>`, `<div class="erklaerbox"><strong>Changed: ${symbolHTML(vorher)} → ${symbolHTML(r.symbol)}</strong> (operations per cell ${gruppe(vorher).ordnung} → ${r.ordnung})</div>`) : '';
  const zeilen = st.basis.map((e, k) => {
    const l = lagen[k];
    return `<tr><td><i class="sw" style="background:${f[(e.farbe ?? 0) % f.length]}"></i> ${MOTIVE[e.motiv].name}${e.spiegel ? t(' (gespiegelt)', ' (mirrored)') : ''}</td><td data-titel="${t('Eigene Symmetrie', 'Own symmetry')}">${lageHTML(MOTIVE[e.motiv].symmetrie)}</td>
      <td data-titel="${t('Lage (a, b)', 'Position (a, b)')}">${koordText(e.p.map(mod1))}</td><td data-titel="${t('Lage (a′, b′)', 'Position (a′, b′)')}">${koordText(l.x)}</td>
      <td class="num" data-titel="${t('Wyckoff-Lage', 'Wyckoff position')}">${l.zaehligkeit} <span class="wy">${l.buchstabe}</span></td><td data-titel="${t('Lagesymmetrie', 'Site symmetry')}">${lageHTML(l.symbol)}</td></tr>`;
  }).join('');
  return t(`
    <div class="info-head">
      <div class="hm-big">${symbolHTML(r.symbol)}</div>
      <div class="hm-meta"><span>Ebenengruppe Nr. ${d.nr} · ${SYSTEME[d.system].name}</span><span>bestimmt aus Gitter und Basis · <button class="linkbtn" type="button" data-zu-eg="${r.symbol}" data-tip="Die Gruppe mit Symmetriegerüst, Lagen und Operationen ansehen.">im Modus „Ebenengruppen“ ansehen</button>${weiter.knopf ? ` · ${weiter.knopf}` : ''}</span></div>
    </div>
    ${weiter.hinweis}
    ${aenderung}
    <dl class="facts">
      <div><dt>Bravais-Gitter</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Punktgruppe</dt><dd>${symbolHTML(d.punktgruppe)} <span class="muted" title="Schoenflies-Symbol der Punktgruppe">(${schoenfliesHTML(d.punktgruppe)})</span></dd></div>
      <div><dt>Operationen je Zelle</dt><dd class="num">${r.ordnung}</dd></div>
      <div class="wide"><dt>Konventionelle Zelle nach ITA</dt><dd>${zelle ?? 'die gegebene Zelle (<i>a</i>, <i>b</i>)'}${r.primitiv > 1 ? `; die gegebene Zelle enthält ${r.primitiv} Gitterpunkte, die kleinste Zelle ist ${r.primitiv}-mal kleiner` : ''}</dd></div>
      <div class="wide"><dt>Ursprung nach ITA</dt><dd>bei ${koordText(r.ursprung)} der gegebenen Zelle</dd></div>
    </dl>
    <h3>Basis</h3>
    <div class="tabwrap"><table class="itatab bloecke"><thead><tr><th>Motiv</th><th>Eigene Symmetrie</th><th>Lage (<i>a</i>, <i>b</i>)</th><th>Lage (<i>a</i>′, <i>b</i>′)</th><th>Wyckoff-Lage</th><th>Lagesymmetrie</th></tr></thead><tbody>${zeilen}</tbody></table></div>
    <p class="note">Die Lagesymmetrie einer Motivmitte ist höchstens so hoch wie die eigene Symmetrie des Motivs. Ist sie kleiner, nutzt die Struktur nicht die ganze Symmetrie des Motivs.</p>`, `
    <div class="info-head">
      <div class="hm-big">${symbolHTML(r.symbol)}</div>
      <div class="hm-meta"><span>Plane group No. ${d.nr} · ${SYSTEME[d.system].name}</span><span>determined from lattice and basis · <button class="linkbtn" type="button" data-zu-eg="${r.symbol}" data-tip="See the group with its symmetry diagram, positions and operations.">view in the mode “Plane groups”</button>${weiter.knopf ? ` · ${weiter.knopf}` : ''}</span></div>
    </div>
    ${weiter.hinweis}
    ${aenderung}
    <dl class="facts">
      <div><dt>Bravais lattice</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Point group</dt><dd>${symbolHTML(d.punktgruppe)} <span class="muted" title="Schoenflies symbol of the point group">(${schoenfliesHTML(d.punktgruppe)})</span></dd></div>
      <div><dt>Operations per cell</dt><dd class="num">${r.ordnung}</dd></div>
      <div class="wide"><dt>Conventional cell of ITA</dt><dd>${zelle ?? 'the given cell (<i>a</i>, <i>b</i>)'}${r.primitiv > 1 ? `; the given cell contains ${r.primitiv} lattice points, the smallest cell is ${r.primitiv} times smaller` : ''}</dd></div>
      <div class="wide"><dt>Origin of ITA</dt><dd>at ${koordText(r.ursprung)} of the given cell</dd></div>
    </dl>
    <h3>Basis</h3>
    <div class="tabwrap"><table class="itatab bloecke"><thead><tr><th>Motif</th><th>Own symmetry</th><th>Position (<i>a</i>, <i>b</i>)</th><th>Position (<i>a</i>′, <i>b</i>′)</th><th>Wyckoff position</th><th>Site symmetry</th></tr></thead><tbody>${zeilen}</tbody></table></div>
    <p class="note">The site symmetry of a motif centre is at most as high as the motif’s own symmetry. If it is lower, the structure does not use the whole symmetry of the motif.</p>`);
}
