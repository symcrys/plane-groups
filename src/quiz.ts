// Quiz of the symmetry in the plane: questions, chapters and images. Procedure, feedback and progress come from
// @symcrys/app-kit js/quiz-page (shared with the other apps of the family).

import { initLanguage, t } from '@symcrys/app-kit/js/language.js';
import { initPortalLink } from '@symcrys/app-kit/js/portal.js';
import { initPhone } from '@symcrys/app-kit/js/phone.js';
import { initTheme } from '@symcrys/app-kit/js/theme.js';
import { initQuiz } from '@symcrys/app-kit/js/quiz-page.js';
import { insertVersion, offline } from '@symcrys/app-kit/js/page.js';
import { VERSION } from './version.ts';
import { BANK } from './quiz-bank.ts';
import { GENERATORS } from './quiz-gen.ts';
import { CHAPTERS, STORAGE } from './quiz-chapters.ts';
import { imageContent, colorsOff } from './quiz-image.ts';

const NAMES = ['paper', 'ink', 'muted', 'line', 'field', 'accent', 'accent2', 'upper', 'crystal', 'dir1', 'dir2', 'dir3', 'fc0', 'fc1', 'fc2', 'fc3', 'fc4', 'fc5'];
const colors = () => {
  const st = getComputedStyle(document.documentElement);
  return colorsOff(Object.fromEntries(NAMES.map((n) => [n, st.getPropertyValue(`--${n}`).trim()])));
};

/**
 * Image for an image spec (link address of the app, “B#…” for the pattern) as SVG; opt.small for answer images.
 */
function image(spec: string, alt: string | undefined, opt: import('@symcrys/app-kit/js/quiz-core.js').ImageOptions = {}) {
  return `<svg viewBox="0 0 520 520" role="img" aria-label="${alt || t('Abbildung', 'Figure')}">${imageContent(spec, colors(), opt) ?? ''}</svg>`;
}

initLanguage();
initPortalLink();
initTheme();
const phone = initPhone();
insertVersion(VERSION);
initQuiz({ bank: BANK, generatorList: GENERATORS, chapter: CHAPTERS, storage: STORAGE, image: image });
// without the card of progress the button has to say what it does
if (phone) document.getElementById('reset')!.textContent = t('Gespeicherten Stand löschen', 'Delete saved progress');
offline();
