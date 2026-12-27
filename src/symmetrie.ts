// Ebenengruppen, wie die App mit ihnen rechnet: Operationen, Verknüpfung, Symmetrieelemente, Lagen. Was die
// Kristallographie dahinter ist (Art der Operationen, Elemente, Wyckoff-Lagen), rechnet symcrys (src/kern.ts).
//
// Eine Operation ist { R, t } mit der Matrix R (2×2, ganzzahlig) und der Translation t, beide in
// Bruchkoordinaten: x' = R·x + t. Verknüpfung „a ∘ b“ heisst: zuerst b, dann a.
// Begriffe und Konventionen nach ITA Vol. A (2006): Symmetrierichtungen Tab. 2.2.4.1, Beschreibung
// der Operationen Abschn. 11.1.2, orientierte Lagesymmetrie Abschn. 2.2.12.

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { ebenengruppe } from './ebenengruppen.ts';
import {
  kernArt, kernAsymmetrischeEinheit, kernBahn, kernBedingungen, kernElemente, kernErzeugende, kernLage, kernLagesymmetrie,
  kernOperationen, kernPunktAufLage, kernSymbol, kernWyckoffLagen,
} from './kern.ts';

import type { Vec2, Mat2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Ebenengruppe, Wyckoff } from './ebenengruppen.ts';
import type { Bedingung } from './asymmetrie.ts';
/** Operation x' = R·x + t (Bruchkoordinaten). */
export type Op = { R: Mat2, t: Vec2 };
/**
 * Art einer Operation (art()).
 */
export type Art = { art: '1' }
  | { art: 't', t: Vec2 }
  | { art: 'dreh', n: number, sinn: '+' | '-' | '', punkt: Vec2 }
  | { art: 'spiegel' | 'gleit', richtung: Vec2, normale: Vec2, punkt: Vec2, gleit: Vec2 };
/**
 * Ebenengruppe als Rechenobjekt (gruppe()).
 */
export type Gruppe = { daten: Ebenengruppe, ops: Op[], zentr: Vec2[], alle: Op[], ordnung: number, ae: Vec2[], aeBedingungen: Bedingung[],
  wyckoff: Wyckoff[], opsText: string[], zentrText: string[] | null, erzeugendeNr: number[] };
/** Drehpunkt in der Zelle mit der höchsten Zähligkeit an diesem Punkt. */
export type Drehpunkt = { punkt: Vec2, n: number };
/**
 * Spiegel- oder Gleitspiegellinie in der Zelle: punkt (Mitte des Abschnitts), richtung und normale
 * (ganzzahlig), gleit (Gleitkomponente, bei Spiegellinien [0, 0]), strecke (Abschnitt in der Zelle).
 */
export type Linie = { punkt: Vec2, richtung: Vec2, normale: Vec2, strecke: [Vec2, Vec2], art: 'spiegel' | 'gleit', gleit: Vec2 };
/**
 * Lage eines Punktes (lage()).
 */
export type Lage = { punkt: Vec2, wyckoff: Wyckoff, buchstabe: string, zaehligkeit: number, symbol: string, freiheitsgrade: number, allgemein: boolean };

const EPS = 1e-9;
const nahe = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) < tol;
const ganz = (v: number, tol = 1e-6) => nahe(v, Math.round(v), tol);
/** Rest modulo 1 in [0, 1), Rundungsfehler an der Grenze zu 0 gezogen. */
export const mod1 = (v: number) => { const r = v - Math.floor(v); return r > 1 - EPS ? 0 : (r < EPS ? 0 : r); };

// ---------------------------------------------------------------------------------------------
// Schreibweise
// ---------------------------------------------------------------------------------------------

/** Zahl als Bruch mit kleinem Nenner („1/4“, „-2/3“, „0“). */
export function bruch(v: number) {
  for (let n = 1; n <= 12; n++) {
    const z = Math.round(v * n);
    if (nahe(v, z / n)) {
      if (z === 0) return '0';
      return n === 1 ? `${z}` : `${z}/${n}`;
    }
  }
  return String(v);
}

/** Affiner Ausdruck in einem Parameter: c·x + d, z. B. „x“, „-x“, „2x“, „x+1/2“, „1/4“. */
function affinText(c: number, d: number, v = 'x') {
  let s = '';
  if (!nahe(c, 0)) s = nahe(c, 1) ? v : nahe(c, -1) ? `-${v}` : `${bruch(c)}${v}`;
  if (!nahe(d, 0) || s === '') {
    const b = bruch(d);
    s = s === '' ? b : (b.startsWith('-') ? `${s}${b}` : `${s}+${b}`);
  }
  return s;
}

/** Operation als Koordinatenpaar in ITA-Schreibweise („-x+1/2,y“). */
export function opText(op: Op) {
  const zeile = (r: Vec2, t: number) => {
    let s = '';
    const teil = (c: number, v: string) => {
      if (nahe(c, 0)) return;
      const k = nahe(Math.abs(c), 1) ? v : `${bruch(Math.abs(c))}${v}`;
      s += c < 0 ? `-${k}` : (s ? `+${k}` : k);
    };
    teil(r[0], 'x');
    teil(r[1], 'y');
    if (!nahe(t, 0)) { const b = bruch(t); s += b.startsWith('-') ? b : (s ? `+${b}` : b); }
    return s || '0';
  };
  return `${zeile(op.R[0], op.t[0])},${zeile(op.R[1], op.t[1])}`;
}

// ---------------------------------------------------------------------------------------------
// Operationen
// ---------------------------------------------------------------------------------------------

const matMul: (A: Mat2, B: Mat2) => Mat2 = (A, B) => [
  [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
];
const matVec: (A: Mat2, v: Vec2) => Vec2 = (A, v) => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
const det = (A: Mat2) => A[0][0] * A[1][1] - A[0][1] * A[1][0];
const spur = (A: Mat2) => A[0][0] + A[1][1];
const matGleich = (A: Mat2, B: Mat2) => A.every((z, i) => z.every((v, j) => nahe(v, B[i][j])));
const IDENTITAET: Mat2 = [[1, 0], [0, 1]];

/** Bild des Punktes p unter der Operation. */
export const anwenden: (op: Op, p: Vec2) => Vec2 = (op, p) => { const q = matVec(op.R, p); return [q[0] + op.t[0], q[1] + op.t[1]]; };

/** Verknüpfung a ∘ b: zuerst b, dann a. */
export const verknuepfen: (a: Op, b: Op) => Op = (a, b) => {
  const t = matVec(a.R, b.t);
  return { R: matMul(a.R, b.R), t: [t[0] + a.t[0], t[1] + a.t[1]] };
};

/** Inverse Operation. */
export function invers(op: Op): Op {
  const d = det(op.R);
  const Ri: Mat2 = [[op.R[1][1] / d, -op.R[0][1] / d], [-op.R[1][0] / d, op.R[0][0] / d]];
  const t = matVec(Ri, op.t);
  return { R: Ri, t: [-t[0], -t[1]] };
}

/** Translation t modulo 1 (Vertreter der Nebenklasse nach den ganzzahligen Translationen). */
export const reduziert: (op: Op) => Op = (op) => ({ R: op.R, t: [mod1(op.t[0]), mod1(op.t[1])] });

/** Gleich bis auf eine ganzzahlige Gittertranslation. */
export const gleichModGitter = (a: Op, b: Op) =>
  matGleich(a.R, b.R) && ganz(a.t[0] - b.t[0]) && ganz(a.t[1] - b.t[1]);

/** Translation als Operation. */
export const translation: (v: Vec2) => Op = (v) => ({ R: IDENTITAET, t: [v[0], v[1]] });

/**
 * Alle Operationen, die aus den Erzeugenden folgen, je eine pro Nebenklasse nach den ganzzahligen
 * Translationen (Translation in [0, 1)). Zentrierungstranslationen gehören als Erzeugende dazu.
 */
export function abschluss(erzeugende: readonly Op[]) {
  const ops = [reduziert(translation([0, 0]))];
  const neu = (op: Op) => !ops.some((o) => gleichModGitter(o, op));
  let wachstum = true;
  while (wachstum) {
    wachstum = false;
    for (const a of [...ops]) for (const e of erzeugende) {
      const c = reduziert(verknuepfen(e, a));
      if (neu(c)) { ops.push(c); wachstum = true; }
      if (ops.length > 48) throw new Error(t('Abschluss ist keine Ebenengruppe', 'closure is not a plane group'));
    }
  }
  return ops;
}

// ---------------------------------------------------------------------------------------------
// Die Ebenengruppe als Rechenobjekt
// ---------------------------------------------------------------------------------------------

const cache: Map<number, Gruppe> = new Map();

/**
 * Ebenengruppe mit ihren Operationen aus symcrys (src/kern.ts):
 *   ops        die Operationen der allgemeinen Lage in der Reihenfolge der ITA (nur (0,0)+ Satz)
 *   zentr      Zentrierungstranslationen (immer mit [0, 0])
 *   alle       alle Nebenklassen nach den ganzzahligen Translationen: ops × zentr, t in [0, 1)
 *   ae         Ecken der asymmetrischen Einheit (Gegenuhrzeigersinn, ab der untersten)
 *   aeBedingungen  ihre Bedingungen in der Reihenfolge der ITA; Link und Speicher nennen sie nach ihrer Nummer
 *   wyckoff    Wyckoff-Lagen in der Reihenfolge der ITA; wyckoff[0].koord sind die Koordinaten zu ops
 *   opsText    ITA „Symmetry operations“ zu ops; zentrText bei c-Gruppen für den (½, ½)+ Satz, sonst null
 *   erzeugendeNr  Nummern (ab 1) der Erzeugenden in ops, ohne die Gittertranslationen
 * @param id Symbol (z. B. 'p2mg') oder Nummer
 */
export function gruppe(id: string | number): Gruppe {
  const daten = ebenengruppe(id);
  const da = cache.get(daten.nr);
  if (da) return da;
  const { ops, alle, zentr } = kernOperationen(daten.symbol);
  const g = {
    daten, ops, zentr, alle, ordnung: alle.length, ae: kernAsymmetrischeEinheit(daten.symbol),
    aeBedingungen: kernBedingungen(daten.symbol),
    wyckoff: kernWyckoffLagen(daten.symbol),
    opsText: ops.map(beschreibe),
    zentrText: zentr.length > 1 ? ops.map((op) => beschreibe(verknuepfen(translation(zentr[1]), op))) : null,
    erzeugendeNr: kernErzeugende(daten.symbol).filter((e) => !matGleich(e.R, IDENTITAET))
      .map((e) => ops.findIndex((op) => gleichModGitter(op, e)) + 1),
  };
  cache.set(daten.nr, g);
  return g;
}

/** Erzeugende nach ITA („Generators selected“) als Operationen, mit Zentrierung zuletzt (aus symcrys). */
export function erzeugende(g: Gruppe) {
  return kernErzeugende(g.daten.symbol);
}

/** Punktgruppe: die Matrizen der Operationen ohne Translation. */
export function punktgruppe(g: Gruppe) {
  const mats: Mat2[] = [];
  for (const op of g.alle) if (!mats.some((M) => matGleich(M, op.R))) mats.push(op.R);
  const dreh = Math.max(...mats.filter((M) => nahe(det(M), 1)).map(drehZaehligkeit));
  const spiegel = mats.some((M) => nahe(det(M), -1));
  let name = String(dreh);
  if (spiegel) name = dreh === 1 ? 'm' : dreh === 3 ? '3m' : `${dreh}mm`;
  return { name, ordnung: mats.length, matrizen: mats };
}

/**
 * Zähligkeit einer Drehung aus der Spur (gilt auch in schiefwinkligen Koordinaten).
 * @param R Matrix einer Drehung der Gruppe (Spur −2 … 2)
 */
function drehZaehligkeit(R: Mat2): number {
  const s = Math.round(spur(R));
  return ({ 2: 1, '-2': 2, '-1': 3, 0: 4, 1: 6 } as Record<number, number>)[s];
}

// ---------------------------------------------------------------------------------------------
// Art und Lage einer Operation (ITA Abschn. 11.1.2)
// ---------------------------------------------------------------------------------------------

/**
 * Art der Operation (aus symcrys):
 *   { art: '1' }                                  Identität
 *   { art: 't', t }                               Translation
 *   { art: 'dreh', n, sinn: '+'|'-'|'', punkt }   Drehung um punkt (Sinn: + dreht a nach b)
 *   { art: 'spiegel'|'gleit', richtung, normale, punkt, gleit }
 *       Spiegel- bzw. Gleitspiegellinie durch punkt in Richtung richtung (ganzzahlig),
 *       normale ganzzahlig (wie in ITA Tab. 2.2.4.1), gleit = Gleitkomponente
 */
export function art(op: Op): Art {
  return kernArt(op);
}

/** Linie (Punkt und Richtung) in ITA-Schreibweise: „0,y“, „x,1/4“, „x,-x“, „x+1/2,-x“, „2x,x“. */
export function linieText(punkt: Vec2, richtung: Vec2) {
  const [d0, d1] = richtung;
  if (d0 === 0) return `${bruch(punkt[0])},y`;
  if (d1 === 0) return `x,${bruch(punkt[1])}`;
  // Punkt mit zweiter Koordinate 0 wählen, Parameter x läuft in Richtung d
  const s = -punkt[1] / d1;
  const p0 = punkt[0] + s * d0;
  return `${affinText(d0, p0)},${affinText(d1, 0)}`;
}

/** Operation wie in ITA „Symmetry operations“ (aus symcrys): „2 0,0“, „4+ 0,0“, „m 1/4,y“, „a x,0“, „g(1/2,1/2) x,x“. */
export const beschreibe = (op: Op) => kernSymbol(op);

// ---------------------------------------------------------------------------------------------
// Symmetrieelemente in der Elementarzelle
// ---------------------------------------------------------------------------------------------

/**
 * Schnitt der Geraden p + s·d mit dem Rechteck [0, 1]² (Liang–Barsky); null, wenn keiner.
 * @param box x0, y0, x1, y1
 */
export function clipLinie(punkt: Vec2, richtung: Vec2, box: [number, number, number, number] = [0, 0, 1, 1]): [Vec2, Vec2] | null {
  let s0 = -Infinity; let s1 = Infinity;
  for (const k of [0, 1]) {
    const lo = box[k]; const hi = box[k + 2];
    if (nahe(richtung[k], 0)) {
      if (punkt[k] < lo - 1e-9 || punkt[k] > hi + 1e-9) return null;
    } else {
      let a = (lo - punkt[k]) / richtung[k]; let b = (hi - punkt[k]) / richtung[k];
      if (a > b) [a, b] = [b, a];
      s0 = Math.max(s0, a); s1 = Math.min(s1, b);
    }
  }
  if (s1 < s0 - 1e-9) return null;
  const P: (s: number) => Vec2 = (s) => [punkt[0] + s * richtung[0], punkt[1] + s * richtung[1]];
  return [P(s0), P(s1)];
}

/**
 * Alle Symmetrieelemente, die die Elementarzelle [0, 1]² treffen (Rand eingeschlossen), aus symcrys:
 *   drehpunkte: { punkt, n }        n = höchste Zähligkeit an diesem Punkt
 *   linien:     { art: 'spiegel'|'gleit', punkt, richtung, normale, gleit, strecke }
 * Jedes Element erscheint einmal; Kopien durch ganzzahlige Translationen innerhalb der Zelle
 * (z. B. Drehpunkte an allen vier Ecken) sind eigene Einträge, wie im Diagramm der ITA. Von den Linien bleiben die,
 * die in der Zelle mehr als einen Punkt haben; strecke ist der Abschnitt in der Zelle, punkt seine Mitte.
 */
export function elemente(g: Gruppe): { drehpunkte: Drehpunkt[], linien: Linie[] } {
  const { drehpunkte, geraden } = kernElemente(g.daten.symbol);
  const linien: Linie[] = [];
  for (const l of geraden) {
    const strecke = clipLinie(l.punkt, l.richtung);
    if (!strecke || (nahe(strecke[0][0], strecke[1][0]) && nahe(strecke[0][1], strecke[1][1]))) continue;
    linien.push({
      punkt: [(strecke[0][0] + strecke[1][0]) / 2, (strecke[0][1] + strecke[1][1]) / 2],
      richtung: [l.richtung[0], l.richtung[1]], normale: [l.normale[0], l.normale[1]], strecke, art: l.art, gleit: [l.gleit[0], l.gleit[1]],
    });
  }
  // Feste Reihenfolge, weil „Herkunft der Elemente“ die Elemente auflistet und je Klasse gleichwertiger das erste nennt:
  // parallele Linien beieinander (Richtungen wie bei symcrys), darin die ursprungsnächste zuerst
  const richtungen = [...new Set(linien.map((l) => String(l.richtung)))];
  /** @param l Abstand vom Ursprung, in Einheiten der Koordinaten */
  const abstand = (l: Linie) => Math.abs(l.richtung[0] * l.punkt[1] - l.richtung[1] * l.punkt[0]);
  linien.sort((a, b) => richtungen.indexOf(String(a.richtung)) - richtungen.indexOf(String(b.richtung)) || abstand(a) - abstand(b));
  return {
    drehpunkte: drehpunkte.map((d) => ({ punkt: ([d.punkt[0], d.punkt[1]] as Vec2), n: d.n }))
      .sort((a, b) => a.punkt[0] - b.punkt[0] || a.punkt[1] - b.punkt[1]),
    linien,
  };
}

// ---------------------------------------------------------------------------------------------
// Lagen: Lagesymmetrie, Zähligkeit, Wyckoff-Lage (ITA Abschn. 2.2.11–2.2.12)
// ---------------------------------------------------------------------------------------------

/**
 * Toleranz für das Einrasten auf eine spezielle Lage (in Bruchkoordinaten). Ein Punkt, der
 * näher an einer speziellen Lage liegt, gilt als auf ihr; lage() rastet ihn dorthin ein.
 */
export const TOL_LAGE = 1e-6;
/** Toleranz für exakte Vergleiche an bereits eingerasteten Punkten (nur Rundungsfehler). */
const TOL_EXAKT = 1e-9;

/**
 * Operationen der Gruppe, die p festhalten, jede mit der ganzzahligen Translation, die sie p festhalten lässt; welche,
 * sagt symcrys (src/kern.ts). Gedacht für exakte Punkte; einen gezogenen oder gerundeten Punkt erst mit lage()
 * einrasten.
 */
export function stabilisator(g: Gruppe, p: Vec2, tol = TOL_EXAKT): Op[] {
  return kernLagesymmetrie(g.daten.symbol, p, tol).map((i) => {
    const op = g.alle[i];
    const q = anwenden(op, p);
    return { R: op.R, t: [op.t[0] - Math.round(q[0] - p[0]), op.t[1] - Math.round(q[1] - p[1])] };
  });
}

/**
 * Bahn von p: alle äquivalenten Punkte in [0, 1)², ohne Doppelte (modulo Gitter verglichen; aus symcrys). Koordinaten
 * näher als 10⁻⁹ an 1 werden wie in der ganzen App zu 0 (mod1).
 */
export function bahn(g: Gruppe, p: Vec2, tol = TOL_EXAKT) {
  return kernBahn(g.daten.symbol, p, tol).map((q) => ([mod1(q[0]), mod1(q[1])] as Vec2));
}

/**
 * Lage des Punktes p. Der Punkt wird modulo Gitter reduziert und auf die speziellste
 * Wyckoff-Lage gesetzt, die näher als tol liegt (je Koordinate): die mit der kleinsten Zähligkeit, unter gleichen
 * die nächste, von zwei Linien gleicher Zähligkeit also die nähere. Das Einrasten rechnet symcrys (src/kern.ts). Stabilisator, Lagesymmetrie und Zähligkeit gelten für den gesetzten Punkt;
 * damit passen sie immer zur gefundenen Wyckoff-Lage. tol muss unter ½ bleiben (grössere Werte gelten als 0,49).
 * Ergebnis: { punkt (eingerastet, in [0, 1)²), wyckoff, buchstabe, zaehligkeit, symbol,
 *             freiheitsgrade, allgemein }
 */
export function lage(g: Gruppe, p: Vec2, tol = TOL_LAGE): Lage {
  const l = kernLage(g.daten.symbol, (p.map(mod1) as Vec2), tol);
  const wyckoff = g.wyckoff.find((w) => w.b === l.buchstabe);
  if (!wyckoff) throw new Error(t(`keine Wyckoff-Lage ${l.buchstabe} in ${g.daten.symbol}`, `no Wyckoff position ${l.buchstabe} in ${g.daten.symbol}`));
  return {
    punkt: (l.punkt.map(mod1) as Vec2), wyckoff, buchstabe: l.buchstabe, zaehligkeit: l.zaehligkeit,
    symbol: l.symbol, freiheitsgrade: l.freiheitsgrade, allgemein: l.zaehligkeit === g.ordnung,
  };
}

/**
 * Punkt auf der Wyckoff-Lage mit dem Buchstaben b. Die freien Parameter kommen möglichst aus p
 * (so bleibt das Objekt in der Nähe); liegt das Ergebnis dann auf einer spezielleren Lage
 * (z. B. „x,x“ von (0, 0) aus), werden allgemeine Werte genommen.
 * @param b Buchstabe der Wyckoff-Lage
 */
export function punktAufLage(g: Gruppe, b: string, p: Vec2): Vec2 {
  if (!g.wyckoff.some((x) => x.b === b)) throw new Error(t(`keine Wyckoff-Lage ${b} in ${g.daten.symbol}`, `no Wyckoff position ${b} in ${g.daten.symbol}`));
  const versuche: Vec2[] = [(p.map(mod1) as Vec2), [0.137, 0.291], [0.213, 0.389], [0.371, 0.173], [0.083, 0.447]];
  for (const q of versuche) {
    const r = (kernPunktAufLage(g.daten.symbol, b, q).map(mod1) as Vec2);
    if (lage(g, r).buchstabe === b) return r;
  }
  throw new Error(t(`kein Punkt auf ${b} in ${g.daten.symbol} gefunden`, `no point found on ${b} in ${g.daten.symbol}`));
}
