// Chapters of the notes for the quiz (selection, state, links into the notes) and name of the storage in the browser.
// The logic of the quiz is in packages/shared/js/quiz-core.ts, the page in packages/shared/js/quiz-page.ts.

import { t } from 'crystallography-shared/js/language.ts';

/** Chapters of the notes with anchor (notes.html#…); short: name on the selection buttons of the quiz. */
export const CHAPTERS = [
  { no: 1, title: t('Gitter, Elementarzelle und Basis', 'Lattice, unit cell and basis'), short: t('Gitter und Basis', 'Lattice and basis'), anchor: 'lattice-basis' },
  { no: 2, title: t('Symmetrie des Gitters', 'Symmetry of the lattice'), short: t('Gittersymmetrie', 'Lattice symmetry'), anchor: 'latticeSymmetry' },
  { no: 3, title: t('Gitter und Motiv', 'Lattice and motif'), short: t('Gitter und Motiv', 'Lattice and motif'), anchor: 'lattice-motif' },
  { no: 4, title: t('Gleitspiegelung und Verknüpfung', 'Glide reflection and composition'), short: t('Gleitspiegelung', 'Glide reflection'), anchor: 'glideReflection' },
  { no: 5, title: t('Die 17 Ebenengruppen', 'The 17 plane groups'), short: t('17 Ebenengruppen', '17 plane groups'), anchor: 'planeGroups' },
  { no: 6, title: t('Punktlagen', 'Positions'), short: t('Punktlagen', 'Positions'), anchor: 'pointPositions' },
  { no: 7, title: t('Tapeten, Ornamente und Kunst', 'Wallpapers, ornaments and art'), short: t('Tapeten und Kunst', 'Wallpapers and art'), anchor: 'art' },
  { no: 8, title: t('Ebenengruppen bestimmen', 'Determining plane groups'), short: t('Bestimmen', 'Determination'), anchor: 'determine' },
  { no: 9, title: t('Die Signatur nach Conway', 'The signature after Conway'), short: t('Signatur nach Conway', 'Conway signature'), anchor: 'conway' },
];

/** Prefix of the entries in the browser: <prefix>-v1 (progress), -draft (switch), -run (running quiz). Set once, do not
 * change without reason (shared guide §7, §8). */
export const STORAGE = 'plane-groups-quiz';
