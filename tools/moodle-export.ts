// Export der Quizfragen als Moodle-XML; die Arbeit macht pakete/gemeinsam/tools/moodle.ts.
//
//   node tools/moodle-export.ts [Ausgabedatei] [--lang de] [--entwurf]

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const CALL = !!process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
const li = args.indexOf('--lang');
// Sprache der Fragen (Vorgabe Englisch); vor jedem Import von Texten, denn diese stehen mit dem Laden fest
if (CALL && li >= 0 && args[li + 1] === 'de') (globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = 'de';

const { t } = await import('kristallographie-gemeinsam/js/language.ts');
const { BANK } = await import('../src/quiz-bank.ts');
const { CHAPTERS } = await import('../src/quiz-kapitel.ts');
const { GENERATORS } = await import('../src/quiz-gen.ts');
const { imageContent, colorsOff } = await import('../src/quiz-bild.ts');
const { lightPalette, withFont, moodleXML: moodleXMLCommon } = await import('kristallographie-gemeinsam/tools/moodle.ts');

const FONTS = fileURLToPath(new URL('../pakete/gemeinsam/fonts/', import.meta.url));
const col = colorsOff(lightPalette(fileURLToPath(new URL('../pakete/gemeinsam/css/base.css', import.meta.url))));

/**
 * Eigenständige SVG-Datei zu einer Bildangabe (ohne Browser, Farben des hellen Modus); opt.klein für Antwortbilder.
 */
function imageSVG(spec: string, opt: import('kristallographie-gemeinsam/js/quiz-core.ts').ImageOptions = {}) {
  return withFont(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520">${imageContent(spec, col, opt) ?? ''}</svg>`, FONTS);
}

export function moodleXML({ entwurf: design = false }: { entwurf?: boolean } = {}) {
  return moodleXMLCommon({ bank: BANK, generatorList: GENERATORS, kapitel: CHAPTERS, course: t('Symmetrie in der Ebene', 'Symmetry in the Plane'), imageSVG, entwurf: design });
}

if (CALL) {
  const design = args.includes('--entwurf');
  const target_ = args.find((a, i) => !a.startsWith('--') && !(li >= 0 && i === li + 1)) || 'quiz-moodle.xml';
  const { xml, anzahl: count } = moodleXML({ entwurf: design });
  writeFileSync(target_, xml);
  console.log(`${count} Fragen nach ${target_} geschrieben${design ? ' (mit Entwürfen)' : ''}.`);
}
