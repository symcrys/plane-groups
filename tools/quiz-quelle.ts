// Quelle der Quizfragen dieser App für die gemeinsame Fragenliste der App-Familie
// (crystallography-common, fragenliste/extract.mjs): Fragen, Generatoren, Kapitel und die Bilder,
// gezeichnet mit demselben Code wie im Quiz und im Moodle-Export.
import { fileURLToPath } from 'node:url';
import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { BANK } from '../src/quiz-bank.ts';
import { GENERATOREN } from '../src/quiz-gen.ts';
import { KAPITEL } from '../src/quiz-kapitel.ts';
import { bildInhalt, farbenAus, appAdresse } from '../src/quiz-bild.ts';
import { helleFarben } from 'kristallographie-gemeinsam/tools/moodle.ts';

export function quizQuelle() {
  const col = farbenAus(helleFarben(fileURLToPath(new URL('../pakete/gemeinsam/css/base.css', import.meta.url))));
  const bild = (angabe: string, opt: import('kristallographie-gemeinsam/js/quiz-core.ts').BildOptionen = {}) => {
    if (!angabe) return null;
    const inhalt = bildInhalt(angabe, col, opt);
    return inhalt ? `<svg viewBox="0 0 520 520">${inhalt}</svg>` : null;
  };
  return {
    app: 'plane-groups', titel: t('Symmetrie in der Ebene', 'Symmetry in the Plane'), kurz: t('Ebene', 'Plane'),
    kapitel: KAPITEL, bank: BANK, generatoren: GENERATOREN,
    bild, adresse: (angabe: string) => (angabe ? appAdresse(angabe) : null),
  };
}
