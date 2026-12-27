// Formatierung von Hermann-Mauguin-Symbolen und Millerschen Indizes.
// Negative Zahlen bzw. Drehinversionen werden mit Querstrich dargestellt.

import { t } from './language.ts';
import type { Vec3 } from './types.ts';

/** Ein Zeichen und ob es einen Querstrich trägt. */
export type Part = { t: string, bar: boolean };

/**
 * Zerlegt ein HM-Symbol ('-' vor einem Zeichen = Querstrich) in Teile [{t, bar}].
 */
export function hmParts(sym: string): Part[] {
  const parts: Part[] = [];
  for (let i = 0; i < sym.length; i++) {
    if (sym[i] === '-' && i + 1 < sym.length) { parts.push({ t: sym[i + 1], bar: true }); i++; }
    else parts.push({ t: sym[i], bar: false });
  }
  return parts;
}

const ENTITY: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/**
 * Text für HTML maskieren, für Inhalt und Attributwerte (in "…" und '…'). Text, der nicht aus den Daten
 * der App stammt, kommt nur so oder über textContent in die Seite (Leitfaden Abschn. 9). Kein Schutz für
 * Adressen (href, src, z. B. javascript:), on…-Attribute und style.
 */
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ENTITY[c]);

/**
 * Ansagetext eines HM-Symbols für Screenreader (#82, Leitfaden Abschn. 4): Zeichen einzeln mit Komma, Querstrich als
 * „quer“, Bruchstrich als „über“, Punkt (orientiertes Symbol) als „Punkt“; Leerzeichen trennen nur. So wird 222 nicht
 * als Zahl gelesen. Beispiele: -42m → „4 quer, 2, m“; 4/mmm → „4 über m, m, m“; ..m → „Punkt, Punkt, m“.
 */
export function hmLabel(sym: string) {
  let out = '';
  let binding = true; // nach Anfang oder „über“: ohne Komma anschliessen
  for (const p of hmParts(sym)) {
    if (p.t === ' ') continue;
    if (p.t === '/' && !p.bar) { out += t(' über ', ' over '); binding = true; continue; }
    const word = p.t === '.' ? t('Punkt', 'point') : p.bar ? t(`${p.t} quer`, `${p.t} bar`) : p.t;
    out += (binding ? '' : ', ') + word;
    binding = false;
  }
  return out;
}

/**
 * Sichtbares Symbol als Grafik mit Ansagetext (role="img", #82). Innen steht nur Darstellung (Querstriche über .ov).
 * @param inside_ HTML @param label Klartext
 */
const symbolHTML = (inside_: string, label: string) => `<span role="img" aria-label="${esc(label)}">${inside_}</span>`;

/**
 * HM-Symbol als HTML (Querstrich via CSS-Klasse .ov), für Screenreader mit Ansagetext aus `hmLabel`; leeres Symbol:
 * leere Zeichenkette (keine Grafik ohne Namen).
 */
export const hmHTML = (sym: string) => (sym === '' ? '' :
  symbolHTML(hmParts(sym).map((p) => (p.bar ? `<span class="ov">${esc(p.t)}</span>` : esc(p.t))).join(''), hmLabel(sym)));

/** HM-Symbol als Klartext mit kombinierendem Überstrich (für <option>). */
export const hmText = (sym: string) => hmParts(sym).map((p) => (p.bar ? p.t + '̅' : p.t)).join('');

/**
 * Indizes; bei hexagonalen Achsen Miller-Bravais (hkil).
 */
export function indices(hkl: Vec3, hex?: boolean): number[] {
  const [h, k, l] = hkl;
  return hex ? [h, k, -(h + k), l] : [h, k, l];
}

/**
 * Indizes als Teile [{t, bar}] für SVG.
 */
export function hklParts(hkl: Vec3, hex?: boolean): Part[] {
  const idx = indices(hkl, hex);
  const big = idx.some((x) => Math.abs(x) > 9);
  const out: Part[] = [];
  idx.forEach((x, i) => {
    if (big && i > 0) out.push({ t: ' ', bar: false });
    out.push({ t: String(Math.abs(x)), bar: x < 0 });
  });
  return out;
}

/**
 * Ansagetext von Indizes für Screenreader (#82): einzeln mit Komma, negative als „quer“, ohne Klammern (Entscheidung
 * Thomas, 8.11.2026: die Art ergibt sich aus dem Satz). Beispiel: (1̄10) → „1 quer, 1, 0“.
 */
export const hklLabel = (hkl: Vec3, hex?: boolean) =>
  indices(hkl, hex).map((x) => (x < 0 ? t(`${Math.abs(x)} quer`, `${Math.abs(x)} bar`) : String(x))).join(', ');

/**
 * (hkl) als HTML; br: Klammern, z. B. ['[', ']'] für eine Richtung. Die Ziffern stehen als Grafik mit Ansagetext aus
 * `hklLabel` (#82); die Klammern bleiben Text.
 */
export function hklHTML(hkl: Vec3, hex?: boolean, br: [string, string] = ['(', ')']) {
  return br[0] + symbolHTML(hklParts(hkl, hex).map((p) => (p.bar ? `<span class="ov">${p.t}</span>` : p.t)).join(''), hklLabel(hkl, hex)) + br[1];
}
