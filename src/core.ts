// Ebenengruppen aus dem Rechenkern symcrys (npm-Paket symcrys, Rust mit WebAssembly, crystallography-common#99 und #171).
// Hier steht nur, was die App daraus macht: die Formen, mit denen sie rechnet ({ R, t }, Punkte als Zahlenpaare), und
// die deutschen Namen. Die Daten der ITA (6. Aufl., 2016, Kap. 2.2) liegen in symcrys und werden dort gegen den Druck
// geprüft; die Abschrift der App (ITA 2006, tests/ita2006.ts) und ihre frühere Rechnung (tests/previous.ts) bleiben in
// den Tests als unabhängige Gegenprobe.

import { t } from 'crystallography-shared/js/language.ts';
import { PlaneGroup, Rational, SymOp } from 'symcrys';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { AffineOp, AffineOperationDescription, Coordinates, Setting } from 'symcrys';
import type { Op, Kind } from './symmetry.ts';
import type { Condition } from './asymmetric-unit.ts';
import type { Wyckoff } from './plane-groups.ts';

const groups: Map<string, { group: PlaneGroup, setting: Setting<PlaneGroup> }> = new Map();

/** Gruppe und ihre Aufstellung aus symcrys, je Symbol einmal. @param symbol Kurzsymbol, z. B. 'p2mg' */
function from(symbol: string) {
  let g = groups.get(symbol);
  if (!g) {
    const group = PlaneGroup.of(symbol);
    g = { group: group, setting: group.standardSetting() };
    groups.set(symbol, g);
  }
  return g;
}

const asVector = (v: readonly Rational[]): Vec2 => [v[0].toNumber() + 0, v[1].toNumber() + 0]; // −0 vermeiden

const asOp = (op: AffineOp): Op => {
  const R = op.linearPart();
  return { R: [[R[0][0], R[0][1]], [R[1][0], R[1][1]]], t: asVector(op.translationPart()) };
};

/**
 * Operationen einer Ebenengruppe aus symcrys: `alle` je eine pro Nebenklasse nach den ganzzahligen Translationen
 * (t in [0, 1)), zuerst die allgemeine Lage in der Nummerierung der ITA, bei c-Gruppen danach derselbe Satz mit der
 * Zentrierung; `ops` der (0,0)+ Satz; `zentr` die Zentrierungstranslationen mit [0, 0] vorne.
 */
export function coreOperations(symbol: string): { ops: Op[], all: Op[], centr: Vec2[] } {
  const { group: group, setting } = from(symbol);
  const centr: Vec2[] = [[0, 0], ...group.centringTranslations().map(asVector)];
  const all = setting.operations().map(asOp);
  return { ops: all.slice(0, all.length / centr.length), all: all, centr };
}

/**
 * Erzeugende nach ITA („Generators selected“) aus symcrys, in der Reihenfolge der App: zuerst die Operationen der
 * Punktgruppe, dann die Zentrierung (symcrys nennt sie wie die ITA zuerst).
 */
export function coreGenerators(symbol: string): Op[] {
  const gen_ = from(symbol).setting.generators().map(asOp);
  const isTranslation = (op: Op) => op.R[0][0] === 1 && op.R[0][1] === 0 && op.R[1][0] === 0 && op.R[1][1] === 1;
  return [...gen_.filter((op) => !isTranslation(op)), ...gen_.filter(isTranslation)];
}

/**
 * Bahn eines Punktes: die verschiedenen Bilder in [0, 1)², in der Reihenfolge der Operationen, die sie zuerst
 * ergeben. symcrys setzt den Punkt zuerst auf die Lage, die innerhalb der Toleranz tol liegt (je Koordinate modulo
 * Gitter), und bildet die Bahn von dort.
 */
export function coreOrbit(symbol: string, p: Vec2, tol: number): Vec2[] {
  return from(symbol).setting.orbit(p, { tolerance: tol }).map((q) => ([q.image[0], q.image[1]] as Vec2));
}

/**
 * Lagesymmetrie eines Punktes: die Nummern der Operationen (in `alle` von kernOperationen), die die Lage modulo
 * Gitter festhalten, auf die symcrys den Punkt innerhalb der Toleranz tol setzt.
 */
export function coreSiteSymmetry(symbol: string, p: Vec2, tol: number): number[] {
  return [...from(symbol).setting.siteSymmetry(p, { tolerance: tol }).operations];
}

/**
 * Lage eines Punktes: die Wyckoff-Lage, auf die symcrys ihn innerhalb der Toleranz tol setzt (die mit der kleinsten
 * Zähligkeit, unter gleichen die nächste), Buchstabe, Zähligkeit, orientiertes Symbol und Zahl der freien Parameter,
 * dazu der gesetzte Punkt in [0, 1)². symcrys verlangt 0 < tol < ½.
 */
export function corePosition(symbol: string, p: Vec2, tol: number): { letter: string, multiplicity: number, symbol: string, degreesOfFreedom: number, point: Vec2 } {
  const { setting } = from(symbol);
  const options = { tolerance: Math.min(tol, 0.49) };
  const w = setting.wyckoffPosition(p, options);
  // Das erste Bild der Bahn ist das der Identität, also der gesetzte Punkt
  const [firstEntry] = setting.orbit(p, options);
  const L = w.coordinates()[0].linear;
  const rank = L[0][0] * L[1][1] - L[0][1] * L[1][0] !== 0 ? 2 : (L.some((z) => z.some((v) => v !== 0)) ? 1 : 0);
  return {
    letter: w.letter(), multiplicity: w.multiplicity(), symbol: w.siteSymmetrySymbol(), degreesOfFreedom: rank,
    point: [firstEntry.image[0], firstEntry.image[1]],
  };
}

/**
 * Wyckoff-Lagen einer Ebenengruppe in der Reihenfolge der ITA (allgemeine zuerst), mit den Koordinaten in ihrer
 * Schreibweise („-x+1/2,x“; bei c-Gruppen nur der (0,0)+ Satz).
 */
export function coreWyckoffPositions(symbol: string): Wyckoff[] {
  return from(symbol).setting.wyckoffPositions().map((w) => ({
    b: w.letter(), n: w.multiplicity(), sym: w.siteSymmetrySymbol(), coord: w.coordinates().map(String),
  }));
}

/** Erste Koordinaten jeder Wyckoff-Lage, je Symbol einmal gelesen. */
const coordinates: Map<string, Map<string, Coordinates>> = new Map();

/**
 * Punkt auf einer Wyckoff-Lage: ihre ersten Koordinaten („x,x“, „1/4,y“) mit den Werten für x und y. Er kann auch auf
 * einer spezielleren Lage liegen und ausserhalb von [0, 1)². @param b Buchstabe einer Lage der Gruppe
 */
export function corePointOnPosition(symbol: string, b: string, values: Vec2): Vec2 {
  let positions = coordinates.get(symbol);
  if (!positions) {
    positions = new Map(from(symbol).setting.wyckoffPositions().map((w) => [w.letter(), w.coordinates()[0]]));
    coordinates.set(symbol, positions);
  }
  const c = positions.get(b);
  if (!c) throw new Error(t(`keine Wyckoff-Lage ${b} in ${symbol}`, `no Wyckoff position ${b} in ${symbol}`));
  const [x, y] = c.substitute(values);
  return [x, y];
}

/**
 * Zahl als Bruch: Die Translationen der Operationen der Ebenengruppen, ihrer Verknüpfungen und ihrer Kopien im Gitter und
 * die Punkte auf ihren Linien haben Vielfache von 1/12.
 */
function asFraction(v: number) {
  const z = Math.round(v * 12);
  if (Math.abs(v * 12 - z) > 1e-6) throw new Error(t(`${v} ist kein Vielfaches von 1/12`, `${v} is not a multiple of 1/12`));
  return new Rational(z, 12);
}

/** Beschreibung einer beliebigen Operation der Ebene in symcrys. */
const description = (op: Op) => (new SymOp(op.R, [asFraction(op.t[0]), asFraction(op.t[1])]).describe() as AffineOperationDescription);

/**
 * Symbol einer beliebigen Operation der Ebene, wie die ITA es unter „Symmetry operations“ druckt: „2 0,0“, „4+ 0,0“,
 * „m 1/4,y“, „a x,0“, „g(1/2,1/2) x,x“, „t(1/2,1/2)“. a und b stehen für genau die Hälfte des Basisvektors, jede andere
 * Gleitkomponente steht in Klammern („g(-1/2,0) x,0“).
 */
export const coreSymbol = (op: Op) => description(op).symbol();

/**
 * Art einer beliebigen Operation der Ebene aus ihrer Beschreibung in symcrys (ITA Abschn. 11.1.2).
 */
export function coreKind(op: Op): Kind {
  const d = description(op);
  const point = () => asVector((d.location as NonNullable<typeof d.location>).constant);
  switch (d.kind) {
    case 'Identity': return { art: '1' };
    case 'Translation': return { art: 't', t: asVector((d.translation as readonly Rational[])) };
    case 'Rotation': {
      const sense = d.linear.sense === 'Plus' ? '+' : (d.linear.sense === 'Minus' ? '-' : '');
      return { art: 'rot', n: d.linear.n, sense, point: point() };
    }
    case 'Reflection': case 'GlideReflection': {
      const direction = (d.lineDirection() as NonNullable<ReturnType<typeof d.lineDirection>>).indices;
      const normal_ = (d.linear.axis as NonNullable<typeof d.linear.axis>).indices;
      return {
        art: d.kind === 'Reflection' ? 'mirror' : 'glide', direction: [direction[0], direction[1]], normal: [normal_[0], normal_[1]],
        point: point(), glide: d.intrinsicTranslation ? asVector(d.intrinsicTranslation) : [0, 0],
      };
    }
    default: throw new Error(t(`keine Operation der Ebene: ${d.kind}`, `not an operation of the plane: ${d.kind}`));
  }
}

/** Spiegel- und Gleitspiegellinien, je Symbol, Richtung und Lage einmal gelesen. */
const lines: Map<string, { art: 'mirror' | 'glide', glide: Vec2 }> = new Map();

/**
 * Element der Ebenengruppe auf einer Linie, die zu einer ihrer Spiegelungen oder Gleitspiegelungen gehört: Spiegellinie,
 * sobald eine Operation der Gruppe an ihr spiegelt, sonst Gleitspiegellinie mit der kürzesten Gleitkomponente, in
 * Richtung `richtung`. Eine Gleitspiegelung um eine Gittertranslation gehört damit zur Spiegellinie.
 * Das Ergebnis nicht verändern. @param point Punkt auf der Linie @param normal_ beide ganzzahlig wie bei kernArt
 */
export function coreLine(symbol: string, point: Vec2, direction: Vec2, normal_: Vec2): { art: 'mirror' | 'glide', glide: Vec2 } {
  const p = [asFraction(point[0]), asFraction(point[1])]; // vor dem Nachschlagen: weist fremde Linien immer ab
  const distance = Math.round((direction[0] * point[1] - direction[1] * point[0]) * 12);
  const ident = `${symbol};${direction};${distance}`;
  let l = lines.get(ident);
  if (!l) {
    const x = from(symbol).setting.symmetryElementsIn(p, p)
      .find((e) => e.axis && e.axis.indices[0] * normal_[1] === e.axis.indices[1] * normal_[0]);
    if (!x) throw new Error(t(`keine Linie von ${symbol} durch ${point} in Richtung ${direction}`, `no line of ${symbol} through ${point} in direction ${direction}`));
    const w = x.intrinsicTranslation ? asVector(x.intrinsicTranslation) : ([0, 0] as Vec2);
    const vz = w[0] * direction[0] < 0 || w[1] * direction[1] < 0 ? -1 : 1;
    l = { art: x.kind === 'Mirror' ? 'mirror' : 'glide', glide: [vz * w[0] + 0, vz * w[1] + 0] };
    lines.set(ident, l);
  }
  return l;
}

/** Gerade eines Spiegel- oder Gleitspiegelelements. */
export type StraightLine = { art: 'mirror' | 'glide', point: Vec2, direction: Vec2, normal: Vec2, glide: Vec2 };
const elements: Map<string, { rotationPoints: { point: Vec2, n: number }[], straightLines: StraightLine[] }> = new Map();

/**
 * Symmetrieelemente, die die Elementarzelle [0, 1]² treffen (Rand eingeschlossen), aus symcrys, je Symbol einmal:
 * jeder Drehpunkt mit seiner höchsten Zähligkeit, jede Linie als Spiegel- oder Gleitspiegelgerade (nicht auf die
 * Zelle beschnitten) mit ganzzahliger Richtung und Normale. Das Ergebnis nicht verändern.
 */
export function coreElements(symbol: string) {
  let e = elements.get(symbol);
  if (e) return e;
  e = { rotationPoints: [], straightLines: [] };
  for (const x of from(symbol).setting.symmetryElementsIn([Rational.ZERO, Rational.ZERO], [Rational.ONE, Rational.ONE])) {
    const point = asVector(x.location.constant);
    if (x.kind === 'Rotation') { e.rotationPoints.push({ point: point, n: x.n }); continue; }
    if (x.kind !== 'Mirror' && x.kind !== 'Glide') throw new Error(t(`kein Element der Ebene: ${x.kind}`, `not an element of the plane: ${x.kind}`));
    const L = x.location.linear;
    const k = L[0][0] !== 0 || L[1][0] !== 0 ? 0 : 1; // die Spalte des freien Parameters
    const normal_ = (x.axis as NonNullable<typeof x.axis>).indices;
    e.straightLines.push({
      art: x.kind === 'Mirror' ? 'mirror' : 'glide', point: point, direction: [L[0][k], L[1][k]], normal: [normal_[0], normal_[1]],
      glide: x.intrinsicTranslation ? asVector(x.intrinsicTranslation) : [0, 0],
    });
  }
  elements.set(symbol, e);
  return e;
}

/**
 * Ecken der asymmetrischen Einheit, wie die ITA sie als Ungleichungen druckt, im Gegenuhrzeigersinn (von a nach b)
 * ab der untersten.
 */
export function coreAsymmetricUnit(symbol: string): Vec2[] {
  return from(symbol).setting.asymmetricUnit().vertices().map(asVector);
}

/**
 * Bedingungen der asymmetrischen Einheit in der Reihenfolge der ITA, jede mit ihrem Text („0 ≤ x ≤ 1/2“,
 * „y ≤ min(1 - x, 2x)“) und ihren Halbebenen: aus a·x + b·y ≤ c wird -a·x - b·y + c ≥ 0.
 */
export function coreConditions(symbol: string): Condition[] {
  return from(symbol).setting.asymmetricUnit().conditions().map((k) => ({
    text: String(k),
    halfPlanes: k.inequalities().map(({ coefficients: [a, b], bound }) => [0 - a, 0 - b, bound]),
  }));
}
