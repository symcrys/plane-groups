// Formatting of Hermann-Mauguin symbols and Miller indices. Negative numbers and rotoinversions are written with an
// overbar.

import { t } from './language.ts';
import type { Vec3 } from './types.ts';

/** A character and whether it carries an overbar. */
export type Part = { t: string, bar: boolean };

/**
 * Splits an HM symbol ('-' before a character = overbar) into parts [{t, bar}].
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
 * Escape text for HTML, for content and attribute values (in "…" and '…'). Text that does not come from the data of
 * the app gets into the page only this way or via textContent (shared guide §9). No protection for addresses (href,
 * src, e.g. javascript:), on… attributes and style.
 */
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ENTITY[c]);

/**
 * Spoken text of an HM symbol for screen readers (#82, shared guide §4): characters one by one with commas, overbar as
 * “bar”, fraction stroke as “over”, dot (oriented symbol) as “dot”; spaces only separate. This way 222 is not read as
 * a number. Examples: -42m → “4 bar, 2, m”; 4/mmm → “4 over m, m, m”; ..m → “dot, dot, m” (German words in the German
 * version).
 */
export function hmLabel(sym: string) {
  let out = '';
  let binding = true; // after the start or “over”: join without a comma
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
 * Visible symbol as a graphic with spoken text (role="img", #82). Inside there is only presentation (overbars via
 * .ov).
 * @param inside_ HTML @param label plain text
 */
const symbolHTML = (inside_: string, label: string) => `<span role="img" aria-label="${esc(label)}">${inside_}</span>`;

/**
 * HM symbol as HTML (overbar via CSS class .ov), with a spoken text from `hmLabel` for screen readers; empty symbol:
 * empty string (no graphic without a name).
 */
export const hmHTML = (sym: string) => (sym === '' ? '' :
  symbolHTML(hmParts(sym).map((p) => (p.bar ? `<span class="ov">${esc(p.t)}</span>` : esc(p.t))).join(''), hmLabel(sym)));

/** HM symbol as plain text with a combining overline (for <option>). */
export const hmText = (sym: string) => hmParts(sym).map((p) => (p.bar ? p.t + '̅' : p.t)).join('');

/**
 * Indices; with hexagonal axes Miller-Bravais (hkil).
 */
export function indices(hkl: Vec3, hex?: boolean): number[] {
  const [h, k, l] = hkl;
  return hex ? [h, k, -(h + k), l] : [h, k, l];
}

/**
 * Indices as parts [{t, bar}] for SVG.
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
 * Spoken text of indices for screen readers (#82): one by one with commas, negative ones as “bar”, without brackets
 * (decision of Thomas, 8.11.2026: the kind follows from the sentence). Example: (1̄10) → “1 bar, 1, 0”.
 */
export const hklLabel = (hkl: Vec3, hex?: boolean) =>
  indices(hkl, hex).map((x) => (x < 0 ? t(`${Math.abs(x)} quer`, `${Math.abs(x)} bar`) : String(x))).join(', ');

/**
 * (hkl) as HTML; br: brackets, e.g. ['[', ']'] for a direction. The digits are a graphic with a spoken text from
 * `hklLabel` (#82); the brackets stay text.
 */
export function hklHTML(hkl: Vec3, hex?: boolean, br: [string, string] = ['(', ')']) {
  return br[0] + symbolHTML(hklParts(hkl, hex).map((p) => (p.bar ? `<span class="ov">${p.t}</span>` : p.t)).join(''), hklLabel(hkl, hex)) + br[1];
}
