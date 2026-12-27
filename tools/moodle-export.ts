// Export der Quizfragen als Moodle-XML; die Arbeit macht packages/shared/tools/moodle.ts.
//
//   node tools/moodle-export.ts [Ausgabedatei] [--lang de] [--entwurf]

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const CALL = !!process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
const li = args.indexOf('--lang');
// Sprache der Fragen (Vorgabe Englisch); vor jedem Import von Texten, denn diese stehen mit dem Laden fest
if (CALL && li >= 0 && args[li + 1] === 'de') (globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = 'de';

const { t } = await import('crystallography-shared/js/language.ts');
const { BANK } = await import('../src/quiz-bank.ts');
const { CHAPTERS } = await import('../src/quiz-chapters.ts');
const { GENERATORS } = await import('../src/quiz-gen.ts');
const { imageContent, colorsOff } = await import('../src/quiz-image.ts');
const { lightPalette, withFont, moodleXML: moodleXMLCommon } = await import('crystallography-shared/tools/moodle.ts');

const FONTS = fileURLToPath(new URL('../packages/shared/fonts/', import.meta.url));
const col = colorsOff(lightPalette(fileURLToPath(new URL('../packages/shared/css/base.css', import.meta.url))));

/**
 * Eigenständige SVG-Datei zu einer Bildangabe (ohne Browser, Farben des hellen Modus); opt.klein für Antwortbilder.
 */
function imageSVG(spec: string, opt: import('crystallography-shared/js/quiz-core.ts').ImageOptions = {}) {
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
