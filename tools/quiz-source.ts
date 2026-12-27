// Source of the quiz questions of this app for the common question list of the app family (crystallography-common,
// fragenliste/extract.mjs): questions, generators, chapters and the images, drawn with the same code as in the quiz and
// in the Moodle export.
import { fileURLToPath } from 'node:url';

// The questions are approved for content in German; before every import of texts, since these are fixed on loading
(globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = 'de';
const { BANK } = await import('../src/quiz-bank.ts');
const { GENERATORS } = await import('../src/quiz-gen.ts');
const { CHAPTERS } = await import('../src/quiz-chapters.ts');
const { imageContent, colorsOff, appUrl } = await import('../src/quiz-image.ts');
const { lightPalette } = await import('crystallography-shared/tools/moodle.ts');

export function quizSource() {
  const col = colorsOff(lightPalette(fileURLToPath(new URL('../packages/shared/css/base.css', import.meta.url))));
  const image = (spec: string, opt: import('crystallography-shared/js/quiz-core.ts').ImageOptions = {}) => {
    if (!spec) return null;
    const content = imageContent(spec, col, opt);
    return content ? `<svg viewBox="0 0 520 520">${content}</svg>` : null;
  };
  return {
    app: 'plane-groups', title: 'Symmetrie in der Ebene', short: 'Ebene',
    chapter: CHAPTERS, bank: BANK, generatorList: GENERATORS,
    image: image, urlState: (spec: string) => (spec ? appUrl(spec) : null),
  };
}
