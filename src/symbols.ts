// Further notations beside the Hermann-Mauguin symbols of the International Tables.
//
// Schoenflies: only for the point groups. The 10 point groups of the plane correspond to the 10 polar point groups in
// space (rotation axis perpendicular to the plane, mirror planes contain its normal); symbols after Borchardt-Ott &
// Sowa (2018), Tab. 9.3, p. 132. For the plane groups themselves the International Tables (Part 6) and Borchardt-Ott
// (Tab. 10.1) give no Schoenflies symbol.
//
// Conway: signature (orbifold symbol) after Conway, Burgiel & Goodman-Strauss, The Symmetries of Things (2016), ch.
// 2–3, Tab. 3.2, p. 40. Signs: * kaleidoscope (mirror lines), digits before the * rotation points that lie on no mirror
// line (gyrations), digits after a * corners of the kaleidoscope (intersections of mirror lines, number of mirror
// lines), × miracle (path to a mirror image copy without mirror line), o wonder (only translations).
// tests/symbols.test.ts checks the assignment to the Hermann-Mauguin symbols from the Wyckoff positions and the “Magic
// Theorem” (total price 2); decomposition and price of a signature are there, because this file contains only data
// according to shared guide §9.

import { t } from 'crystallography-shared/js/language.ts';

/** Schoenflies symbol per point group of the plane, as [letter, index]. */
export const SCHOENFLIES: Record<string, [string, string]> = {
  1: ['C', '1'], 2: ['C', '2'], m: ['C', 's'], '2mm': ['C', '2v'],
  4: ['C', '4'], '4mm': ['C', '4v'], 3: ['C', '3'], '3m': ['C', '3v'], 6: ['C', '6'], '6mm': ['C', '6v'],
};

/** Schoenflies symbol as HTML, e.g. C<sub>2v</sub>. */
export const schoenfliesHTML = (pg: string): string => {
  const [b, i] = SCHOENFLIES[pg];
  return `<i>${b}</i><sub>${i}</sub>`;
};

/** Signature after Conway per plane group (notation as in Conway, Tab. 3.2). */
export const CONWAY: Record<string, string> = {
  p1: 'o', p2: '2222', pm: '**', pg: '××', cm: '*×',
  p2mm: '*2222', p2mg: '22*', p2gg: '22×', c2mm: '2*22',
  p4: '442', p4mm: '*442', p4gm: '4*2',
  p3: '333', p3m1: '*333', p31m: '3*3', p6: '632', p6mm: '*632',
};

/** Tooltip on the Patterson symmetry. */
export const PATTERSON_NOTE = t('Symmetrie der Karte aller Abstandsvektoren zwischen den Atomen (Patterson-Funktion)', 'Symmetry of the map of all distance vectors between the atoms (Patterson function)');
/** Tooltip on the signature after Conway (orbifold symbol). */
export const CONWAY_NOTE = t('Orbifold-Symbol nach Conway: * Spiegellinien (Kaleidoskop), Ziffern vor dem * Drehpunkte ohne Spiegellinie, Ziffern nach dem * Schnittpunkte von Spiegellinien, × eine spiegelbildliche Kopie ist erreichbar, ohne eine Spiegellinie zu überqueren, o nur Translationen', 'Orbifold symbol after Conway: * mirror lines (kaleidoscope), digits before the * rotation points without a mirror line, digits after the * intersections of mirror lines, × a mirror-image copy can be reached without crossing a mirror line, o translations only');
