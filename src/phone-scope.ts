// What a phone does not offer (GUIDE.md, “Phone”): the units, the experiments, building a structure and designing a
// pattern. A link to a unit or experiment leads to the reading text of the unit in the notes; the texts of the app and
// the help leave out what is missing. Without DOM; tested in tests/phone.test.ts.

import { t } from 'crystallography-shared/js/language.ts';
import { EXPERIMENT_PARAM } from 'crystallography-shared/js/help-page.ts';
import { UNITS, unitOfExperiment } from './units.ts';
import { EXPERIMENTS } from './help-data.ts';
import { DRAW_HELP } from './help-texts.ts';

import type { HelpData, HelpArea, HelpEntry } from 'crystallography-shared/js/help-page.ts';
import type { Section } from 'crystallography-shared/js/help.ts';
import type { Walkthrough } from 'crystallography-shared/js/walkthrough.ts';

/** The first steps without those that lead to “Learn” or place motifs, and without the ones of the design. */
export const phoneSteps = (list: readonly Walkthrough[]): Walkthrough[] => list.filter((a) => a.mode !== 'design')
  .map((a) => ({ ...a, steps: a.steps.filter((s) => s.action?.act !== 'learn' && s.action?.act !== 'add') }));

/** The controls that a phone does not have. */
const NOT_ON_PHONE = ['s-tool-shift', 's-tool-add', 's-tool-draw', 's-tool-erase', 'undo', 's-remove', 'motifs-remove', 'strokes-remove'];

/** The ⓘ explanations of the app: no tools, no building, no designing. */
export function phoneSections(list: readonly Section[]): Section[] {
  const view = t('Am Handy wird die Zeichnung nur angezeigt; gebaut und entworfen wird auf Tablet oder Computer. Die Schalter und ihre Optionen öffnet der Knopf mit den zwei Reglern („Ansicht“).', 'On a phone the drawing is only shown; structures are built and patterns designed on a tablet or computer. The button with the two sliders (“View”) opens the switches and their options.');
  return list.map((sec) => {
    const intro = typeof sec.intro === 'string' ? [sec.intro] : sec.intro ?? [];
    const drawing = sec.heading.startsWith('.p-a') && (sec.mode === 'structure' || sec.mode === 'design');
    let text = intro;
    if (drawing) {
      // structure: the first sentence still holds; the design is described as what it is
      const first = sec.mode === 'design' ? t('Ein Entwurf: In der gewählten Gruppe erscheint jedes Motiv und jeder Strich mit allen Operationen.', 'A design: in the chosen group each motif and stroke appears with all operations.') : intro[0] as string;
      text = [first, view, ...intro.slice(1).filter((x) => x !== DRAW_HELP)];
    } else if (sec.heading.startsWith('#info') && sec.mode === 'structure') {
      text = [t('Die aus Gitter und Basis bestimmte Ebenengruppe.', 'The plane group determined from lattice and basis.')];
    }
    const gone = drawing ? [...NOT_ON_PHONE, 'tool-snap'] : NOT_ON_PHONE;
    return { ...sec, intro: text, ids: sec.ids.filter((id) => !gone.includes(id)) };
  });
}

/**
 * The help of a phone: without “Learn”, units and experiments, building and designing. The pictures are those of the
 * larger screens, with numbered markers: an entry of such a list is never dropped, it says that it is missing.
 */
export function phoneHelp(help: HelpData): HelpData {
  const name = t('Erkunden, Skript und Quiz', 'Explore, notes and quiz');
  const text = t('<p>Die Kopfzeile führt zu „Erkunden“ (die Zeichnungen mit den drei Modi), zum Skript und zum Quiz.</p>', '<p>The header leads to “Explore” (the drawings with the three modes), to the notes and to the quiz.</p>');
  const missing = ' ' + t('Am Handy nicht vorhanden.', 'Not available on a phone.');
  const entry = (e: HelpEntry): HelpEntry => {
    if (e.showIt === '#areas') return { ...e, name, text: t('Die Zeichnungen, das Skript zum Lesen und das Quiz.', 'The drawings, the notes to read and the quiz.') };
    if (e.showIt === '#content .chips') return { ...e, text: e.text + ' ' + t('Am Handy im Menü „Ansicht“, zusammen mit den Optionen und dem Gitter.', 'On a phone in the menu “View”, together with the options and the lattice.') };
    if (e.showIt === '#fullscreen-on' || e.showIt === '#info #s-next') return { ...e, text: e.text + missing };
    return e;
  };
  const area = (a: HelpArea): HelpArea => ({ ...a, entryList: a.entryList.map(entry) });
  // concepts in place of those that describe building and designing
  const concept: Record<string, { title?: string, text: string }> = {
    areas: { title: name, text },
    panels: { text: t('<p>Tafel A zeigt eine Elementarzelle: in „Ebenengruppen“ das Symmetriegerüst, dessen Objekt man ziehen kann, in „Gitter und Basis“ die Struktur mit gegebener und konventioneller Zelle. Tafel B zeigt einen Ausschnitt des unendlichen Musters, das daraus entsteht.</p>', '<p>Panel A shows one unit cell: in “Plane groups” the symmetry diagram, whose object you can drag, in “Lattice and basis” the structure with the given and the conventional cell. Panel B shows a part of the infinite pattern that results from it.</p>') },
    snap: { text: t('<p>Mit „Einrasten“ (im Menü „Ansicht“) springt das Objekt in „Ebenengruppen“ beim Ziehen auf Drehpunkte und Spiegellinien. Ohne Objekt ruht der Schalter.</p>', '<p>With “Snap” (in the menu “View”) the object in “Plane groups” jumps to rotation points and mirror lines while you drag it. Without an object the switch pauses.</p>') },
    transitions: { text: t('<p>Aus „Gitter und Basis“ öffnet „im Modus „Ebenengruppen“ ansehen“ in den Kenndaten die Gruppe mit Symmetriegerüst, Lagen und Operationen. Ein Wechsel des Modus lässt den Stand jedes Modus stehen.</p>', '<p>From “Lattice and basis”, “view in the mode “Plane groups”” in the key data opens the group with symmetry diagram, positions and operations. Switching the mode keeps the state of each mode.</p>') },
  };
  return {
    ...help,
    modes: help.modes.map((m) => (m.id === 'structure' ? { ...m, purpose: t('Ansehen: fertige Strukturen aus Gitter und Motiven laden; die App bestimmt ihre Ebenengruppe.', 'Look: load ready-made structures of a lattice and motifs; the app determines their plane group.') }
      : m.id === 'design' ? { ...m, purpose: t('Am Handy nur zum Ansehen: Entwürfe aus dem Skript und dem Quiz. Entworfen wird auf Tablet oder Computer.', 'On a phone to look at only: designs from the notes and the quiz. Patterns are designed on a tablet or computer.') } : m)),
    guides: help.guides?.filter((g) => g.id !== 'determine' && g.id !== 'draw'),
    experiments: [],
    without: [...(help.without ?? []), 'firstSteps'],
    firstStepsList: phoneSteps(help.firstStepsList),
    // in place of the shared text on the first steps, which also explains the experiments
    concepts: [...(help.concepts ?? []).filter((c) => c.id !== 'orbit').map((c) => ({ ...c, ...concept[c.id] })), {
      id: 'firstSteps-phone', title: t('Erste Schritte', 'First steps'),
      text: t('<p>Zu jedem Modus gibt es ein paar erste Schritte: im Menü „☰“ unter „Erste Schritte“, bis du die Karte schliesst. Nach „Zurücksetzen“ sind sie wieder da.</p>', '<p>Each mode has a few first steps: in the “☰” menu under “First steps”, until you close the card. After “Reset” they are there again.</p>'),
    }],
    areas: help.areas?.filter((a) => a.id !== 'tools' && a.id !== 'construction').map(area),
    overview: help.overview && { ...help.overview, entryList: help.overview.entryList.map((e) => {
      if (e.showIt === 'header.header') return { ...e, text: t('Erkunden, Skript und Quiz, die Modi, Hell oder Dunkel, die Sprache und die Hilfe („?“).', 'Explore, notes and quiz, the modes, light or dark, the language and help (“?”).') };
      if (e.showIt === '.bars') return { ...e, text: t('Der Modus, die Wahl der Gruppe bzw. Vorgabe und „Ansicht“ mit den Schaltern und Optionen.', 'The mode, the choice of group or preset and “View” with the switches and options.') };
      if (e.showIt === '#content .cards') return { ...e, text: t('Unter den Zeichnungen.', 'Below the drawings.') };
      return e;
    }) },
    // the questions on building and designing, and the sentence that sends to an experiment
    questions: help.questions?.filter((q) => !['group-switches', 'stacked', 'group-locked'].includes(q.id)).map((q) => ({ ...q, answer: q.answer.replace(/ (Das Experiment|The experiment) [^<]*/, '') })),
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
