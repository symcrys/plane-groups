// What a phone does not offer (GUIDE.md, “Phone”): the units, the experiments, building a structure and designing a
// pattern. A link to a unit or experiment leads to the reading text of the unit in the notes; the texts of the app and
// the help leave out what is missing. Without DOM; tested in tests/phone.test.ts.

import { t } from '@symcrys/app-kit/js/language.js';
import { EXPERIMENT_PARAM } from '@symcrys/app-kit/js/help-page.js';
import { UNITS, unitOfExperiment } from './units.ts';
import { EXPERIMENTS } from './help-data.ts';
import { DRAW_HELP } from './help-texts.ts';

import type { HelpData, HelpArea, HelpEntry } from '@symcrys/app-kit/js/help-page.js';
import type { Section } from '@symcrys/app-kit/js/help.js';
import type { Walkthrough } from '@symcrys/app-kit/js/walkthrough.js';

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
    const gone = drawing ? [...NOT_ON_PHONE, 'tool-snap', 'e-picker'] : NOT_ON_PHONE;
    return { ...sec, intro: text, ids: sec.ids.filter((id) => !gone.includes(id)) };
  });
}

/**
 * The help of a phone: without “Learn”, units and experiments, building and designing. The pictures are those of the
 * larger screens, with numbered markers: an entry of such a list is never dropped, it says that it is missing.
 */
export function phoneHelp(help: HelpData): HelpData {
  const name = t('Erkunden, Skript und Quiz', 'Explore, notes and quiz');
  const text = t('<p>Die Kopfzeile führt zu „Erkunden“ (die Zeichnungen), zum Skript und zum Quiz.</p>', '<p>The header leads to “Explore” (the drawings), to the notes and to the quiz.</p>');
  const missing = t('Am Handy nicht vorhanden.', 'Not available on a phone.');
  const inView = t('Am Handy im Menü „Ansicht“.', 'On a phone in the menu “View”.');
  const add = (e: HelpEntry, sentence: string): HelpEntry => ({ ...e, text: `${e.text} ${sentence}` });
  const entry = (e: HelpEntry, mode: string | undefined): HelpEntry => {
    switch (e.showIt) {
      // the shared entry names the header and the unit
      case '#reset-all': return { ...e, text: t('Alle Einstellungen auf den Startzustand der App; ein zweiter Klick bestätigt. Der Stand des Quiz bleibt. Am Handy steht der Knopf im Menü „☰“.', 'All settings back to the start state of the app; a second click confirms. The quiz progress is kept. On a phone the button is in the “☰” menu.') };
      case '#areas': return { ...e, name, text: t('Die Zeichnungen, das Skript zum Lesen und das Quiz.', 'The drawings, the notes to read and the quiz.') };
      // the texts of the larger screens name ▾ beside the switches, which a phone does not have
      case '#content .chips': return { ...e, text: mode === 'group'
        ? t('Die Schalter und ihre Optionen, dazu das Gitter und „Einrasten“: am Handy alle im Menü „Ansicht“.', 'The switches and their options, also the lattice and “Snap”: on a phone all in the menu “View”.')
        : t('Die Schalter und ihre Optionen: am Handy im Menü „Ansicht“.', 'The switches and their options: on a phone in the menu “View”.') };
      case '.header .tabs': return add(e, t('Am Handy in der Zeile der Auswahlknöpfe, ohne „Muster entwerfen“.', 'On a phone in the line of controls, without “Design a pattern”.'));
      case '#m-lattice > summary': return add(e, inView);
      case '#tool-snap': return add(e, mode === 'group' ? inView : missing);
      case '#fullscreen-on': case '#info #s-next': case '#m-design-group > summary': case '#m-share > summary':
      case '.p-a [data-large]': case '.p-b [data-large]': return add(e, missing);
      // the quiz of a phone shows no progress
      case '#levels': return add(e, t('Am Handy ohne die Zahl der richtig beantworteten.', 'On a phone without the number of correct answers.'));
      case '#tally-card': return { ...e, text: t('Am Handy nicht vorhanden. „Gespeicherten Stand löschen“ gibt es auch dort.', 'Not available on a phone. “Delete saved progress” is there too.') };
      default: return e;
    }
  };
  const area = (a: HelpArea): HelpArea => ({
    ...a,
    ...(a.id.startsWith('menu-') ? { text: `<p>${inView}</p>` } : a.id === 'share' ? { text: `<p>${missing}</p>` } : {}),
    entryList: a.entryList.map((e) => entry(e, a.mode)),
  });
  // concepts in place of those that describe building and designing
  const concept: Record<string, { title?: string, text: string }> = {
    areas: { title: name, text },
    panels: { text: t('<p>Tafel A zeigt eine Elementarzelle: in „Ebenengruppen“ das Symmetriegerüst, dessen Objekt man ziehen kann, in „Gitter und Basis“ die Struktur mit gegebener und konventioneller Zelle. Tafel B zeigt einen Ausschnitt des unendlichen Musters, das daraus entsteht.</p>', '<p>Panel A shows one unit cell: in “Plane groups” the symmetry diagram, whose object you can drag, in “Lattice and basis” the structure with the given and the conventional cell. Panel B shows a part of the infinite pattern that results from it.</p>') },
    snap: { text: t('<p>Mit „Einrasten“ (im Menü „Ansicht“) springt das Objekt in „Ebenengruppen“ beim Ziehen auf Drehpunkte und Spiegellinien. Ohne Objekt ruht der Schalter.</p>', '<p>With “Snap” (in the menu “View”) the object in “Plane groups” jumps to rotation points and mirror lines while you drag it. Without an object the switch pauses.</p>') },
    transitions: { text: t('<p>Aus „Gitter und Basis“ öffnet „im Modus „Ebenengruppen“ ansehen“ in den Kenndaten die Gruppe mit Symmetriegerüst, Lagen und Operationen. Ein Wechsel des Modus lässt den Stand jedes Modus stehen.</p>', '<p>From “Lattice and basis”, “view in the mode “Plane groups”” in the key data opens the group with symmetry diagram, positions and operations. Switching the mode keeps the state of each mode.</p>') },
  };
  return {
    ...help,
    purpose: t('<p>Die App zeigt, wie sich ein ebenes Muster aus Gitter und Motiv aufbaut und welche Symmetrie es hat. Am Handy kann man damit die 17 Ebenengruppen erkunden und fertige Strukturen ansehen, deren Gruppe die App bestimmt.</p>', '<p>The app shows how a plane pattern is built from a lattice and a motif and which symmetry it has. On a phone you can explore the 17 plane groups and look at ready-made structures, whose group the app determines.</p>'),
    modes: help.modes.map((m) => (m.id === 'structure' ? { ...m, purpose: t('Ansehen: fertige Strukturen aus Gitter und Motiven laden; die App bestimmt ihre Ebenengruppe.', 'Look: load ready-made structures of a lattice and motifs; the app determines their plane group.') }
      : m.id === 'design' ? { ...m, purpose: t('Am Handy nur zum Ansehen: Entwürfe aus dem Skript und dem Quiz. Entworfen wird auf Tablet oder Computer.', 'On a phone to look at only: designs from the notes and the quiz. Patterns are designed on a tablet or computer.') } : m)),
    guides: help.guides?.filter((g) => g.id !== 'determine' && g.id !== 'draw'),
    experiments: [],
    // the shared texts on storage and “Reset” name experiments and units
    replaced: {
      ...help.replaced,
      storage: t('<p>Die App merkt sich im Browser die letzte Ansicht, weitere Einstellungen der Seite und den Stand des Quiz. Nichts davon verlässt das Gerät; es gibt kein Konto. Ein anderer Browser oder ein anderes Gerät beginnt leer. Ändert sich in der Entwicklung das Format, geht der gespeicherte Stand verloren.</p>', '<p>The app remembers in the browser the last view, further settings of the page and the quiz progress. None of this leaves your device; there is no account. Another browser or another device starts empty. If the format changes during development, the saved progress is lost.</p>'),
      reset: t('<p>Ein Zurücksetzen in einem Abschnitt („Objekt zurücksetzen“, „Gitter zurücksetzen“) stellt nur dessen Einstellungen zurück. „Zurücksetzen“ im Menü „☰“ löscht nach einem zweiten Klick alles, was die App gespeichert hat, ausser dem Stand des Quiz, der Sprache und Hell oder Dunkel, und lädt sie im Startzustand neu; die ersten Schritte erscheinen wieder.</p>', '<p>A reset in a section (“Reset object”, “Reset lattice”) restores only the settings of that section. “Reset” in the “☰” menu deletes, after a second click, everything the app has saved, except the quiz progress, the language and light or dark, and loads it anew in its start state; the first steps appear again.</p>'),
    },
    // “devices” too: the shared text on narrow windows puts the mode into the header
    without: [...(help.without ?? []), 'firstSteps', 'devices'],
    firstStepsList: phoneSteps(help.firstStepsList),
    // in place of the shared text on the first steps, which also explains the experiments
    concepts: [...(help.concepts ?? []).filter((c) => c.id !== 'orbit').map((c) => ({ ...c, ...concept[c.id] })), {
      id: 'devices-phone', title: t('Touch und Handy', 'Touch and phone'),
      text: t('<p>Mit Touch steht die Erklärung zu einem Bedienelement im ⓘ seines Bereichs. „Zurücksetzen“, Sprache, Hell oder Dunkel und die Hilfe liegen im Menü „☰“. Es ist eine Zeichnung zu sehen; ein Umschalter wechselt zur anderen.</p>', '<p>With touch, the explanation of a control is in the ⓘ of its area. “Reset”, language, light or dark and help are in the “☰” menu. One drawing is shown; a switch changes to the other.</p>') + (help.addenda?.devices ?? ''),
    }, {
      id: 'firstSteps-phone', title: t('Erste Schritte', 'First steps'),
      text: t('<p>„Ebenengruppen“ und „Gitter und Basis“ haben ein paar erste Schritte: im Menü „☰“ unter „Erste Schritte“, bis du die Karte schliesst. Nach „Zurücksetzen“ sind sie wieder da.</p>', '<p>“Plane groups” and “Lattice and basis” have a few first steps: in the “☰” menu under “First steps”, until you close the card. After “Reset” they are there again.</p>'),
    }],
    areas: help.areas?.filter((a) => a.id !== 'tools' && a.id !== 'construction').map(area),
    // of the learning area a phone has the notes and the quiz
    parts: help.parts?.map((p) => ({
      ...p,
      title: t('Skript und Quiz', 'Notes and quiz'),
      purpose: t('Das Skript zum Lesen und das Quiz zum Üben.', 'The notes to read and the quiz to practise.'),
      areas: p.areas.filter((a) => a.id === 'notes' || a.id === 'quiz').map(area),
    })),
    overview: help.overview && { ...help.overview, entryList: help.overview.entryList.map((e) => {
      if (e.showIt === 'header.header') return { ...e, text: t('Erkunden, Skript und Quiz, Hell oder Dunkel, die Sprache, die Hilfe („?“) und ganz rechts der Link zu symcrys.org (nicht quer und nicht auf sehr schmalen Geräten).', 'Explore, notes and quiz, light or dark, the language, help (“?”) and, at the far right, the link to symcrys.org (not held sideways and not on very narrow phones).') };
      if (e.showIt === '.bars') return { ...e, text: t('Der Modus, die Wahl der Gruppe bzw. Vorgabe und „Ansicht“ mit den Schaltern und Optionen.', 'The mode, the choice of group or preset and “View” with the switches and options.') };
      if (e.showIt === '#content .cards') return { ...e, text: t('Unter den Zeichnungen.', 'Below the drawings.') };
      return e;
    }) },
    // the questions on building and designing, and the sentence that sends to an experiment
    questions: help.questions?.filter((q) => !['group-switches', 'stacked', 'group-locked', 'unit-switches'].includes(q.id)).map((q) => ({
      ...q,
      answer: q.id === 'level'
        ? t('<p>Im Quiz mit den drei Karten „Stufe“ vor dem Start: Eine höhere Stufe nimmt die darunter dazu.</p>', '<p>In the quiz with the three cards “Level” before the start: a higher level includes those below.</p>')
        : q.id === 'lattice-locked'
        ? t('<p>Das Kristallsystem der Gruppe legt den Wert fest (z. B. γ = 90° im rechteckigen System); der Grund steht unter dem Regler.</p>', '<p>The crystal system of the group fixes the value (e.g. γ = 90° in the rectangular system); the reason is given below the slider.</p>')
        : q.id === 'back'
        ? t('<p>„Ganze Zeichnung zeigen“ bzw. „Startgrösse“ unten rechts in einer Zeichnung setzt den Zoom zurück. „Objekt zurücksetzen“, „Gitter zurücksetzen“ und „Vorgabe wiederherstellen“ wirken auf ihren Abschnitt, „Zurücksetzen“ im Menü „☰“ auf die ganze App.</p>', '<p>“Show the whole drawing” or “Initial size” at the bottom right of a drawing resets the zoom. “Reset object”, “Reset lattice” and “Restore preset” act on their section, “Reset” in the “☰” menu on the whole app.</p>')
        : q.answer.replace(/ (Das Experiment|The experiment) [^<]*/, ''),
    })),
  };
}

/**
 * Page of the notes that stands in for the unit or experiment of a link (`hash`, `search` of the app) or for “Learn” as a
 * whole, or null if the link names none of them.
 */
export function phoneRedirect(hash: string, search: string): string | null {
  const id = new URLSearchParams(search).get(EXPERIMENT_PARAM);
  const experiment = id === null ? undefined : EXPERIMENTS.find((x) => x.id === id);
  const link = new URLSearchParams(hash.replace(/^#/, ''));
  const notes = t('notes.de.html', 'notes.html');
  // “#learn=1”, the way into “Learn” from outside: the whole notes
  if (!link.has('m') && link.get('learn') === '1') return notes;
  const n = experiment ? unitOfExperiment(experiment) : link.has('m') ? Number(link.get('u')) : 0;
  const unit = UNITS[n - 1];
  return unit ? `${notes}#${unit.sections[0]}` : null;
}
