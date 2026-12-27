// Quiz der Symmetrie in der Ebene: Fragen, Kapitel und Bilder. Ablauf, Rückmeldung und Fortschritt kommen aus
// pakete/gemeinsam/js/quiz-seite.ts (gemeinsam mit den anderen Apps der Familie).

import { initLanguage, t } from 'kristallographie-gemeinsam/js/language.ts';
import { initQuiz } from 'kristallographie-gemeinsam/js/quiz-seite.ts';
import { versionEintragen, offline } from 'kristallographie-gemeinsam/js/seite.ts';
import { VERSION } from './version.ts';
import { BANK } from './quiz-bank.ts';
import { GENERATOREN } from './quiz-gen.ts';
import { KAPITEL, SPEICHER } from './quiz-kapitel.ts';
import { bildInhalt, farbenAus } from './quiz-bild.ts';

const NAMEN = ['paper', 'ink', 'muted', 'line', 'accent', 'accent2', 'upper', 'crystal', 'dir1', 'dir2', 'dir3', 'fc0', 'fc1', 'fc2', 'fc3', 'fc4', 'fc5'];
const farben = () => {
  const st = getComputedStyle(document.documentElement);
  return farbenAus(Object.fromEntries(NAMEN.map((n) => [n, st.getPropertyValue(`--${n}`).trim()])));
};

/**
 * Bild zu einer Bildangabe (Link-Adresse der App, „B#…“ für das Muster) als SVG; opt.klein für Antwortbilder.
 */
function bild(angabe: string, alt: string | undefined, opt: import('kristallographie-gemeinsam/js/quiz-core.ts').BildOptionen = {}) {
  return `<svg viewBox="0 0 520 520" role="img" aria-label="${alt || t('Abbildung', 'Figure')}">${bildInhalt(angabe, farben(), opt) ?? ''}</svg>`;
}

initLanguage();
versionEintragen(VERSION);
initQuiz({ bank: BANK, generatoren: GENERATOREN, kapitel: KAPITEL, speicher: SPEICHER, bild });
offline();
