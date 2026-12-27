// Notation of the key data as in ITA: coordinates with overbar and fractions, operations, site symmetry. Without DOM
// (tests in Node).

import { t } from 'crystallography-shared/js/language.ts';
import { viewDirection } from './drawing.ts';
import { SYMMETRY_DIRECTIONS } from './plane-groups.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { Colors } from './drawing.ts';
import type { System } from './plane-groups.ts';

const FRACTIONS: Record<string, string> = { '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/6': '⅙', '5/6': '⅚' };

/** Number with minus sign and fraction as a character: “1/4” → “¼”, “-1/2” → “−½”, “-1” → “−1”. */
export const fractionChar = (s: string): string => (s.startsWith('-') ? `−${fractionChar(s.slice(1))}` : FRACTIONS[s] ?? s);

/**
 * Pair of coordinates in ITA notation as HTML (variables italic): a minus at the start of a coordinate becomes an
 * overbar, otherwise it stays an arithmetic sign. “-x+1/2,y” → x̄+½, y; “-x+y,x-y” → x̄+y, x−y; “-2x,-x” → 2x̄, x̄ (as
 * in ITA).
 */
export function coordHTML(s: string) {
  const part = (t: string) => {
    let out = '';
    const m = t.match(/^-(\d*)([xy])(.*)$/);
    let rest = t;
    if (m) { out = `${m[1]}<span class="ov"><i>${m[2]}</i></span>`; rest = m[3]; }
    out += rest.replace(/(\d+\/\d+)|([xy])|(-)/g, (x: string, br: string | undefined, v: string | undefined, minus: string | undefined) => {
      if (br) return fractionChar(br);
      if (v) return `<i>${v}</i>`;
      return minus ? '−' : x;
    });
    return out;
  };
  return `<span class="coord">${s.split(',').map(part).join(', ')}</span>`;
}

/** Operation as in ITA “Symmetry operations” as HTML: “4+ 0,0” → 4⁺ 0, 0; “m 1/4,y” → m ¼, y. */
export function opHTML(s: string) {
  if (s === '1') return '1';
  const m = s.match(/^(t|g)\(([^)]*)\)(?:\s+(.*))?$/);
  if (m) {
    const vec = m[2].split(',').map(fractionChar).join(', ');
    return m[1] === 't' ? `<i>t</i>(${vec})` : `<i>g</i>(${vec}) ${coordHTML(m[3])}`;
  }
  const [sym, place_] = s.split(' ');
  const symHTML = sym.replace(/^(\d)([+-])$/, (x: string, n: string, v: string) => `${n}<sup>${v === '+' ? '+' : '−'}</sup>`)
    .replace(/^([mabg])$/, '<i>$1</i>');
  return `${symHTML} ${coordHTML(place_)}`;
}

/** Condition of the asymmetric unit (“y ≤ 1/2 - x”) as HTML: minus signs, variables italic, fraction characters. */
export const aeHTML = (s: string) => s.replace(/-/g, '−').replace(/[xy]/g, '<i>$&</i>').replace(/\d+\/\d+/g, (b) => fractionChar(b));

/** Oriented site symmetry (“.m.”, “2mm.”) as HTML with italic m. */
export const posHTML = (s: string) => `<span class="coord">${s.replace(/m/g, '<i>m</i>')}</span>`;

/** Hermann-Mauguin symbol of a plane group or point group, letters italic. */
export const symbolHTML = (s: string) => s.replace(/([a-z])/g, '<i>$1</i>');

/**
 * Decimal number in the notation of the language (German with comma): real minus sign, n decimals (fixed; with
 * shorten: true without zeros at the end). decimal(-0.5, 2) → “−0.50”, in German “−0,50”.
 */
export function decimal(v: number, n: number = 2, { shorten = false }: { shorten?: boolean } = {}): string {
  let s = v.toFixed(n);
  if (shorten && s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (/^-0(\.0*)?$/.test(s)) s = s.slice(1); // no “−0”
  return t(s.replace('.', ','), s).replace(/^-/, '−');
}

/** Number as a fraction with a small denominator if it is one, otherwise as a decimal number with up to three places. */
export function numberText(v: number) {
  for (const n of [1, 2, 3, 4, 6, 8, 12]) {
    const z = Math.round(v * n);
    if (Math.abs(v - z / n) < 1e-9) {
      if (n === 1) return String(z).replace(/^-/, '−');
      return `${z < 0 ? '−' : ''}${fractionChar(`${Math.abs(z)}/${n}`)}`;
    }
  }
  return decimal(v, 3, { shorten: true });
}

/**
 * Direction [uv] as HTML, negative indices with overbar as usual in crystallography: [-1, 1] → [1̄1] (overbar as .ov,
 * not as minus sign).
 */
export const directionHTML = (d: readonly number[]) => `[${d.map((x) => (x < 0 ? `<span class="ov">${-x}</span>` : String(x))).join('')}]`;

/**
 * Entries of the legend for “colour by viewing direction”: per position in the Hermann-Mauguin symbol (2, 3) on which
 * there are lines of the group, the colour and the directions of the normals. No entries in the oblique system. Shared
 * by “plane groups” (main.ts) and “lattice and basis” (structure-ui.ts).
 * @param reference_ HTML after the directions, e.g. if they refer to another cell than the given one
 */
export function directionsLegend(system: System, lines: readonly { normal: Vec2 }[], colors: Colors, reference_: string = ''): string[] {
  if (system === 'oblique') return [];
  const positions = new Set(lines.map((l) => viewDirection(system, l.normal)));
  return [2, 3].filter((pos) => positions.has(pos)).map((pos) => t(`<span class="lg"><i class="sw" style="background:${colors.dir[pos - 1]}"></i><span>Normale ∥ ${SYMMETRY_DIRECTIONS[system][pos - 2].map(directionHTML).join(', ')}${reference_}</span></span>`, `<span class="lg"><i class="sw" style="background:${colors.dir[pos - 1]}"></i><span>normal ∥ ${SYMMETRY_DIRECTIONS[system][pos - 2].map(directionHTML).join(', ')}${reference_}</span></span>`));
}

/**
 * Coordinates as “(x, y)”. If a coordinate contains a decimal comma, a semicolon separates them: “(0,12; 0,31)”,
 * otherwise a comma as in ITA: “(½, ¼)”.
 */
export function coordText(values: readonly number[]): string {
  const t = values.map(numberText);
  return `(${t.join(t.some((x) => x.includes(',')) ? '; ' : ', ')})`;
}
