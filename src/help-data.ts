// Data of the help page (shared guide §5.3): purpose, modes, operating concepts, areas for reference, guides (first
// steps and others), experiments, typical questions. Texts in src/help-guide.ts and src/help-texts.ts, generated
// experiments in src/experiments.ts, shared texts and mechanics in packages/shared/js/help-shared.ts and help-page.ts.
// Images: npm run help-images (writes public/help/, German public/help/de/), checked in tests/common.test.ts.

import { t } from 'crystallography-shared/js/language.ts';
import { FIRST_STEPS, WALKTHROUGHS } from './help-texts.ts';
import { PURPOSE, MODE_PURPOSE, CONCEPTS, AREAS, GUIDES, QUESTIONS, ADDENDA } from './help-guide.ts';
import { GENERATED } from './experiments.ts';
import { CHAPTERS } from './quiz-chapters.ts';

import type { HelpData } from 'crystallography-shared/js/help-page.ts';
import type { Experiment } from 'crystallography-shared/js/walkthrough.ts';

/** Position of the generated tasks on the order of rotation: directly after “general and special position” (order of
 * the notes). */
const byPosition = WALKTHROUGHS.findIndex((x) => x.id === 'pos') + 1;

/** All experiments in the order of the list (app and help page). */
export const EXPERIMENTS: Experiment[] = [...WALKTHROUGHS.slice(0, byPosition), ...GENERATED, ...WALKTHROUGHS.slice(byPosition)];

/** Modes: id as in `z.mode`, name as on the tab, link address that selects it. */
export const HELP: HelpData = {
  purpose: PURPOSE,
  modes: [
    { id: 'group', name: t('Ebenengruppen', 'Plane groups'), hash: '#m=group', purpose: MODE_PURPOSE.group },
    { id: 'structure', name: t('Gitter und Basis', 'Lattice and basis'), hash: '#m=structure', purpose: MODE_PURPOSE.structure },
    { id: 'design', name: t('Muster entwerfen', 'Design a pattern'), hash: '#m=design', purpose: MODE_PURPOSE.design },
  ],
  overview: {
    id: 'layout', title: t('Aufbau der App', 'Layout of the app'), viewport: 'body',
    entryList: [
      { showIt: 'header.header', name: t('Kopfzeile', 'Header'), text: t('Die Modi, Skript, Quiz, „Einheiten“, „Üben“, Hell oder Dunkel, die Sprache und die Hilfe („?“).', 'The modes, notes, quiz, “Units”, “Practise”, light or dark, the language and help (“?”).') },
      { showIt: '.bars', name: t('Leisten oben', 'Bars at the top'), text: t('Die Wahl der Gruppe bzw. Vorgabe, die Schalter mit ihren Optionen, „Zurücksetzen“, „Teilen“ und „Vollbild“.', 'The choice of group or preset, the switches with their options, “Reset”, “Share” and “Full screen”.') },
      { showIt: '#content .p-a', name: t('Linke Zeichnung', 'Left drawing'), text: t('Eine Elementarzelle; hier bedient man.', 'One unit cell; this is where you work.') },
      { showIt: '#content .p-b', name: t('Muster', 'Pattern'), text: t('Ausschnitt des Musters, das daraus entsteht.', 'Part of the pattern that results from it.') },
      { showIt: '#content .cards', name: t('Operationen und Lagen', 'Operations and positions'), text: t('Unter den Zeichnungen; in den anderen Modi stehen dort Werkzeuge, Basis und Gitter.', 'Below the drawings; in the other modes, tools, basis and lattice are there.') },
      { showIt: '#info', name: t('Kenndaten', 'Key data'), text: t('Was die Darstellung zeigt, wie eine Seite der International Tables.', 'What the view shows, like a page of the International Tables.') },
    ],
  },
  concepts: CONCEPTS,
  areas: AREAS,
  firstStepsList: FIRST_STEPS,
  guides: GUIDES,
  experiments: EXPERIMENTS,
  questions: QUESTIONS,
  addenda: ADDENDA,
  images: t('help/de/', 'help/'),
  repo: 'symcrys/plane-groups',
  chapter: CHAPTERS,
};
