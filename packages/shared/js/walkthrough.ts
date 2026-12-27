// Guided walkthroughs (experiments, first steps, later the guided determination, #87): per step question → guess →
// action → observation → explanation. The app stays usable as normal; the action sets the state via the link address
// (exception: a named action of the app). Before the action the walkthrough remembers the address; afterwards
// “Before/After” switches between the two (#69).
// The walkthroughs themselves are data of the app (shared guide §9); texts may contain simple HTML (<i>, <b>, <sub>),
// they come from the app and not from input. checkWalkthroughs() helps the tests of the app.
// The progress of the experiments is stored like the progress in the quiz (#91, same structure as in quiz-core.ts).
// From GROUP_FROM experiments per mode on, the list groups them by the chapters of the notes, as in the quiz (#107),
// provided that on average at least CUT_FROM experiments fall to one chapter.

import { t } from './language.ts';
import { emptyProgress, progressFrom, record, priority } from './quiz-core.ts';

import type { Progress, Chapter } from './quiz-core.ts';

/**
 * Action of a step: text of the button and either a link address (`#…`, the normal case, also for the help page) or
 * the name of an action of the app (for operating actions that are not in the address).
 */
export type Action = { text: string, hash?: string, act?: string };
/**
 * Step. Three kinds:
 * - - experiment: action, usually with guess (2–3 answers) and correct (index of the right one, marked after the
 *   observation, no points). With answers the action is locked until one is chosen.
 * - - question without an action: the choice answers it (e.g. yes/no in the determination); next leads per answer
 *   (index as key) to the id of a step. The answer can be changed.
 * - text: only question (e.g. a result), plus observation or explanation.
 * In a walkthrough with branches a step without next ends the walkthrough; otherwise it goes on in order.
 * notes: anchor in the notes (without #). For the help page (first steps, `help-page.ts`; no effect in the app): showIt
 * = CSS selector of the control that the image of the step marks; image = link address of the state in the image where
 * it does not follow from the addresses of the previous steps (e.g. after an action); previous = operating actions
 * before the image for a state that is not in the address (e.g. a selected tool, a stroke).
 */
export type ImageAction = { click: string } | { drag: string, points: [number, number][] };
export type Step = { id?: string, question: string, guess?: string[], correct?: number, action?: Action,
  observation?: string, explanation?: string, notes?: string, next?: Record<string, string>, showIt?: string,
  image?: string, previous?: ImageAction[] };
/**
 * Walkthrough (learning experiment) with fixed steps. mode: mode of the app in which it is offered. chapter: number of
 * the chapter in the notes as in the quiz (`no` in `Chapter`) by which the list is grouped (#107). variant: for a
 * walkthrough formed from a generated experiment, its parameter (set by walkthroughCard).
 */
export type Walkthrough = { id: string, mode?: string, chapter?: number, title: string, steps: Step[], variant?: string };
/**
 * Generated experiment (#92, like a generator in the quiz): params() gives the parameters, make(p) the steps for one
 * parameter. At the end it offers “New task”; its progress is stored under `<id>:<parameter>`. chapter as for
 * Walkthrough.
 */
export type Generated = { id: string, mode?: string, chapter?: number, title: string, params: () => string[], make: (p: string) => Step[] };
/** Entry of the card: fixed or generated walkthrough. */
export type Experiment = Walkthrough | Generated;
/**
 * State of a running walkthrough. way: indices of the steps visited (for “Back”), selected: answer per step index,
 * firstOne: answer that counted when it was resolved (it counts for the result, even if changed afterwards), shown:
 * steps whose observation is visible, previous/later_: addresses around the action, back: address when switching to
 * “Before” (“After” leads there), previouslyActive: “Before” is applied.
 */
export type Snapshot = { walkthrough: Walkthrough, way: number[], selected: Record<number, number>, firstOne: Record<number, number>, shown: Set<number>,
  previous: Record<number, string>, later_: Record<number, string>, back: string | null, previouslyActive: boolean };

/** From this many experiments of a mode on, the list is grouped by chapters (decision of Thomas, 9.11.2026, #107). */
export const GROUP_FROM = 6;
/**
 * Grouping only takes place if on average at least this many experiments fall to one group (decision of Thomas,
 * 15.11.2026): many chapters with one entry each group nothing. Groups count as in byChapter (per chapter with
 * entries, plus “More”).
 */
export const CUT_FROM = 2;

/**
 * Experiments of a mode in groups by chapter (list in the app and on the help page): from GROUP_FROM entries on and
 * with chapters, one group per chapter, in the order of the chapters and within it of the data; entries without a
 * known chapter come last in a group without a chapter (“More”). If on average fewer than CUT_FROM entries fell to a
 * group, or chapters or entries are missing, one group without a chapter with all entries in the order of the data.
 * The data of an app are therefore in the order of the chapters per mode (checkWalkthroughs checks it), so that the
 * numbers stay the same whether the list is flat or grouped.
 */
export function byChapter<T extends Experiment>(list: T[], chapter?: readonly Chapter[]): { chapter: Chapter | null, entryList: T[] }[] {
  if (!chapter?.length || list.length < GROUP_FROM) return [{ chapter: null, entryList: list }];
  const groups = chapter.map((k) => ({ chapter: k, entryList: list.filter((a) => a.chapter === k.no) })).filter((g) => g.entryList.length);
  const rest = list.filter((a) => !chapter.some((k) => k.no === a.chapter));
  const all = rest.length ? [...groups, { chapter: null, entryList: rest }] : groups;
  return list.length < CUT_FROM * all.length ? [{ chapter: null, entryList: list }] : all;
}
/**
 * Title of a group (HTML): number and short title as in the selection of the quiz, preceded by “Chapter” for screen
 * readers, so that “5 17 plane groups” is not read as a number. Without a chapter “More”.
 */
export const chapterTitle = (k: Chapter | null) => (k ? t(`<span class="sr">Kapitel </span>${k.no} ${k.short}`, `<span class="sr">Chapter </span>${k.no} ${k.short}`) : t('Weitere', 'Other'));

/** Index of a step by id. */
const indexOf_ = (a: Walkthrough, id: string) => a.steps.findIndex((s) => s.id === id);
/** Does the walkthrough branch? */
const branched = (a: Walkthrough) => a.steps.some((s) => s.next);
/** Is the walkthrough generated? */
export const generated = (a: Experiment): a is Generated => 'params' in a;
/** Walkthrough for a parameter of a generated experiment. */
export const variant = (a: Generated, p: string): Walkthrough => ({ id: a.id, mode: a.mode, title: a.title, variant: p, steps: a.make(p) });
/** Key in the progress: id, for generated walkthroughs id:parameter. */
export const key_ = (a: Walkthrough) => (a.variant === undefined ? a.id : `${a.id}:${a.variant}`);
/** Kind of a step. */
const kind = (s: Step): 'experiment' | 'question' | 'text' => (s.action ? 'experiment' : s.guess ? 'question' : 'text');

/**
 * Next step after i (index) or -1 at the end: with a branch according to the chosen answer; in a walkthrough with
 * branches a step without next ends it, otherwise the next one follows.
 */
export function nextItem(a: Walkthrough, i: number, answer: number | undefined) {
  const s = a.steps[i];
  if (s.next) return answer === undefined || !(String(answer) in s.next) ? -1 : indexOf_(a, s.next[String(answer)]);
  if (branched(a)) return -1;
  return i + 1 < a.steps.length ? i + 1 : -1;
}

/**
 * Checks walkthroughs for errors in the data, for the tests of the app. hashValid: check function of the app for a
 * link address (e.g. round trip through the check function of the state), acts: names of the actions of the app,
 * modes: modes of the app, anchor: anchors in the notes, chapter: numbers of the chapters (each not checked if not
 * given). With chapter (`CHAPTERS` of the app) it reports unknown chapters, in a mode with at least GROUP_FROM
 * experiments missing ones (#107), and data of a mode that are not in the order of the chapters: a flat list shows
 * them in the order of the data, and the numbers should stay the same when it is grouped later. Returns: list of
 * errors (empty if everything is right).
 */
export function checkWalkthroughs(walkthroughs: Experiment[], { hashValid = () => true, acts = [], modes: modes, anchor, chapter: chapter }: { hashValid?: (hash: string) => boolean, acts?: string[], modes?: string[], anchor?: string[], chapter?: readonly Chapter[] } = {}): string[] {
  const f: string[] = [];
  const ids = new Set();
  const numbers = chapter?.map((k) => k.no);
  const concrete: Walkthrough[] = [];
  for (const a of walkthroughs) {
    if (ids.has(a.id)) f.push(`${a.id}: duplicate id`);
    ids.add(a.id);
    if (a.id.includes(':')) f.push(`${a.id}: id contains a colon`);
    if (modes && a.mode !== undefined && !modes.includes(a.mode)) f.push(`${a.id}: unknown mode ${a.mode}`);
    if (numbers && a.chapter !== undefined && !numbers.includes(a.chapter)) f.push(`${a.id}: unknown chapter ${a.chapter}`);
    if (generated(a)) {
      if ('steps' in a || typeof a.make !== 'function') { f.push(`${a.id}: generated needs params and make, no steps`); continue; }
      const ps = a.params();
      if (!ps.length) f.push(`${a.id}: no parameters`);
      if (new Set(ps).size !== ps.length) f.push(`${a.id}: duplicate parameters`);
      for (const p of ps) concrete.push({ ...variant(a, p), id: `${a.id}:${p}` });
    } else if ('make' in a) f.push(`${a.id}: make without params`);
    else if (!a.steps) f.push(`${a.id}: no steps`);
    else concrete.push(a);
  }
  if (chapter) {
    // modes as in walkthroughCard: an experiment without a mode appears in every one
    const all = modes ?? [...new Set(walkthroughs.map((a) => a.mode).filter((m) => m !== undefined))];
    const without: Set<string> = new Set();
    for (const m of all.length ? all : [undefined]) {
      const inMode = walkthroughs.filter((a) => a.mode === undefined || a.mode === m);
      if (inMode.length >= GROUP_FROM) for (const a of inMode) if (a.chapter === undefined) without.add(a.id);
      // order: per known chapter its place in chapter, never smaller than for the entry before
      const spots = inMode.map((a) => ({ id: a.id, i: chapter.findIndex((k) => k.no === a.chapter) })).filter((x) => x.i >= 0);
      const wrong = spots.findIndex((x, j) => j > 0 && x.i < spots[j - 1].i);
      if (wrong > 0) f.push(`Mode ${m ?? '(without)'}: ${spots[wrong].id} comes after ${spots[wrong - 1].id}, not in chapter order`);
    }
    for (const id of without) f.push(`${id}: chapter is missing (required from ${GROUP_FROM} experiments per mode)`);
  }
  for (const a of concrete) {
    if (!a.steps.length) { f.push(`${a.id}: no steps`); continue; }
    const sids = a.steps.map((s) => s.id).filter(Boolean);
    if (new Set(sids).size !== sids.length) f.push(`${a.id}: duplicate step id`);
    a.steps.forEach((s, i) => {
      const w = `${a.id}, step ${i + 1}`;
      const n = s.guess?.length ?? 0;
      const experiment = kind(s) === 'experiment';
      if (s.guess && (n < 2 || ((experiment || s.correct !== undefined) && n > 3))) f.push(`${w}: ${experiment || s.correct !== undefined ? '2–3' : 'at least 2'} answers expected, ${n} found`);
      if (s.correct !== undefined && (!s.guess || !Number.isInteger(s.correct) || s.correct < 0 || s.correct >= n)) f.push(`${w}: correct lies outside the answers`);
      if (s.action) {
        const h = s.action;
        if ((h.hash === undefined) === (h.act === undefined)) f.push(`${w}: action needs exactly one of hash and act`);
        if (h.hash !== undefined && (!h.hash.startsWith('#') || !hashValid(h.hash))) f.push(`${w}: invalid address ${h.hash}`);
        if (h.act !== undefined && !acts.includes(h.act)) f.push(`${w}: unknown action ${h.act}`);
        if (s.guess && !s.observation) f.push(`${w}: observation is missing`);
      } else if (!s.guess && !s.observation && !s.explanation) f.push(`${w}: text without observation or explanation`);
      if (anchor && s.notes !== undefined && !anchor.includes(s.notes)) f.push(`${w}: unknown anchor ${s.notes}`);
      if (s.image !== undefined && (!s.image.startsWith('#') || !hashValid(s.image))) f.push(`${w}: invalid image address ${s.image}`);
      if (s.next) {
        if (s.action || !s.guess) f.push(`${w}: branching only for answers without an action`);
        for (const k of Object.keys(s.next)) if (String(Number(k)) !== k || Number(k) < 0 || Number(k) >= n) f.push(`${w}: branch for unknown answer ${k}`);
        for (let k = 0; k < n; k++) if (!(String(k) in s.next)) f.push(`${w}: answer ${k + 1} has no target`);
        for (const z of Object.values(s.next)) if (indexOf_(a, z) < 0) f.push(`${w}: target ${z} is missing`);
      }
    });
    // every path ends (no loops) and every step is reachable: depth-first search over all answers
    const reached: Set<number> = new Set();
    const ends = (i: number, path_: Set<number>): boolean => {
      if (i < 0) return true;
      if (path_.has(i)) return false;
      reached.add(i);
      const s = a.steps[i];
      const p = new Set(path_).add(i);
      return s.next ? Object.keys(s.next).every((k) => ends(nextItem(a, i, Number(k)), p)) : ends(nextItem(a, i, undefined), p);
    };
    if (!ends(0, new Set())) f.push(`${a.id}: loop in the flow`);
    a.steps.forEach((_, i) => { if (!reached.has(i)) f.push(`${a.id}, step ${i + 1}: not reachable`); });
  }
  return f;
}

/** New state for a walkthrough. */
export const newProgress = (walkthrough: Walkthrough): Snapshot => ({ walkthrough: walkthrough, way: [0], selected: {}, firstOne: {}, shown: new Set(), previous: {}, later_: {}, back: null, previouslyActive: false });

/**
 * Result of a completed run as in the quiz: correct if there was at least one resolved guess on the path taken and
 * every one was right when it was resolved (firstOne). Steps without a resolution (operating steps, questions of a
 * branch) do not count; a walkthrough without any resolution only counts as played through.
 */
export function result(st: Snapshot) {
  const reviewed = st.way.filter((i) => st.walkthrough.steps[i].correct !== undefined);
  return reviewed.length > 0 && reviewed.every((i) => (st.firstOne[i] ?? st.selected[i]) === st.walkthrough.steps[i].correct);
}

/** Progress of the experiments from storage (blocked or unusable: empty). */
export function readSnapshot(key_: string): Progress {
  try { return progressFrom(localStorage.getItem(key_)); } catch { return emptyProgress(); }
}
/** Store the progress of the experiments (blocked storage: nothing). */
export function writeSnapshot(key_: string, f: Progress) {
  try { localStorage.setItem(key_, JSON.stringify(f)); } catch { /* go on without storage */ }
}

/** Parameter of a generated experiment played last (or undefined). */
export function lastParameter(a: Generated, snapshot: Progress) {
  let p: string | undefined;
  for (const q of a.params()) { const v = snapshot.questions[`${a.id}:${q}`]; if (v && (p === undefined || v.t > snapshot.questions[`${a.id}:${p}`].t)) p = q; }
  return p;
}

/**
 * Entry of an experiment in the progress; for a generated one that of the parameter played last.
 */
export function entry(a: Experiment, snapshot: Progress): import('./quiz-core.ts').AnswerState | undefined {
  if (!generated(a)) return snapshot.questions[a.id];
  const p = lastParameter(a, snapshot);
  return p === undefined ? undefined : snapshot.questions[`${a.id}:${p}`];
}

/**
 * Parameter for the next task of a generated walkthrough, by priority as in the quiz: first never played ones, then
 * last wrong ones, then the rest; random within each. except: parameter asked last (only if there are others).
 */
export function chooseParameter(a: Generated, snapshot: Progress, chance: () => number = Math.random, except?: string) {
  const all = a.params();
  const ps = all.length > 1 ? all.filter((p) => p !== except) : all;
  const rank = (p: string) => priority(snapshot, `${a.id}:${p}`);
  const best = Math.min(...ps.map(rank));
  const choice = ps.filter((p) => rank(p) === best);
  return choice[Math.min(choice.length - 1, Math.floor(chance() * choice.length))];
}

/**
 * HTML of the list of walkthroughs of a mode (buttons data-walkthrough). According to the progress (key = id): last
 * correct ✓, played through ○, each with a text for screen readers (not by colour only); below it the overview and
 * “Delete progress” (data-remove) as soon as something has been played through. With chapter grouped by chapters, as
 * byChapter() decides (from GROUP_FROM entries on, on average CUT_FROM per chapter): per group a title and a list,
 * numbered continuously (#107). The title is not a heading but labels the list (aria-labelledby, like `.group-title`):
 * the card “Experiments” only has a `<summary>`, no heading under which it could be placed.
 */
export function listHTML(list: Experiment[], snapshot: Progress = emptyProgress(), chapter?: readonly Chapter[]) {
  if (!list.length) return '';
  const done = list.filter((a) => entry(a, snapshot));
  const correct = done.filter((a) => entry(a, snapshot)?.lastOne).length;
  const summary = done.length
    ? t(`<p class="walkthrough-snapshot">Stand: ${correct} ✓ (zuletzt richtig), ${done.length - correct} ○ (durchgespielt), ${list.length - done.length} offen. <button class="linkbtn" type="button" data-remove="1">Stand löschen</button></p>`, `<p class="walkthrough-snapshot">So far: ${correct} ✓ (last right), ${done.length - correct} ○ (played through), ${list.length - done.length} open. <button class="linkbtn" type="button" data-remove="1">Delete progress</button></p>`) : '';
  const point = (a: Experiment) => {
    const e = entry(a, snapshot);
    const mark = !e ? '' : e.lastOne ? t(' <span aria-hidden="true">✓</span><span class="sr"> (zuletzt richtig)</span>', ' <span aria-hidden="true">✓</span><span class="sr"> (last right)</span>') : ' <span aria-hidden="true">○</span><span class="sr"> (durchgespielt)</span>';
    const fresh_ = generated(a) ? t(' <span class="walkthrough-fresh" aria-hidden="true">↻</span><span class="sr"> (immer neue Aufgaben)</span>', ' <span class="walkthrough-fresh" aria-hidden="true">↻</span><span class="sr"> (new tasks each time)</span>') : '';
    return `<li${e ? ` class="${e.lastOne ? 'done' : 'played'}"` : ''}><button class="linkbtn" type="button" data-walkthrough="${a.id}">${a.title}${fresh_}${mark}</button></li>`;
  };
  const groups = byChapter(list, chapter);
  // Wide indent only when the numbers get two digits (#123); in a grouped list for all partial lists, so that the
  // numbers are aligned
  const cls = list.length >= 10 ? 'walkthrough-list twoDigit' : 'walkthrough-list';
  let no_ = 1;
  const listen = groups.map((g) => {
    const start = no_;
    no_ += g.entryList.length;
    const title = groups.length > 1 || g.chapter;
    const id = `walkthrough-ch-${g.chapter ? g.chapter.no : 'further'}`;
    const ol = `<ol class="${cls}"${start > 1 ? ` start="${start}"` : ''}${title ? ` aria-labelledby="${id}"` : ''}>${g.entryList.map(point).join('')}</ol>`;
    return title ? `<p class="walkthrough-chapter" id="${id}">${chapterTitle(g.chapter)}</p>${ol}` : ol;
  }).join('');
  return t(`<p class="walkthrough-note">Kleine Experimente: erst vermuten, dann ausprobieren.</p>${listen}${summary}`, `<p class="walkthrough-note">Small experiments: guess first, then try it out.</p>${listen}${summary}`);
}

/** Entities that `esc()` produces, and the non-breaking space. */
const CHARS: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&amp;': '&' };

/** Symbol from hmHTML/hklHTML (format.ts): graphic with spoken text, text and overbars inside. */
const SYMBOL = /<span role="img" aria-label="([^"]*)">(?:[^<]|<span class="ov">[^<]*<\/span>)*<\/span>/g;
/**
 * Overbar in the remaining text, also with markup inside (coordHTML in plane-groups: `<i>x</i>`), in any attribute
 * form; not `class="ovs"` (SVG). Limit: a further `<span>` inside the overbar is not recognised (it is then announced
 * without “bar”).
 */
const OVERBAR = /<span\b[^>]*\bclass\s*=\s*["'](?:[^"']*\s)?ov(?:\s[^"']*)?["'][^>]*>((?:[^<]|<(?!\/?span\b)[^<>]*>)*)<\/span>/gi;

/**
 * Text without markup for the announcement, spoken as in the presentation for screen readers (shared guide §4):
 * symbols from hmHTML/hklHTML with their spoken text (#82), other overbars as “x bar” (#90). The result only goes into
 * textContent (never into innerHTML); the tags are nevertheless removed repeatedly until there is nothing left to
 * remove, and remaining angle brackets are dropped. Then the entities from `esc()` and `&nbsp;` are translated back
 * (others stay; the apps write characters such as “−” or “½” directly) and white space is normalised: no space inside
 * brackets and quotation marks, before . , ! ? and before a hyphen in front of a word (“4 bar axis”); “2 : 1” stays.
 */
export const withoutHTML = (h: string) => {
  let text = h.replace(SYMBOL, ' $1 ').replace(OVERBAR, t(' $1 quer ', ' $1 bar '));
  for (let alt = ''; alt !== text;) { alt = text; text = text.replace(/<[^<>]*>/g, ''); }
  return text.replace(/[<>]/g, '').replace(/&(?:lt|gt|quot|#39|nbsp|amp);/g, (e) => CHARS[e])
    .replace(/\s+/g, ' ').replace(/([([{⟨„]) /g, '$1').replace(/ ([)\]}⟩“.,!?])/g, '$1').replace(/ -(?=\w)/g, '-').trim();
};

/**
 * Announcement after an action or answer (for the live region): resolution of the guess and observation.
 */
export function announcement(st: Snapshot) {
  const i = st.way[st.way.length - 1];
  const s = st.walkthrough.steps[i];
  if (!st.shown.has(i) && kind(s) !== 'text') return '';
  const parts: string[] = [];
  if (s.guess && s.correct !== undefined) {
    parts.push(t(`Zutreffend: ${withoutHTML(s.guess[s.correct])}.`, `Correct: ${withoutHTML(s.guess[s.correct])}.`));
    const w = st.selected[i];
    if (w !== undefined) parts.push(w === s.correct ? t('Deine Vermutung trifft zu.', 'Your guess is right.') : t(`Deine Vermutung: ${withoutHTML(s.guess[w])}.`, `Your guess: ${withoutHTML(s.guess[w])}.`));
  }
  if (s.observation) parts.push(withoutHTML(s.observation));
  if (s.explanation) parts.push(withoutHTML(s.explanation));
  return parts.join(' ');
}

/**
 * HTML of the current step. notesUrl: address of an anchor in the notes (without it no link); list: false without “All
 * experiments” (guided introduction with only one walkthrough).
 */
export function stepHTML(st: Snapshot, { notesUrl, list: list = true }: { notesUrl?: (anchor: string) => string, list?: boolean } = {}) {
  const a = st.walkthrough;
  const i = st.way[st.way.length - 1];
  const s = a.steps[i];
  const type = kind(s);
  const shown = st.shown.has(i);
  const choice = st.selected[i];
  const progress = branched(a) ? t(`Schritt ${st.way.length}`, `Step ${st.way.length}`) : t(`Schritt ${i + 1} von ${a.steps.length}`, `Step ${i + 1} of ${a.steps.length}`);
  // Answers of an experiment after the action: no longer selectable (aria-disabled, stay in the focus order)
  const fixed = type === 'experiment' && shown;
  const resolved = shown && s.correct !== undefined;
  const answers = s.guess ? t(`<div class="walkthrough-guess" role="group" aria-label="${type === 'experiment' ? 'Deine Vermutung' : 'Deine Antwort'}">${s.guess.map((t, k) => {
    const sm_ = [resolved && s.correct === k ? 'correct' : '', resolved && choice === k && s.correct !== k ? 'wrong' : ''].filter(Boolean).join(' ');
    const mark = (resolved && s.correct === k ? ' <span class="walkthrough-mark">✓ trifft zu</span>' : '')
      + (resolved && choice === k ? ' <span class="walkthrough-yours">(deine Vermutung)</span>' : '');
    return `<button type="button" data-answer="${k}" aria-pressed="${choice === k}"${sm_ ? ` class="${sm_}"` : ''}${fixed ? ' aria-disabled="true"' : ''}>${t}${mark}</button>`;
  }).join('')}</div>`, `<div class="walkthrough-guess" role="group" aria-label="${type === 'experiment' ? 'Your guess' : 'Your answer'}">${s.guess.map((t, k) => {
    const sm_ = [resolved && s.correct === k ? 'correct' : '', resolved && choice === k && s.correct !== k ? 'wrong' : ''].filter(Boolean).join(' ');
    const mark = (resolved && s.correct === k ? ' <span class="walkthrough-mark">✓ correct</span>' : '')
      + (resolved && choice === k ? ' <span class="walkthrough-yours">(your guess)</span>' : '');
    return `<button type="button" data-answer="${k}" aria-pressed="${choice === k}"${sm_ ? ` class="${sm_}"` : ''}${fixed ? ' aria-disabled="true"' : ''}>${t}${mark}</button>`;
  }).join('')}</div>`) : '';
  const withoutGuess = type === 'experiment' && s.guess !== undefined && choice === undefined;
  const action = type === 'experiment' && !shown
    ? `<p><button class="linkbtn walkthrough-do" type="button" data-do="1"${withoutGuess ? ' disabled aria-describedby="walkthrough-why"' : ''}>${s.action?.text}</button></p>`
      + (withoutGuess ? t('<p class="walkthrough-why" id="walkthrough-why">Zuerst eine Vermutung wählen.</p>', '<p class="walkthrough-why" id="walkthrough-why">Choose a guess first.</p>') : '') : '';
  const comparison = shown && st.previous[i] !== undefined && st.previous[i] !== st.later_[i]
    ? `<p><button class="linkbtn" type="button" data-comparison="1">${st.previouslyActive ? t('Nachher zeigen', 'Show after') : t('Vorher zeigen', 'Show before')}</button></p>` : '';
  const notes = s.notes && notesUrl ? t(` <a href="${notesUrl(s.notes)}">Im Skript nachlesen</a>`, ` <a href="${notesUrl(s.notes)}">Read about it in the notes</a>`) : '';
  const visible = shown || type === 'text';
  const result = visible && (s.observation || s.explanation || notes)
    ? `${s.observation ? `<p class="walkthrough-observation" tabindex="-1">${s.observation}</p>` : ''}${s.explanation || notes ? `<p class="walkthrough-explanation">${s.explanation ?? ''}${notes}</p>` : ''}` : '';
  // before the answer of a branch: “Next” (disabled), not “Done”
  const ende = s.next ? choice !== undefined && nextItem(a, i, choice) < 0 : nextItem(a, i, choice) < 0;
  // an operating step without a guess (first steps) may be skipped
  const nextFree = type === 'text' || shown || (type === 'experiment' && !s.guess);
  // in the guided introduction the title is already above the card
  return `<div class="walkthrough-header">${list ? `<b>${a.title}</b> ` : ''}<span class="walkthrough-progress">${progress}</span></div>`
    + `<p class="walkthrough-question" tabindex="-1">${s.question}</p>${answers}${action}<div class="walkthrough-result">${result}${comparison}</div>`
    + t(`<div class="walkthrough-nav"><button class="linkbtn" type="button" data-nav="back"${st.way.length > 1 ? '' : ' disabled'}>Zurück</button>`, `<div class="walkthrough-nav"><button class="linkbtn" type="button" data-nav="back"${st.way.length > 1 ? '' : ' disabled'}>Back</button>`)
    + (list ? t('<button class="linkbtn" type="button" data-nav="list">Alle Experimente</button>', '<button class="linkbtn" type="button" data-nav="list">All experiments</button>') : '')
    + (list && ende && a.variant !== undefined ? t(`<button class="linkbtn" type="button" data-nav="fresh"${nextFree ? '' : ' disabled'}>Neue Aufgabe</button>`, `<button class="linkbtn" type="button" data-nav="fresh"${nextFree ? '' : ' disabled'}>New task</button>`) : '')
    + `<button class="linkbtn" type="button" data-nav="${ende ? 'done' : 'next'}"${nextFree ? '' : ' disabled'}>${ende ? t('Fertig', 'Done') : t('Weiter', 'Next')}</button></div>`;
}

/**
 * Card with the walkthroughs of the app (section “Experiments” or card “First steps”); a click is an action, answer or
 * navigation (event delegation, keyboard via the buttons). Newly appearing text is announced via a persistent live
 * region; after every click the focus is on a suitable element.
 * - applyTo(hash): set the state of the app from an address and draw it,
 * - urlState(): current address (for before/after),
 * - acts: actions of the app by name,
 * - notesUrl(anchor), onCompletion(id) (after “Done” and “New task”): optional,
 * - - storage: key in the browser for the progress of the experiments, `<prefix>-experiments` (shared guide §5.3;
 *   “Reset all settings” spares it like the quiz). Without it the progress only lasts until a reload.
 * - chance: random number in [0, 1) for choosing the parameter of generated walkthroughs (default Math.random),
 * - - list: false for a guided introduction (first steps): one walkthrough per mode, without a list and without
 *   progress; after “Done” it starts from the beginning again (onCompletion closes the card, for example).
 * - - chapter: chapters of the notes as in the quiz (`CHAPTERS` of the app); from GROUP_FROM experiments of a mode on
 *   the list is grouped by them, provided that on average CUT_FROM fall to a chapter (#107). Without it the list stays
 *   flat.
 */
export function walkthroughCard(el: HTMLElement, walkthroughs: Experiment[], o: { applyTo: (hash: string) => void, urlState: () => string, acts?: Record<string, () => void>,
  notesUrl?: (anchor: string) => string, onCompletion?: (id: string) => void, storage?: string,
  list?: boolean, chance?: () => number, chapter?: readonly Chapter[] }) {
  let mode: string | undefined;
  let st: Snapshot | null = null;
  let progress: Progress = o.storage ? readSnapshot(o.storage) : emptyProgress();
  // read anew before every write, so that a second open tab does not overwrite anything
  const fresh = () => { if (o.storage) progress = readSnapshot(o.storage); };
  const store_ = () => { if (o.storage) writeSnapshot(o.storage, progress); };
  el.innerHTML = '<div class="walkthrough-content"></div><p class="sr walkthrough-announcement" aria-live="polite"></p>';
  const content = (el.firstElementChild as HTMLElement);
  const announcementEl = (el.lastElementChild as HTMLElement);
  const inMode = () => walkthroughs.filter((a) => a.mode === undefined || a.mode === mode);
  /** Draw and put the focus on the element of the selector (keyboard, screen reader). */
  const draw = (focusEl: string | null = null) => {
    if (!st && o.list === false) { const a = inMode()[0]; st = a ? newProgress(concreteOf(a)) : null; }
    content.innerHTML = st ? stepHTML(st, { notesUrl: o.notesUrl, list: o.list !== false }) : listHTML(inMode(), progress, o.chapter);
    const z = focusEl ? content.querySelector(focusEl) : null;
    if (z instanceof HTMLElement) z.focus({ preventScroll: true });
  };
  let later: number | null = null;
  /**
   * Announcement via the persistent live region (empty it first, so that the same text is announced again). An earlier
   * announcement still pending is dropped, so that it does not appear after the emptying.
 */
  const say = (t: string) => {
    if (later !== null) { cancelAnimationFrame(later); later = null; }
    announcementEl.textContent = '';
    if (t) later = requestAnimationFrame(() => { later = null; announcementEl.textContent = t; });
  };
  /**
   * If “Before” is applied and nobody has used the app since, return to the state before switching, so that the app
   * does not stay in the old state; a change of one's own stays.
   */
  const restoreAfter = () => {
    if (!st || !st.previouslyActive) return;
    const i = st.way[st.way.length - 1];
    const back = st.back;
    st.previouslyActive = false; st.back = null;
    if (back !== null && o.urlState() === st.previous[i]) o.applyTo(back);
  };
  /**
   * Walkthrough for an experiment: fixed, or generated for a parameter chosen by priority, never the same task as last
   * time (except: the one just asked, otherwise the one played last).
 */
  const concreteOf = (a: Experiment, except?: string) => (generated(a) ? variant(a, chooseParameter(a, progress, o.chance, except ?? lastParameter(a, progress))) : a);
  /** @param opt focus: false on the automatic start */
  const startIt = (id: string, { focusEl = true }: { focusEl?: boolean } = {}) => {
    const a = walkthroughs.find((x) => x.id === id);
    if (!a) throw new Error(`walkthroughCard: no walkthrough “${id}”`);
    restoreAfter();
    st = newProgress(concreteOf(a)); draw(focusEl ? '.walkthrough-question' : null); say('');
  };
  /** To the list. */
  const toList = (focusEl: boolean = false) => { restoreAfter(); st = null; draw(focusEl ? (o.list === false ? '.walkthrough-question' : '[data-walkthrough]') : null); say(''); };
  // another tab has changed the progress: redraw the list (a running walkthrough stays)
  if (o.storage && typeof window !== 'undefined') window.addEventListener('storage', (e) => {
    if (e.key !== o.storage && e.key !== null) return;
    fresh(); if (!st) draw();
  });
  el.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button');
    if (!b || !(b instanceof HTMLButtonElement) || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    if (b.dataset.walkthrough) { startIt(b.dataset.walkthrough); return; }
    if (b.dataset.remove) {
      if (!confirm(t('Den Stand aller Experimente in allen Modi löschen?', 'Delete the progress of all experiments in all modes?'))) return;
      progress = emptyProgress(); store_(); draw('[data-walkthrough]'); say(t('Stand gelöscht', 'Progress deleted')); return;
    }
    const snapshot = st;
    if (!snapshot) return;
    const i = snapshot.way[snapshot.way.length - 1];
    const s = snapshot.walkthrough.steps[i];
    if (b.dataset.answer !== undefined) {
      const k = Number(b.dataset.answer);
      if (!s.action) {
        // question without an action: the choice answers it; a different answer discards the state of later steps
        if (snapshot.selected[i] !== k) {
          for (const m of [snapshot.selected, snapshot.firstOne, snapshot.previous, snapshot.later_]) for (const j of Object.keys(m).map(Number)) if (!snapshot.way.includes(j)) delete m[j];
          for (const j of [...snapshot.shown]) if (!snapshot.way.includes(j)) snapshot.shown.delete(j);
        }
        snapshot.shown.add(i);
        snapshot.firstOne[i] ??= k; // resolved: this answer counts
      }
      snapshot.selected[i] = k;
      draw(`[data-answer="${k}"]`); say(announcement(snapshot)); return;
    }
    if (b.dataset.do && s.action) {
      if (snapshot.selected[i] !== undefined) snapshot.firstOne[i] ??= snapshot.selected[i];
      snapshot.previous[i] = o.urlState();
      if (s.action.hash !== undefined) o.applyTo(s.action.hash);
      else o.acts?.[(s.action.act as string)]?.();
      if (st !== snapshot) return; // the app has ended the walkthrough (e.g. change of mode)
      snapshot.later_[i] = o.urlState();
      snapshot.shown.add(i);
      // without an observation (first steps) to the button for the next step; it stands before the buttons and would
      // otherwise count first
      draw('.walkthrough-observation, [data-nav="next"], [data-nav="done"]'); say(announcement(snapshot)); return;
    }
    if (b.dataset.comparison) {
      if (!snapshot.previouslyActive) {
        snapshot.back = o.urlState(); o.applyTo(snapshot.previous[i]);
        if (st !== snapshot) return;
        snapshot.previouslyActive = true;
      } else restoreAfter();
      draw('[data-comparison]'); say(snapshot.previouslyActive ? t('Vorher', 'Before') : t('Nachher', 'After')); return;
    }
    const nav = b.dataset.nav;
    if (nav === 'back' && snapshot.way.length > 1) {
      restoreAfter(); snapshot.way.pop();
      // put the app into the state of the previous step, so that its text fits again
      const j = snapshot.way[snapshot.way.length - 1];
      if (snapshot.later_[j] !== undefined && o.urlState() !== snapshot.later_[j]) o.applyTo(snapshot.later_[j]);
      if (st !== snapshot) return;
      draw('.walkthrough-question'); say('');
    } else if (nav === 'next') {
      restoreAfter();
      const n = nextItem(snapshot.walkthrough, i, snapshot.selected[i]);
      if (n >= 0) { snapshot.way.push(n); draw('.walkthrough-question'); say(announcement(snapshot)); }
    } else if (nav === 'done' || nav === 'list' || nav === 'fresh') {
      if ((nav === 'done' || nav === 'fresh') && o.list !== false) {
        const ok = result(snapshot);
        fresh(); record(progress, key_(snapshot.walkthrough), ok); store_();
        restoreAfter();
        o.onCompletion?.(snapshot.walkthrough.id); // also for “New task”
        if (st !== snapshot) return; // the app has switched the card (e.g. list or mode)
        const text = ok ? t('Alle Vermutungen trafen zu.', 'All your guesses were right.') : t('Durchgespielt.', 'Played through.');
        const basis = walkthroughs.find((x) => x.id === snapshot.walkthrough.id);
        if (nav === 'fresh' && basis) {
          // new task of the same kind, not the same as just now
          st = newProgress(concreteOf(basis, snapshot.walkthrough.variant)); draw('.walkthrough-question'); say(t(`${text} Neue Aufgabe.`, `${text} New task.`));
          return;
        }
        st = null; draw(`[data-walkthrough="${snapshot.walkthrough.id}"]`); say(text);
        return;
      }
      if (nav === 'done') o.onCompletion?.(snapshot.walkthrough.id);
      toList(true);
    }
  });
  return {
    /**
     * Set the mode: shows the list of its walkthroughs (a running walkthrough of another mode ends). On a change the
     * live region is emptied, so that it does not keep the text of the previous mode (#90).
 */
    mode(m: string) {
      // a change of mode is an action of its own: do not restore “Before” any more
      if (st && st.walkthrough.mode !== undefined && st.walkthrough.mode !== m) st = null;
      if (m !== mode) say('');
      mode = m; draw();
    },
    startIt,
    /** First walkthrough of the current mode (on the first call) or null. */
    firstItem: () => inMode()[0]?.id ?? null,
    /** Is a walkthrough running? */
    running: () => st !== null,
    /** To the list (e.g. when closing the card); restores “After”. */
    list: () => toList(false),
  };
}
