// Ebenengruppen aus dem Rechenkern symcrys (npm-Paket symcrys, Rust mit WebAssembly, crystallography-common#99 und #171).
// Hier steht nur, was die App daraus macht: die Formen, mit denen sie rechnet ({ R, t }, Punkte als Zahlenpaare), und
// die deutschen Namen. Die Daten der ITA (6. Aufl., 2016, Kap. 2.2) liegen in symcrys und werden dort gegen den Druck
// geprüft; die Abschrift der App (ITA 2006, tests/ita2006.ts) und ihre frühere Rechnung (tests/bisher.ts) bleiben in
// den Tests als unabhängige Gegenprobe.

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { PlaneGroup, Rational, SymOp } from 'symcrys';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { AffineOp, AffineOperationDescription, Coordinates, Setting } from 'symcrys';
import type { Op, Art } from './symmetrie.ts';
import type { Bedingung } from './asymmetrie.ts';
import type { Wyckoff } from './ebenengruppen.ts';

const gruppen: Map<string, { gruppe: PlaneGroup, aufstellung: Setting<PlaneGroup> }> = new Map();

/** Gruppe und ihre Aufstellung aus symcrys, je Symbol einmal. @param symbol Kurzsymbol, z. B. 'p2mg' */
function von(symbol: string) {
  let g = gruppen.get(symbol);
  if (!g) {
    const gruppe = PlaneGroup.of(symbol);
    g = { gruppe, aufstellung: gruppe.standardSetting() };
    gruppen.set(symbol, g);
  }
  return g;
}

const alsVektor = (v: readonly Rational[]): Vec2 => [v[0].toNumber() + 0, v[1].toNumber() + 0]; // −0 vermeiden

const alsOp = (op: AffineOp): Op => {
  const R = op.linearPart();
  return { R: [[R[0][0], R[0][1]], [R[1][0], R[1][1]]], t: alsVektor(op.translationPart()) };
};

/**
 * Operationen einer Ebenengruppe aus symcrys: `alle` je eine pro Nebenklasse nach den ganzzahligen Translationen
 * (t in [0, 1)), zuerst die allgemeine Lage in der Nummerierung der ITA, bei c-Gruppen danach derselbe Satz mit der
 * Zentrierung; `ops` der (0,0)+ Satz; `zentr` die Zentrierungstranslationen mit [0, 0] vorne.
 */
export function kernOperationen(symbol: string): { ops: Op[], alle: Op[], zentr: Vec2[] } {
  const { gruppe, aufstellung } = von(symbol);
  const zentr: Vec2[] = [[0, 0], ...gruppe.centringTranslations().map(alsVektor)];
  const alle = aufstellung.operations().map(alsOp);
  return { ops: alle.slice(0, alle.length / zentr.length), alle, zentr };
}

/**
 * Erzeugende nach ITA („Generators selected“) aus symcrys, in der Reihenfolge der App: zuerst die Operationen der
 * Punktgruppe, dann die Zentrierung (symcrys nennt sie wie die ITA zuerst).
 */
export function kernErzeugende(symbol: string): Op[] {
  const erz = von(symbol).aufstellung.generators().map(alsOp);
  const istTranslation = (op: Op) => op.R[0][0] === 1 && op.R[0][1] === 0 && op.R[1][0] === 0 && op.R[1][1] === 1;
  return [...erz.filter((op) => !istTranslation(op)), ...erz.filter(istTranslation)];
}

/**
 * Bahn eines Punktes: die verschiedenen Bilder in [0, 1)², in der Reihenfolge der Operationen, die sie zuerst
 * ergeben. symcrys setzt den Punkt zuerst auf die Lage, die innerhalb der Toleranz tol liegt (je Koordinate modulo
 * Gitter), und bildet die Bahn von dort.
 */
export function kernBahn(symbol: string, p: Vec2, tol: number): Vec2[] {
  return von(symbol).aufstellung.orbit(p, { tolerance: tol }).map((q) => ([q.image[0], q.image[1]] as Vec2));
}

/**
 * Lagesymmetrie eines Punktes: die Nummern der Operationen (in `alle` von kernOperationen), die die Lage modulo
 * Gitter festhalten, auf die symcrys den Punkt innerhalb der Toleranz tol setzt.
 */
export function kernLagesymmetrie(symbol: string, p: Vec2, tol: number): number[] {
  return [...von(symbol).aufstellung.siteSymmetry(p, { tolerance: tol }).operations];
}

/**
 * Lage eines Punktes: die Wyckoff-Lage, auf die symcrys ihn innerhalb der Toleranz tol setzt (die mit der kleinsten
 * Zähligkeit, unter gleichen die nächste), Buchstabe, Zähligkeit, orientiertes Symbol und Zahl der freien Parameter,
 * dazu der gesetzte Punkt in [0, 1)². symcrys verlangt 0 < tol < ½.
 */
export function kernLage(symbol: string, p: Vec2, tol: number): { buchstabe: string, zaehligkeit: number, symbol: string, freiheitsgrade: number, punkt: Vec2 } {
  const { aufstellung } = von(symbol);
  const optionen = { tolerance: Math.min(tol, 0.49) };
  const w = aufstellung.wyckoffPosition(p, optionen);
  // Das erste Bild der Bahn ist das der Identität, also der gesetzte Punkt
  const [erstes] = aufstellung.orbit(p, optionen);
  const L = w.coordinates()[0].linear;
  const rang = L[0][0] * L[1][1] - L[0][1] * L[1][0] !== 0 ? 2 : (L.some((z) => z.some((v) => v !== 0)) ? 1 : 0);
  return {
    buchstabe: w.letter(), zaehligkeit: w.multiplicity(), symbol: w.siteSymmetrySymbol(), freiheitsgrade: rang,
    punkt: [erstes.image[0], erstes.image[1]],
  };
}

/**
 * Wyckoff-Lagen einer Ebenengruppe in der Reihenfolge der ITA (allgemeine zuerst), mit den Koordinaten in ihrer
 * Schreibweise („-x+1/2,x“; bei c-Gruppen nur der (0,0)+ Satz).
 */
export function kernWyckoffLagen(symbol: string): Wyckoff[] {
  return von(symbol).aufstellung.wyckoffPositions().map((w) => ({
    b: w.letter(), n: w.multiplicity(), sym: w.siteSymmetrySymbol(), koord: w.coordinates().map(String),
  }));
}

/** Erste Koordinaten jeder Wyckoff-Lage, je Symbol einmal gelesen. */
const koordinaten: Map<string, Map<string, Coordinates>> = new Map();

/**
 * Punkt auf einer Wyckoff-Lage: ihre ersten Koordinaten („x,x“, „1/4,y“) mit den Werten für x und y. Er kann auch auf
 * einer spezielleren Lage liegen und ausserhalb von [0, 1)². @param b Buchstabe einer Lage der Gruppe
 */
export function kernPunktAufLage(symbol: string, b: string, werte: Vec2): Vec2 {
  let lagen = koordinaten.get(symbol);
  if (!lagen) {
    lagen = new Map(von(symbol).aufstellung.wyckoffPositions().map((w) => [w.letter(), w.coordinates()[0]]));
    koordinaten.set(symbol, lagen);
  }
  const c = lagen.get(b);
  if (!c) throw new Error(t(`keine Wyckoff-Lage ${b} in ${symbol}`, `no Wyckoff position ${b} in ${symbol}`));
  const [x, y] = c.substitute(werte);
  return [x, y];
}

/**
 * Zahl als Bruch: Die Translationen der Operationen der Ebenengruppen, ihrer Verknüpfungen und ihrer Kopien im Gitter und
 * die Punkte auf ihren Linien haben Vielfache von 1/12.
 */
function alsBruch(v: number) {
  const z = Math.round(v * 12);
  if (Math.abs(v * 12 - z) > 1e-6) throw new Error(t(`${v} ist kein Vielfaches von 1/12`, `${v} is not a multiple of 1/12`));
  return new Rational(z, 12);
}

/** Beschreibung einer beliebigen Operation der Ebene in symcrys. */
const beschreibung = (op: Op) => (new SymOp(op.R, [alsBruch(op.t[0]), alsBruch(op.t[1])]).describe() as AffineOperationDescription);

/**
 * Symbol einer beliebigen Operation der Ebene, wie die ITA es unter „Symmetry operations“ druckt: „2 0,0“, „4+ 0,0“,
 * „m 1/4,y“, „a x,0“, „g(1/2,1/2) x,x“, „t(1/2,1/2)“. a und b stehen für genau die Hälfte des Basisvektors, jede andere
 * Gleitkomponente steht in Klammern („g(-1/2,0) x,0“).
 */
export const kernSymbol = (op: Op) => beschreibung(op).symbol();

/**
 * Art einer beliebigen Operation der Ebene aus ihrer Beschreibung in symcrys (ITA Abschn. 11.1.2).
 */
export function kernArt(op: Op): Art {
  const d = beschreibung(op);
  const punkt = () => alsVektor((d.location as NonNullable<typeof d.location>).constant);
  switch (d.kind) {
    case 'Identity': return { art: '1' };
    case 'Translation': return { art: 't', t: alsVektor((d.translation as readonly Rational[])) };
    case 'Rotation': {
      const sinn = d.linear.sense === 'Plus' ? '+' : (d.linear.sense === 'Minus' ? '-' : '');
      return { art: 'dreh', n: d.linear.n, sinn, punkt: punkt() };
    }
    case 'Reflection': case 'GlideReflection': {
      const richtung = (d.lineDirection() as NonNullable<ReturnType<typeof d.lineDirection>>).indices;
      const normale = (d.linear.axis as NonNullable<typeof d.linear.axis>).indices;
      return {
        art: d.kind === 'Reflection' ? 'spiegel' : 'gleit', richtung: [richtung[0], richtung[1]], normale: [normale[0], normale[1]],
        punkt: punkt(), gleit: d.intrinsicTranslation ? alsVektor(d.intrinsicTranslation) : [0, 0],
      };
    }
    default: throw new Error(t(`keine Operation der Ebene: ${d.kind}`, `not an operation of the plane: ${d.kind}`));
  }
}

/** Spiegel- und Gleitspiegellinien, je Symbol, Richtung und Lage einmal gelesen. */
const linien: Map<string, { art: 'spiegel' | 'gleit', gleit: Vec2 }> = new Map();

/**
 * Element der Ebenengruppe auf einer Linie, die zu einer ihrer Spiegelungen oder Gleitspiegelungen gehört: Spiegellinie,
 * sobald eine Operation der Gruppe an ihr spiegelt, sonst Gleitspiegellinie mit der kürzesten Gleitkomponente, in
 * Richtung `richtung`. Eine Gleitspiegelung um eine Gittertranslation gehört damit zur Spiegellinie.
 * Das Ergebnis nicht verändern. @param punkt Punkt auf der Linie @param normale beide ganzzahlig wie bei kernArt
 */
export function kernLinie(symbol: string, punkt: Vec2, richtung: Vec2, normale: Vec2): { art: 'spiegel' | 'gleit', gleit: Vec2 } {
  const p = [alsBruch(punkt[0]), alsBruch(punkt[1])]; // vor dem Nachschlagen: weist fremde Linien immer ab
  const abstand = Math.round((richtung[0] * punkt[1] - richtung[1] * punkt[0]) * 12);
  const kennung = `${symbol};${richtung};${abstand}`;
  let l = linien.get(kennung);
  if (!l) {
    const x = von(symbol).aufstellung.symmetryElementsIn(p, p)
      .find((e) => e.axis && e.axis.indices[0] * normale[1] === e.axis.indices[1] * normale[0]);
    if (!x) throw new Error(t(`keine Linie von ${symbol} durch ${punkt} in Richtung ${richtung}`, `no line of ${symbol} through ${punkt} in direction ${richtung}`));
    const w = x.intrinsicTranslation ? alsVektor(x.intrinsicTranslation) : ([0, 0] as Vec2);
    const vz = w[0] * richtung[0] < 0 || w[1] * richtung[1] < 0 ? -1 : 1;
    l = { art: x.kind === 'Mirror' ? 'spiegel' : 'gleit', gleit: [vz * w[0] + 0, vz * w[1] + 0] };
    linien.set(kennung, l);
  }
  return l;
}

/** Gerade eines Spiegel- oder Gleitspiegelelements. */
export type Gerade = { art: 'spiegel' | 'gleit', punkt: Vec2, richtung: Vec2, normale: Vec2, gleit: Vec2 };
const elemente: Map<string, { drehpunkte: { punkt: Vec2, n: number }[], geraden: Gerade[] }> = new Map();

/**
 * Symmetrieelemente, die die Elementarzelle [0, 1]² treffen (Rand eingeschlossen), aus symcrys, je Symbol einmal:
 * jeder Drehpunkt mit seiner höchsten Zähligkeit, jede Linie als Spiegel- oder Gleitspiegelgerade (nicht auf die
 * Zelle beschnitten) mit ganzzahliger Richtung und Normale. Das Ergebnis nicht verändern.
 */
export function kernElemente(symbol: string) {
  let e = elemente.get(symbol);
  if (e) return e;
  e = { drehpunkte: [], geraden: [] };
  for (const x of von(symbol).aufstellung.symmetryElementsIn([Rational.ZERO, Rational.ZERO], [Rational.ONE, Rational.ONE])) {
    const punkt = alsVektor(x.location.constant);
    if (x.kind === 'Rotation') { e.drehpunkte.push({ punkt, n: x.n }); continue; }
    if (x.kind !== 'Mirror' && x.kind !== 'Glide') throw new Error(t(`kein Element der Ebene: ${x.kind}`, `not an element of the plane: ${x.kind}`));
    const L = x.location.linear;
    const k = L[0][0] !== 0 || L[1][0] !== 0 ? 0 : 1; // die Spalte des freien Parameters
    const normale = (x.axis as NonNullable<typeof x.axis>).indices;
    e.geraden.push({
      art: x.kind === 'Mirror' ? 'spiegel' : 'gleit', punkt, richtung: [L[0][k], L[1][k]], normale: [normale[0], normale[1]],
      gleit: x.intrinsicTranslation ? alsVektor(x.intrinsicTranslation) : [0, 0],
    });
  }
  elemente.set(symbol, e);
  return e;
}

/**
 * Ecken der asymmetrischen Einheit, wie die ITA sie als Ungleichungen druckt, im Gegenuhrzeigersinn (von a nach b)
 * ab der untersten.
 */
export function kernAsymmetrischeEinheit(symbol: string): Vec2[] {
  return von(symbol).aufstellung.asymmetricUnit().vertices().map(alsVektor);
}

/**
 * Bedingungen der asymmetrischen Einheit in der Reihenfolge der ITA, jede mit ihrem Text („0 ≤ x ≤ 1/2“,
 * „y ≤ min(1 - x, 2x)“) und ihren Halbebenen: aus a·x + b·y ≤ c wird -a·x - b·y + c ≥ 0.
 */
export function kernBedingungen(symbol: string): Bedingung[] {
  return von(symbol).aufstellung.asymmetricUnit().conditions().map((k) => ({
    text: String(k),
    halbebenen: k.inequalities().map(({ coefficients: [a, b], bound }) => [0 - a, 0 - b, bound]),
  }));
}
