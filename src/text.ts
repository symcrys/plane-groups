// Schreibweise der Kenndaten wie in ITA: Koordinaten mit Querstrich und Brüchen, Operationen,
// Lagesymmetrie. Ohne DOM (Tests in Node).

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { viewDirection } from './zeichnung.ts';
import { SYMMETRY_DIRECTIONS } from './ebenengruppen.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Colors } from './zeichnung.ts';
import type { System } from './ebenengruppen.ts';

const FRACTIONS: Record<string, string> = { '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/6': '⅙', '5/6': '⅚' };

/** Zahl mit Minuszeichen und Bruch als Zeichen: „1/4“ → „¼“, „-1/2“ → „−½“, „-1“ → „−1“. */
export const fractionChar = (s: string): string => (s.startsWith('-') ? `−${fractionChar(s.slice(1))}` : FRACTIONS[s] ?? s);

/**
 * Koordinatenpaar in ITA-Schreibweise als HTML (Variablen kursiv): Ein Minus am Anfang einer
 * Koordinate wird zum Querstrich, sonst bleibt es ein Rechenzeichen. „-x+1/2,y“ → x̄+½, y;
 * „-x+y,x-y“ → x̄+y, x−y; „-2x,-x“ → 2x̄, x̄ (wie in ITA).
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
  return `<span class="koord">${s.split(',').map(part).join(', ')}</span>`;
}

/** Operation wie in ITA „Symmetry operations“ als HTML: „4+ 0,0“ → 4⁺ 0, 0; „m 1/4,y“ → m ¼, y. */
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

/** Bedingung der asymmetrischen Einheit („y ≤ 1/2 - x“) als HTML: Minuszeichen, Variablen kursiv, Bruchzeichen. */
export const aeHTML = (s: string) => s.replace(/-/g, '−').replace(/[xy]/g, '<i>$&</i>').replace(/\d+\/\d+/g, (b) => fractionChar(b));

/** Orientierte Lagesymmetrie („.m.“, „2mm.“) als HTML mit kursivem m. */
export const posHTML = (s: string) => `<span class="koord">${s.replace(/m/g, '<i>m</i>')}</span>`;

/** Hermann-Mauguin-Symbol einer Ebenengruppe oder Punktgruppe, Buchstaben kursiv. */
export const symbolHTML = (s: string) => s.replace(/([a-z])/g, '<i>$1</i>');

/**
 * Dezimalzahl in der Schreibweise der Sprache (deutsch mit Komma): echtes Minuszeichen, n Nachkommastellen
 * (fest; mit kuerzen: true ohne Nullen am Ende). dezimal(-0.5, 2) → „−0,50“.
 */
export function decimal(v: number, n: number = 2, { shorten = false }: { shorten?: boolean } = {}): string {
  let s = v.toFixed(n);
  if (shorten && s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (/^-0(\.0*)?$/.test(s)) s = s.slice(1); // keine „−0“
  return t(s.replace('.', ','), s).replace(/^-/, '−');
}

/** Zahl als Bruch mit kleinem Nenner, wenn sie einer ist, sonst als Dezimalzahl mit bis zu drei Stellen. */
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
 * Richtung [uv] als HTML, negative Indizes mit Querstrich wie in der Kristallographie üblich:
 * [-1, 1] → [1̄1] (Querstrich als .ov, nicht als Minuszeichen).
 */
export const directionHTML = (d: readonly number[]) => `[${d.map((x) => (x < 0 ? `<span class="ov">${-x}</span>` : String(x))).join('')}]`;

/**
 * Einträge der Legende für „Nach Blickrichtung färben“: je Position im Hermann-Mauguin-Symbol (2, 3), an der
 * Linien der Gruppe stehen, die Farbe und die Richtungen der Normalen. Im schiefwinkligen System ohne Einträge.
 * Gemeinsam für „Ebenengruppen“ (main.ts) und „Gitter und Basis“ (struktur-ui.ts).
 * @param reference_ HTML hinter den Richtungen, z. B. wenn sie sich auf eine andere Zelle als die gegebene beziehen
 */
export function directionsLegend(system: System, lines: readonly { normale: Vec2 }[], colors: Colors, reference_: string = ''): string[] {
  if (system === 'schiefwinklig') return [];
  const positionen = new Set(lines.map((l) => viewDirection(system, l.normale)));
  return [2, 3].filter((pos) => positionen.has(pos)).map((pos) => t(`<span class="lg"><i class="sw" style="background:${colors.dir[pos - 1]}"></i><span>Normale ∥ ${SYMMETRY_DIRECTIONS[system][pos - 2].map(directionHTML).join(', ')}${reference_}</span></span>`, `<span class="lg"><i class="sw" style="background:${colors.dir[pos - 1]}"></i><span>normal ∥ ${SYMMETRY_DIRECTIONS[system][pos - 2].map(directionHTML).join(', ')}${reference_}</span></span>`));
}

/**
 * Koordinaten als „(x, y)“. Enthält eine Koordinate ein Dezimalkomma, trennt ein Strichpunkt:
 * „(0,12; 0,31)“, sonst ein Komma wie in ITA: „(½, ¼)“.
 */
export function coordText(values: readonly number[]): string {
  const t = values.map(numberText);
  return `(${t.join(t.some((x) => x.includes(',')) ? '; ' : ', ')})`;
}
