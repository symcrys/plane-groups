// Export der Quizfragen als Moodle-XML; die Arbeit macht pakete/gemeinsam/tools/moodle.ts.
//
//   node tools/moodle-export.ts [Ausgabedatei] [--entwurf]

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BANK } from '../src/quiz-bank.ts';
import { KAPITEL } from '../src/quiz-kapitel.ts';
import { GENERATOREN } from '../src/quiz-gen.ts';
import { bildInhalt, farbenAus } from '../src/quiz-bild.ts';
import { helleFarben, mitSchrift, moodleXML as moodleXMLCommon } from 'kristallographie-gemeinsam/tools/moodle.ts';

const FONTS = fileURLToPath(new URL('../pakete/gemeinsam/fonts/', import.meta.url));
const col = farbenAus(helleFarben(fileURLToPath(new URL('../pakete/gemeinsam/css/base.css', import.meta.url))));

/**
 * Eigenständige SVG-Datei zu einer Bildangabe (ohne Browser, Farben des hellen Modus); opt.klein für Antwortbilder.
 */
function bildSVG(angabe: string, opt: import('kristallographie-gemeinsam/js/quiz-core.ts').BildOptionen = {}) {
  return mitSchrift(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520">${bildInhalt(angabe, col, opt) ?? ''}</svg>`, FONTS);
}

export function moodleXML({ entwurf = false }: { entwurf?: boolean } = {}) {
  return moodleXMLCommon({ bank: BANK, generatoren: GENERATOREN, kapitel: KAPITEL, kurs: 'Symmetrie in der Ebene', bildSVG, entwurf });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const entwurf = args.includes('--entwurf');
  const ziel = args.find((a) => !a.startsWith('--')) || 'quiz-moodle.xml';
  const { xml, anzahl } = moodleXML({ entwurf });
  writeFileSync(ziel, xml);
  console.log(`${anzahl} Fragen nach ${ziel} geschrieben${entwurf ? ' (mit Entwürfen)' : ''}.`);
}
