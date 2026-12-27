// Quelle der Quizfragen dieser App für die gemeinsame Fragenliste der App-Familie
// (crystallography-common, fragenliste/extract.mjs): Fragen, Generatoren, Kapitel und die Bilder,
// gezeichnet mit demselben Code wie im Quiz und im Moodle-Export.
import { fileURLToPath } from 'node:url';

// Die fachliche Freigabe der Fragen geschieht auf Deutsch; vor jedem Import von Texten, denn diese stehen mit dem
// Laden fest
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
