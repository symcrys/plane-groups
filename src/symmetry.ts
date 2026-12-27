// Ebenengruppen, wie die App mit ihnen rechnet: Operationen, Verknüpfung, Symmetrieelemente, Lagen. Was die
// Kristallographie dahinter ist (Art der Operationen, Elemente, Wyckoff-Lagen), rechnet symcrys (src/core.ts).
//
// Eine Operation ist { R, t } mit der Matrix R (2×2, ganzzahlig) und der Translation t, beide in
// Bruchkoordinaten: x' = R·x + t. Verknüpfung „a ∘ b“ heisst: zuerst b, dann a.
// Begriffe und Konventionen nach ITA Vol. A (2006): Symmetrierichtungen Tab. 2.2.4.1, Beschreibung
// der Operationen Abschn. 11.1.2, orientierte Lagesymmetrie Abschn. 2.2.12.

import { t } from 'crystallography-shared/js/language.ts';
import { planeGroup } from './plane-groups.ts';
import {
  coreKind, coreAsymmetricUnit, coreOrbit, coreConditions, coreElements, coreGenerators, corePosition, coreSiteSymmetry,
  coreOperations, corePointOnPosition, coreSymbol, coreWyckoffPositions,
} from './core.ts';

import type { Vec2, Mat2 } from 'crystallography-shared/js/types.ts';
import type { PlaneGroup, Wyckoff } from './plane-groups.ts';
import type { Condition } from './asymmetric-unit.ts';
/** Operation x' = R·x + t (Bruchkoordinaten). */
export type Op = { R: Mat2, t: Vec2 };
/**
 * Art einer Operation (art()).
 */
export type Kind = { art: '1' }
  | { art: 't', t: Vec2 }
  | { art: 'rot', n: number, sense: '+' | '-' | '', point: Vec2 }
  | { art: 'mirror' | 'glide', direction: Vec2, normal: Vec2, point: Vec2, glide: Vec2 };
/**
 * Ebenengruppe als Rechenobjekt (gruppe()).
 */
export type Group = { data: PlaneGroup, ops: Op[], centr: Vec2[], all: Op[], ordering: number, au: Vec2[], aeConditions: Condition[],
  wyckoff: Wyckoff[], opsText: string[], centrText: string[] | null, generatorNo: number[] };
/** Drehpunkt in der Zelle mit der höchsten Zähligkeit an diesem Punkt. */
export type RotationPoint = { point: Vec2, n: number };
/**
 * Spiegel- oder Gleitspiegellinie in der Zelle: punkt (Mitte des Abschnitts), richtung und normale
 * (ganzzahlig), gleit (Gleitkomponente, bei Spiegellinien [0, 0]), strecke (Abschnitt in der Zelle).
 */
export type Line = { point: Vec2, direction: Vec2, normal: Vec2, segment: [Vec2, Vec2], art: 'mirror' | 'glide', glide: Vec2 };
/**
 * Lage eines Punktes (lage()).
 */
export type Position = { point: Vec2, wyckoff: Wyckoff, letter: string, multiplicity: number, symbol: string, degreesOfFreedom: number, general: boolean };

const EPS = 1e-9;
const nearby = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) < tol;
const whole = (v: number, tol = 1e-6) => nearby(v, Math.round(v), tol);
/** Rest modulo 1 in [0, 1), Rundungsfehler an der Grenze zu 0 gezogen. */
export const mod1 = (v: number) => { const r = v - Math.floor(v); return r > 1 - EPS ? 0 : (r < EPS ? 0 : r); };

// ---------------------------------------------------------------------------------------------
// Schreibweise
// ---------------------------------------------------------------------------------------------

/** Zahl als Bruch mit kleinem Nenner („1/4“, „-2/3“, „0“). */
export function fraction(v: number) {
  for (let n = 1; n <= 12; n++) {
    const z = Math.round(v * n);
    if (nearby(v, z / n)) {
      if (z === 0) return '0';
      return n === 1 ? `${z}` : `${z}/${n}`;
    }
  }
  return String(v);
}

/** Affiner Ausdruck in einem Parameter: c·x + d, z. B. „x“, „-x“, „2x“, „x+1/2“, „1/4“. */
function affineText(c: number, d: number, v = 'x') {
  let s = '';
  if (!nearby(c, 0)) s = nearby(c, 1) ? v : nearby(c, -1) ? `-${v}` : `${fraction(c)}${v}`;
  if (!nearby(d, 0) || s === '') {
    const b = fraction(d);
    s = s === '' ? b : (b.startsWith('-') ? `${s}${b}` : `${s}+${b}`);
  }
  return s;
}

/** Operation als Koordinatenpaar in ITA-Schreibweise („-x+1/2,y“). */
export function opText(op: Op) {
  const line_ = (r: Vec2, t: number) => {
    let s = '';
    const part = (c: number, v: string) => {
      if (nearby(c, 0)) return;
      const k = nearby(Math.abs(c), 1) ? v : `${fraction(Math.abs(c))}${v}`;
      s += c < 0 ? `-${k}` : (s ? `+${k}` : k);
    };
    part(r[0], 'x');
    part(r[1], 'y');
    if (!nearby(t, 0)) { const b = fraction(t); s += b.startsWith('-') ? b : (s ? `+${b}` : b); }
    return s || '0';
  };
  return `${line_(op.R[0], op.t[0])},${line_(op.R[1], op.t[1])}`;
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
const trail = (A: Mat2) => A[0][0] + A[1][1];
const matEqual = (A: Mat2, B: Mat2) => A.every((z, i) => z.every((v, j) => nearby(v, B[i][j])));
const IDENTITY: Mat2 = [[1, 0], [0, 1]];

/** Bild des Punktes p unter der Operation. */
export const applyTo: (op: Op, p: Vec2) => Vec2 = (op, p) => { const q = matVec(op.R, p); return [q[0] + op.t[0], q[1] + op.t[1]]; };

/** Verknüpfung a ∘ b: zuerst b, dann a. */
export const compose: (a: Op, b: Op) => Op = (a, b) => {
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
export const reduced: (op: Op) => Op = (op) => ({ R: op.R, t: [mod1(op.t[0]), mod1(op.t[1])] });

/** Gleich bis auf eine ganzzahlige Gittertranslation. */
export const equalModLattice = (a: Op, b: Op) =>
  matEqual(a.R, b.R) && whole(a.t[0] - b.t[0]) && whole(a.t[1] - b.t[1]);

/** Translation als Operation. */
export const translation: (v: Vec2) => Op = (v) => ({ R: IDENTITY, t: [v[0], v[1]] });

/**
 * Alle Operationen, die aus den Erzeugenden folgen, je eine pro Nebenklasse nach den ganzzahligen
 * Translationen (Translation in [0, 1)). Zentrierungstranslationen gehören als Erzeugende dazu.
 */
export function completion(generators: readonly Op[]) {
  const ops = [reduced(translation([0, 0]))];
  const fresh_ = (op: Op) => !ops.some((o) => equalModLattice(o, op));
  let growth = true;
  while (growth) {
    growth = false;
    for (const a of [...ops]) for (const e of generators) {
      const c = reduced(compose(e, a));
      if (fresh_(c)) { ops.push(c); growth = true; }
      if (ops.length > 48) throw new Error(t('Abschluss ist keine Ebenengruppe', 'closure is not a plane group'));
    }
  }
  return ops;
}

// ---------------------------------------------------------------------------------------------
// Die Ebenengruppe als Rechenobjekt
// ---------------------------------------------------------------------------------------------

const cache: Map<number, Group> = new Map();

/**
 * Ebenengruppe mit ihren Operationen aus symcrys (src/core.ts):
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
export function group(id: string | number): Group {
  const data = planeGroup(id);
  const there = cache.get(data.no);
  if (there) return there;
  const { ops, all: all, centr } = coreOperations(data.symbol);
  const g = {
    data, ops, centr, all: all, ordering: all.length, au: coreAsymmetricUnit(data.symbol),
    aeConditions: coreConditions(data.symbol),
    wyckoff: coreWyckoffPositions(data.symbol),
    opsText: ops.map(describe),
    centrText: centr.length > 1 ? ops.map((op) => describe(compose(translation(centr[1]), op))) : null,
    generatorNo: coreGenerators(data.symbol).filter((e) => !matEqual(e.R, IDENTITY))
      .map((e) => ops.findIndex((op) => equalModLattice(op, e)) + 1),
  };
  cache.set(data.no, g);
  return g;
}

/** Erzeugende nach ITA („Generators selected“) als Operationen, mit Zentrierung zuletzt (aus symcrys). */
export function generators(g: Group) {
  return coreGenerators(g.data.symbol);
}

/** Punktgruppe: die Matrizen der Operationen ohne Translation. */
export function pointGroup(g: Group) {
  const mats: Mat2[] = [];
  for (const op of g.all) if (!mats.some((M) => matEqual(M, op.R))) mats.push(op.R);
  const rot = Math.max(...mats.filter((M) => nearby(det(M), 1)).map(rotFoldness));
  const mirror = mats.some((M) => nearby(det(M), -1));
  let name = String(rot);
  if (mirror) name = rot === 1 ? 'm' : rot === 3 ? '3m' : `${rot}mm`;
  return { name, ordering: mats.length, matrices: mats };
}

/**
 * Zähligkeit einer Drehung aus der Spur (gilt auch in schiefwinkligen Koordinaten).
 * @param R Matrix einer Drehung der Gruppe (Spur −2 … 2)
 */
function rotFoldness(R: Mat2): number {
  const s = Math.round(trail(R));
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
export function art(op: Op): Kind {
  return coreKind(op);
}

/** Linie (Punkt und Richtung) in ITA-Schreibweise: „0,y“, „x,1/4“, „x,-x“, „x+1/2,-x“, „2x,x“. */
export function lineText(point: Vec2, direction: Vec2) {
  const [d0, d1] = direction;
  if (d0 === 0) return `${fraction(point[0])},y`;
  if (d1 === 0) return `x,${fraction(point[1])}`;
  // Punkt mit zweiter Koordinate 0 wählen, Parameter x läuft in Richtung d
  const s = -point[1] / d1;
  const p0 = point[0] + s * d0;
  return `${affineText(d0, p0)},${affineText(d1, 0)}`;
}

/** Operation wie in ITA „Symmetry operations“ (aus symcrys): „2 0,0“, „4+ 0,0“, „m 1/4,y“, „a x,0“, „g(1/2,1/2) x,x“. */
export const describe = (op: Op) => coreSymbol(op);

// ---------------------------------------------------------------------------------------------
// Symmetrieelemente in der Elementarzelle
// ---------------------------------------------------------------------------------------------

/**
 * Schnitt der Geraden p + s·d mit dem Rechteck [0, 1]² (Liang–Barsky); null, wenn keiner.
 * @param box x0, y0, x1, y1
 */
export function clipLinie(point: Vec2, direction: Vec2, box: [number, number, number, number] = [0, 0, 1, 1]): [Vec2, Vec2] | null {
  let s0 = -Infinity; let s1 = Infinity;
  for (const k of [0, 1]) {
    const lo = box[k]; const hi = box[k + 2];
    if (nearby(direction[k], 0)) {
      if (point[k] < lo - 1e-9 || point[k] > hi + 1e-9) return null;
    } else {
      let a = (lo - point[k]) / direction[k]; let b = (hi - point[k]) / direction[k];
      if (a > b) [a, b] = [b, a];
      s0 = Math.max(s0, a); s1 = Math.min(s1, b);
    }
  }
  if (s1 < s0 - 1e-9) return null;
  const P: (s: number) => Vec2 = (s) => [point[0] + s * direction[0], point[1] + s * direction[1]];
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
export function elements(g: Group): { rotationPoints: RotationPoint[], lines: Line[] } {
  const { rotationPoints: rotationPoints, straightLines } = coreElements(g.data.symbol);
  const lines: Line[] = [];
  for (const l of straightLines) {
    const segment = clipLinie(l.point, l.direction);
    if (!segment || (nearby(segment[0][0], segment[1][0]) && nearby(segment[0][1], segment[1][1]))) continue;
    lines.push({
      point: [(segment[0][0] + segment[1][0]) / 2, (segment[0][1] + segment[1][1]) / 2],
      direction: [l.direction[0], l.direction[1]], normal: [l.normal[0], l.normal[1]], segment, art: l.art, glide: [l.glide[0], l.glide[1]],
    });
  }
  // Feste Reihenfolge, weil „Herkunft der Elemente“ die Elemente auflistet und je Klasse gleichwertiger das erste nennt:
  // parallele Linien beieinander (Richtungen wie bei symcrys), darin die ursprungsnächste zuerst
  const directions = [...new Set(lines.map((l) => String(l.direction)))];
  /** @param l Abstand vom Ursprung, in Einheiten der Koordinaten */
  const distance = (l: Line) => Math.abs(l.direction[0] * l.point[1] - l.direction[1] * l.point[0]);
  lines.sort((a, b) => directions.indexOf(String(a.direction)) - directions.indexOf(String(b.direction)) || distance(a) - distance(b));
  return {
    rotationPoints: rotationPoints.map((d) => ({ point: ([d.point[0], d.point[1]] as Vec2), n: d.n }))
      .sort((a, b) => a.point[0] - b.point[0] || a.point[1] - b.point[1]),
    lines,
  };
}

// ---------------------------------------------------------------------------------------------
// Lagen: Lagesymmetrie, Zähligkeit, Wyckoff-Lage (ITA Abschn. 2.2.11–2.2.12)
// ---------------------------------------------------------------------------------------------

/**
 * Toleranz für das Einrasten auf eine spezielle Lage (in Bruchkoordinaten). Ein Punkt, der
 * näher an einer speziellen Lage liegt, gilt als auf ihr; lage() rastet ihn dorthin ein.
 */
export const TOL_POSITION = 1e-6;
/** Toleranz für exakte Vergleiche an bereits eingerasteten Punkten (nur Rundungsfehler). */
const TOL_EXACT = 1e-9;

/**
 * Operationen der Gruppe, die p festhalten, jede mit der ganzzahligen Translation, die sie p festhalten lässt; welche,
 * sagt symcrys (src/core.ts). Gedacht für exakte Punkte; einen gezogenen oder gerundeten Punkt erst mit lage()
 * einrasten.
 */
export function stabilizer(g: Group, p: Vec2, tol = TOL_EXACT): Op[] {
  return coreSiteSymmetry(g.data.symbol, p, tol).map((i) => {
    const op = g.all[i];
    const q = applyTo(op, p);
    return { R: op.R, t: [op.t[0] - Math.round(q[0] - p[0]), op.t[1] - Math.round(q[1] - p[1])] };
  });
}

/**
 * Bahn von p: alle äquivalenten Punkte in [0, 1)², ohne Doppelte (modulo Gitter verglichen; aus symcrys). Koordinaten
 * näher als 10⁻⁹ an 1 werden wie in der ganzen App zu 0 (mod1).
 */
export function orbit(g: Group, p: Vec2, tol = TOL_EXACT) {
  return coreOrbit(g.data.symbol, p, tol).map((q) => ([mod1(q[0]), mod1(q[1])] as Vec2));
}

/**
 * Lage des Punktes p. Der Punkt wird modulo Gitter reduziert und auf die speziellste
 * Wyckoff-Lage gesetzt, die näher als tol liegt (je Koordinate): die mit der kleinsten Zähligkeit, unter gleichen
 * die nächste, von zwei Linien gleicher Zähligkeit also die nähere. Das Einrasten rechnet symcrys (src/core.ts). Stabilisator, Lagesymmetrie und Zähligkeit gelten für den gesetzten Punkt;
 * damit passen sie immer zur gefundenen Wyckoff-Lage. tol muss unter ½ bleiben (grössere Werte gelten als 0,49).
 * Ergebnis: { punkt (eingerastet, in [0, 1)²), wyckoff, buchstabe, zaehligkeit, symbol,
 *             freiheitsgrade, allgemein }
 */
export function pos(g: Group, p: Vec2, tol = TOL_POSITION): Position {
  const l = corePosition(g.data.symbol, (p.map(mod1) as Vec2), tol);
  const wyckoff = g.wyckoff.find((w) => w.b === l.letter);
  if (!wyckoff) throw new Error(t(`keine Wyckoff-Lage ${l.letter} in ${g.data.symbol}`, `no Wyckoff position ${l.letter} in ${g.data.symbol}`));
  return {
    point: (l.point.map(mod1) as Vec2), wyckoff, letter: l.letter, multiplicity: l.multiplicity,
    symbol: l.symbol, degreesOfFreedom: l.degreesOfFreedom, general: l.multiplicity === g.ordering,
  };
}

/**
 * Punkt auf der Wyckoff-Lage mit dem Buchstaben b. Die freien Parameter kommen möglichst aus p
 * (so bleibt das Objekt in der Nähe); liegt das Ergebnis dann auf einer spezielleren Lage
 * (z. B. „x,x“ von (0, 0) aus), werden allgemeine Werte genommen.
 * @param b Buchstabe der Wyckoff-Lage
 */
export function pointOnPosition(g: Group, b: string, p: Vec2): Vec2 {
  if (!g.wyckoff.some((x) => x.b === b)) throw new Error(t(`keine Wyckoff-Lage ${b} in ${g.data.symbol}`, `no Wyckoff position ${b} in ${g.data.symbol}`));
  const attempts: Vec2[] = [(p.map(mod1) as Vec2), [0.137, 0.291], [0.213, 0.389], [0.371, 0.173], [0.083, 0.447]];
  for (const q of attempts) {
    const r = (corePointOnPosition(g.data.symbol, b, q).map(mod1) as Vec2);
    if (pos(g, r).letter === b) return r;
  }
  throw new Error(t(`kein Punkt auf ${b} in ${g.data.symbol} gefunden`, `no point found on ${b} in ${g.data.symbol}`));
}
