// Quelle der Quizfragen dieser App für die gemeinsame Fragenliste der App-Familie
// (crystallography-common, fragenliste/extract.mjs): Fragen, Generatoren, Kapitel und die Bilder,
// gezeichnet mit demselben Code wie im Quiz und im Moodle-Export.
import { fileURLToPath } from 'node:url';

// Die fachliche Freigabe der Fragen geschieht auf Deutsch; vor jedem Import von Texten, denn diese stehen mit dem
// Laden fest
(globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = 'de';
const { BANK } = await import('../src/quiz-bank.ts');
const { GENERATOREN } = await import('../src/quiz-gen.ts');
const { KAPITEL } = await import('../src/quiz-kapitel.ts');
const { bildInhalt, farbenAus, appAdresse } = await import('../src/quiz-bild.ts');
const { helleFarben } = await import('kristallographie-gemeinsam/tools/moodle.ts');

export function quizQuelle() {
  const col = farbenAus(helleFarben(fileURLToPath(new URL('../pakete/gemeinsam/css/base.css', import.meta.url))));
  const bild = (angabe: string, opt: import('kristallographie-gemeinsam/js/quiz-core.ts').BildOptionen = {}) => {
    if (!angabe) return null;
    const inhalt = bildInhalt(angabe, col, opt);
    return inhalt ? `<svg viewBox="0 0 520 520">${inhalt}</svg>` : null;
  };
  return {
    app: 'plane-groups', titel: 'Symmetrie in der Ebene', kurz: 'Ebene',
    kapitel: KAPITEL, bank: BANK, generatoren: GENERATOREN,
    bild, adresse: (angabe: string) => (angabe ? appAdresse(angabe) : null),
  };
}
