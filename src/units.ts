// Die 18 Einheiten: ein bis sechs Abschnitte des Skripts mit den Experimenten und Fragen dazu. Nur Daten und
// Zuordnung (ohne DOM); die Ansicht steht in unit.ts, die Prüfung in tests/units.test.ts.

import { t } from 'crystallography-shared/js/language.ts';

export type Unit = { chapter: number, title: string, sections: string[] };

export const UNITS: readonly Unit[] = [
  { chapter: 1, title: t('Muster, Gitter, Elementarzelle', 'Pattern, lattice, unit cell'), sections: ['pattern', 'lattice', 'unitCell'] },
  { chapter: 1, title: t('Koordinaten, Basis, Gitter und Basis', 'Coordinates, basis, lattice and basis'), sections: ['coordinates', 'basis', 'basis-lattice'] },
  { chapter: 2, title: t('Drehpunkte und Zähligkeit', 'Rotation points and order'), sections: ['rotationPoints', 'multiplicity'] },
  { chapter: 2, title: t('Kristallsysteme und Zellen', 'Crystal systems and cells'), sections: ['crystalSystems', 'centred', 'conventional'] },
  { chapter: 3, title: t('Punktgruppen in der Ebene', 'Point groups in the plane'), sections: ['pointGroups-plane'] },
  { chapter: 3, title: t('Gitter und Motiv', 'Lattice and motif'), sections: ['lattice-und-motif', 'orientation', 'cellChange'] },
  { chapter: 4, title: t('Gleitspiegelung und Operationen', 'Glide reflection and operations'), sections: ['glide', 'operations', 'ita-list'] },
  { chapter: 4, title: t('Operationen verknüpfen', 'Composing operations'), sections: ['composition', 'more-elements'] },
  { chapter: 5, title: t('Die 17 Ebenengruppen', 'The 17 plane groups'), sections: ['seventeen'] },
  { chapter: 5, title: t('Symbol, Diagramme, Punktgruppe', 'Symbol, diagrams, point group'), sections: ['symbol', 'diagramme', 'pointGroup-system'] },
  { chapter: 6, title: t('Allgemeine und spezielle Lagen', 'General and special positions'), sections: ['general-special', 'wyckoff'] },
  { chapter: 6, title: t('Asymmetrische Einheit und ITA-Seite', 'Asymmetric unit and ITA page'), sections: ['asymmetric-unit', 'ita-page'] },
  { chapter: 6, title: t('Eine Struktur beschreiben', 'Describing a structure'), sections: ['structure-describe'] },
  { chapter: 7, title: t('Tapeten und Mauerwerk', 'Wallpapers and brickwork'), sections: ['wallpaperGroups', 'masonry'] },
  { chapter: 7, title: t('Fliesen, Escher, Farbe', 'Tiles, Escher, colour'), sections: ['tiles', 'escher', 'color'] },
  { chapter: 8, title: t('Vorgehen beim Bestimmen', 'How to determine a group'), sections: ['procedure', 'guidingQuestions', 'flowchart'] },
  { chapter: 8, title: t('Bestimmen üben', 'Practising determination'), sections: ['examples', 'error', 'result'] },
  { chapter: 9, title: t('Signatur nach Conway', 'Conway signature'), sections: ['features', 'price', 'seventeen-signatures'] },
];

/** Nummer (ab 1) der Einheit mit dem Abschnitt, sonst 0. */
export const unitOfSection = (anchor: string | undefined) => (anchor ? UNITS.findIndex((e) => e.sections.includes(anchor)) + 1 : 0);

/** Erste Einheit eines Kapitels (für Anker, die keine Einheit nennen). */
const firstOfChapter = (chapter: number) => UNITS.findIndex((e) => e.chapter === chapter) + 1;

/**
 * Einheit eines Experiments: nach dem ersten Abschnitt, auf den seine Schritte verweisen, sonst nach dem Kapitel.
 */
export function unitOfExperiment(x: import('crystallography-shared/js/walkthrough.ts').Experiment) {
  const steps = 'steps' in x ? x.steps : x.make(x.params()[0]);
  for (const s of steps) {
    const n = unitOfSection(s.notes);
    if (n) return n;
  }
  return firstOfChapter(x.chapter ?? 1);
}

/**
 * Fragen je Einheit (Schlüssel wie im Quiz): handgeschriebene nach ihrem Abschnitt, erzeugte nach dem Abschnitt
 * des Generators.
 */
export function questionsPerUnit(candidates: readonly import('crystallography-shared/js/quiz-core.ts').Candidate[]): Map<number, import('crystallography-shared/js/quiz-core.ts').Candidate[]> {
  const from_: Map<number, import('crystallography-shared/js/quiz-core.ts').Candidate[]> = new Map(UNITS.map((_, i) => [i + 1, []]));
  const generator: Map<string, string | undefined> = new Map();
  for (const k of candidates) {
    let anchor = k.question?.notes;
    if (k.gen) {
      if (!generator.has(k.gen.id)) generator.set(k.gen.id, k.gen.make((k.param as string), k.level).notes);
      anchor = generator.get(k.gen.id);
    }
    from_.get(unitOfSection(anchor) || firstOfChapter(k.chapter))?.push(k);
  }
  return from_;
}
