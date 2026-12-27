// Kapitel des Skripts für das Quiz (Auswahl, Stand, Links ins Skript) und Name des Speichers im Browser.
// Die Logik des Quiz steht in packages/shared/js/quiz-core.ts, die Seite in packages/shared/js/quiz-page.ts.

import { t } from 'crystallography-shared/js/language.ts';

/** Kapitel des Skripts mit Anker (notes.html#…); kurz: Name auf den Auswahlknöpfen des Quiz. */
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

/** Präfix der Einträge im Browser: <Präfix>-v1 (Fortschritt), -entwurf (Schalter), -lauf (laufendes Quiz).
 *  Einmal festlegen, nicht ohne Grund ändern (Leitfaden Abschn. 7, 8). */
export const STORAGE = 'plane-groups-quiz';
