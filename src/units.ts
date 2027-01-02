// The 18 units: one to six sections of the notes with the experiments and questions for them. Only data and assignment
// (without DOM); the view is in unit.ts, the check in tests/units.test.ts.

import { t } from '@symcrys/app-kit/js/language.js';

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
export function unitOfExperiment(x: import('@symcrys/app-kit/js/walkthrough.js').Experiment) {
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
export function questionsPerUnit(candidates: readonly import('@symcrys/app-kit/js/quiz-core.js').Candidate[]): Map<number, import('@symcrys/app-kit/js/quiz-core.js').Candidate[]> {
  const from_: Map<number, import('@symcrys/app-kit/js/quiz-core.js').Candidate[]> = new Map(UNITS.map((_, i) => [i + 1, []]));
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

/**
 * A round through a level of a unit has this many questions, fewer where the level has fewer; at least
 * GENERATED_PER_ROUND of them are generated where there are any, and generated ones fill up where those written by hand
 * are too few or already correct. Generators make dozens of one kind, far more than a unit needs; the others come in
 * further rounds and in the whole quiz.
 */
export const QUESTIONS_PER_ROUND = 5, GENERATED_PER_ROUND = 2;

/** The questions of a unit by level, with the number of a round and how many are answered correctly; that many
 *  different ones complete the level. Levels without a question are left out. */
export function levelsOfUnit(all: readonly import('@symcrys/app-kit/js/quiz-core.js').Candidate[], correct: (key: string) => boolean) {
  return ([1, 2, 3] as const).map((level) => {
    const list = all.filter((k) => k.level === level), total = Math.min(QUESTIONS_PER_ROUND, list.length);
    return { level, list, total, done: Math.min(total, list.filter((k) => correct(k.key)).length) };
  }).filter((l) => l.list.length);
}

/**
 * The questions of one round through a level, in the order of `rank` (the priority of the quiz: 0 never answered,
 * 1 last wrong, 2 last correct), at random among equals. Beside the generated ones that are due, those written by hand
 * that are not correct yet go first, then further generated ones not correct yet: a new round brings new questions as
 * long as there are any.
 */
export function roundOf(list: readonly import('@symcrys/app-kit/js/quiz-core.js').Candidate[], rank: (key: string) => number, mixed: (l: import('@symcrys/app-kit/js/quiz-core.js').Candidate[]) => import('@symcrys/app-kit/js/quiz-core.js').Candidate[]) {
  const sorted = mixed([...list]).sort((a, b) => rank(a.key) - rank(b.key));
  const generated = sorted.filter((k) => k.gen), due = generated.slice(0, GENERATED_PER_ROUND);
  const others = [...sorted.filter((k) => !k.gen), ...generated.slice(GENERATED_PER_ROUND)];
  const correct = (k: import('@symcrys/app-kit/js/quiz-core.js').Candidate) => rank(k.key) === 2;
  const round = new Set([...due, ...others.filter((k) => !correct(k)), ...others.filter(correct)].slice(0, QUESTIONS_PER_ROUND));
  return sorted.filter((k) => round.has(k));
}

/** The level a unit starts with: the first that is not complete, else the first. */
export function startLevel(levels: ReturnType<typeof levelsOfUnit>) {
  return (levels.find((l) => l.done < l.total) ?? levels[0])?.level ?? 1;
}

/**
 * What counts as the progress of a unit (start page of “Learn”): the questions of levels 1 and 2, in a unit that has
 * only level 3 (in depth) those.
 */
export function progressOfUnit(all: readonly import('@symcrys/app-kit/js/quiz-core.js').Candidate[], correct: (key: string) => boolean) {
  const levels = levelsOfUnit(all, correct), core = levels.filter((l) => l.level < 3);
  const sum = (key: 'total' | 'done') => (core.length ? core : levels).reduce((n, l) => n + l[key], 0);
  return { total: sum('total'), done: sum('done'), inDepth: all.length > 0 && !core.length };
}
