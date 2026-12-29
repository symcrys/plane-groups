// What a phone does not offer (GUIDE.md, “Phone”): the units and the experiments. A link to one of them leads to the
// reading text of the unit in the notes. Without DOM; tested in tests/phone.test.ts.

import { t } from 'crystallography-shared/js/language.ts';
import { EXPERIMENT_PARAM } from 'crystallography-shared/js/help-page.ts';
import { UNITS, unitOfExperiment } from './units.ts';
import { EXPERIMENTS } from './help-data.ts';

import type { HelpData, HelpArea } from 'crystallography-shared/js/help-page.ts';
import type { Walkthrough } from 'crystallography-shared/js/walkthrough.ts';

/** The first steps without the step that leads to “Learn”. */
export const phoneSteps = (list: readonly Walkthrough[]): Walkthrough[] => list.map((a) => ({ ...a, steps: a.steps.filter((s) => s.action?.act !== 'learn') }));

/** The help of a phone: without “Learn”, units and experiments. */
export function phoneHelp(help: HelpData): HelpData {
  const name = t('Erkunden, Skript und Quiz', 'Explore, notes and quiz');
  const text = t('<p>Die Kopfzeile führt zu „Erkunden“ (die Zeichnungen mit den drei Modi), zum Skript und zum Quiz.</p>', '<p>The header leads to “Explore” (the drawings with the three modes), to the notes and to the quiz.</p>');
  const area = (a: HelpArea): HelpArea => ({ ...a, entryList: a.entryList.map((e) => (e.showIt === '#areas' ? { ...e, name, text: t('Die Zeichnungen, das Skript zum Lesen und das Quiz.', 'The drawings, the notes to read and the quiz.') } : e)) });
  return {
    ...help,
    experiments: [],
    without: [...(help.without ?? []), 'firstSteps'],
    firstStepsList: phoneSteps(help.firstStepsList),
    // in place of the shared text on the first steps, which also explains the experiments
    concepts: [...(help.concepts ?? []).map((c) => (c.id === 'areas' ? { ...c, title: name, text } : c)), {
      id: 'firstSteps-phone', title: t('Erste Schritte', 'First steps'),
      text: t('<p>Zu jedem Modus gibt es ein paar erste Schritte: im Menü „☰“ unter „Erste Schritte“, bis du die Karte schliesst. Nach „Zurücksetzen“ sind sie wieder da.</p>', '<p>Each mode has a few first steps: in the “☰” menu under “First steps”, until you close the card. After “Reset” they are there again.</p>'),
    }],
    areas: help.areas?.map(area),
    overview: help.overview && area({ ...help.overview, entryList: help.overview.entryList.map((e) => (e.showIt === 'header.header' ? { ...e, text: t('Erkunden, Skript und Quiz, die Modi, Hell oder Dunkel, die Sprache und die Hilfe („?“).', 'Explore, notes and quiz, the modes, light or dark, the language and help (“?”).') } : e)) }),
    // the sentence that sends to an experiment
    questions: help.questions?.map((q) => ({ ...q, answer: q.answer.replace(/ (Das Experiment|The experiment) [^<]*/, '') })),
  };
}

/**
 * Page of the notes that stands in for the unit or experiment of a link (`hash`, `search` of the app), or null if the
 * link names neither.
 */
export function phoneRedirect(hash: string, search: string): string | null {
  const id = new URLSearchParams(search).get(EXPERIMENT_PARAM);
  const experiment = id === null ? undefined : EXPERIMENTS.find((x) => x.id === id);
  const link = new URLSearchParams(hash.replace(/^#/, ''));
  const n = experiment ? unitOfExperiment(experiment) : link.has('m') ? Number(link.get('u')) : 0;
  const unit = UNITS[n - 1];
  return unit ? `${t('notes.de.html', 'notes.html')}#${unit.sections[0]}` : null;
}
