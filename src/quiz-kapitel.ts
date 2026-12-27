// Kapitel des Skripts für das Quiz (Auswahl, Stand, Links ins Skript) und Name des Speichers im Browser.
// Die Logik des Quiz steht in pakete/gemeinsam/js/quiz-core.ts, die Seite in pakete/gemeinsam/js/quiz-seite.ts.

import { t } from 'kristallographie-gemeinsam/js/language.ts';

/** Kapitel des Skripts mit Anker (skript.html#…); kurz: Name auf den Auswahlknöpfen des Quiz. */
export const KAPITEL = [
  { nr: 1, titel: t('Gitter, Elementarzelle und Basis', 'Lattice, unit cell and basis'), kurz: t('Gitter und Basis', 'Lattice and basis'), anker: 'gitter-basis' },
  { nr: 2, titel: t('Symmetrie des Gitters', 'Symmetry of the lattice'), kurz: t('Gittersymmetrie', 'Lattice symmetry'), anker: 'gittersymmetrie' },
  { nr: 3, titel: t('Gitter und Motiv', 'Lattice and motif'), kurz: t('Gitter und Motiv', 'Lattice and motif'), anker: 'gitter-motiv' },
  { nr: 4, titel: t('Gleitspiegelung und Verknüpfung', 'Glide reflection and composition'), kurz: t('Gleitspiegelung', 'Glide reflection'), anker: 'gleitspiegelung' },
  { nr: 5, titel: t('Die 17 Ebenengruppen', 'The 17 plane groups'), kurz: t('17 Ebenengruppen', '17 plane groups'), anker: 'ebenengruppen' },
  { nr: 6, titel: t('Punktlagen', 'Positions'), kurz: t('Punktlagen', 'Positions'), anker: 'punktlagen' },
  { nr: 7, titel: t('Tapeten, Ornamente und Kunst', 'Wallpapers, ornaments and art'), kurz: t('Tapeten und Kunst', 'Wallpapers and art'), anker: 'kunst' },
  { nr: 8, titel: t('Ebenengruppen bestimmen', 'Determining plane groups'), kurz: t('Bestimmen', 'Determination'), anker: 'bestimmen' },
  { nr: 9, titel: t('Die Signatur nach Conway', 'The signature after Conway'), kurz: t('Signatur nach Conway', 'Conway signature'), anker: 'conway' },
];

/** Präfix der Einträge im Browser: <Präfix>-v1 (Fortschritt), -entwurf (Schalter), -lauf (laufendes Quiz).
 *  Einmal festlegen, nicht ohne Grund ändern (Leitfaden Abschn. 7, 8). */
export const SPEICHER = 'ebenen-quiz';
