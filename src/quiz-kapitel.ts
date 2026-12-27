// Kapitel des Skripts für das Quiz (Auswahl, Stand, Links ins Skript) und Name des Speichers im Browser.
// Die Logik des Quiz steht in pakete/gemeinsam/js/quiz-core.ts, die Seite in pakete/gemeinsam/js/quiz-seite.ts.

import { t } from 'kristallographie-gemeinsam/js/language.ts';

/** Kapitel des Skripts mit Anker (skript.html#…); kurz: Name auf den Auswahlknöpfen des Quiz. */
export const CHAPTERS = [
  { nr: 1, titel: t('Gitter, Elementarzelle und Basis', 'Lattice, unit cell and basis'), short: t('Gitter und Basis', 'Lattice and basis'), anchor: 'gitter-basis' },
  { nr: 2, titel: t('Symmetrie des Gitters', 'Symmetry of the lattice'), short: t('Gittersymmetrie', 'Lattice symmetry'), anchor: 'gittersymmetrie' },
  { nr: 3, titel: t('Gitter und Motiv', 'Lattice and motif'), short: t('Gitter und Motiv', 'Lattice and motif'), anchor: 'gitter-motiv' },
  { nr: 4, titel: t('Gleitspiegelung und Verknüpfung', 'Glide reflection and composition'), short: t('Gleitspiegelung', 'Glide reflection'), anchor: 'gleitspiegelung' },
  { nr: 5, titel: t('Die 17 Ebenengruppen', 'The 17 plane groups'), short: t('17 Ebenengruppen', '17 plane groups'), anchor: 'ebenengruppen' },
  { nr: 6, titel: t('Punktlagen', 'Positions'), short: t('Punktlagen', 'Positions'), anchor: 'punktlagen' },
  { nr: 7, titel: t('Tapeten, Ornamente und Kunst', 'Wallpapers, ornaments and art'), short: t('Tapeten und Kunst', 'Wallpapers and art'), anchor: 'kunst' },
  { nr: 8, titel: t('Ebenengruppen bestimmen', 'Determining plane groups'), short: t('Bestimmen', 'Determination'), anchor: 'bestimmen' },
  { nr: 9, titel: t('Die Signatur nach Conway', 'The signature after Conway'), short: t('Signatur nach Conway', 'Conway signature'), anchor: 'conway' },
];

/** Präfix der Einträge im Browser: <Präfix>-v1 (Fortschritt), -entwurf (Schalter), -lauf (laufendes Quiz).
 *  Einmal festlegen, nicht ohne Grund ändern (Leitfaden Abschn. 7, 8). */
export const STORAGE = 'ebenen-quiz';
