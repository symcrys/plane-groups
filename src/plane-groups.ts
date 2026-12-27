// The 17 plane groups according to International Tables for Crystallography, Vol. A (2006), Part 6 (plane group No. n
// on p. 91 + n, No. 17 on p. 108–109): number, names, crystal system, lattice, page and origin. Operations, generators,
// Wyckoff positions and the asymmetric unit come from symcrys (group() in src/symmetry.ts); the transcription of the
// app for them is in tests/ita2006.ts as an independent cross-check. The “Reflection conditions” of ITA are missing:
// they belong to diffraction (crystallography-common#73).

import { t } from 'crystallography-shared/js/language.ts';
import type { Vec2 } from 'crystallography-shared/js/types.ts';
export type System = 'oblique' | 'rectangular' | 'square' | 'hexagonal';
/** Wyckoff position (from symcrys): letter, multiplicity, oriented site symmetry, coordinates. */
export type Wyckoff = { b: string, n: number, sym: string, coord: string[] };
/**
 * Data on a plane group from ITA.
 */
export type PlaneGroup = {
  no: number;
  symbol: string;
  lang: string;
  pointGroup: string;
  system: System;
  bravais: string;
  page: number;
  origin: string;
};

/** Crystal systems of the plane (ITA Tab. 2.2.4.1, plane). */
export const SYSTEMS: Record<System, { name: string, ita: string }> = {
  oblique: { name: t('schiefwinklig', 'oblique'), ita: 'oblique' },
  rectangular: { name: t('rechteckig', 'rectangular'), ita: 'rectangular' },
  square: { name: t('quadratisch', 'square'), ita: 'square' },
  hexagonal: { name: t('hexagonal', 'hexagonal'), ita: 'hexagonal' },
};

/**
 * Symmetry directions of the lattices (ITA Tab. 2.2.4.1): per position in the symbol the set of equivalent directions.
 * Position 1 is the rotation point; mirror lines belong to the position in whose set their normal lies.
 */
export const SYMMETRY_DIRECTIONS: Record<System, Vec2[][]> = {
  oblique: [],
  rectangular: [[[1, 0]], [[0, 1]]],
  square: [[[1, 0], [0, 1]], [[1, -1], [1, 1]]],
  hexagonal: [[[1, 0], [0, 1], [-1, -1]], [[1, -1], [1, 2], [-2, -1]]],
};

/** Bravais lattices of the plane: symbol as in the field bravais (mp, op, …) → name. */
export const BRAVAIS: Record<string, string> = { mp: t('schiefwinklig primitiv', 'oblique primitive'), op: t('rechteckig primitiv', 'rectangular primitive'), oc: t('rechteckig zentriert', 'rectangular centred'), tp: t('quadratisch primitiv', 'square primitive'), hp: t('hexagonal primitiv', 'hexagonal primitive') };

/** Position of the origin as far as it is not a Wyckoff position (field origin; main.ts sets the symbols m and g in
 * italics). */
export const ORIGIN: Record<string, string> = { arbitrary: t('beliebig', 'arbitrary'), '21g': t('auf 2 1 g', 'on 2 1 g'), '41g': t('auf 4 1 g', 'on 4 1 g') };

export const PLANE_GROUPS: PlaneGroup[] = [
  {
    no: 1, symbol: 'p1', lang: 'p1', pointGroup: '1', system: 'oblique', bravais: 'mp', page: 92,
    origin: 'arbitrary',
  },
  {
    no: 2, symbol: 'p2', lang: 'p2', pointGroup: '2', system: 'oblique', bravais: 'mp', page: 93,
    origin: '2',
  },
  {
    no: 3, symbol: 'pm', lang: 'p1m1', pointGroup: 'm', system: 'rectangular', bravais: 'op', page: 94,
    origin: 'm',
  },
  {
    no: 4, symbol: 'pg', lang: 'p1g1', pointGroup: 'm', system: 'rectangular', bravais: 'op', page: 95,
    origin: 'g',
  },
  {
    no: 5, symbol: 'cm', lang: 'c1m1', pointGroup: 'm', system: 'rectangular', bravais: 'oc', page: 96,
    origin: 'm',
  },
  {
    no: 6, symbol: 'p2mm', lang: 'p2mm', pointGroup: '2mm', system: 'rectangular', bravais: 'op', page: 97,
    origin: '2mm',
  },
  {
    no: 7, symbol: 'p2mg', lang: 'p2mg', pointGroup: '2mm', system: 'rectangular', bravais: 'op', page: 98,
    origin: '21g',
  },
  {
    no: 8, symbol: 'p2gg', lang: 'p2gg', pointGroup: '2mm', system: 'rectangular', bravais: 'op', page: 99,
    origin: '2',
  },
  {
    no: 9, symbol: 'c2mm', lang: 'c2mm', pointGroup: '2mm', system: 'rectangular', bravais: 'oc', page: 100,
    origin: '2mm',
  },
  {
    no: 10, symbol: 'p4', lang: 'p4', pointGroup: '4', system: 'square', bravais: 'tp', page: 101,
    origin: '4',
  },
  {
    no: 11, symbol: 'p4mm', lang: 'p4mm', pointGroup: '4mm', system: 'square', bravais: 'tp', page: 102,
    origin: '4mm',
  },
  {
    no: 12, symbol: 'p4gm', lang: 'p4gm', pointGroup: '4mm', system: 'square', bravais: 'tp', page: 103,
    origin: '41g',
  },
  {
    no: 13, symbol: 'p3', lang: 'p3', pointGroup: '3', system: 'hexagonal', bravais: 'hp', page: 104,
    origin: '3',
  },
  {
    no: 14, symbol: 'p3m1', lang: 'p3m1', pointGroup: '3m', system: 'hexagonal', bravais: 'hp', page: 105,
    origin: '3m1',
  },
  {
    no: 15, symbol: 'p31m', lang: 'p31m', pointGroup: '3m', system: 'hexagonal', bravais: 'hp', page: 106,
    origin: '31m',
  },
  {
    no: 16, symbol: 'p6', lang: 'p6', pointGroup: '6', system: 'hexagonal', bravais: 'hp', page: 107,
    origin: '6',
  },
  {
    no: 17, symbol: 'p6mm', lang: 'p6mm', pointGroup: '6mm', system: 'hexagonal', bravais: 'hp', page: 108,
    origin: '6mm',
  },
];

/** Plane group by symbol (e.g. 'p2mg') or number. */
export function planeGroup(id: string | number) {
  const g = PLANE_GROUPS.find((e) => e.symbol === id || e.no === id);
  if (!g) throw new Error(t(`unbekannte Ebenengruppe: ${id}`, `unknown plane group: ${id}`));
  return g;
}
