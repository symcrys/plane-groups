// Export der Quizfragen als Moodle-XML; die Arbeit macht pakete/gemeinsam/tools/moodle.ts.
//
//   node tools/moodle-export.ts [Ausgabedatei] [--lang de] [--entwurf]

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const AUFRUF = !!process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
const li = args.indexOf('--lang');
// Sprache der Fragen (Vorgabe Englisch); vor jedem Import von Texten, denn diese stehen mit dem Laden fest
if (AUFRUF && li >= 0 && args[li + 1] === 'de') (globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = 'de';

const { t } = await import('kristallographie-gemeinsam/js/language.ts');
const { BANK } = await import('../src/quiz-bank.ts');
const { KAPITEL } = await import('../src/quiz-kapitel.ts');
const { GENERATOREN } = await import('../src/quiz-gen.ts');
const { bildInhalt, farbenAus } = await import('../src/quiz-bild.ts');
const { helleFarben, mitSchrift, moodleXML: moodleXMLCommon } = await import('kristallographie-gemeinsam/tools/moodle.ts');

const FONTS = fileURLToPath(new URL('../pakete/gemeinsam/fonts/', import.meta.url));
const col = farbenAus(helleFarben(fileURLToPath(new URL('../pakete/gemeinsam/css/base.css', import.meta.url))));

/**
 * Eigenständige SVG-Datei zu einer Bildangabe (ohne Browser, Farben des hellen Modus); opt.klein für Antwortbilder.
 */
function bildSVG(angabe: string, opt: import('kristallographie-gemeinsam/js/quiz-core.ts').BildOptionen = {}) {
  return mitSchrift(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520">${bildInhalt(angabe, col, opt) ?? ''}</svg>`, FONTS);
}

export function moodleXML({ entwurf = false }: { entwurf?: boolean } = {}) {
  return moodleXMLCommon({ bank: BANK, generatoren: GENERATOREN, kapitel: KAPITEL, kurs: t('Symmetrie in der Ebene', 'Symmetry in the Plane'), bildSVG, entwurf });
}

if (AUFRUF) {
  const entwurf = args.includes('--entwurf');
  const ziel = args.find((a, i) => !a.startsWith('--') && !(li >= 0 && i === li + 1)) || 'quiz-moodle.xml';
  const { xml, anzahl } = moodleXML({ entwurf });
  writeFileSync(ziel, xml);
  console.log(`${anzahl} Fragen nach ${ziel} geschrieben${entwurf ? ' (mit Entwürfen)' : ''}.`);
}
