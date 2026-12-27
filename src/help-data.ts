// Daten der Hilfeseite (Leitfaden Abschn. 5.3): Zweck, Modi, Bedienkonzepte, Bereiche zum Nachschlagen, Anleitungen
// (Erste Schritte und weitere), Experimente, typische Fragen. Texte in src/help-guide.ts und src/help-texts.ts,
// erzeugte Experimente in src/experiments.ts, gemeinsame Texte und Mechanik in packages/shared/js/help-shared.ts und
// help-page.ts. Bilder: npm run help-images (schreibt public/help/, deutsch public/help/de/), geprüft in tests/common.test.ts.

import { t } from 'crystallography-shared/js/language.ts';
import { FIRST_STEPS, WALKTHROUGHS } from './help-texts.ts';
import { PURPOSE, MODE_PURPOSE, CONCEPTS, AREAS, GUIDES, QUESTIONS, ADDENDA } from './help-guide.ts';
import { GENERATED } from './experiments.ts';
import { CHAPTERS } from './quiz-chapters.ts';

import type { HelpData } from 'crystallography-shared/js/help-page.ts';
import type { Experiment } from 'crystallography-shared/js/walkthrough.ts';

/** Lage der erzeugten Aufgaben zur Zähligkeit: direkt nach „Allgemeine und spezielle Lage“ (Reihenfolge des Skripts). */
const byPosition = WALKTHROUGHS.findIndex((x) => x.id === 'pos') + 1;

/** Alle Experimente in der Reihenfolge der Liste (App und Hilfeseite). */
export const EXPERIMENTS: Experiment[] = [...WALKTHROUGHS.slice(0, byPosition), ...GENERATED, ...WALKTHROUGHS.slice(byPosition)];

/** Modi: Kennung wie `z.modus`, Name wie auf dem Tab, Link-Adresse, die ihn wählt. */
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
      { showIt: 'header.header', name: t('Kopfzeile', 'Header'), text: t('Skript, Quiz, „Üben“, „Teilen“ und die Hilfe („?“).', 'Notes, quiz, “Practise”, “Share” and help (“?”).') },
      { showIt: '.bars', name: t('Leisten oben', 'Bars at the top'), text: t('Modus, Anzeigen, Menüs und die Wahl der Gruppe bzw. Vorgabe.', 'Mode, what is shown, menus and the choice of group or preset.') },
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
