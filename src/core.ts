// Plane groups from the calculation core symcrys (npm package symcrys, Rust with WebAssembly, crystallography-common#99
// and #171). Only what the app makes of it is here: the shapes it calculates with ({ R, t }, points as pairs of
// numbers) and the names in the two languages. The data of ITA (6th ed., 2016, ch. 2.2) are in symcrys and are checked
// there against the print; the transcription of the app (ITA 2006, tests/ita2006.ts) and its earlier calculation
// (tests/previous.ts) stay in the tests as an independent cross-check.

import { t } from 'crystallography-shared/js/language.ts';
import { PlaneGroup, Rational, SymOp } from 'symcrys';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { AffineOp, AffineOperationDescription, Coordinates, Setting } from 'symcrys';
import type { Op, Kind } from './symmetry.ts';
import type { Condition } from './asymmetric-unit.ts';
import type { Wyckoff } from './plane-groups.ts';

const groups: Map<string, { group: PlaneGroup, setting: Setting<PlaneGroup> }> = new Map();

/** Group and its setting from symcrys, once per symbol. @param symbol short symbol, e.g. 'p2mg' */
function from(symbol: string) {
  let g = groups.get(symbol);
  if (!g) {
    const group = PlaneGroup.of(symbol);
    g = { group: group, setting: group.standardSetting() };
    groups.set(symbol, g);
  }
  return g;
}

const asVector = (v: readonly Rational[]): Vec2 => [v[0].toNumber() + 0, v[1].toNumber() + 0]; // avoid −0

const asOp = (op: AffineOp): Op => {
  const R = op.linearPart();
  return { R: [[R[0][0], R[0][1]], [R[1][0], R[1][1]]], t: asVector(op.translationPart()) };
};

/**
 * Operations of a plane group from symcrys: `all`, one per coset with respect to the integer translations (t in [0,
 * 1)), first the general position in the numbering of ITA, for c groups followed by the same set with the centring;
 * `ops` the (0,0)+ set; `centr` the centring translations with [0, 0] first.
 */
export function coreOperations(symbol: string): { ops: Op[], all: Op[], centr: Vec2[] } {
  const { group: group, setting } = from(symbol);
  const centr: Vec2[] = [[0, 0], ...group.centringTranslations().map(asVector)];
  const all = setting.operations().map(asOp);
  return { ops: all.slice(0, all.length / centr.length), all: all, centr };
}

/** Short symbol of the Patterson symmetry (ITA sec. 2.2.5), e.g. 'p2mm' for p2mg. @param symbol short symbol */
export function corePatterson(symbol: string): string {
  return from(symbol).group.pattersonSymmetry().toString();
}

/**
 * Generators according to ITA (“Generators selected”) from symcrys, in the order of the app: first the operations of
 * the point group, then the centring (symcrys, like ITA, names it first).
 */
export function coreGenerators(symbol: string): Op[] {
  const gen_ = from(symbol).setting.generators().map(asOp);
  const isTranslation = (op: Op) => op.R[0][0] === 1 && op.R[0][1] === 0 && op.R[1][0] === 0 && op.R[1][1] === 1;
  return [...gen_.filter((op) => !isTranslation(op)), ...gen_.filter(isTranslation)];
}

/**
 * Orbit of a point: the different images in [0, 1)², in the order of the operations that first produce them. symcrys
 * first puts the point onto the position that lies within the tolerance tol (per coordinate modulo lattice) and forms
 * the orbit from there.
 */
export function coreOrbit(symbol: string, p: Vec2, tol: number): Vec2[] {
  return from(symbol).setting.orbit(p, { tolerance: tol }).map((q) => ([q.image[0], q.image[1]] as Vec2));
}

/**
 * Site symmetry of a point: the numbers of the operations (in `all` of coreOperations) that keep the position fixed
 * modulo lattice onto which symcrys puts the point within the tolerance tol.
 */
export function coreSiteSymmetry(symbol: string, p: Vec2, tol: number): number[] {
  return [...from(symbol).setting.siteSymmetry(p, { tolerance: tol }).operations];
}

/**
 * Position of a point: the Wyckoff position onto which symcrys puts it within the tolerance tol (the one with the
 * smallest multiplicity, among equal ones the nearest), letter, multiplicity, oriented symbol and number of free
 * parameters, plus the placed point in [0, 1)². symcrys requires 0 < tol < ½.
 */
export function corePosition(symbol: string, p: Vec2, tol: number): { letter: string, multiplicity: number, symbol: string, degreesOfFreedom: number, point: Vec2 } {
  const { setting } = from(symbol);
  const options = { tolerance: Math.min(tol, 0.49) };
  const w = setting.wyckoffPosition(p, options);
  // The first image of the orbit is that of the identity, i.e. the placed point
  const [firstEntry] = setting.orbit(p, options);
  const L = w.coordinates()[0].linear;
  const rank = L[0][0] * L[1][1] - L[0][1] * L[1][0] !== 0 ? 2 : (L.some((z) => z.some((v) => v !== 0)) ? 1 : 0);
  return {
    letter: w.letter(), multiplicity: w.multiplicity(), symbol: w.siteSymmetrySymbol(), degreesOfFreedom: rank,
    point: [firstEntry.image[0], firstEntry.image[1]],
  };
}

/**
 * Wyckoff positions of a plane group in the order of ITA (general first), with the coordinates in its notation
 * (“-x+1/2,x”; for c groups only the (0,0)+ set).
 */
export function coreWyckoffPositions(symbol: string): Wyckoff[] {
  return from(symbol).setting.wyckoffPositions().map((w) => ({
    b: w.letter(), n: w.multiplicity(), sym: w.siteSymmetrySymbol(), coord: w.coordinates().map(String),
  }));
}

/** First coordinates of each Wyckoff position, read once per symbol. */
const coordinates: Map<string, Map<string, Coordinates>> = new Map();

/**
 * Point on a Wyckoff position: its first coordinates (“x,x”, “1/4,y”) with the values for x and y. It can also lie on
 * a more special position and outside [0, 1)². @param b letter of a position of the group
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
 * Number as a fraction: the translations of the operations of the plane groups, of their compositions and of their
 * copies in the lattice, and the points on their lines, have multiples of 1/12.
 */
function asFraction(v: number) {
  const z = Math.round(v * 12);
  if (Math.abs(v * 12 - z) > 1e-6) throw new Error(t(`${v} ist kein Vielfaches von 1/12`, `${v} is not a multiple of 1/12`));
  return new Rational(z, 12);
}

/** Description of an arbitrary operation of the plane in symcrys. */
const description = (op: Op) => (new SymOp(op.R, [asFraction(op.t[0]), asFraction(op.t[1])]).describe() as AffineOperationDescription);

/**
 * Symbol of an arbitrary operation of the plane, as ITA prints it under “Symmetry operations”: “2 0,0”, “4+ 0,0”, “m
 * 1/4,y”, “a x,0”, “g(1/2,1/2) x,x”, “t(1/2,1/2)”. a and b stand for exactly half of the basis vector, every other
 * glide component is given in brackets (“g(-1/2,0) x,0”).
 */
export const coreSymbol = (op: Op) => description(op).symbol();

/**
 * Kind of an arbitrary operation of the plane from its description in symcrys (ITA section 11.1.2).
 */
export function coreKind(op: Op): Kind {
  const d = description(op);
  const point = () => asVector((d.location as NonNullable<typeof d.location>).constant);
  switch (d.kind) {
    case 'Identity': return { kind: '1' };
    case 'Translation': return { kind: 't', t: asVector((d.translation as readonly Rational[])) };
    case 'Rotation': {
      const sense = d.linear.sense === 'Plus' ? '+' : (d.linear.sense === 'Minus' ? '-' : '');
      return { kind: 'rot', n: d.linear.n, sense, point: point() };
    }
    case 'Reflection': case 'GlideReflection': {
      const direction = (d.lineDirection() as NonNullable<ReturnType<typeof d.lineDirection>>).indices;
      const normal_ = (d.linear.axis as NonNullable<typeof d.linear.axis>).indices;
      return {
        kind: d.kind === 'Reflection' ? 'mirror' : 'glide', direction: [direction[0], direction[1]], normal: [normal_[0], normal_[1]],
        point: point(), glide: d.intrinsicTranslation ? asVector(d.intrinsicTranslation) : [0, 0],
      };
    }
    default: throw new Error(t(`keine Operation der Ebene: ${d.kind}`, `not an operation of the plane: ${d.kind}`));
  }
}

/** Mirror and glide lines, read once per symbol, direction and position. */
const lines: Map<string, { kind: 'mirror' | 'glide', glide: Vec2 }> = new Map();

/**
 * Element of the plane group on a line that belongs to one of its reflections or glide reflections: mirror line as
 * soon as an operation of the group reflects in it, otherwise glide line with the shortest glide component, in
 * direction `direction`. A glide reflection by a lattice translation thus belongs to the mirror line. Do not change
 * the result. @param point point on the line @param normal_ both integral as for coreKind
 */
export function coreLine(symbol: string, point: Vec2, direction: Vec2, normal_: Vec2): { kind: 'mirror' | 'glide', glide: Vec2 } {
  const p = [asFraction(point[0]), asFraction(point[1])]; // before looking up: always rejects foreign lines
  const distance = Math.round((direction[0] * point[1] - direction[1] * point[0]) * 12);
  const ident = `${symbol};${direction};${distance}`;
  let l = lines.get(ident);
  if (!l) {
    const x = from(symbol).setting.symmetryElementsIn(p, p)
      .find((e) => e.axis && e.axis.indices[0] * normal_[1] === e.axis.indices[1] * normal_[0]);
    if (!x) throw new Error(t(`keine Linie von ${symbol} durch ${point} in Richtung ${direction}`, `no line of ${symbol} through ${point} in direction ${direction}`));
    const w = x.intrinsicTranslation ? asVector(x.intrinsicTranslation) : ([0, 0] as Vec2);
    const vz = w[0] * direction[0] < 0 || w[1] * direction[1] < 0 ? -1 : 1;
    l = { kind: x.kind === 'Mirror' ? 'mirror' : 'glide', glide: [vz * w[0] + 0, vz * w[1] + 0] };
    lines.set(ident, l);
  }
  return l;
}

/** Line of a mirror or glide element. */
export type StraightLine = { kind: 'mirror' | 'glide', point: Vec2, direction: Vec2, normal: Vec2, glide: Vec2 };
const elements: Map<string, { rotationPoints: { point: Vec2, n: number }[], straightLines: StraightLine[] }> = new Map();

/**
 * Symmetry elements that meet the unit cell [0, 1]² (boundary included), from symcrys, once per symbol: every rotation
 * point with its highest order, every line as a mirror or glide line (not clipped to the cell) with integral direction
 * and normal. Do not change the result.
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
    const k = L[0][0] !== 0 || L[1][0] !== 0 ? 0 : 1; // the column of the free parameter
    const normal_ = (x.axis as NonNullable<typeof x.axis>).indices;
    e.straightLines.push({
      kind: x.kind === 'Mirror' ? 'mirror' : 'glide', point: point, direction: [L[0][k], L[1][k]], normal: [normal_[0], normal_[1]],
      glide: x.intrinsicTranslation ? asVector(x.intrinsicTranslation) : [0, 0],
    });
  }
  elements.set(symbol, e);
  return e;
}

/**
 * Corners of the asymmetric unit as ITA prints it as inequalities, anticlockwise (from a to b) from the lowest one.
 */
export function coreAsymmetricUnit(symbol: string): Vec2[] {
  return from(symbol).setting.asymmetricUnit().vertices().map(asVector);
}

/**
 * Conditions of the asymmetric unit in the order of ITA, each with its text (“0 ≤ x ≤ 1/2”, “y ≤ min(1 - x, 2x)”) and
 * its half-planes: a·x + b·y ≤ c becomes -a·x - b·y + c ≥ 0.
 */
export function coreConditions(symbol: string): Condition[] {
  return from(symbol).setting.asymmetricUnit().conditions().map((k) => ({
    text: String(k),
    halfPlanes: k.inequalities().map(({ coefficients: [a, b], bound }) => [0 - a, 0 - b, bound]),
  }));
}
