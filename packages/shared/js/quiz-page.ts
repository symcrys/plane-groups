// Quiz-Seite: Auswahl, Fragen mit sofortiger Rückmeldung, Auswertung, Fortschritt im Browser.
// Die Logik steht in quiz-core.ts; Fragen, Generatoren, Kapitel und Bilder liefert die App (initQuiz).
// Stile in css/quiz.css; den Aufbau der Seite (IDs) zeigt vorlagen/quiz.html.

import { LANG, t } from './language.ts';
import {
  LEVELS, candidates, count_, drag, spots, check,
  progressFrom, emptyProgress, noteDown, snapshot,
} from './quiz-core.ts';
import { $, input_, button, limitEnterKey } from './page.ts';

import type { Question, Generator, Chapter, Level, PosedQuestion, ImageOptions, ImageAnswer, Progress } from './quiz-core.ts';
/**
 * Laufendes Quiz: gestellte Fragen, aktuelle Nummer i, gegebene Antworten.
 */
export type Round = { questions: PosedQuestion[], i: number, answers: { key: string, ok: boolean, question: PosedQuestion }[] };

const ALL_LEVELS: Level[] = [1, 2, 3];

/**
 * Quiz einrichten.
 * bank: handgeschriebene Fragen; generatoren: erzeugte Fragen; kapitel: [{ nr, titel, kurz, anker }].
 * speicher: Präfix der Einträge im Browser (<Präfix>-v1 Fortschritt, -entwurf, -lauf); nur nach Leitfaden Abschn. 7 und 8 ändern (Umbenennen verwirft den Lernstand).
 * bild(angabe, alt, opt): SVG (HTML) zu einer Bildangabe; opt.klein für Antwortbilder.
 * app, skript: Seiten der App und des Skripts (Links in der Rückmeldung).
 */
export function initQuiz({ bank, generatorList = [], chapter: chapter, storage: storage, image: image, app = 'index.html', notes: notes = 'notes.html' }: { bank: readonly Question[]; generatorList?: readonly Generator[]; chapter: readonly Chapter[]; storage: string; image: (spec: string, alt: string | undefined, opt: ImageOptions) => string; app?: string; notes?: string }) {
  const CHAPTERS = chapter;
  const PROGRESS = `${storage}-v1`;
  // Elemente der Seite (Aufbau wie in vorlagen/app/quiz.html): $, eingabe, knopf aus page.ts, geprüft
  const inputs = (id: string, sel: string) => ($(id).querySelectorAll(sel) as NodeListOf<HTMLInputElement>);
  const answerButtons = () => ($('answers').querySelectorAll('.answer') as NodeListOf<HTMLButtonElement>);
  /** Zeichenfläche einer Abbildung. */
  const art = (fig: Element) => (fig.querySelector('.fig-art') as HTMLElement);
  /** Kapitel einer Frage (jede Frage gehört zu einem Kapitel der App). */
  const chapterOf = (no_: number) => (CHAPTERS.find((k) => k.no === no_) as Chapter);
  const START = new URLSearchParams(location.search);
  // Ungeprüfte Fragen (Entwürfe): Schalter auf der Startseite, im Browser gemerkt; quiz.html?entwurf schaltet ihn ein
  const DRAFTS_KEY = `${storage}-design`;
  let showDrafts = START.has('draft');
  try { showDrafts = showDrafts || localStorage.getItem(DRAFTS_KEY) === '1'; } catch { /* ohne Speicher weiter */ }
  // Links aus dem Skript („Lernziele prüfen“): quiz.html?kap=4&stufe=1 wählt Kapitel und Stufe vor
  const startKap = (START.get('ch') || '').split(',').map(Number).filter((n) => CHAPTERS.some((k) => k.no === n));
  const startLevel = Number(START.get('level'));
  const REVIEWED = candidates(bank, generatorList, {});
  const ALL = candidates(bank, generatorList, { design: true });
  let CANDIDATES = showDrafts ? ALL : REVIEWED;
  let COUNT = count_(CANDIDATES);
  const BU = ['A', 'B', 'C', 'D', 'E', 'F'];

  // ------------------------------------------------------------------ Fortschritt (localStorage, abgesichert)
  function load() {
    try { return progressFrom(localStorage.getItem(PROGRESS)); } catch { return emptyProgress(); }
  }
  function save(p: Progress) {
    try { localStorage.setItem(PROGRESS, JSON.stringify(p)); } catch { /* ohne Speicher weiter */ }
  }
  let progress = load();

  // ------------------------------------------------------------------ Auswahl
  const choice = { level: ALL_LEVELS.find((s) => s === startLevel) ?? 1, n: 10 };

  function count(level: Level, ch: number[] | null) {
    let n = 0;
    for (const k of CHAPTERS) if (!ch || ch.includes(k.no)) for (const s of ALL_LEVELS) if (s <= level) n += COUNT[k.no]?.[s] || 0;
    return n;
  }

  function showLevels() {
    const box = $('levels');
    box.innerHTML = '';
    for (const s of ALL_LEVELS) {
      const owned = CHAPTERS.reduce((n, k) => n + (COUNT[k.no]?.[s] || 0), 0);
      const lab = document.createElement('label');
      lab.className = 'level';
      lab.innerHTML = t(`<input type="radio" name="stufe" value="${s}"${owned ? '' : ' disabled'}>
        <span class="no">Stufe ${s}</span><b>${LEVELS[s].name}</b><span class="t">${LEVELS[s].text}</span>
        <span class="n">${owned ? `${owned} ${owned === 1 ? 'Frage' : 'Fragen'}${s > 1 ? `, dazu die der Stufe${s > 2 ? 'n 1 und 2' : ' 1'}` : ''}` : 'folgt'}</span>`, `<input type="radio" name="stufe" value="${s}"${owned ? '' : ' disabled'}>
        <span class="no">Level ${s}</span><b>${LEVELS[s].name}</b><span class="t">${LEVELS[s].text}</span>
        <span class="n">${owned ? `${owned} ${owned === 1 ? 'question' : 'questions'}${s > 1 ? `, plus those of level${s > 2 ? 's 1 and 2' : ' 1'}` : ''}` : 'to come'}</span>`);
      box.append(lab);
    }
    if (!CHAPTERS.some((k) => COUNT[k.no]?.[choice.level])) choice.level = ALL_LEVELS.find((s) => CHAPTERS.some((k) => COUNT[k.no]?.[s])) || 1;
    inputs('levels', `input[value="${choice.level}"]`)[0].checked = true;
  }

  /** Schalter „Auch ungeprüfte Fragen zeigen“: Kandidaten, Zählungen und Auswahl neu. */
  function showDesign() {
    const n = ALL.length - REVIEWED.length;
    $('preview').hidden = n === 0;
    input_('design-switch').checked = showDrafts;
    $('design-note').textContent = t(`${n} ${n === 1 ? 'Frage ist' : 'Fragen sind'} noch nicht fachlich durchgesehen; im Quiz tragen sie die Markierung „Entwurf“.`, `${n} ${n === 1 ? 'question has' : 'questions have'} not yet been reviewed for content; in the quiz they are marked “Draft”.`);
    CANDIDATES = showDrafts ? ALL : REVIEWED;
    COUNT = count_(CANDIDATES);
    $('empty').hidden = CANDIDATES.length > 0;
    $('selection').hidden = !CANDIDATES.length;
    if (CANDIDATES.length) { showLevels(); showChapters(); }
    showSnapshot();
  }

  function showChapters() {
    const box = $('chapter');
    const previous = new Set([...inputs('chapter', 'input:checked')].map((i) => Number(i.value)));
    if (!box.children.length) startKap.forEach((n) => previous.add(n));
    box.innerHTML = '';
    for (const k of CHAPTERS) {
      const n = count(choice.level, [k.no]);
      const lab = document.createElement('label');
      lab.className = 'chip';
      lab.title = k.title;
      const an = n > 0 && (!previous.size || previous.has(k.no));
      lab.innerHTML = `<input type="checkbox" value="${k.no}"${n ? '' : ' disabled'}${an ? ' checked' : ''}> ${k.no} ${k.short} <small>${n ? n : t('folgt', 'to come')}</small>`;
      box.append(lab);
    }
    // Vorgewähltes Kapitel ohne Fragen in dieser Stufe: alle Kapitel mit Fragen wählen
    if (!box.querySelector('input:checked')) inputs('chapter', 'input:not(:disabled)').forEach((i) => { i.checked = true; });
    updateStart();
  }

  function selectedChapters() {
    return [...inputs('chapter', 'input:checked')].map((i) => Number(i.value));
  }

  function updateStart() {
    const ch = selectedChapters();
    button('go').disabled = !ch.length || !count(choice.level, ch);
  }

  /** Stand je Kapitel für die gewählte Stufe (mit den niedrigeren), gezählt wie in der Auswahl darüber. */
  function showSnapshot() {
    const st = snapshot(CANDIDATES.filter((k) => k.level <= choice.level), progress);
    $('snapshot-level').textContent = choice.level === 1 ? t('Stufe 1', 'Level 1') : t(`Stufen 1–${choice.level}`, `Levels 1–${choice.level}`);
    const ul = $('snapshot');
    ul.innerHTML = '';
    for (const k of CHAPTERS) {
      const s = st[k.no];
      if (!s) continue;
      const li = document.createElement('li');
      li.innerHTML = t(`<span>${k.no} ${k.title}</span><span class="bar"><i style="width:${(100 * s.correct) / s.total}%"></i></span><span class="z">${s.correct} von ${s.total}</span>`, `<span>${k.no} ${k.title}</span><span class="bar"><i style="width:${(100 * s.correct) / s.total}%"></i></span><span class="z">${s.correct} of ${s.total}</span>`);
      ul.append(li);
    }
    $('snapshot-card').hidden = !ul.children.length;
  }

  // ------------------------------------------------------------------ Laufendes Quiz (nur dieser Tab)
  // Das laufende Quiz übersteht so ein Neuladen, den Zurück-Knopf und einen Abstecher in App oder Skript im selben
  // Tab (z. B. über die Links im Kopf). Es gilt nur für diesen Tab und endet mit der Auswertung.
  const RUN = `${storage}-run`;
  function saveRun() {
    try { sessionStorage.setItem(RUN, JSON.stringify({ v: 1, lang: LANG, roundNo, selected: [...selected], answered })); } catch { /* ohne Speicher weiter */ }
  }
  function deleteRun() {
    try { sessionStorage.removeItem(RUN); } catch { /* ohne Speicher weiter */ }
  }
  function loadRun() {
    try {
      const l: { v: 1, lang: string, roundNo: Round, selected: number[], answered: boolean } | null = JSON.parse((sessionStorage.getItem(RUN) as string)); // nichts gespeichert: null
      const r = l?.roundNo;
      // die Fragen sind mit ihren Texten gespeichert: nach einem Sprachwechsel beginnt das Quiz neu
      if (l?.v !== 1 || l.lang !== LANG || !Array.isArray(r?.questions) || !Array.isArray(r.answers) || !(r.i >= 0 && r.i < r.questions.length)) return null;
      return l;
    } catch { return null; }
  }

  // ------------------------------------------------------------------ Ablauf
  let roundNo: Round | null = null;

  function startRun(only: string[] | null = null) {
    const ch = only ? null : selectedChapters();
    const selection = drag(CANDIDATES, { level: only ? 3 : choice.level, chapter: ch, n: only ? only.length : choice.n, progress, only: only });
    if (!selection.length) return;
    roundNo = { questions: selection.map((k) => spots(k)), i: 0, answers: [] };
    view('question-view');
    showQuestion();
    saveRun();
  }

  function view(id: string) {
    for (const v of ['start', 'question-view', 'end']) $(v).hidden = v !== id;
    window.scrollTo({ top: 0 });
  }

  /**
   * Ein Knopf, der mit seiner Handlung verschwindet, gibt den Fokus weiter (Leitfaden Abschn. 5.4): auf den Anfang
   * dessen, was jetzt da ist, eine Überschrift oder die Frage. Nicht auf einen Knopf, sonst würde ein zweites Drücken der
   * Eingabetaste gleich antworten oder ein neues Quiz starten.
   */
  function focusAfter(id: string, action: () => void) {
    const a = document.activeElement;
    action();
    if (a && a !== document.body && a.getClientRects().length) return;
    const target_ = $(id);
    target_.tabIndex = -1;
    target_.focus({ preventScroll: true });
  }

  /**
   * Abbildung einer Bildangabe (SVG als HTML), gezeichnet von der App.
 */
  const imageSVG = (spec: string, alt: string | undefined, opt: ImageOptions = {}) => image(spec, alt, opt);

  /** Antworten sind Bilder (Fragetypen „text-bild“ und „bild-bild“). */
  const imageAnswers = (q: Question) => q.type === 'text-image' || q.type === 'image-image';

  let selected: Set<number> = new Set();
  let answered = false;

  function showQuestion() {
    if (!roundNo) return;
    const q = roundNo.questions[roundNo.i];
    const ch = chapterOf(q.chapter);
    selected = new Set();
    answered = false;
    $('continue').style.width = `${(100 * roundNo.i) / roundNo.questions.length}%`;
    $('counter').textContent = t(`Frage ${roundNo.i + 1} von ${roundNo.questions.length}`, `Question ${roundNo.i + 1} of ${roundNo.questions.length}`);
    $('tag-ch').textContent = t(`Kap. ${ch.no} · ${ch.title}`, `Ch. ${ch.no} · ${ch.title}`);
    $('tag-level').textContent = t(`Stufe ${q.level}`, `Level ${q.level}`);
    $('tag-design').hidden = q.status === 'reviewed';
    $('question').innerHTML = q.question;
    const mehr = q.type === 'multiple' || q.correct.length > 1;
    $('multiple').hidden = !mehr;
    $('check').hidden = !mehr;
    button('check').disabled = true;
    const fig = $('image');
    fig.hidden = !q.image;
    if (q.image) art(fig).innerHTML = imageSVG(q.image, q.imageAlt, q.imageOpt);
    const ul = $('answers');
    ul.className = `answers${mehr ? ' multiple' : ''}${imageAnswers(q) ? ' images' : ''}`;
    ul.innerHTML = '';
    q.answers.forEach((a, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'answer';
      b.dataset.i = String(i);
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = imageAnswers(q)
        ? `<span class="bu">${BU[i]}</span><div class="fig-art">${imageSVG((a as ImageAnswer).app, (a as ImageAnswer).alt, { ...q.imageOpt, small: true })}</div>`
        : `<span class="bu">${BU[i]}</span><span>${a}</span>`;
      b.addEventListener('click', () => choose(i));
      li.append(b);
      ul.append(li);
    });
    $('feedback').hidden = true;
    $('next').textContent = roundNo.i + 1 < roundNo.questions.length ? t('Weiter', 'Next') : t('Zur Auswertung', 'To the results');
  }

  function choose(i: number) {
    if (answered || !roundNo) return;
    const q = roundNo.questions[roundNo.i];
    const mehr = q.type === 'multiple' || q.correct.length > 1;
    if (!mehr) { selected = new Set([i]); evaluate(); return; }
    if (selected.has(i)) selected.delete(i); else selected.add(i);
    for (const b of answerButtons()) b.setAttribute('aria-pressed', String(selected.has(Number(b.dataset.i))));
    button('check').disabled = !selected.size;
    saveRun();
  }

  function evaluate() {
    if (!roundNo) return;
    const q = roundNo.questions[roundNo.i];
    answered = true;
    const ok = check(q, [...selected]);
    roundNo.answers.push({ key: q.key, ok, question: q });
    noteDown(progress, q.key, ok);
    save(progress);
    showFeedback(q, ok);
    saveRun();
    $('next').focus({ preventScroll: true });
    $('feedback').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /**
   * Markierung der Antworten und Rückmeldung (auch beim Wiederherstellen eines laufenden Quiz).
 */
  function showFeedback(q: PosedQuestion, ok: boolean) {
    if (!roundNo) return;
    for (const b of answerButtons()) {
      const i = Number(b.dataset.i);
      const r = q.correct.includes(i);
      b.disabled = true;
      b.setAttribute('aria-pressed', String(selected.has(i)));
      if (r && selected.has(i)) b.classList.add('correct');
      else if (r) b.classList.add('correct', 'missed');
      else if (selected.has(i)) b.classList.add('wrong');
    }
    $('check').hidden = true;
    const part = !ok && q.correct.some((i) => selected.has(i));
    $('verdict').textContent = ok ? t('Richtig.', 'Right.') : part ? t('Teilweise richtig.', 'Partly right.') : t('Nicht richtig.', 'Not right.');
    $('feedback').classList.toggle('wrong', !ok);
    // Hinweise zu den gewählten falschen Antworten und zu verpassten richtigen
    const why = [];
    for (const i of [...selected].sort()) {
      if (!q.correct.includes(i) && q.notes_?.[i]) why.push(`<p><b>${BU[i]}:</b> ${q.notes_[i]}</p>`);
    }
    const missed = q.correct.filter((i) => !selected.has(i));
    if (!ok && missed.length) why.push(t(`<p>Richtig ${missed.length === 1 ? 'ist' : 'sind'} ${missed.map((i) => BU[i]).join(' und ')}${q.correct.length > missed.length ? ' ebenfalls' : ''}.</p>`, `<p>${missed.map((i) => BU[i]).join(' and ')} ${missed.length === 1 ? 'is' : 'are'}${q.correct.length > missed.length ? ' also' : ''} correct.</p>`));
    $('reasons').innerHTML = why.join('');
    $('explanation').innerHTML = q.explanation;
    const ch = chapterOf(q.chapter);
    // Lernziel der Frage (wörtlich aus dem Skript), damit sich die Frage einordnen lässt
    $('learningGoal').hidden = !q.learningGoal;
    $('learningGoal').innerHTML = q.learningGoal ? t(`<b>Lernziel (Kap. ${ch.no}):</b> ${q.learningGoal}`, `<b>Learning goal (ch. ${ch.no}):</b> ${q.learningGoal}`) : '';
    const links = [t(`<a href="${notes}#${q.notes || ch.anchor}" target="_blank" rel="noopener" title="Öffnet in einem neuen Tab; das Quiz bleibt hier offen">Im Skript nachlesen</a>`, `<a href="${notes}#${q.notes || ch.anchor}" target="_blank" rel="noopener" title="Opens in a new tab; the quiz stays open here">Read about it in the notes</a>`)];
    if (q.app) links.push(t(`<a href="${app}${q.app}" target="_blank" rel="noopener" title="Öffnet in einem neuen Tab; das Quiz bleibt hier offen">In der App öffnen</a>`, `<a href="${app}${q.app}" target="_blank" rel="noopener" title="Opens in a new tab; the quiz stays open here">Open in the app</a>`));
    $('links').innerHTML = links.join('');
    $('source').textContent = t(`Quelle: ${q.source}`, `Source: ${q.source}`);
    $('feedback').hidden = false;
    $('continue').style.width = `${(100 * (roundNo.i + 1)) / roundNo.questions.length}%`;
  }

  function next_() {
    if (!roundNo) return;
    if (roundNo.i + 1 < roundNo.questions.length) { roundNo.i += 1; showQuestion(); view('question-view'); saveRun(); return; }
    showEnd();
  }

  function showEnd() {
    if (!roundNo) return;
    const a = roundNo.answers;
    const r = a.filter((x) => x.ok).length;
    $('result').textContent = t(`${r} von ${a.length} richtig`, `${r} of ${a.length} right`);
    const ul = $('end-ch');
    ul.innerHTML = '';
    for (const k of CHAPTERS) {
      const ak = a.filter((x) => x.question.chapter === k.no);
      if (!ak.length) continue;
      const rk = ak.filter((x) => x.ok).length;
      const li = document.createElement('li');
      li.innerHTML = t(`<span>${k.no} ${k.title}</span><span class="bar"><i style="width:${(100 * rk) / ak.length}%"></i></span><span class="z">${rk} von ${ak.length}</span>`, `<span>${k.no} ${k.title}</span><span class="bar"><i style="width:${(100 * rk) / ak.length}%"></i></span><span class="z">${rk} of ${ak.length}</span>`);
      ul.append(li);
    }
    const wrong = a.filter((x) => !x.ok);
    const ol = $('wrongList');
    ol.innerHTML = '';
    for (const x of wrong) {
      const ch = chapterOf(x.question.chapter);
      const li = document.createElement('li');
      li.innerHTML = t(`${x.question.question} <a href="${notes}#${x.question.notes || ch.anchor}" target="_blank" rel="noopener" title="Öffnet in einem neuen Tab; das Quiz bleibt hier offen">Skript →</a>`, `${x.question.question} <a href="${notes}#${x.question.notes || ch.anchor}" target="_blank" rel="noopener" title="Opens in a new tab; the quiz stays open here">Notes →</a>`);
      ol.append(li);
    }
    $('wrong-card').hidden = !wrong.length;
    $('retry').hidden = !wrong.length;
    deleteRun();
    view('end');
    showSnapshot();
  }

  /** Ein laufendes Quiz dieses Tabs fortsetzen, an derselben Frage und mit der gegebenen Antwort. */
  function restore() {
    const l = loadRun();
    if (!l) return;
    const r = l.roundNo;
    roundNo = r;
    view('question-view');
    showQuestion();
    selected = new Set(l.selected);
    const q = r.questions[r.i];
    const lastOne = r.answers[r.answers.length - 1];
    if (l.answered && lastOne?.key === q.key) {
      answered = true;
      showFeedback(q, lastOne.ok);
    } else {
      for (const b of answerButtons()) b.setAttribute('aria-pressed', String(selected.has(Number(b.dataset.i))));
      button('check').disabled = !selected.size;
    }
  }

  // ------------------------------------------------------------------ Start
  limitEnterKey(); // sonst überspringt eine gehaltene Taste die Rückmeldung: Nach der Antwort steht der Fokus auf „Weiter“
  showDesign();
  $('design-switch').addEventListener('change', (e) => {
    showDrafts = (e.target as HTMLInputElement).checked;
    try { localStorage.setItem(DRAFTS_KEY, showDrafts ? '1' : '0'); } catch { /* ohne Speicher weiter */ }
    showDesign();
  });
  $('levels').addEventListener('change', (e) => { choice.level = (Number((e.target as HTMLInputElement).value) as Level); showChapters(); showSnapshot(); });
  $('chapter').addEventListener('change', updateStart);
  $('selection').addEventListener('change', (e) => { const t = (e.target as HTMLInputElement); if (t.name === 'count') choice.n = Number(t.value); });
  $('selection').addEventListener('submit', (e) => { e.preventDefault(); focusAfter('question', () => startRun()); });
  $('check').addEventListener('click', evaluate);
  const nextOne = () => focusAfter(roundNo && roundNo.i + 1 < roundNo.questions.length ? 'question' : 'result', next_);
  $('next').addEventListener('click', nextOne);
  $('cancel').addEventListener('click', () => {
    if (roundNo?.answers.length) focusAfter('result', showEnd);
    else focusAfter('start-title', () => { deleteRun(); view('start'); showSnapshot(); });
  });
  $('fresh').addEventListener('click', () => focusAfter('start-title', () => { view('start'); showSnapshot(); }));
  $('retry').addEventListener('click', () => focusAfter('question', () => { if (roundNo) startRun(roundNo.answers.filter((x) => !x.ok).map((x) => x.key)); }));
  restore();
  $('reset').addEventListener('click', () => {
    if (!confirm(t('Den gespeicherten Stand für alle Fragen löschen?', 'Delete the saved progress for all questions?'))) return;
    progress = emptyProgress();
    save(progress);
    showSnapshot();
  });
  // Tastatur: 1–6 bzw. A–F wählt, Enter prüft oder geht weiter
  document.addEventListener('keydown', (e) => {
    if ($('question-view').hidden || !roundNo || e.ctrlKey || e.metaKey || e.altKey) return;
    const target_ = (e.target as Element);
    if (target_.closest('a, input, textarea, select')) return;
    const q = roundNo.questions[roundNo.i];
    let i = '123456'.indexOf(e.key);
    if (i < 0) i = 'abcdef'.indexOf(e.key.toLowerCase());
    if (i >= 0 && i < q.answers.length && !answered && e.key.length === 1) { e.preventDefault(); choose(i); return; }
    if (e.key === 'Enter' && !target_.closest('button')) {
      if (answered) { e.preventDefault(); nextOne(); }
      else if (selected.size && !$('check').hidden) { e.preventDefault(); evaluate(); }
    }
  });
  // Farbschema gewechselt: Bilder der aktuellen Frage mit den neuen Farben neu zeichnen
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if ($('question-view').hidden || !roundNo) return;
    const q = roundNo.questions[roundNo.i];
    if (q.image) art($('image')).innerHTML = imageSVG(q.image, q.imageAlt, q.imageOpt);
    if (imageAnswers(q)) {
      const images = (q.answers as ImageAnswer[]);
      $('answers').querySelectorAll('.answer .fig-art').forEach((el, i) => { el.innerHTML = imageSVG(images[i].app, images[i].alt, { ...q.imageOpt, small: true }); });
    }
  });
}
