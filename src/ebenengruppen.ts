// Die 17 Ebenengruppen nach International Tables for Crystallography, Vol. A (2006), Part 6
// (Ebenengruppe Nr. n auf S. 91 + n, Nr. 17 auf S. 108–109): Nummer, Namen, Kristallsystem, Gitter, Seite und Ursprung.
// Operationen, Erzeugende, Wyckoff-Lagen und die asymmetrische Einheit kommen aus symcrys (gruppe() in
// src/symmetrie.ts); die Abschrift der App dazu liegt als unabhängige Gegenprobe in tests/ita2006.ts. Die „Reflection
// conditions“ der ITA fehlen: Sie gehören zur Beugung (crystallography-common#73).

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
export type System = 'schiefwinklig' | 'rechteckig' | 'quadratisch' | 'hexagonal';
/** Wyckoff-Lage (aus symcrys): Buchstabe, Zähligkeit, orientierte Lagesymmetrie, Koordinaten. */
export type Wyckoff = { b: string, n: number, sym: string, koord: string[] };
/**
 * Angaben zu einer Ebenengruppe aus ITA.
 */
export type PlaneGroup = {
  nr: number;
  symbol: string;
  lang: string;
  punktgruppe: string;
  system: System;
  bravais: string;
  page: number;
  origin: string;
};

/** Kristallsysteme der Ebene (ITA Tab. 2.2.4.1, Ebene). */
export const SYSTEMS: Record<System, { name: string, ita: string }> = {
  schiefwinklig: { name: t('schiefwinklig', 'oblique'), ita: 'oblique' },
  rechteckig: { name: t('rechteckig', 'rectangular'), ita: 'rectangular' },
  quadratisch: { name: t('quadratisch', 'square'), ita: 'square' },
  hexagonal: { name: t('hexagonal', 'hexagonal'), ita: 'hexagonal' },
};

/**
 * Symmetrierichtungen der Gitter (ITA Tab. 2.2.4.1): je Position im Symbol die Menge
 * gleichwertiger Richtungen. Position 1 ist der Drehpunkt; Spiegellinien gehören zur Position,
 * in deren Menge ihre Normale liegt.
 */
export const SYMMETRY_DIRECTIONS: Record<System, Vec2[][]> = {
  schiefwinklig: [],
  rechteckig: [[[1, 0]], [[0, 1]]],
  quadratisch: [[[1, 0], [0, 1]], [[1, -1], [1, 1]]],
  hexagonal: [[[1, 0], [0, 1], [-1, -1]], [[1, -1], [1, 2], [-2, -1]]],
};

/** Bravais-Gitter der Ebene: Symbol wie im Feld bravais (mp, op, …) → Name. */
export const BRAVAIS: Record<string, string> = { mp: t('schiefwinklig primitiv', 'oblique primitive'), op: t('rechteckig primitiv', 'rectangular primitive'), oc: t('rechteckig zentriert', 'rectangular centred'), tp: t('quadratisch primitiv', 'square primitive'), hp: t('hexagonal primitiv', 'hexagonal primitive') };

/** Lage des Ursprungs, soweit sie nicht eine Wyckoff-Lage ist (Feld ursprung; main.ts setzt die Symbole m und g kursiv). */
export const ORIGIN: Record<string, string> = { beliebig: t('beliebig', 'arbitrary'), '21g': t('auf 2 1 g', 'on 2 1 g'), '41g': t('auf 4 1 g', 'on 4 1 g') };

export const PLANE_GROUPS: PlaneGroup[] = [
  {
    nr: 1, symbol: 'p1', lang: 'p1', punktgruppe: '1', system: 'schiefwinklig', bravais: 'mp', page: 92,
    origin: 'beliebig',
  },
  {
    nr: 2, symbol: 'p2', lang: 'p2', punktgruppe: '2', system: 'schiefwinklig', bravais: 'mp', page: 93,
    origin: '2',
  },
  {
    nr: 3, symbol: 'pm', lang: 'p1m1', punktgruppe: 'm', system: 'rechteckig', bravais: 'op', page: 94,
    origin: 'm',
  },
  {
    nr: 4, symbol: 'pg', lang: 'p1g1', punktgruppe: 'm', system: 'rechteckig', bravais: 'op', page: 95,
    origin: 'g',
  },
  {
    nr: 5, symbol: 'cm', lang: 'c1m1', punktgruppe: 'm', system: 'rechteckig', bravais: 'oc', page: 96,
    origin: 'm',
  },
  {
    nr: 6, symbol: 'p2mm', lang: 'p2mm', punktgruppe: '2mm', system: 'rechteckig', bravais: 'op', page: 97,
    origin: '2mm',
  },
  {
    nr: 7, symbol: 'p2mg', lang: 'p2mg', punktgruppe: '2mm', system: 'rechteckig', bravais: 'op', page: 98,
    origin: '21g',
  },
  {
    nr: 8, symbol: 'p2gg', lang: 'p2gg', punktgruppe: '2mm', system: 'rechteckig', bravais: 'op', page: 99,
    origin: '2',
  },
  {
    nr: 9, symbol: 'c2mm', lang: 'c2mm', punktgruppe: '2mm', system: 'rechteckig', bravais: 'oc', page: 100,
    origin: '2mm',
  },
  {
    nr: 10, symbol: 'p4', lang: 'p4', punktgruppe: '4', system: 'quadratisch', bravais: 'tp', page: 101,
    origin: '4',
  },
  {
    nr: 11, symbol: 'p4mm', lang: 'p4mm', punktgruppe: '4mm', system: 'quadratisch', bravais: 'tp', page: 102,
    origin: '4mm',
  },
  {
    nr: 12, symbol: 'p4gm', lang: 'p4gm', punktgruppe: '4mm', system: 'quadratisch', bravais: 'tp', page: 103,
    origin: '41g',
  },
  {
    nr: 13, symbol: 'p3', lang: 'p3', punktgruppe: '3', system: 'hexagonal', bravais: 'hp', page: 104,
    origin: '3',
  },
  {
    nr: 14, symbol: 'p3m1', lang: 'p3m1', punktgruppe: '3m', system: 'hexagonal', bravais: 'hp', page: 105,
    origin: '3m1',
  },
  {
    nr: 15, symbol: 'p31m', lang: 'p31m', punktgruppe: '3m', system: 'hexagonal', bravais: 'hp', page: 106,
    origin: '31m',
  },
  {
    nr: 16, symbol: 'p6', lang: 'p6', punktgruppe: '6', system: 'hexagonal', bravais: 'hp', page: 107,
    origin: '6',
  },
  {
    nr: 17, symbol: 'p6mm', lang: 'p6mm', punktgruppe: '6mm', system: 'hexagonal', bravais: 'hp', page: 108,
    origin: '6mm',
  },
];

/** Ebenengruppe nach Symbol (z. B. 'p2mg') oder Nummer. */
export function planeGroup(id: string | number) {
  const g = PLANE_GROUPS.find((e) => e.symbol === id || e.nr === id);
  if (!g) throw new Error(t(`unbekannte Ebenengruppe: ${id}`, `unknown plane group: ${id}`));
  return g;
}
