// Modus „Muster entwerfen“ (#136; vorher „Symmetrie festhalten“ in „Gitter und Basis“, #121): Bahnen von Motiven unter
// einer Ebenengruppe, Vertreter je Bahn und Umrechnung auf die konventionelle Zelle einer bestimmten Gruppe (Übergang
// aus „Gitter und Basis“). Entscheidungen in GUIDE.md („Muster entwerfen“) und im Konzept.
//
// Die Gruppe steht in der gegebenen Zelle in der Aufstellung nach ITA. Orientierung eines Motivs:
// O = D(winkel) · S^spiegel mit der Drehung D (im Uhrzeigersinn, y nach unten, wie motivKart) und der
// Spiegelung S an der eigenen y-Achse (x → −x). Das Bild unter einer Operation mit kartesischem
// Drehanteil C hat die Orientierung C · O.

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { anwenden, mod1, lage, gruppe } from './symmetrie.ts';
import { ebenengruppe } from './ebenengruppen.ts';
import { TOL as TOL_BESTIMMUNG } from './bestimmung.ts';
import { metrik, kart, kartMatrix, grad } from './zeichnung.ts';
import { MOTIVE, motivKart, chiral } from './motive.ts';
import { GITTER_START, gitterZurGruppe } from './zustand.ts';

import type { Vec2, Mat2, Grad } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Gruppe, Op } from './symmetrie.ts';
import type { Metrik } from './zeichnung.ts';
import type { Basiseintrag } from './motive.ts';
import type { Bestimmung } from './bestimmung.ts';

/** Orientierung als Matrix (kartesisch). */
export function orientierung(e: Pick<Basiseintrag, 'winkel' | 'spiegel'>): Mat2 {
  const w = ((e.winkel ?? 0) * Math.PI) / 180;
  const c = Math.cos(w); const n = Math.sin(w); const sx = e.spiegel ? -1 : 1;
  return [[c * sx, -n], [n * sx, c]];
}

/**
 * Winkel und Spiegelung zu einer orthogonalen Matrix N (Umkehrung von orientierung()). Bei einem
 * achiralen Motiv entfällt die Spiegelung: Es ist zu seiner y-Achse symmetrisch, D · S wirkt wie D.
 */
export function ausOrientierung(N: Mat2, motiv: string): { winkel: Grad, spiegel?: true } {
  const gespiegelt = N[0][0] * N[1][1] - N[0][1] * N[1][0] < 0;
  // D = N · S, falls gespiegelt (S² = 1); Winkel aus der ersten Spalte von D
  const d0 = gespiegelt ? -N[0][0] : N[0][0]; const d1 = gespiegelt ? -N[1][0] : N[1][0];
  const w = Math.round(((Math.atan2(d1, d0) * 180) / Math.PI) * 1e9) / 1e9;
  return { winkel: grad(umlauf(w)), ...(gespiegelt && chiral(motiv) ? { spiegel: (true as const) } : {}) };
}

/** Winkel in 0° bis unter 360° (wie umlauf() in zustand.ts, hier ohne dessen Abhängigkeiten). */
const umlauf = (w: number) => { const r = ((w % 360) + 360) % 360; return r >= 360 ? 0 : r; };

const mal: (A: Mat2, B: Mat2) => Mat2 = (A, B) => [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]];

/** Abstand modulo Gitter (komponentenweise, Bruchkoordinaten). */
const abstandMod = (p: Vec2, q: Vec2) => Math.max(...[0, 1].map((i) => { const d = p[i] - q[i]; return Math.abs(d - Math.round(d)); }));

/**
 * Bahn eines Motivs: seine Bilder unter den Operationen der Gruppe, Lagen in [0, 1)². Bilder, die zusammenfallen
 * (gleichesMotiv(): gleiches Motiv, gleiche Lage, gleiche Orientierung, mit der Toleranz der Bestimmung), kommen nur
 * einmal vor, das erste in der Reihenfolge von g.alle (die Identität zuerst, also der Vertreter). Bilder auf derselben
 * Lage, die sich in der Orientierung unterscheiden, bleiben alle: Sie überlagern sich (Konzept „Muster entwerfen“,
 * Abschn. 2, Punkt 14). Das erste Bild ist der Eintrag selbst, mit seiner Lage in [0, 1)². Das Gitter M muss zum
 * System der Gruppe passen, sonst ein Fehler.
 */
export const motivBahn: (g: Gruppe, M: Metrik, e: Basiseintrag) => Basiseintrag[] = (g, M, e) => bilderMitOperation(g, M, e).map((b) => b.bild);

/**
 * Bild eines Motivs unter einer Operation (Lage in [0, 1)²), ohne Prüfung auf Zusammenfallen. @param name Symbol der Gruppe, für die Fehlermeldung
 */
export function bildUnter(op: Op, M: Metrik, e: Basiseintrag, name: string = ''): Basiseintrag {
  const K = kartMatrix(M, op.R);
  // nur, wenn das Gitter zum System der Gruppe passt (sorgt der Aufrufer dafür); sonst wäre K keine Drehung
  if (Math.abs(K[0][0] * K[0][0] + K[1][0] * K[1][0] - 1) > 1e-6 || Math.abs(K[0][0] * K[0][1] + K[1][0] * K[1][1]) > 1e-6) {
    throw new Error(t(`Gitter passt nicht zur Gruppe${name ? ` ${name}` : ''}`, `lattice does not fit the group${name ? ` ${name}` : ''}`));
  }
  const bild: Basiseintrag = { motiv: e.motiv, p: (anwenden(op, e.p).map(mod1) as Vec2), ...ausOrientierung(mal(K, orientierung(e)), e.motiv) };
  if (e.farbe !== undefined) bild.farbe = e.farbe;
  if (e.groesse !== undefined) bild.groesse = e.groesse;
  if (e.fuge) bild.fuge = true;
  return bild;
}

/**
 * Wie motivBahn(), mit der Nummer der Operation in g.alle je Bild (zum Ziehen und Bearbeiten eines Bildes).
 */
export function bilderMitOperation(g: Gruppe, M: Metrik, e: Basiseintrag): { bild: Basiseintrag, op: number }[] {
  const out: { bild: Basiseintrag, op: number }[] = [];
  g.alle.forEach((op, i) => {
    const bild = bildUnter(op, M, e, g.daten.symbol);
    if (out.some((b) => gleichesMotiv(b.bild, bild))) return;
    out.push({ bild, op: i });
  });
  return out;
}

/**
 * Vertreter, dessen Bild unter der Operation op das Motiv b ist (Umkehrung von bildUnter(); Lage in [0, 1)²).
 * Damit gehen Ziehen und Bearbeiten eines Bildes an den Vertreter (GUIDE.md, „Muster entwerfen“).
 */
export function vertreterVon(op: Op, M: Metrik, b: Basiseintrag): Basiseintrag {
  const d = op.R[0][0] * op.R[1][1] - op.R[0][1] * op.R[1][0];
  const inv: Op = { R: [[op.R[1][1] / d, -op.R[0][1] / d], [-op.R[1][0] / d, op.R[0][0] / d]], t: [0, 0] };
  const t = [inv.R[0][0] * op.t[0] + inv.R[0][1] * op.t[1], inv.R[1][0] * op.t[0] + inv.R[1][1] * op.t[1]];
  inv.t = [-t[0], -t[1]];
  return bildUnter(inv, M, b);
}

/**
 * Passt das Motiv eines Vertreters nicht zur Lagesymmetrie? Dann bildet eine Operation seine Lage auf sich ab,
 * aber das Motiv auf ein anderes; seine Bilder überlagern sich (GUIDE.md, „Muster entwerfen“, Zusammenfallende Bilder).
 */
export function passtNichtZurLage(g: Gruppe, M: Metrik, e: Basiseintrag) {
  const p = (e.p.map(mod1) as Vec2);
  return g.alle.some((op) => {
    const q = (anwenden(op, p).map(mod1) as Vec2);
    return abstandMod(q, p) < TOL_BESTIMMUNG && !gleichesMotiv(bildUnter(op, M, { ...e, p }), { ...e, p });
  });
}

/**
 * Wie viele verschiedene Bilder eines Vertreters liegen an seiner Lage? 1, ausser das Motiv passt nicht zur
 * Lagesymmetrie: dann überlagern sich mehrere (in einem Kristall wäre das Fehlordnung); für die Kenndaten.
 */
export function ueberlagerung(g: Gruppe, M: Metrik, e: Basiseintrag) {
  const p = (e.p.map(mod1) as Vec2);
  return bilderMitOperation(g, M, e).filter((b) => abstandMod(b.bild.p, p) < TOL_BESTIMMUNG).length;
}

/** Alle Motive der Struktur: die Bahnen der Vertreter nacheinander. */
export const ausschreiben = (g: Gruppe, M: Metrik, vertreter: Basiseintrag[]) => vertreter.flatMap((e) => motivBahn(g, M, e));

/**
 * Gleiche Motive: Motiv, Farbe und Grösse gleich, Lage gleich modulo Gitter und dieselben Punkte
 * (die eigene Symmetrie zählt: ein um 90° gedrehtes Quadrat ist dasselbe).
 */
export function gleichesMotiv(a: Basiseintrag, b: Basiseintrag, tol: number = TOL_BESTIMMUNG) {
  if (a.motiv !== b.motiv || (a.farbe ?? 0) !== (b.farbe ?? 0) || Boolean(a.fuge) !== Boolean(b.fuge)) return false;
  const ga = a.groesse ?? MOTIVE[a.motiv].groesse; const gb = b.groesse ?? MOTIVE[b.motiv].groesse;
  if (Math.abs(ga - gb) > 1e-9 || abstandMod(a.p, b.p) >= tol) return false;
  // Punkte relativ zur Mitte (kartesisch, |a| = 1), mit derselben Toleranz wie die Lage, mindestens 1e-6 der Grösse
  const pa = motivKart(a); const pb = motivKart(b);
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
export function vertreter(g: Gruppe, M: Metrik, basis: Basiseintrag[], tol: number = TOL_BESTIMMUNG): Basiseintrag[] {
  const out: Basiseintrag[] = [];
  const bilder: Basiseintrag[] = [];
  for (const e of basis) {
    if (bilder.some((b) => gleichesMotiv(b, e, tol))) continue;
    const v = { ...e, p: lage(g, e.p, tol).punkt };
    out.push(v);
    bilder.push(...motivBahn(g, M, v));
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
export function rechtshaendig(Z: Mat2, system: import('./ebenengruppen.ts').System): Mat2 {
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
export function umrechnen(st: { ba: number, gamma: Grad, basis: Basiseintrag[] }, r: Bestimmung): { ba: number, gamma: Grad, basis: Basiseintrag[] } {
  const M = metrik(st);
  const Z = rechtshaendig(r.zelle, r.gruppe.system);
  const a = kart(M, [Z[0][0], Z[1][0]]); const b = kart(M, [Z[0][1], Z[1][1]]);
  const la = Math.hypot(...a); const lb = Math.hypot(...b);
  // exakt nach dem System der Gruppe (sonst entscheiden Rundungsfehler, welche der gleichwertigen Zellen die
  // Bestimmung danach wählt, z. B. γ = 120,00000000000001); sonst auf 1e-9 gerundet
  const sys = r.gruppe.system;
  const rund = (x: number) => Math.round(x * 1e9) / 1e9;
  const ba = sys === 'quadratisch' || sys === 'hexagonal' ? 1 : rund(lb / la);
  const gamma = sys === 'hexagonal' ? 120 : sys === 'schiefwinklig'
    ? rund((Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (la * lb)))) * 180) / Math.PI) : 90;
  const M2 = metrik({ ba, gamma: grad(gamma) });
  // T bildet die alten kartesischen Koordinaten auf die neuen ab: T · a = M2.a, T · b = M2.b
  const alt: Mat2 = [[a[0], b[0]], [a[1], b[1]]];
  const d = alt[0][0] * alt[1][1] - alt[0][1] * alt[1][0];
  const altInv: Mat2 = [[alt[1][1] / d, -alt[0][1] / d], [-alt[1][0] / d, alt[0][0] / d]];
  const T = mal([[M2.a[0], M2.b[0]], [M2.a[1], M2.b[1]]], altInv);
  const s = 1 / la; // Massstab: |a′| wird 1
  const Q: Mat2 = [[T[0][0] / s, T[0][1] / s], [T[1][0] / s, T[1][1] / s]]; // Drehung (Zelle rechtshändig)
  const dz = Z[0][0] * Z[1][1] - Z[0][1] * Z[1][0];
  const Zi = [[Z[1][1] / dz, -Z[0][1] / dz], [-Z[1][0] / dz, Z[0][0] / dz]];
  const basis: Basiseintrag[] = [];
  for (const e of st.basis) {
    const v = [e.p[0] - r.ursprung[0], e.p[1] - r.ursprung[1]];
    const p: Vec2 = [mod1(Zi[0][0] * v[0] + Zi[0][1] * v[1]), mod1(Zi[1][0] * v[0] + Zi[1][1] * v[1])];
    const neu: Basiseintrag = { motiv: e.motiv, p, ...ausOrientierung(mal(Q, orientierung(e)), e.motiv), groesse: (e.groesse ?? MOTIVE[e.motiv].groesse) * s };
    if (e.farbe !== undefined) neu.farbe = e.farbe;
    if (e.fuge) neu.fuge = true;
    // ist die gegebene Zelle eine Überzelle der konventionellen, fallen Motive modulo des neuen Gitters zusammen
    if (!basis.some((x) => gleichesMotiv(x, neu, TOL_BESTIMMUNG))) basis.push(neu);
  }
  return { ba, gamma: grad(gamma), basis };
}

/**
 * Lässt sich eine umgerechnete Struktur mit den Reglern von „Gitter und Basis“ darstellen? Sonst ist die
 * Übernahme gesperrt (GUIDE.md, „Muster entwerfen“): Metrik und Grösse jedes Motivs im Bereich.
 * @param bereich (STRUKTUR_BEREICH)
 */
export function darstellbar(u: { ba: number, gamma: number, basis: Basiseintrag[] }, bereich: { ba: [number, number], gamma: [number, number], groesse: [number, number] }) {
  const drin: (x: number, b: [number, number]) => boolean = (x, [lo, hi]) => x >= lo - 1e-9 && x <= hi + 1e-9;
  return drin(u.ba, bereich.ba) && drin(u.gamma, bereich.gamma)
    && u.basis.every((e) => drin(e.groesse ?? MOTIVE[e.motiv].groesse, bereich.groesse));
}

/**
 * Entwurf zum Zeichnen: die Bahnen der Vertreter ausgeschrieben. Das Gitter passt zum System der Gruppe
 * (pruefeEntwurf, gitterZurGruppe in zustand.ts).
 */
export function ausgeschrieben<S extends { ba: number, gamma: Grad, basis: Basiseintrag[], gruppe: string }>(st: S): S {
  return { ...st, basis: ausschreiben(gruppe(st.gruppe), metrik(st), st.basis) };
}

// ---------------------------------------------------------------- Bedienung (struktur-ui.ts), testbar ohne Seite

/**
 * Operation, unter der das Bild eines Vertreters gezeichnet ist, das mit dem Bild unter op zusammenfällt. Fallen
 * Bilder zusammen, ist nur das erste gezeichnet (motivBahn); eine Auswahl muss dieses zeigen, sonst zeigten die Regler
 * ein unsichtbares Bild. Das erste ist der Vertreter, wenn er darunter ist, sonst das mit der ersten Operation der ITA. @param op Nummer in g.alle
 */
export function sichtbareOp(g: Gruppe, M: Metrik, e: Basiseintrag, op: number) {
  const bild = bildUnter(g.alle[op], M, e);
  return bilderMitOperation(g, M, e).find((b) => gleichesMotiv(b.bild, bild))?.op ?? op;
}

/**
 * Wahl einer anderen Gruppe sym im Entwurf (Konzept „Muster entwerfen“, Abschn. 3.3): Die Vertreter bleiben mit
 * Bruchkoordinaten, Motiv, Winkel und Farbe erhalten, ihre Bilder entstehen unter der neuen Gruppe neu. Das Gitter
 * bleibt, wenn es zum System passt (gitterZurGruppe), sonst gilt das Startgitter des Systems. null, wenn die Grenze
 * überschritten würde.
 */
export function gruppeWechseln(entwurf: { ba: number, gamma: number, basis: Basiseintrag[] }, sym: string, grenze: number): { ba: number, gamma: Grad, basis: Basiseintrag[], gruppe: string } | null {
  const gi = gitterZurGruppe(entwurf.ba, entwurf.gamma, sym) ?? GITTER_START[ebenengruppe(sym).system];
  if (entwurf.basis.length * gruppe(sym).ordnung > grenze) return null;
  return { ba: gi.ba, gamma: grad(gi.gamma), basis: entwurf.basis, gruppe: sym };
}

/**
 * Übergang aus „Gitter und Basis“ in „Muster entwerfen“ mit der bestimmten Gruppe r: falls nötig umgerechnet auf
 * konventionelle Zelle und Ursprung nach ITA, dann je Bahn ein Vertreter. Mit der Umstellung für die Kenndaten
 * (zelle: Zelle in Vielfachen der vorherigen oder '', ursprung: neuer Ursprung oder null), oder { grund }.
 */
export function uebernahmeVon(gezeichnet: { ba: number, gamma: Grad, basis: Basiseintrag[] }, r: Bestimmung | null, bereich: { ba: [number, number], gamma: [number, number], groesse: [number, number] }, grenze: number): { struktur: { ba: number, gamma: Grad, basis: Basiseintrag[], gruppe: string }, umstellung: { zelle: Mat2 | null, ursprung: Vec2 | null } } | { grund: string } {
  if (!r) return { grund: t('Die Basis ist leer.', 'The basis is empty.') };
  let u = { ba: gezeichnet.ba, gamma: gezeichnet.gamma, basis: gezeichnet.basis };
  const umstellung: { zelle: Mat2 | null, ursprung: Vec2 | null } = { zelle: null, ursprung: null };
  const Z = rechtshaendig(r.zelle, r.gruppe.system);
  const gleicheZelle = [[1, 0], [0, 1]].every((z, i) => z.every((x, j) => Math.abs(Z[i][j] - x) < 1e-9));
  const verschoben = Math.abs(r.ursprung[0]) > 1e-9 || Math.abs(r.ursprung[1]) > 1e-9;
  if (!gleicheZelle || verschoben) {
    u = umrechnen(gezeichnet, r);
    if (!darstellbar(u, bereich)) return { grund: t('Die konventionelle Zelle der bestimmten Gruppe liesse sich mit den Reglern nicht darstellen (Gitter oder Grösse eines Motivs ausserhalb des Bereichs).', 'The conventional cell of the determined group could not be represented with the sliders (lattice or size of a motif outside the range).') };
    if (!gleicheZelle) umstellung.zelle = Z;
    if (verschoben) umstellung.ursprung = r.ursprung;
  }
  const g = gruppe(r.symbol);
  const basis = vertreter(g, metrik(u), u.basis);
  if (basis.length * g.ordnung > grenze) return { grund: t(`Im Entwurf wären es mehr als ${grenze} Motive (jede Bahn zählt mit der Zähligkeit der allgemeinen Lage).`, `In the design there would be more than ${grenze} motifs (each orbit counts with the multiplicity of the general position).`) };
  return { struktur: { ba: u.ba, gamma: u.gamma, basis, gruppe: r.symbol }, umstellung };
}
