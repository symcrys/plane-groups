// The two areas of the app, “Explore” (the drawings with all modes) and “Learn”, and the start page of “Learn”: the 18
// units by chapter with their progress, “Continue”, and the ways to the whole notes and the quiz. The unit itself is in
// unit.ts.

import { t } from '@symcrys/app-kit/js/language.js';
import { candidates, progressFrom } from '@symcrys/app-kit/js/quiz-core.js';
import { $ } from '@symcrys/app-kit/js/page.js';
import { UNITS, unitOfExperiment, questionsPerUnit, progressOfUnit, levelsOfUnit } from './units.ts';
import { EXPERIMENTS } from './help-data.ts';
import { CHAPTERS, STORAGE } from './quiz-chapters.ts';

import type { AppState } from './state.ts';

const QUIZ_PROGRESS = `${STORAGE}-v1`;

export type LearnContext = {
  z: AppState;
  /** Open a unit (unit.ts) */
  openUnit: (n: number) => void;
  update: () => void;
};

export function setUpLearn({ z, openUnit, update }: LearnContext) {
  const home = $('learn-home');
  let visible = false;
  let questions: ReturnType<typeof questionsPerUnit> | null = null;

  const readSnapshot = () => { try { return progressFrom(localStorage.getItem(QUIZ_PROGRESS)); } catch { return progressFrom(null); } };

  const experimentCount = (n: number) => EXPERIMENTS.filter((x) => unitOfExperiment(x) === n).length;

  /** “Read · 2 experiments · 8 questions” and the state of the questions; the questions come once they are loaded. */
  function fill() {
    const snapshot = readSnapshot();
    for (const card of home.querySelectorAll<HTMLElement>('.lh-unit')) {
      const n = Number(card.dataset.unit);
      const experiments = experimentCount(n);
      const all = questions?.get(n) ?? []; // all levels, as the step “Test” of the unit asks them
      const list = questions ? progressOfUnit(all, (key) => Boolean(snapshot.questions[key]?.lastOne)) : null;
      const parts = [t('Lesen', 'Read')];
      if (experiments) parts.push(experiments === 1 ? t('1 Experiment', '1 experiment') : t(`${experiments} Experimente`, `${experiments} experiments`));
      const count = levelsOfUnit(all, () => false).reduce((sum, l) => sum + l.total, 0);
      if (count) parts.push(count === 1 ? t('1 Frage', '1 question') : t(`${count} Fragen`, `${count} questions`));
      (card.querySelector('.lh-meta') as HTMLElement).textContent = parts.join(' · ');
      (card.querySelector('.lh-depth') as HTMLElement).hidden = !list?.inDepth;
      const state = card.querySelector('.lh-state') as HTMLElement;
      const complete = Boolean(list?.total) && list?.done === list?.total;
      state.classList.toggle('done', complete);
      state.innerHTML = !list?.done ? '' : `<span aria-hidden="true">${complete ? '✓' : `${list.done}/${list.total}`}</span><span class="sr">${t(`${list.done} von ${list.total} Fragen richtig beantwortet`, `${list.done} of ${list.total} questions answered correctly`)}</span>`;
    }
  }

  function loadQuestions() {
    if (questions) return;
    Promise.all([import('./quiz-bank.ts'), import('./quiz-gen.ts')]).then(([bank, gen]) => {
      questions = questionsPerUnit(candidates(bank.BANK, gen.GENERATORS));
      fill();
    }).catch(() => { /* without the questions the page still leads to the units */ });
  }

  function draw() {
    const last = z.lastUnit;
    const next = last || 1;
    const unitCard = (n: number) => `<button type="button" class="lh-unit" data-unit="${n}" data-tip="${t('Einheit öffnen.', 'Open the unit.')}">
      <span class="lh-no">${n}</span><span class="lh-title">${UNITS[n - 1].title}<span class="lh-depth" hidden>${t('Vertiefung', 'In depth')}</span></span>
      <span class="lh-state"></span><span class="lh-meta"></span></button>`;
    home.innerHTML = `<h2 class="sr">${t('Lernen', 'Learn')}</h2>
      <div class="lh-top">
        <button type="button" class="lh-go" data-unit="${next}" data-tip="${t('Einheit öffnen.', 'Open the unit.')}"><b>${last ? t('Weiterlernen', 'Continue') : t('Anfangen', 'Start')} ›</b><span>${t('Einheit', 'Unit')} ${next}: ${UNITS[next - 1].title}</span></button>
        <a href="${t('notes.de.html', 'notes.html')}" data-tip="${t('Alle Lesetexte am Stück, auch als PDF.', 'All reading texts in one piece, also as a PDF.')}"><b>${t('Ganzes Skript', 'Whole notes')}</b><span>${t('Alle Lesetexte am Stück, auch als PDF', 'All reading texts in one piece, also as a PDF')}</span></a>
        <a href="quiz.html" data-tip="${t('Fragen aus mehreren Kapiteln.', 'Questions across chapters.')}"><b>${t('Quiz über mehrere Kapitel', 'Quiz across chapters')}</b><span>${t('Gemischte Fragen, etwa zur Prüfungsvorbereitung', 'Mixed questions, e.g. to prepare for an exam')}</span></a>
      </div>
      <div class="lh-chapters">${CHAPTERS.map((k) => `<section class="lh-chapter"><h3><span>${k.no}</span> ${k.short}</h3>${UNITS.map((u, i) => (u.chapter === k.no ? unitCard(i + 1) : '')).join('')}</section>`).join('')}</div>
      <p class="lh-note">${t('Der Stand zählt die zuletzt richtig beantworteten Fragen der Stufen 1 und 2, bei Einheiten zur Vertiefung die der Stufe 3, je Stufe höchstens fünf. Er bleibt auf diesem Gerät.', 'Progress counts the questions of levels 1 and 2 last answered correctly, for in-depth units those of level 3; at most five per level. It stays on this device.')}</p>`;
    fill();
    loadQuestions();
  }

  /** Focus on the first of the elements that can take it (the button pressed has disappeared). */
  const focus = (...selectors: string[]) => {
    for (const sel of selectors) {
      const el = document.querySelector<HTMLElement>(sel);
      if (el?.getClientRects().length) { el.focus(); return; }
    }
  };

  function show(area: 'explore' | 'learn') {
    z.unit = 0;
    z.learn = area === 'learn';
    update();
  }

  $('area-explore').addEventListener('click', () => { if (z.unit || z.learn) show('explore'); });
  $('area-learn').addEventListener('click', () => { if (z.unit || !z.learn) { show('learn'); window.scrollTo({ top: 0 }); } });
  $('e-overview').addEventListener('click', () => {
    const n = z.unit;
    show('learn');
    focus(`.lh-unit[data-unit="${n}"]`);
  });
  $('e-explore').addEventListener('click', () => { show('explore'); focus('#area-explore', '#image-a'); });
  home.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-unit]');
    if (!(b instanceof HTMLElement)) return;
    openUnit(Number(b.dataset.unit));
    window.scrollTo({ top: 0 });
    focus('#e-tabList [data-r="read"]', '#e-overview');
  });
  // progress from another tab (quiz)
  window.addEventListener('storage', () => { if (visible) fill(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted && visible) fill(); }); // back from the quiz

  return {
    /** Align the page with the state (at every update). */
    reconcile() {
      const on = z.learn && !z.unit;
      document.body.classList.toggle('learn-home', on);
      $('area-explore').setAttribute('aria-pressed', String(!z.unit && !z.learn));
      $('area-learn').setAttribute('aria-pressed', String(z.unit > 0 || z.learn));
      home.hidden = !on;
      // “?” from “Learn” leads to what the help says about it
      $('help-open').setAttribute('href', z.unit || z.learn ? 'help.html#learn' : 'help.html');
      if (on && !visible) draw();
      visible = on;
    },
  };
}
