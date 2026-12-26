// Gemeinsame Helfer der Tests. Kein Test: `node --test tests/*.test.ts` lädt die Datei nur über Importe.

/**
 * Wert, den der Test sicher erwartet (null oder undefined wäre ein Fehler, den der Test meldet).
 */
export const da = <T>(x: T): NonNullable<T> => (x as NonNullable<T>);

import type { Op } from '../src/symmetrie.ts';
// Koordinaten der Abschrift der ITA lesen, unabhängig von symcrys

/**
 * Affinen Ausdruck in x, y lesen, z. B. „-x+y“, „2x“, „x+1/2“, „3/4“.
 * Ergebnis: [Koeffizient von x, Koeffizient von y, Konstante].
 */
function liesTerm(s: string): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  const terme = s.replace(/\s/g, '').match(/[+-]?[^+-]+/g);
  if (!terme) throw new Error(`leerer Ausdruck: „${s}“`);
  for (const term of terme) {
    const m = term.match(/^([+-]?)(\d*(?:\/\d+)?)([xy]?)$/);
    if (!m || (m[2] === '' && m[3] === '')) throw new Error(`unbekannter Term „${term}“ in „${s}“`);
    const vz = m[1] === '-' ? -1 : 1;
    let zahl = 1;
    if (m[2] !== '') {
      const [z, n] = m[2].split('/').map(Number);
      zahl = n ? z / n : z;
    }
    if (m[3] === 'x') out[0] += vz * zahl;
    else if (m[3] === 'y') out[1] += vz * zahl;
    else out[2] += vz * zahl;
  }
  return out;
}

/** Koordinatenpaar wie in ITA („-x+1/2,y“) als affine Abbildung { R, t }. */
export function liesOp(text: string): Op {
  const teile = text.split(',');
  if (teile.length !== 2) throw new Error(`kein Koordinatenpaar: „${text}“`);
  const [z1, z2] = teile.map(liesTerm);
  return { R: [[z1[0], z1[1]], [z2[0], z2[1]]], t: [z1[2], z2[2]] };
}

/** Kürzeste Gittertranslation (mit Zentrierung) entlang der ganzzahligen Richtung d. */
export function gitterperiode(g: import('../src/symmetrie.ts').Gruppe, d: import('kristallographie-gemeinsam/js/typen.ts').Vec2) {
  let best = 1;
  for (const z of g.zentr) {
    for (const lam of [z[0] / (d[0] || Infinity), z[1] / (d[1] || Infinity)]) {
      if (!Number.isFinite(lam) || lam <= 1e-9 || lam >= 1 - 1e-9) continue;
      if (Math.abs(z[0] - lam * d[0]) < 1e-6 && Math.abs(z[1] - lam * d[1]) < 1e-6) best = Math.min(best, lam);
    }
  }
  return best;
}
