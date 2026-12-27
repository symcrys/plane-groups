// Schreibweise der Kenndaten wie in ITA: Koordinaten mit Querstrich und Brüchen, Operationen,
// Lagesymmetrie. Ohne DOM (Tests in Node).

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { blickrichtung } from './zeichnung.ts';
import { SYMMETRIERICHTUNGEN } from './ebenengruppen.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Farben } from './zeichnung.ts';
import type { System } from './ebenengruppen.ts';

const BRUECHE: Record<string, string> = { '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/6': '⅙', '5/6': '⅚' };

/** Zahl mit Minuszeichen und Bruch als Zeichen: „1/4“ → „¼“, „-1/2“ → „−½“, „-1“ → „−1“. */
export const bruchZeichen = (s: string): string => (s.startsWith('-') ? `−${bruchZeichen(s.slice(1))}` : BRUECHE[s] ?? s);

/**
 * Koordinatenpaar in ITA-Schreibweise als HTML (Variablen kursiv): Ein Minus am Anfang einer
 * Koordinate wird zum Querstrich, sonst bleibt es ein Rechenzeichen. „-x+1/2,y“ → x̄+½, y;
 * „-x+y,x-y“ → x̄+y, x−y; „-2x,-x“ → 2x̄, x̄ (wie in ITA).
 */
export function koordHTML(s: string) {
  const teil = (t: string) => {
    let out = '';
    const m = t.match(/^-(\d*)([xy])(.*)$/);
    let rest = t;
    if (m) { out = `${m[1]}<span class="ov"><i>${m[2]}</i></span>`; rest = m[3]; }
    out += rest.replace(/(\d+\/\d+)|([xy])|(-)/g, (x: string, br: string | undefined, v: string | undefined, minus: string | undefined) => {
      if (br) return bruchZeichen(br);
      if (v) return `<i>${v}</i>`;
      return minus ? '−' : x;
    });
    return out;
  };
  return `<span class="koord">${s.split(',').map(teil).join(', ')}</span>`;
}

/** Operation wie in ITA „Symmetry operations“ als HTML: „4+ 0,0“ → 4⁺ 0, 0; „m 1/4,y“ → m ¼, y. */
export function opHTML(s: string) {
  if (s === '1') return '1';
  const m = s.match(/^(t|g)\(([^)]*)\)(?:\s+(.*))?$/);
  if (m) {
    const vek = m[2].split(',').map(bruchZeichen).join(', ');
    return m[1] === 't' ? `<i>t</i>(${vek})` : `<i>g</i>(${vek}) ${koordHTML(m[3])}`;
  }
  const [sym, ort] = s.split(' ');
  const symHTML = sym.replace(/^(\d)([+-])$/, (x: string, n: string, v: string) => `${n}<sup>${v === '+' ? '+' : '−'}</sup>`)
    .replace(/^([mabg])$/, '<i>$1</i>');
  return `${symHTML} ${koordHTML(ort)}`;
}

/** Bedingung der asymmetrischen Einheit („y ≤ 1/2 - x“) als HTML: Minuszeichen, Variablen kursiv, Bruchzeichen. */
export const aeHTML = (s: string) => s.replace(/-/g, '−').replace(/[xy]/g, '<i>$&</i>').replace(/\d+\/\d+/g, (b) => bruchZeichen(b));

/** Orientierte Lagesymmetrie („.m.“, „2mm.“) als HTML mit kursivem m. */
export const lageHTML = (s: string) => `<span class="koord">${s.replace(/m/g, '<i>m</i>')}</span>`;

/** Hermann-Mauguin-Symbol einer Ebenengruppe oder Punktgruppe, Buchstaben kursiv. */
export const symbolHTML = (s: string) => s.replace(/([a-z])/g, '<i>$1</i>');

/**
 * Dezimalzahl in der Schreibweise der Sprache (deutsch mit Komma): echtes Minuszeichen, n Nachkommastellen
 * (fest; mit kuerzen: true ohne Nullen am Ende). dezimal(-0.5, 2) → „−0,50“.
 */
export function dezimal(v: number, n: number = 2, { kuerzen = false }: { kuerzen?: boolean } = {}): string {
  let s = v.toFixed(n);
  if (kuerzen && s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (/^-0(\.0*)?$/.test(s)) s = s.slice(1); // keine „−0“
  return t(s.replace('.', ','), s).replace(/^-/, '−');
}

/** Zahl als Bruch mit kleinem Nenner, wenn sie einer ist, sonst als Dezimalzahl mit bis zu drei Stellen. */
export function zahlText(v: number) {
  for (const n of [1, 2, 3, 4, 6, 8, 12]) {
    const z = Math.round(v * n);
    if (Math.abs(v - z / n) < 1e-9) {
      if (n === 1) return String(z).replace(/^-/, '−');
      return `${z < 0 ? '−' : ''}${bruchZeichen(`${Math.abs(z)}/${n}`)}`;
    }
  }
  return dezimal(v, 3, { kuerzen: true });
}

/**
 * Richtung [uv] als HTML, negative Indizes mit Querstrich wie in der Kristallographie üblich:
 * [-1, 1] → [1̄1] (Querstrich als .ov, nicht als Minuszeichen).
 */
export const richtungHTML = (d: readonly number[]) => `[${d.map((x) => (x < 0 ? `<span class="ov">${-x}</span>` : String(x))).join('')}]`;

/**
 * Einträge der Legende für „Nach Blickrichtung färben“: je Position im Hermann-Mauguin-Symbol (2, 3), an der
 * Linien der Gruppe stehen, die Farbe und die Richtungen der Normalen. Im schiefwinkligen System ohne Einträge.
 * Gemeinsam für „Ebenengruppen“ (main.ts) und „Gitter und Basis“ (struktur-ui.ts).
 * @param bezug HTML hinter den Richtungen, z. B. wenn sie sich auf eine andere Zelle als die gegebene beziehen
 */
export function richtungenLegende(system: System, linien: readonly { normale: Vec2 }[], farben: Farben, bezug: string = ''): string[] {
  if (system === 'schiefwinklig') return [];
  const positionen = new Set(linien.map((l) => blickrichtung(system, l.normale)));
  return [2, 3].filter((pos) => positionen.has(pos)).map((pos) => t(`<span class="lg"><i class="sw" style="background:${farben.dir[pos - 1]}"></i><span>Normale ∥ ${SYMMETRIERICHTUNGEN[system][pos - 2].map(richtungHTML).join(', ')}${bezug}</span></span>`, `<span class="lg"><i class="sw" style="background:${farben.dir[pos - 1]}"></i><span>normal ∥ ${SYMMETRIERICHTUNGEN[system][pos - 2].map(richtungHTML).join(', ')}${bezug}</span></span>`));
}

/**
 * Koordinaten als „(x, y)“. Enthält eine Koordinate ein Dezimalkomma, trennt ein Strichpunkt:
 * „(0,12; 0,31)“, sonst ein Komma wie in ITA: „(½, ¼)“.
 */
export function koordText(werte: readonly number[]): string {
  const t = werte.map(zahlText);
  return `(${t.join(t.some((x) => x.includes(',')) ? '; ' : ', ')})`;
}
