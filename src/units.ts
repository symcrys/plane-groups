// The 18 units: one to six sections of the notes with the experiments and questions for them. Only data and assignment
// (without DOM); the view is in unit.ts, the check in tests/units.test.ts.

import { t } from 'crystallography-shared/js/language.ts';

export type Unit = { chapter: number, title: string, sections: string[] };

export const UNITS: readonly Unit[] = [
  { chapter: 1, title: t('Muster, Gitter, Elementarzelle', 'Pattern, lattice, unit cell'), sections: ['pattern', 'lattice', 'unitCell'] },
  { chapter: 1, title: t('Koordinaten, Basis, Gitter und Basis', 'Coordinates, basis, lattice and basis'), sections: ['coordinates', 'basis', 'basis-lattice'] },
  { chapter: 2, title: t('Drehpunkte und Zähligkeit', 'Rotation points and order'), sections: ['rotationPoints', 'multiplicity'] },
  { chapter: 2, title: t('Kristallsysteme und Zellen', 'Crystal systems and cells'), sections: ['crystalSystems', 'centred', 'conventional'] },
  { chapter: 3, title: t('Punktgruppen in der Ebene', 'Point groups in the plane'), sections: ['pointGroups-plane'] },
  { chapter: 3, title: t('Gitter und Motiv', 'Lattice and motif'), sections: ['lattice-and-motif', 'orientation', 'cellChange'] },
  { chapter: 4, title: t('Gleitspiegelung und Operationen', 'Glide reflection and operations'), sections: ['glide', 'operations', 'ita-list'] },
  { chapter: 4, title: t('Operationen verknüpfen', 'Composing operations'), sections: ['composition', 'more-elements'] },
  { chapter: 5, title: t('Die 17 Ebenengruppen', 'The 17 plane groups'), sections: ['seventeen'] },
  { chapter: 5, title: t('Symbol, Diagramme, Punktgruppe', 'Symbol, diagrams, point group'), sections: ['symbol', 'diagrams', 'pointGroup-system'] },
  { chapter: 6, title: t('Allgemeine und spezielle Lagen', 'General and special positions'), sections: ['general-special', 'wyckoff'] },
  { chapter: 6, title: t('Asymmetrische Einheit und ITA-Seite', 'Asymmetric unit and ITA page'), sections: ['asymmetric-unit', 'ita-page'] },
  { chapter: 6, title: t('Eine Struktur beschreiben', 'Describing a structure'), sections: ['structure-describe'] },
  { chapter: 7, title: t('Tapeten und Mauerwerk', 'Wallpapers and brickwork'), sections: ['wallpaperGroups', 'masonry'] },
  { chapter: 7, title: t('Fliesen, Escher, Farbe', 'Tiles, Escher, colour'), sections: ['tiles', 'escher', 'color'] },
  { chapter: 8, title: t('Vorgehen beim Bestimmen', 'How to determine a group'), sections: ['procedure', 'guidingQuestions', 'flowchart'] },
  { chapter: 8, title: t('Bestimmen üben', 'Practising determination'), sections: ['examples', 'error', 'result'] },
  { chapter: 9, title: t('Signatur nach Conway', 'Conway signature'), sections: ['features', 'price', 'seventeen-signatures'] },
];

/** Number (from 1) of the unit with the section, otherwise 0. */
export const unitOfSection = (anchor: string | undefined) => (anchor ? UNITS.findIndex((e) => e.sections.includes(anchor)) + 1 : 0);

/** First unit of a chapter (for anchors that name no unit). */
const firstOfChapter = (chapter: number) => UNITS.findIndex((e) => e.chapter === chapter) + 1;

/**
 * Unit of an experiment: by the first section that its steps refer to, otherwise by the chapter.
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
 * Questions per unit (keys as in the quiz): handwritten ones by their section, generated ones by the section of the
 * generator.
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

/** The questions of a unit by level, with the number last answered correctly; only levels that have questions. */
export function levelsOfUnit(all: readonly import('crystallography-shared/js/quiz-core.ts').Candidate[], correct: (key: string) => boolean) {
  return ([1, 2, 3] as const).map((level) => {
    const list = all.filter((k) => k.level === level);
    return { level, list, done: list.filter((k) => correct(k.key)).length };
  }).filter((l) => l.list.length);
}

/** The level a unit starts with: the first that is not complete, else the first. */
export function startLevel(levels: ReturnType<typeof levelsOfUnit>) {
  return (levels.find((l) => l.done < l.list.length) ?? levels[0])?.level ?? 1;
}

/**
 * What counts as the progress of a unit (start page of “Learn”): the questions of levels 1 and 2, in a unit that has
 * only level 3 (in depth) those.
 */
export function progressOfUnit(all: readonly import('crystallography-shared/js/quiz-core.ts').Candidate[], correct: (key: string) => boolean) {
  const core = all.filter((k) => k.level < 3);
  const list = core.length ? core : all;
  return { total: list.length, done: list.filter((k) => correct(k.key)).length, inDepth: all.length > 0 && !core.length };
}
