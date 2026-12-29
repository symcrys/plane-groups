// Quiz: selection, drawing, checking and progress, without access to the page (testable with Node). The page
// (quiz-page.ts) shows the questions. The app provides questions, generators and chapters.
//
// Question (written by hand, in the question bank of the app):
//   id, level (1–3), chapter (number in the notes), learningGoal (verbatim from the notes), status ('draft' |
//   'reviewed'),
//   type: 'simple' | 'multiple' | 'image-text' (question with an image) | 'text-image' (answers are images)
//   | 'image-image' (question with an image, answers are images),
//   question (HTML), image (image spec), imageAlt, imageOpt (passed on to the image function of the app),
//   answers (HTML, or for 'text-image' and 'image-image' { app: image spec, alt }),
//   correct (indices), answerNotes (per answer: why it is wrong; null for correct ones),
//   explanation, notes (anchor in the notes), app (link address of a view of the app), source.
//   Image spec: whatever the image function of the app understands, usually a link address of the app.
// Generator (generated questions): { id, chapter, status, levels: [s], params(s) → [p], make(p, s) → question without
//   id, level, chapter, status }; one candidate is created per parameter.
//
// The types for this (Question, Generator, Chapter etc.) are below; an app imports them with
//   import type { Question, Generator, Chapter } from 'crystallography-shared/js/quiz-core.ts';

import { t } from './language.ts';

export type Level = 1 | 2 | 3;
export type Status = 'draft' | 'reviewed';
export type QuestionType = 'simple' | 'multiple' | 'image-text' | 'text-image' | 'image-image';
/** Whatever the image function of the app understands, usually a link address of the app. */
export type ImageSpec = string;
/** Passed on to the image function of the app; small for answer images. */
export type ImageOptions = { small?: boolean, [name: string]: unknown };
/** Answer as an image (question types 'text-image' and 'image-image'). */
export type ImageAnswer = { app: ImageSpec, alt: string };
/**
 * Content of a question, without classification (this is what a generator returns). answers: HTML, or images for
 * 'text-image' and 'image-image'; correct: indices of the correct answers; answerNotes: per answer why it is wrong (null
 * for correct ones); checkRun: data for a recalculation in the tests of the app (the app defines the structure; kind,
 * if given, is named by the question list as the kind of recalculation).
 */
export type QuestionContent = {
  type: QuestionType;
  question: string;
  learningGoal?: string;
  image?: ImageSpec;
  imageAlt?: string;
  imageOpt?: ImageOptions;
  answers: (string | ImageAnswer)[];
  correct: number[];
  answerNotes?: (string | null)[] | null;
  explanation: string;
  notes?: string;
  app?: string;
  source: string;
  checkRun?: { kind?: string, [name: string]: unknown };
};
/** Question with classification. */
export type Question = QuestionContent & { id: string, level: Level, chapter: number, status: Status };
/** Posed question: answers shuffled, key as for the candidate; order[i] is the index of answer i as written. */
export type PosedQuestion = Question & { key: string, order: number[] };
/** Running quiz: questions asked, current number i, answers given (one per question, in the order of the questions). */
export type Round = { questions: PosedQuestion[], i: number, answers: { key: string, ok: boolean, question: PosedQuestion }[] };
/**
 * Generated questions: parameters per level, one question per parameter.
 */
export type Generator = {
  id: string;
  chapter: number;
  status: Status;
  levels: Level[];
  params: (s: Level) => string[];
  make: (p: string, s: Level) => QuestionContent;
};
/** Chapter of the notes. */
export type Chapter = { no: number, title: string, short: string, anchor: string };
/** Candidate for a quiz: a question written by hand or a parameter of a generator. */
export type Candidate = { key: string, level: Level, chapter: number, question?: Question, gen?: Generator, param?: string };
/** Answers to a question: attempts n, of which correct r, last one correct (1) or wrong (0), time t. */
export type AnswerState = { n: number, r: number, lastOne: 0 | 1, t: number };
/** Progress in the browser. */
export type Progress = { v: 1, questions: Record<string, AnswerState> };

/** The three levels (concept “Quiz”, section 2). */
export const LEVELS: Record<Level, { name: string, text: string }> = {
  1: { name: t('Grundlagen', 'Basics'), text: t('Hauptthemen des Grundstoffs: ein Begriff, ein Schritt, ein Bild.', 'Main topics of the core material: one term, one step, one picture.') },
  2: { name: t('Anwendung', 'Application'), text: t('Nur Grundstoff, aber mehrschrittig; auch Randthemen.', 'Core material only, but with several steps; side topics too.') },
  3: { name: t('Vertiefung', 'In depth'), text: t('Zusätzlich die Vertiefungen des Skripts.', 'Also the in-depth parts of the notes.') },
};

/** Shares of the levels in a quiz of the chosen level (highest level first). */
export const SHARES: Record<Level, Partial<Record<Level, number>>> = { 1: { 1: 1 }, 2: { 2: 0.7, 1: 0.3 }, 3: { 3: 0.5, 2: 0.3, 1: 0.2 } };
/** At most this share of a quiz comes from the same generator, as long as the chosen length can be reached that way
 * (draw()). */
export const GEN_SHARE = 0.3;
/** At most this share of a quiz are generated questions, all generators together (rule of 25.10.2026). If the questions
 * written by hand are not enough for that, only “never more generated than written by hand” applies (draw(), shared
 * guide §7). */
export const GEN_TOTAL = 0.5;

/**
 * Reproducible randomness (mulberry32), for tests with a fixed seed.
 */
export function rng(seed: number = Date.now()): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: readonly T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const visible = (status: Status, drafts: boolean) => status === 'reviewed' || drafts;

/**
 * All candidates for a quiz: questions written by hand and, per generator, one candidate per parameter. Candidate: {
 * key, level, chapter, question?: Question, gen?: Generator, param? }.
 */
export function candidates(bank: readonly Question[], gens: readonly Generator[], { drafts = false }: { drafts?: boolean } = {}): Candidate[] {
  const out: Candidate[] = [];
  for (const q of bank) if (visible(q.status, drafts)) out.push({ key: q.id, level: q.level, chapter: q.chapter, question: q });
  for (const g of gens) {
    if (!visible(g.status, drafts)) continue;
    for (const s of g.levels) for (const param of g.params(s)) out.push({ key: `${g.id}:${param}`, level: s, chapter: g.chapter, gen: g, param });
  }
  // The key carries the progress and contains no level: a parameter may only occur on one level. Only visible
  // candidates are checked; the tests of the apps therefore call candidates() with { drafts: true }.
  const seen: Map<string, Candidate> = new Map();
  for (const k of out) {
    const previous = seen.get(k.key);
    if (previous) {
      throw new Error(k.gen
        ? `Quiz: generator ${k.gen.id} has the parameter ${k.param} at level ${previous.level} and ${k.level}; parameters have to be unique across all levels`
        : `Quiz: key ${k.key} twice (question ID or generator key); every key only once`);
    }
    seen.set(k.key, k);
  }
  return out;
}

/**
 * How many candidates per chapter and level (for the start page).
 */
export function count_(cands: readonly Candidate[]): Record<number, Record<Level, number>> {
  const n: Record<number, Record<Level, number>> = {};
  for (const k of cands) {
    n[k.chapter] ??= { 1: 0, 2: 0, 3: 0 };
    n[k.chapter][k.level] += 1;
  }
  return n;
}

/**
 * Priority when drawing: never answered, last wrong, then the rest (random within each group).
 */
function byPriority(list: readonly Candidate[], progress: Progress | null, rand: () => number) {
  return shuffle(list, rand).sort((a, b) => priority(progress, a.key) - priority(progress, b.key));
}

/**
 * Priority of a key when drawing: 0 never answered, 1 last wrong, 2 last correct (also for the generated experiments
 * in walkthrough.ts, so that both choose alike).
 */
export function priority(progress: Progress | null | undefined, key: string) {
  const p = progress?.questions?.[key];
  return !p ? 0 : p.lastOne ? 2 : 1;
}

/**
 * Draws n candidates for a quiz of level `level` from the chosen chapters. Level s also contains questions of the
 * lower levels (SHARES); if there are not enough, the other levels fill up. `only`: only these keys (repeating the
 * questions answered wrongly).
 */
export function draw(cands: readonly Candidate[], { level: level, chapter: chapter = null, n = 10, progress = null, rand = Math.random, only: only = null }: { level: Level, chapter?: number[] | null, n?: number, progress?: Progress | null, rand?: () => number, only?: string[] | null }): Candidate[] {
  let pool = cands.filter((k) => k.level <= level && (!chapter || chapter.includes(k.chapter)));
  if (only) pool = pool.filter((k) => only.includes(k.key));
  // even if the quiz gets shorter for lack of questions written by hand: g ≤ (h + g) · GEN_TOTAL, so g ≤ h · GEN_TOTAL
  // / (1 − GEN_TOTAL)
  const hand = pool.filter((k) => !k.gen).length;
  const genTotal = Math.min(Math.floor(n * GEN_TOTAL), Math.floor((hand * GEN_TOTAL) / (1 - GEN_TOTAL)));
  // strict first, relative to the actual length (shared guide §7): rounded down, without a minimum
  const genMax = Math.floor(Math.min(n, hand + genTotal) * GEN_SHARE);
  const genCount: Record<string, number> = {};
  let genSum = 0;
  const selected: Candidate[] = [];
  const take = (k: Candidate) => {
    if (selected.length >= n || selected.includes(k)) return false;
    if (k.gen && !only) {
      if ((genCount[k.gen.id] || 0) >= genMax || genSum >= genTotal) return false;
      genCount[k.gen.id] = (genCount[k.gen.id] || 0) + 1;
      genSum += 1;
    }
    selected.push(k);
    return true;
  };
  const shares = SHARES[level];
  for (const s of (Object.keys(shares).map(Number) as Level[]).sort((a, b) => b - a)) {
    const expected_ = Math.round(n * (shares[s] as number));
    let taken = 0;
    for (const k of byPriority(pool.filter((x) => x.level === s), progress, rand)) {
      if (taken >= expected_) break;
      if (take(k)) taken += 1;
    }
  }
  // fill up if a level has too few questions
  for (const k of byPriority(pool, progress, rand)) { if (selected.length >= n) break; take(k); }
  // If the quiz turned out shorter than expected, remove the generated questions chosen last until both limits hold
  /** Index of the generated question chosen last (of one generator or of any). */
  const lastIndex = (id?: string) => { for (let i = selected.length - 1; i >= 0; i--) { const g = selected[i].gen; if (g && (!id || g.id === id)) return i; } return -1; };
  while (!only) {
    const length_ = selected.length;
    const id = Object.keys(genCount).find((x) => genCount[x] > Math.floor(length_ * GEN_SHARE));
    const i = id !== undefined ? lastIndex(id) : genSum > Math.floor(length_ * GEN_TOTAL) ? lastIndex() : -1;
    if (i < 0) break;
    const removed = (selected.splice(i, 1)[0].gen as Generator);
    genCount[removed.id] -= 1;
    genSum -= 1;
  }
  // If the questions written by hand are not enough for the chosen length with the strict limits, only this applies:
  // never more generated questions than questions written by hand (shared guide §7). The filling is spread evenly over
  // the generators: each time from the generator with the fewest questions, within it by priority.
  if (!only && selected.length < n) {
    // redistribute the generated questions (the strict round chose them by priority, not evenly)
    const handOnly = selected.filter((k) => !k.gen);
    selected.length = 0;
    selected.push(...handOnly);
    for (const id of Object.keys(genCount)) delete genCount[id];
    genSum = 0;
    const handInQuiz = handOnly.length;
    const rest = byPriority(pool.filter((k) => k.gen), progress, rand);
    while (selected.length < n && genSum < handInQuiz) {
      let choice: Candidate | null = null;
      for (const k of rest) {
        const id = (k.gen as Generator).id;
        if (!selected.includes(k) && (!choice || (genCount[id] || 0) < (genCount[(choice.gen as Generator).id] || 0))) choice = k;
      }
      if (!choice) break;
      const id = (choice.gen as Generator).id;
      selected.push(choice);
      genCount[id] = (genCount[id] || 0) + 1;
      genSum += 1;
    }
  }
  return shuffle(selected, rand);
}

/** Question of a candidate with the answers in the order as written. */
function written(cand: Candidate): Question {
  if (cand.question) return cand.question;
  // without a question the candidate comes from a generator (candidates())
  const gen = (cand.gen as Generator);
  return { ...gen.make((cand.param as string), cand.level), id: cand.key, level: cand.level, chapter: gen.chapter, status: gen.status };
}

/** The question with its answers in the given order (correct and answerNotes renumbered). */
function arranged(q0: Question, key: string, order: number[]): PosedQuestion {
  const h = q0.answerNotes;
  return {
    ...q0,
    key,
    order,
    answers: order.map((i) => q0.answers[i]),
    answerNotes: h ? order.map((i) => h[i]) : null,
    correct: q0.correct.map((i) => order.indexOf(i)).sort((a, b) => a - b),
  };
}

/**
 * Concrete question for a candidate, with shuffled answers.
 */
export function pose(cand: Candidate, rand: () => number = Math.random): PosedQuestion {
  const q0 = written(cand);
  return arranged(q0, cand.key, shuffle(q0.answers.map((_, i) => i), rand));
}

// ------------------------------------------------------------------ Running quiz (for a reload in the same tab)
// Stored are only keys and numbers: the texts come from the question bank again, nothing from storage is shown.

/**
 * The running quiz as text for storage: per question its key and the order of its answers, whether each given answer was
 * right, the current number i and the selected answers. lang: language of the run.
 */
export function storedRun(round: Round, selected: readonly number[], lang: string): string {
  return JSON.stringify({ v: 2, lang, questions: round.questions.map((q) => [q.key, q.order]), ok: round.answers.map((a) => a.ok), i: round.i, selected });
}

/**
 * Rebuild a running quiz from stored text. null for anything that does not fit: another format or language, a question
 * that is no longer among the candidates, another number of answers, or numbers out of range.
 */
export function runFrom(text: string | null, lang: string, cands: readonly Candidate[]): { round: Round, selected: number[], answered: boolean } | null {
  try {
    const s = JSON.parse((text as string)); // null (nothing stored) gives null
    if (s?.v !== 2 || s.lang !== lang || !Array.isArray(s.questions) || !Array.isArray(s.ok) || !Array.isArray(s.selected)) return null;
    const { i } = s;
    if (!Number.isInteger(i) || i < 0 || i >= s.questions.length) return null;
    // answered questions: all before the current one, and the current one once it is answered
    if ((s.ok.length !== i && s.ok.length !== i + 1) || !s.ok.every((x: unknown) => typeof x === 'boolean')) return null;
    /** Distinct indices below n. */
    const indices = (a: unknown, n: number): a is number[] => Array.isArray(a) && new Set(a).size === a.length && a.every((x) => Number.isInteger(x) && x >= 0 && x < n);
    const byKey = new Map(cands.map((c) => [c.key, c]));
    const questions: PosedQuestion[] = [];
    for (const [key, order] of s.questions) {
      const cand = byKey.get(key);
      if (!cand) return null;
      const q0 = written(cand);
      if (!indices(order, q0.answers.length) || order.length !== q0.answers.length) return null;
      questions.push(arranged(q0, cand.key, order));
    }
    if (!indices(s.selected, questions[i].answers.length)) return null;
    // the verdict on screen must be the one the question gives today
    if (s.ok.length === i + 1 && s.ok[i] !== check(questions[i], s.selected)) return null;
    const answers = s.ok.map((ok: boolean, j: number) => ({ key: questions[j].key, ok, question: questions[j] }));
    return { round: { questions, i, answers }, selected: s.selected, answered: s.ok.length === i + 1 };
  } catch { return null; }
}

/**
 * Correct only if exactly the correct answers are selected.
 */
export function check(q: { correct: readonly number[] }, selected: readonly number[]) {
  const a = [...new Set(selected)].sort((x, y) => x - y);
  return a.length === q.correct.length && a.every((x, i) => x === q.correct[i]);
}

// ------------------------------------------------------------------ Progress (locally in the browser)
export const emptyProgress = (): Progress => ({ v: 1, questions: {} });

/**
 * Read the stored progress; unusable data gives an empty progress.
 */
export function progressFrom(text: string | null): Progress {
  try {
    const p = JSON.parse((text as string)); // null (nothing stored) gives null
    if (p && p.v === 1 && p.questions && typeof p.questions === 'object' && !Array.isArray(p.questions)) return p;
  } catch { /* go on empty */ }
  return emptyProgress();
}

/**
 * Record an answer: number of attempts n, of which correct r, last answer correct (1) or wrong (0).
 */
export function record(progress: Progress, key: string, ok: boolean, t: number = Date.now()) {
  const p = progress.questions[key] || { n: 0, r: 0, lastOne: 0, t: 0 };
  progress.questions[key] = { n: p.n + 1, r: p.r + (ok ? 1 : 0), lastOne: ok ? 1 : 0, t };
  return progress;
}

/** Questions of one level alone and how many of them were last answered correctly. */
export function levelProgress(cands: readonly Candidate[], progress: Progress, level: Level) {
  const list = cands.filter((k) => k.level === level);
  return { total: list.length, correct: list.filter((k) => progress.questions[k.key]?.lastOne).length };
}

/** The first level with a question not yet answered correctly (in the given chapters, empty: all); if there is
 *  none, the first level that has a question there. */
export function openLevel(cands: readonly Candidate[], progress: Progress, chapter: readonly number[] = []): Level {
  const list = chapter.length ? cands.filter((k) => chapter.includes(k.chapter)) : cands;
  const levels = ([1, 2, 3] as const).map((level) => ({ level, ...levelProgress(list, progress, level) }));
  return (levels.find((p) => p.correct < p.total) ?? levels.find((p) => p.total))?.level ?? 1;
}

/**
 * Per chapter: number of candidates and of those last answered correctly.
 */
export function tally(cands: readonly Candidate[], progress: Progress): Record<number, { total: number, correct: number }> {
  const out: Record<number, { total: number, correct: number }> = {};
  for (const k of cands) {
    out[k.chapter] ??= { total: 0, correct: 0 };
    out[k.chapter].total += 1;
    if (progress.questions[k.key]?.lastOne) out[k.chapter].correct += 1;
  }
  return out;
}
