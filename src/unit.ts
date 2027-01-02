// View of a unit (area “Learn”; its start page is in learn.ts): on the left the app as otherwise (calculates along), below it key data, operations, positions or
// basis as tabs; on the right Read (the notes, restricted to the sections of the unit), Try (the experiments for it)
// and Check (the questions for it, with the same learning progress as in the quiz).

import { t } from '@symcrys/app-kit/js/language.js';
import { onThemeChange } from '@symcrys/app-kit/js/theme.js';
import { chapterTitle, walkthroughCard } from '@symcrys/app-kit/js/walkthrough.js';
import { candidates, pose, check, progressFrom, record, shuffle, priority, LEVELS } from '@symcrys/app-kit/js/quiz-core.js';
import { $, element, graphic } from '@symcrys/app-kit/js/page.js';
import { UNITS, unitOfSection, unitOfExperiment, questionsPerUnit, levelsOfUnit, startLevel } from './units.ts';
import { EXPERIMENTS } from './help-data.ts';
import { CHAPTERS, STORAGE } from './quiz-chapters.ts';

import type { AppState } from './state.ts';

const QUIZ_PROGRESS = `${STORAGE}-v1`;
const BU = ['A', 'B', 'C', 'D', 'E', 'F'];
const COLOR_NAMES = ['paper', 'ink', 'muted', 'line', 'field', 'accent', 'accent2', 'upper', 'crystal', 'dir1', 'dir2', 'dir3', 'fc0', 'fc1', 'fc2', 'fc3', 'fc4', 'fc5'];

/** Style of the embedded notes: only the text, without header, table of contents and footer. */
const EMBEDDING = `
  body > :not(.page), .toc, article > :not(section) { display: none !important; }
  [hidden] { display: none !important; }
  body { background: transparent; margin: 0; padding: 0; }
  .page { display: block; max-width: none; margin: 0; padding: 0; }
  main, article { max-width: none; margin: 0; padding: 0; background: transparent; border: 0; box-shadow: none; }
  article { padding: 2px 14px 14px; }
  article section { margin: 0 !important; padding-inline: 0 !important; padding-block: 0 !important; border-top: 0 !important; }
  article h2, article h3 { margin-top: 10px !important; }
  .fig-row3, .fig-grid5 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .to-app { display: inline-block; }
  .in-explore { color: var(--muted); font-size: 0.85em; }
`;

export type Context = {
  z: AppState;
  /** State from a link address, the unit stays */
  applyTo: (hash: string) => void;
  urlState: () => string;
  acts: Record<string, () => void>;
  update: () => void;
};

export function setUpUnit({ z, applyTo, urlState, acts, update }: Context) {
  let tabList: 'read' | 'tryOut' | 'check' = 'read';
  let dataTabs: 'keyData' | 'operations' | 'positions' | 'basis' = 'keyData';
  let shown = 0; // unit that is being built up
  let part = 0; // section shown in Read

  const body_ = document.body;
  const content = $('e-content');
  const notesField = $('e-notes');
  let frame: HTMLIFrameElement | null = null;
  let notesReady = false;

  // ------------------------------------------------------------------ open a unit
  /** On the phone a unit shows either its text (right side) or the drawing. */
  function view(shows: 'text' | 'drawing') {
    body_.dataset.unitShow = shows;
    for (const b of $('e-switch').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.show === shows));
  }
  $('e-switch').addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-show]');
    if (b instanceof HTMLElement) view(b.dataset.show as 'text' | 'drawing');
  });

  /** Open a unit. Shows the first figure of the unit as soon as the notes are loaded. */
  function open_(n: number) {
    z.unit = n; z.learn = false;
    levelOf.delete(n);
    part = 0; tabList = 'read'; dataTabs = 'keyData';
    startImage = true;
    view('text');
    update();
  }
  let startImage = false;

  $('e-back').addEventListener('click', () => open_(Math.max(1, z.unit - 1)));
  $('e-forward').addEventListener('click', () => open_(Math.min(UNITS.length, z.unit + 1)));

  // ------------------------------------------------------------------ choice of the unit: a menu like that of the group
  const unitMenu = $('m-unit') as HTMLDetailsElement;
  const unitList = $('e-units');
  unitList.innerHTML = CHAPTERS.map((k) => `<p class="e-ch">${chapterTitle(k)}</p>${UNITS.map((u, i) => (u.chapter === k.no ? `<button type="button" data-unit="${i + 1}" aria-pressed="false" data-tip="${t('Einheit öffnen.', 'Open the unit.')}"><span>${i + 1}</span>${u.title}</button>` : '')).join('')}`).join('');
  unitList.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-unit]');
    if (!(b instanceof HTMLElement)) return;
    const inside = unitMenu.contains(document.activeElement);
    unitMenu.open = false;
    if (Number(b.dataset.unit) !== z.unit) open_(Number(b.dataset.unit));
    if (inside) unitMenu.querySelector('summary')?.focus();
  });
  unitMenu.addEventListener('toggle', () => { if (unitMenu.open) unitList.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' }); });

  // ------------------------------------------------------------------ ⤢: text and questions over the whole width
  /** Without the drawings. Kept from unit to unit; neither in the link nor in storage. */
  let enlarged = false;
  function enlarge(on: boolean) {
    if (enlarged === on) return;
    enlarged = on;
    update();
  }
  $('e-large').addEventListener('click', () => enlarge(!enlarged));

  // ------------------------------------------------------------------ key data and basis as tabs
  // The cards of the free app move into the field of the unit and back on leaving (the same elements, the same
  // operation).
  const MOVE = ([['keyData', '#info'], ['operations', '#card-ops'], ['positions', '#card-positions'], ['basis', '.construction']] as const);
  const moved_: { el: Element, room: Comment }[] = [];
  function indent() {
    for (const [name, sel] of MOVE) {
      const el = (document.querySelector(sel) as HTMLElement);
      const room = document.createComment(sel);
      el.before(room);
      el.dataset.tabList = name;
      $('e-data-content').append(el);
      moved_.push({ el, room });
    }
  }
  function pullOut() {
    for (const { el, room } of moved_.splice(0)) { el.removeAttribute('data-tab-list'); room.replaceWith(el); }
  }
  $('e-data-tabList').addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-data]');
    if (b instanceof HTMLElement) { dataTabs = (b.dataset.data as typeof dataTabs); showData(); }
  });
  function showData() {
    const names = z.mode === 'group' ? ['keyData', 'operations', 'positions'] : ['keyData', 'basis'];
    if (!names.includes(dataTabs)) dataTabs = 'keyData';
    for (const b of $('e-data-tabList').querySelectorAll('button')) {
      b.hidden = !names.includes(b.dataset.data ?? '');
      b.setAttribute('aria-selected', String(b.dataset.data === dataTabs));
    }
    $('e-data-content').dataset.shows = dataTabs;
  }

  // ------------------------------------------------------------------ Read: the notes
  function loadNotes() {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.title = t('Skript', 'Notes');
    frame.src = t('notes.de.html', 'notes.html');
    // until the style below is in, the frame holds the whole page with header and contents
    frame.style.visibility = 'hidden';
    frame.addEventListener('load', () => {
      const d = frame?.contentDocument;
      if (!d) return;
      const style_ = d.createElement('style');
      style_.textContent = EMBEDDING;
      d.head.append(style_);
      if (frame) frame.style.visibility = '';
      // boxes of the notes that name switches or menus a unit leaves out (data-explore)
      for (const box of d.querySelectorAll('.box.app[data-explore]')) {
        const p = d.createElement('p');
        p.className = 'in-explore';
        p.textContent = t('In der Einheit fehlen Teile der Werkzeugzeile; sie stehen in „Erkunden“.', 'The unit leaves out parts of the toolbar; they are in “Explore”.');
        box.append(p);
      }
      for (const a of d.querySelectorAll('.to-app')) a.textContent = t('In der Zeichnung zeigen', 'Show in the drawing');
      d.addEventListener('click', notesClick);
      notesReady = true;
      showSection();
      firstFigure();
    });
    notesField.append(frame);
  }

  /** “Show in the drawing”: the state of the link, and the drawing comes into view. */
  function showInDrawing(hash: string) {
    enlarge(false);
    applyTo(hash);
    view('drawing');
    // on the phone the text with the button just used is gone: on to the switch that leads back to it
    const other = element('#e-switch [data-show="drawing"]');
    if (other.getClientRects().length) other.focus({ preventScroll: true });
    if (window.matchMedia('(max-width: 999px)').matches) graphic('image-a').scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  /** A quiz link of the notes: “Test” of the unit, at the level it names; a level the unit has no question of is
   *  in the quiz of the chapter, so the link leads there. */
  async function quizLink(href: string) {
    const n = z.unit;
    const level = Number(new URLSearchParams(href.slice(href.indexOf('?'))).get('level'));
    if (level === 1 || level === 2 || level === 3) {
      const { questions } = await loadQuiz();
      if (z.unit !== n) return;
      if (!(questions.get(n) ?? []).some((k) => k.level === level)) { location.href = href; return; }
      levelOf.set(n, level);
    }
    tabList = 'check'; right_();
  }

  /** Links in the embedded notes stay in the unit, except a level the unit does not have. */
  function notesClick(e: MouseEvent) {
    const a = (e.target as Element).closest?.('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') ?? '';
    if (href.startsWith('index.html#')) { // figure: show in the drawing
      e.preventDefault();
      showInDrawing(href.slice('index.html'.length));
    } else if (href.startsWith('quiz.html')) {
      e.preventDefault();
      quizLink(href);
    } else if (href.startsWith('#')) {
      const anchor = href.slice(1);
      const d = (frame?.contentDocument as Document);
      const target_ = d.getElementById(anchor);
      if (target_?.offsetParent) return; // visible: the browser jumps
      e.preventDefault();
      const n = unitOfSection(anchor);
      if (n) {
        if (n !== z.unit) open_(n);
        part = parts().findIndex((t) => t.id === anchor);
        startImage = false;
        tabList = 'read'; update(); right_();
      } else window.open(t(`notes.de.html#${anchor}`, `notes.html#${anchor}`), '_blank', 'noopener');
    }
  }

  /** Parts of the unit in the notes: where applicable the introduction of the chapter, the sections, the review. */
  function parts() {
    const e = UNITS[z.unit - 1];
    const equalOnes = UNITS.filter((x) => x.chapter === e.chapter);
    const d = frame?.contentDocument;
    const from_: { id: string, name: string }[] = e.sections.map((id) => ({ id, name: d?.querySelector(`#${id} > h3`)?.textContent?.replace(/^\s*[\d.]+\s*/, '').trim() || id }));
    if (equalOnes[0] === e) from_.unshift({ id: 'firstSteps', name: t('Einstieg', 'Introduction') });
    const ch = d?.getElementById(CHAPTERS[e.chapter - 1].anchor);
    const lastItem = [...(ch?.querySelectorAll(':scope > section') ?? [])].at(-1);
    if (equalOnes.at(-1) === e && lastItem?.nextElementSibling) from_.push({ id: 'recap', name: t('Rückblick', 'Review') });
    return from_;
  }

  function showSection() {
    const d = frame?.contentDocument;
    if (!d || !notesReady || !z.unit) return;
    const e = UNITS[z.unit - 1];
    const list2 = parts();
    part = Math.min(Math.max(0, part), list2.length - 1);
    const now = list2[part].id;
    const anchor = CHAPTERS[e.chapter - 1].anchor;
    for (const ch of d.querySelectorAll('article > section')) {
      (ch as HTMLElement).hidden = ch.id !== anchor;
      if (ch.id !== anchor) continue;
      let seen = false;
      for (const child of ([...ch.children] as HTMLElement[])) {
        const section = child.tagName === 'SECTION' && !!child.id;
        if (section) seen = true;
        child.hidden = section ? child.id !== now : now !== (seen ? 'recap' : 'firstSteps');
      }
    }
    d.documentElement.scrollTop = 0;
    const choice = $('e-sections');
    // the names come from the headings of the notes: set as text, never parsed as HTML
    choice.replaceChildren(...list2.map((entry, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.part = String(i);
      button.setAttribute('aria-pressed', String(i === part));
      button.textContent = entry.name;
      return button;
    }));
    $('e-next').textContent = part < list2.length - 1 ? t(`Weiter: ${list2[part + 1].name}`, `Next: ${list2[part + 1].name}`) : t(`Weiter: ${withExperiment() ? 'Ausprobieren' : 'Prüfen'}`, `Next: ${withExperiment() ? 'Try' : 'Test'}`);
  }

  /** When a unit is opened, fetch the first figure of its sections into the drawing. */
  function firstFigure() {
    const d = frame?.contentDocument;
    if (!startImage || !d || !notesReady || !z.unit) return;
    startImage = false;
    for (const id of UNITS[z.unit - 1].sections) {
      const hash = d.querySelector(`#${id} figure[data-app]`)?.getAttribute('data-app');
      if (hash) { applyTo(hash); return; }
    }
  }

  $('e-sections').addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-part]');
    if (b instanceof HTMLElement) { part = Number(b.dataset.part); showSection(); }
  });
  $('e-next').addEventListener('click', () => {
    if (part < parts().length - 1) { part += 1; showSection(); return; }
    tabList = withExperiment() ? 'tryOut' : 'check'; right_();
    element(`#e-tabList [data-r="${tabList}"]`).focus(); // “Next” has disappeared with the reading text
  });

  // ------------------------------------------------------------------ try out: experiments
  const withExperiment = () => EXPERIMENTS.some((x) => unitOfExperiment(x) === z.unit);
  const cards: Map<number, { el: HTMLElement, startIt: (id: string) => void, resume: () => void }> = new Map();
  function card() {
    let c = cards.get(z.unit);
    if (!c) {
      const el = document.createElement('div');
      const owned = EXPERIMENTS.filter((x) => unitOfExperiment(x) === z.unit);
      // without mode: all experiments of the unit are there; their first step sets the mode itself
      // an experiment sets the drawing: the first figure of the unit, still to come with the notes, must not replace it
      const show = (hash: string) => { startImage = false; enlarge(false); applyTo(hash); };
      const w = walkthroughCard(el, owned.map((x) => ({ ...x, mode: undefined })), { applyTo: show, urlState, acts, notesUrl: (a) => `notes.html#${a}`, storage: 'plane-groups-experiments', chapter: CHAPTERS });
      w.mode(z.mode);
      // starting an experiment does so as well; stacked, the drawings then stand above: the place that was read stays in view
      let before = false;
      el.addEventListener('click', (e) => {
        before = enlarged;
        if ((e.target as Element).closest('button[data-walkthrough]')) enlarge(false);
      }, true);
      el.addEventListener('click', () => {
        if (!before || enlarged) return;
        const at = el.contains(document.activeElement) ? document.activeElement as HTMLElement : el;
        requestAnimationFrame(() => at.scrollIntoView({ block: window.matchMedia('(max-width: 999px)').matches ? 'center' : 'nearest' }));
      });
      c = { el, startIt: (id) => w.startIt(id), resume: w.resume };
      cards.set(z.unit, c);
    }
    return c;
  }
  const tryOut = () => {
    const kept = cards.has(z.unit);
    content.replaceChildren(card().el);
    // back on a card left earlier: an open step takes its start again, the drawing may show something else by now
    if (kept) card().resume();
  };

  // ------------------------------------------------------------------ Check: questions
  let quiz: Promise<{ questions: ReturnType<typeof questionsPerUnit>, image: (spec: string, alt: string | undefined, opt: import('@symcrys/app-kit/js/quiz-core.js').ImageOptions) => string }> | null = null;
  function loadQuiz() {
    quiz ??= Promise.all([import('./quiz-bank.ts'), import('./quiz-gen.ts'), import('./quiz-image.ts')]).then(([bank, gen, image]) => ({
      questions: questionsPerUnit(candidates(bank.BANK, gen.GENERATORS)),
      image: (spec, alt, opt) => {
        const st = getComputedStyle(document.documentElement);
        const colors = image.colorsOff(Object.fromEntries(COLOR_NAMES.map((n) => [n, st.getPropertyValue(`--${n}`).trim()])));
        return `<svg viewBox="0 0 520 520" role="img" aria-label="${alt || t('Abbildung', 'Figure')}">${image.imageContent(spec, colors, opt) ?? ''}</svg>`;
      },
    }));
    return quiz;
  }
  const readSnapshot = () => { try { return progressFrom(localStorage.getItem(QUIZ_PROGRESS)); } catch { return progressFrom(null); } };
  /** Order per unit and level: never answered, last wrong, then the rest. */
  const roundIt: Map<string, { i: number, sequence: import('@symcrys/app-kit/js/quiz-core.js').Candidate[] }> = new Map();
  /** Level shown per unit; chosen anew (startLevel) when the unit is opened. */
  const levelOf: Map<number, import('@symcrys/app-kit/js/quiz-core.js').Level> = new Map();

  /** Tooltip of a switch: here level 3 asks the in-depth questions alone, without the “also” of a quiz. */
  const levelText = (s: 1 | 2 | 3) => (s === 3 ? t('Die Vertiefungen des Skripts.', 'The in-depth parts of the notes.') : LEVELS[s].text);

  /** The switches of the levels with their progress, above the question. */
  function levelSwitches(n: number, levels: ReturnType<typeof levelsOfUnit>) {
    const group = document.createElement('div');
    group.className = 'e-lv';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', t('Stufe', 'Level'));
    group.innerHTML = levels.map((l) => `<button type="button" data-l="${l.level}" aria-pressed="${levelOf.get(n) === l.level}" data-tip="${levelText(l.level)}">${LEVELS[l.level].name} <span></span></button>`).join('');
    countLevels(group, levels);
    group.addEventListener('click', async (e) => {
      const b = (e.target as Element).closest('button[data-l]');
      if (!(b instanceof HTMLElement) || Number(b.dataset.l) === levelOf.get(n)) return;
      levelOf.set(n, Number(b.dataset.l) as import('@symcrys/app-kit/js/quiz-core.js').Level);
      await question();
      content.querySelector<HTMLElement>(`.e-lv button[data-l="${b.dataset.l}"]`)?.focus(); // the switches are built anew
    });
    return group;
  }
  /** “3/5” on each switch, ✓ when the level is complete. */
  function countLevels(group: HTMLElement, levels: ReturnType<typeof levelsOfUnit>) {
    for (const l of levels) {
      const span = group.querySelector(`[data-l="${l.level}"] span`) as HTMLElement;
      span.innerHTML = `<span aria-hidden="true">${l.done === l.list.length ? '✓' : `${l.done}/${l.list.length}`}</span><span class="sr">${t(`${l.done} von ${l.list.length} richtig`, `${l.done} of ${l.list.length} right`)}</span>`;
    }
  }

  /** Draws the pictures of the shown question again (light or dark changed); answers and marks stay. */
  let redrawQuestion = () => {};
  onThemeChange(() => redrawQuestion());

  async function question() {
    const n = z.unit;
    content.innerHTML = t('<p class="e-empty">Fragen werden geladen …</p>', '<p class="e-empty">Loading questions …</p>');
    const { questions: questions, image: image } = await loadQuiz();
    if (z.unit !== n || tabList !== 'check') return;
    const all = questions.get(n) ?? [];
    if (!all.length) { content.innerHTML = t('<p class="e-empty">Zu dieser Einheit gibt es keine Frage.</p>', '<p class="e-empty">There is no question for this unit.</p>'); return; }
    const snapshot = readSnapshot();
    const levels = levelsOfUnit(all, (key) => Boolean(snapshot.questions[key]?.lastOne));
    if (!levels.some((l) => l.level === levelOf.get(n))) levelOf.set(n, startLevel(levels));
    const level = levelOf.get(n)!;
    let roundNo = roundIt.get(`${n}:${level}`);
    if (!roundNo) {
      const list = levels.find((l) => l.level === level)!.list;
      roundNo = { i: 0, sequence: shuffle(list, Math.random).sort((a, b) => priority(snapshot, a.key) - priority(snapshot, b.key)) };
      roundIt.set(`${n}:${level}`, roundNo);
    }
    const r = roundNo;
    const cand = r.sequence[r.i];
    const q = pose(cand);
    const mehr = q.type === 'multiple' || q.correct.length > 1;
    const images = q.type === 'text-image' || q.type === 'image-image';
    const box = document.createElement('div');
    box.className = 'e-question';
    box.innerHTML = t(`<p class="e-counter">Frage ${r.i + 1} von ${r.sequence.length}${mehr ? ' · mehrere Antworten möglich' : ''}</p>
      <div class="e-text">${q.question}</div>
      ${q.image ? `<div class="e-image">${image(q.image, q.imageAlt, q.imageOpt ?? {})}</div>` : ''}
      <div class="e-answers${images ? ' images' : ''}">${q.answers.map((a, i) => `<button type="button" data-i="${i}" aria-pressed="false"><b>${BU[i]}</b> ${typeof a === 'string' ? `<span>${a}</span>` : image(a.app, a.alt, { ...q.imageOpt, small: true })}</button>`).join('')}</div>
      <div class="e-buttons"><button type="button" class="button" data-do="check"${mehr ? ' disabled' : ' hidden'}>Prüfen</button></div>
      <div class="e-after"><div class="e-back" role="status" hidden></div>
      <div class="e-buttons"><button type="button" class="button" data-do="next">${r.i + 1 < r.sequence.length ? 'Nächste Frage' : 'Von vorn'}</button></div></div>`, `<p class="e-counter">Question ${r.i + 1} of ${r.sequence.length}${mehr ? ' · several answers possible' : ''}</p>
      <div class="e-text">${q.question}</div>
      ${q.image ? `<div class="e-image">${image(q.image, q.imageAlt, q.imageOpt ?? {})}</div>` : ''}
      <div class="e-answers${images ? ' images' : ''}">${q.answers.map((a, i) => `<button type="button" data-i="${i}" aria-pressed="false"><b>${BU[i]}</b> ${typeof a === 'string' ? `<span>${a}</span>` : image(a.app, a.alt, { ...q.imageOpt, small: true })}</button>`).join('')}</div>
      <div class="e-buttons"><button type="button" class="button" data-do="check"${mehr ? ' disabled' : ' hidden'}>Check</button></div>
      <div class="e-after"><div class="e-back" role="status" hidden></div>
      <div class="e-buttons"><button type="button" class="button" data-do="next">${r.i + 1 < r.sequence.length ? 'Next question' : 'Start over'}</button></div></div>`);
    const choice: Set<number> = new Set();
    let done = false;
    const buttons = ([...box.querySelectorAll('.e-answers button')] as HTMLButtonElement[]);
    redrawQuestion = () => {
      const picture = box.querySelector('.e-image');
      if (q.image && picture) picture.innerHTML = image(q.image, q.imageAlt, q.imageOpt ?? {});
      buttons.forEach((b, i) => {
        const a = q.answers[i];
        const svg = b.querySelector(':scope > svg');
        if (typeof a !== 'string' && svg) svg.outerHTML = image(a.app, a.alt, { ...q.imageOpt, small: true });
      });
    };
    const evaluate = () => {
      done = true;
      const ok = check(q, [...choice]);
      const after = record(readSnapshot(), cand.key, ok);
      try { localStorage.setItem(QUIZ_PROGRESS, JSON.stringify(after)); } catch { /* go on without storage */ }
      countLevels(switches, levelsOfUnit(all, (key) => Boolean(after.questions[key]?.lastOne)));
      buttons.forEach((b, i) => {
        b.disabled = true;
        if (q.correct.includes(i)) b.classList.add('correct');
        else if (choice.has(i)) b.classList.add('wrong');
      });
      const why = [...choice].sort().filter((i) => !q.correct.includes(i) && q.answerNotes?.[i]).map((i) => `<p><b>${BU[i]}:</b> ${q.answerNotes?.[i]}</p>`).join('');
      const part = !ok && q.correct.some((i) => choice.has(i));
      const missed = q.correct.filter((i) => !choice.has(i));
      const also = q.correct.length > missed.length;
      const correct = ok || !missed.length ? '' : t(`<p>Richtig ${missed.length === 1 ? 'ist' : 'sind'} ${missed.map((i) => BU[i]).join(' und ')}${also ? ' ebenfalls' : ''}.</p>`, `<p>${missed.map((i) => BU[i]).join(' and ')} ${missed.length === 1 ? 'is' : 'are'}${also ? ' also' : ''} correct.</p>`);
      const back_ = (box.querySelector('.e-back') as HTMLElement);
      back_.innerHTML = `<p><b>${ok ? t('Richtig.', 'Right.') : part ? t('Teilweise richtig.', 'Partly right.') : t('Nicht richtig.', 'Not right.')}</b></p>${why}${correct}<p>${q.explanation}</p>
        <p class="e-links">${q.notes && unitOfSection(q.notes) ? t(`<button type="button" data-read="${q.notes}">Im Skript nachlesen</button>`, `<button type="button" data-read="${q.notes}">Read it up in the notes</button>`) : ''}${q.app ? t(`<button type="button" data-app="${q.app.replace(/&/g, '&amp;')}">In der Zeichnung zeigen</button>`, `<button type="button" data-app="${q.app.replace(/&/g, '&amp;')}">Show in the drawing</button>`) : ''}</p>
        ${q.source ? t(`<p class="e-source">Quelle: ${q.source}</p>`, `<p class="e-source">Source: ${q.source}</p>`) : ''}`;
      back_.hidden = false;
      (box.querySelector('[data-do="check"]') as HTMLElement).hidden = true;
      // as on the quiz page: on to “Next question”, which follows the feedback, and the feedback in view
      (box.querySelector('[data-do="next"]') as HTMLElement).focus({ preventScroll: true });
      (box.querySelector('.e-after') as HTMLElement).scrollIntoView({ block: 'nearest' }); // too tall: from its top
    };
    box.addEventListener('click', (e) => {
      const b = (e.target as Element).closest('button');
      if (!b) return;
      if (b.dataset.i !== undefined && !done) {
        const i = Number(b.dataset.i);
        if (!mehr) { choice.add(i); b.setAttribute('aria-pressed', 'true'); evaluate(); return; }
        if (choice.has(i)) choice.delete(i); else choice.add(i);
        b.setAttribute('aria-pressed', String(choice.has(i)));
        (box.querySelector('[data-do="check"]') as HTMLButtonElement).disabled = !choice.size;
      } else if (b.dataset.do === 'check') evaluate();
      else if (b.dataset.do === 'next') { r.i = (r.i + 1) % r.sequence.length; question(); }
      else if (b.dataset.app) showInDrawing(b.dataset.app);
      else if (b.dataset.read) {
        const target_ = unitOfSection(b.dataset.read);
        if (target_ !== z.unit) open_(target_);
        startImage = false; tabList = 'read';
        part = parts().findIndex((t) => t.id === b.dataset.read);
        update(); right_();
      }
    });
    const switches = levelSwitches(n, levels);
    content.replaceChildren(switches, box);
    content.scrollTop = 0;
  }

  // ------------------------------------------------------------------ right side
  $('e-tabList').addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-r]');
    if (b instanceof HTMLElement) { tabList = (b.dataset.r as typeof tabList); right_(); }
  });
  function right_() {
    if (tabList === 'tryOut' && !withExperiment()) tabList = 'read';
    let step = 0;
    for (const b of $('e-tabList').querySelectorAll('button')) {
      b.setAttribute('aria-selected', String(b.dataset.r === tabList));
      b.hidden = b.dataset.r === 'tryOut' && !withExperiment();
      // the tabs are the steps of the unit; without an experiment there are two
      let number = b.querySelector('.e-step');
      if (!number) { number = document.createElement('span'); number.className = 'e-step'; b.prepend(number); }
      number.textContent = b.hidden ? '' : String((step += 1));
    }
    notesField.hidden = tabList !== 'read';
    content.hidden = tabList === 'read';
    if (tabList === 'tryOut') tryOut();
    else if (tabList === 'check') question();
    else showSection();
  }

  return {
    open: open_,
    /** “Try in the app” of the help page: the experiment in its unit, step “Try”. */
    openExperiment(id: string) {
      const x = EXPERIMENTS.find((e) => e.id === id);
      if (!x) return;
      enlarge(false);
      open_(unitOfExperiment(x));
      startImage = false; // the experiment sets the drawing
      tabList = 'tryOut'; right_();
      card().startIt(id);
    },
    /** Align the view with the state (at every update). */
    reconcile() {
      const n = z.unit;
      body_.classList.toggle('in-unit', n > 0);
      body_.classList.toggle('unit-large', n > 0 && enlarged);
      $('e-large').setAttribute('aria-pressed', String(enlarged));
      if (!n) {
        if (shown) { pullOut(); shown = 0; }
        return;
      }
      if (!shown) indent();
      if (!body_.dataset.unitShow) view('text'); // opened by a link or restored
      showData();
      if (shown !== n) {
        shown = n;
        z.lastUnit = n;
        const e = UNITS[n - 1];
        $('e-title').textContent = e.title;
        $('e-meta').textContent = t(`Einheit ${n} von ${UNITS.length} · Kapitel ${e.chapter}`, `Unit ${n} of ${UNITS.length} · chapter ${e.chapter}`);
        ($('e-back') as HTMLButtonElement).disabled = n === 1;
        ($('e-forward') as HTMLButtonElement).disabled = n === UNITS.length;
        for (const b of unitList.querySelectorAll('button')) b.setAttribute('aria-pressed', String(Number(b.dataset.unit) === n));
        loadNotes();
        right_();
        firstFigure();
      }
    },
  };
}
