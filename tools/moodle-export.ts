// Export of the quiz questions as Moodle XML; the work is done by packages/shared/tools/moodle.ts.
//
//   node tools/moodle-export.ts [output file] [--lang de] [--draft]

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const CALL = !!process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
const li = args.indexOf('--lang');
// language of the questions (default English); before every import of texts, since these are fixed on loading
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
 * Self-contained SVG file for an image specification (without browser, colours of the light mode); opt.small for
 * answer images.
 */
function imageSVG(spec: string, opt: import('crystallography-shared/js/quiz-core.ts').ImageOptions = {}) {
  return withFont(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520">${imageContent(spec, col, opt) ?? ''}</svg>`, FONTS);
}

export function moodleXML({ drafts = false }: { drafts?: boolean } = {}) {
  return moodleXMLCommon({ bank: BANK, generatorList: GENERATORS, chapter: CHAPTERS, course: t('Symmetrie in der Ebene', 'Symmetry in the Plane'), imageSVG, drafts });
}

if (CALL) {
  const drafts = args.includes('--draft');
  const target_ = args.find((a, i) => !a.startsWith('--') && !(li >= 0 && i === li + 1)) || 'quiz-moodle.xml';
  const { xml, count: count } = moodleXML({ drafts });
  writeFileSync(target_, xml);
  console.log(`${count} questions written to ${target_}${drafts ? ' (with drafts)' : ''}.`);
}
