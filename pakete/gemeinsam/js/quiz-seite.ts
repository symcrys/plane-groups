// Quiz-Seite: Auswahl, Fragen mit sofortiger Rückmeldung, Auswertung, Fortschritt im Browser.
// Die Logik steht in quiz-core.ts; Fragen, Generatoren, Kapitel und Bilder liefert die App (initQuiz).
// Stile in css/quiz.css; den Aufbau der Seite (IDs) zeigt vorlagen/quiz.html.

import { LANG, t } from './language.ts';
import {
  LEVELS, candidates, count_, drag, spots, check,
  progressFrom, emptyProgress, noteDown, snapshot,
} from './quiz-core.ts';
import { $, input_, button, limitEnterKey } from './seite.ts';

import type { Question, Generator, Chapter, Level, PosedQuestion, ImageOptions, ImageAnswer, Progress } from './quiz-core.ts';
/**
 * Laufendes Quiz: gestellte Fragen, aktuelle Nummer i, gegebene Antworten.
 */
export type Runde = { fragen: PosedQuestion[], i: number, antworten: { key: string, ok: boolean, frage: PosedQuestion }[] };

const ALL_LEVELS: Level[] = [1, 2, 3];

/**
 * Quiz einrichten.
 * bank: handgeschriebene Fragen; generatoren: erzeugte Fragen; kapitel: [{ nr, titel, kurz, anker }].
 * speicher: Präfix der Einträge im Browser (<Präfix>-v1 Fortschritt, -entwurf, -lauf); nur nach Leitfaden Abschn. 7 und 8 ändern (Umbenennen verwirft den Lernstand).
 * bild(angabe, alt, opt): SVG (HTML) zu einer Bildangabe; opt.klein für Antwortbilder.
 * app, skript: Seiten der App und des Skripts (Links in der Rückmeldung).
 */
export function initQuiz({ bank, generatorList = [], kapitel: chapter, speicher: storage, bild: image, app = 'index.html', skript: notes = 'skript.html' }: { bank: readonly Question[]; generatorList?: readonly Generator[]; kapitel: readonly Chapter[]; speicher: string; bild: (spec: string, alt: string | undefined, opt: ImageOptions) => string; app?: string; skript?: string }) {
  const CHAPTERS = chapter;
  const PROGRESS = `${storage}-v1`;
  // Elemente der Seite (Aufbau wie in vorlagen/app/quiz.html): $, eingabe, knopf aus seite.ts, geprüft
  const inputs = (id: string, sel: string) => ($(id).querySelectorAll(sel) as NodeListOf<HTMLInputElement>);
  const answerButtons = () => ($('antworten').querySelectorAll('.antwort') as NodeListOf<HTMLButtonElement>);
  /** Zeichenfläche einer Abbildung. */
  const art = (fig: Element) => (fig.querySelector('.fig-art') as HTMLElement);
  /** Kapitel einer Frage (jede Frage gehört zu einem Kapitel der App). */
  const chapterOf = (no_: number) => (CHAPTERS.find((k) => k.nr === no_) as Chapter);
  const START = new URLSearchParams(location.search);
  // Ungeprüfte Fragen (Entwürfe): Schalter auf der Startseite, im Browser gemerkt; quiz.html?entwurf schaltet ihn ein
  const DRAFTS_KEY = `${storage}-entwurf`;
  let showDrafts = START.has('entwurf');
  try { showDrafts = showDrafts || localStorage.getItem(DRAFTS_KEY) === '1'; } catch { /* ohne Speicher weiter */ }
  // Links aus dem Skript („Lernziele prüfen“): quiz.html?kap=4&stufe=1 wählt Kapitel und Stufe vor
  const startKap = (START.get('kap') || '').split(',').map(Number).filter((n) => CHAPTERS.some((k) => k.nr === n));
  const startStufe = Number(START.get('stufe'));
  const REVIEWED = candidates(bank, generatorList, {});
  const ALL = candidates(bank, generatorList, { entwurf: true });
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
  const choice = { stufe: ALL_LEVELS.find((s) => s === startStufe) ?? 1, n: 10 };

  function count(level: Level, ch: number[] | null) {
    let n = 0;
    for (const k of CHAPTERS) if (!ch || ch.includes(k.nr)) for (const s of ALL_LEVELS) if (s <= level) n += COUNT[k.nr]?.[s] || 0;
    return n;
  }

  function showLevels() {
    const box = $('stufen');
    box.innerHTML = '';
    for (const s of ALL_LEVELS) {
      const owned = CHAPTERS.reduce((n, k) => n + (COUNT[k.nr]?.[s] || 0), 0);
      const lab = document.createElement('label');
      lab.className = 'stufe';
      lab.innerHTML = t(`<input type="radio" name="stufe" value="${s}"${owned ? '' : ' disabled'}>
        <span class="nr">Stufe ${s}</span><b>${LEVELS[s].name}</b><span class="t">${LEVELS[s].text}</span>
        <span class="n">${owned ? `${owned} ${owned === 1 ? 'Frage' : 'Fragen'}${s > 1 ? `, dazu die der Stufe${s > 2 ? 'n 1 und 2' : ' 1'}` : ''}` : 'folgt'}</span>`, `<input type="radio" name="stufe" value="${s}"${owned ? '' : ' disabled'}>
        <span class="nr">Level ${s}</span><b>${LEVELS[s].name}</b><span class="t">${LEVELS[s].text}</span>
        <span class="n">${owned ? `${owned} ${owned === 1 ? 'question' : 'questions'}${s > 1 ? `, plus those of level${s > 2 ? 's 1 and 2' : ' 1'}` : ''}` : 'to come'}</span>`);
      box.append(lab);
    }
    if (!CHAPTERS.some((k) => COUNT[k.nr]?.[choice.stufe])) choice.stufe = ALL_LEVELS.find((s) => CHAPTERS.some((k) => COUNT[k.nr]?.[s])) || 1;
    inputs('stufen', `input[value="${choice.stufe}"]`)[0].checked = true;
  }

  /** Schalter „Auch ungeprüfte Fragen zeigen“: Kandidaten, Zählungen und Auswahl neu. */
  function showDesign() {
    const n = ALL.length - REVIEWED.length;
    $('vorschau').hidden = n === 0;
    input_('entwurf-schalter').checked = showDrafts;
    $('entwurf-hinweis').textContent = t(`${n} ${n === 1 ? 'Frage ist' : 'Fragen sind'} noch nicht fachlich durchgesehen; im Quiz tragen sie die Markierung „Entwurf“.`, `${n} ${n === 1 ? 'question has' : 'questions have'} not yet been reviewed for content; in the quiz they are marked “Draft”.`);
    CANDIDATES = showDrafts ? ALL : REVIEWED;
    COUNT = count_(CANDIDATES);
    $('leer').hidden = CANDIDATES.length > 0;
    $('auswahl').hidden = !CANDIDATES.length;
    if (CANDIDATES.length) { showLevels(); showChapters(); }
    showSnapshot();
  }

  function showChapters() {
    const box = $('kapitel');
    const previous = new Set([...inputs('kapitel', 'input:checked')].map((i) => Number(i.value)));
    if (!box.children.length) startKap.forEach((n) => previous.add(n));
    box.innerHTML = '';
    for (const k of CHAPTERS) {
      const n = count(choice.stufe, [k.nr]);
      const lab = document.createElement('label');
      lab.className = 'chip';
      lab.title = k.titel;
      const an = n > 0 && (!previous.size || previous.has(k.nr));
      lab.innerHTML = `<input type="checkbox" value="${k.nr}"${n ? '' : ' disabled'}${an ? ' checked' : ''}> ${k.nr} ${k.short} <small>${n ? n : t('folgt', 'to come')}</small>`;
      box.append(lab);
    }
    // Vorgewähltes Kapitel ohne Fragen in dieser Stufe: alle Kapitel mit Fragen wählen
    if (!box.querySelector('input:checked')) inputs('kapitel', 'input:not(:disabled)').forEach((i) => { i.checked = true; });
    updateStart();
  }

  function selectedChapters() {
    return [...inputs('kapitel', 'input:checked')].map((i) => Number(i.value));
  }

  function updateStart() {
    const ch = selectedChapters();
    button('los').disabled = !ch.length || !count(choice.stufe, ch);
  }

  /** Stand je Kapitel für die gewählte Stufe (mit den niedrigeren), gezählt wie in der Auswahl darüber. */
  function showSnapshot() {
    const st = snapshot(CANDIDATES.filter((k) => k.stufe <= choice.stufe), progress);
    $('stand-stufe').textContent = choice.stufe === 1 ? t('Stufe 1', 'Level 1') : t(`Stufen 1–${choice.stufe}`, `Levels 1–${choice.stufe}`);
    const ul = $('stand');
    ul.innerHTML = '';
    for (const k of CHAPTERS) {
      const s = st[k.nr];
      if (!s) continue;
      const li = document.createElement('li');
      li.innerHTML = t(`<span>${k.nr} ${k.titel}</span><span class="bar"><i style="width:${(100 * s.richtig) / s.total}%"></i></span><span class="z">${s.richtig} von ${s.total}</span>`, `<span>${k.nr} ${k.titel}</span><span class="bar"><i style="width:${(100 * s.richtig) / s.total}%"></i></span><span class="z">${s.richtig} of ${s.total}</span>`);
      ul.append(li);
    }
    $('stand-card').hidden = !ul.children.length;
  }

  // ------------------------------------------------------------------ Laufendes Quiz (nur dieser Tab)
  // Das laufende Quiz übersteht so ein Neuladen, den Zurück-Knopf und einen Abstecher in App oder Skript im selben
  // Tab (z. B. über die Links im Kopf). Es gilt nur für diesen Tab und endet mit der Auswertung.
  const RUN = `${storage}-lauf`;
  function saveRun() {
    try { sessionStorage.setItem(RUN, JSON.stringify({ v: 1, lang: LANG, roundNo, selected: [...selected], answered })); } catch { /* ohne Speicher weiter */ }
  }
  function deleteRun() {
    try { sessionStorage.removeItem(RUN); } catch { /* ohne Speicher weiter */ }
  }
  function loadRun() {
    try {
      const l: { v: 1, lang: string, roundNo: Runde, selected: number[], answered: boolean } | null = JSON.parse((sessionStorage.getItem(RUN) as string)); // nichts gespeichert: null
      const r = l?.roundNo;
      // die Fragen sind mit ihren Texten gespeichert: nach einem Sprachwechsel beginnt das Quiz neu
      if (l?.v !== 1 || l.lang !== LANG || !Array.isArray(r?.fragen) || !Array.isArray(r.antworten) || !(r.i >= 0 && r.i < r.fragen.length)) return null;
      return l;
    } catch { return null; }
  }

  // ------------------------------------------------------------------ Ablauf
  let roundNo: Runde | null = null;

  function startRun(only: string[] | null = null) {
    const ch = only ? null : selectedChapters();
    const selection = drag(CANDIDATES, { stufe: only ? 3 : choice.stufe, kapitel: ch, n: only ? only.length : choice.n, progress, nur: only });
    if (!selection.length) return;
    roundNo = { fragen: selection.map((k) => spots(k)), i: 0, antworten: [] };
    view('frage-view');
    showQuestion();
    saveRun();
  }

  function view(id: string) {
    for (const v of ['start', 'frage-view', 'ende']) $(v).hidden = v !== id;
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
  const imageAnswers = (q: Question) => q.typ === 'text-bild' || q.typ === 'bild-bild';

  let selected: Set<number> = new Set();
  let answered = false;

  function showQuestion() {
    if (!roundNo) return;
    const q = roundNo.fragen[roundNo.i];
    const ch = chapterOf(q.kapitel);
    selected = new Set();
    answered = false;
    $('fort').style.width = `${(100 * roundNo.i) / roundNo.fragen.length}%`;
    $('zaehler').textContent = t(`Frage ${roundNo.i + 1} von ${roundNo.fragen.length}`, `Question ${roundNo.i + 1} of ${roundNo.fragen.length}`);
    $('tag-kap').textContent = t(`Kap. ${ch.nr} · ${ch.titel}`, `Ch. ${ch.nr} · ${ch.titel}`);
    $('tag-stufe').textContent = t(`Stufe ${q.stufe}`, `Level ${q.stufe}`);
    $('tag-entwurf').hidden = q.status === 'geprüft';
    $('frage').innerHTML = q.frage;
    const mehr = q.typ === 'mehrfach' || q.richtig.length > 1;
    $('mehrfach').hidden = !mehr;
    $('pruefen').hidden = !mehr;
    button('pruefen').disabled = true;
    const fig = $('bild');
    fig.hidden = !q.bild;
    if (q.bild) art(fig).innerHTML = imageSVG(q.bild, q.imageAlt, q.imageOpt);
    const ul = $('antworten');
    ul.className = `antworten${mehr ? ' mehrfach' : ''}${imageAnswers(q) ? ' bilder' : ''}`;
    ul.innerHTML = '';
    q.antworten.forEach((a, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'antwort';
      b.dataset.i = String(i);
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = imageAnswers(q)
        ? `<span class="bu">${BU[i]}</span><div class="fig-art">${imageSVG((a as ImageAnswer).app, (a as ImageAnswer).alt, { ...q.imageOpt, small: true })}</div>`
        : `<span class="bu">${BU[i]}</span><span>${a}</span>`;
      b.addEventListener('click', () => choose(i));
      li.append(b);
      ul.append(li);
    });
    $('rueck').hidden = true;
    $('weiter').textContent = roundNo.i + 1 < roundNo.fragen.length ? t('Weiter', 'Next') : t('Zur Auswertung', 'To the results');
  }

  function choose(i: number) {
    if (answered || !roundNo) return;
    const q = roundNo.fragen[roundNo.i];
    const mehr = q.typ === 'mehrfach' || q.richtig.length > 1;
    if (!mehr) { selected = new Set([i]); evaluate(); return; }
    if (selected.has(i)) selected.delete(i); else selected.add(i);
    for (const b of answerButtons()) b.setAttribute('aria-pressed', String(selected.has(Number(b.dataset.i))));
    button('pruefen').disabled = !selected.size;
    saveRun();
  }

  function evaluate() {
    if (!roundNo) return;
    const q = roundNo.fragen[roundNo.i];
    answered = true;
    const ok = check(q, [...selected]);
    roundNo.antworten.push({ key: q.key, ok, frage: q });
    noteDown(progress, q.key, ok);
    save(progress);
    showFeedback(q, ok);
    saveRun();
    $('weiter').focus({ preventScroll: true });
    $('rueck').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /**
   * Markierung der Antworten und Rückmeldung (auch beim Wiederherstellen eines laufenden Quiz).
 */
  function showFeedback(q: PosedQuestion, ok: boolean) {
    if (!roundNo) return;
    for (const b of answerButtons()) {
      const i = Number(b.dataset.i);
      const r = q.richtig.includes(i);
      b.disabled = true;
      b.setAttribute('aria-pressed', String(selected.has(i)));
      if (r && selected.has(i)) b.classList.add('richtig');
      else if (r) b.classList.add('richtig', 'verpasst');
      else if (selected.has(i)) b.classList.add('falsch');
    }
    $('pruefen').hidden = true;
    const part = !ok && q.richtig.some((i) => selected.has(i));
    $('urteil').textContent = ok ? t('Richtig.', 'Right.') : part ? t('Teilweise richtig.', 'Partly right.') : t('Nicht richtig.', 'Not right.');
    $('rueck').classList.toggle('falsch', !ok);
    // Hinweise zu den gewählten falschen Antworten und zu verpassten richtigen
    const why = [];
    for (const i of [...selected].sort()) {
      if (!q.richtig.includes(i) && q.notes_?.[i]) why.push(`<p><b>${BU[i]}:</b> ${q.notes_[i]}</p>`);
    }
    const missed = q.richtig.filter((i) => !selected.has(i));
    if (!ok && missed.length) why.push(t(`<p>Richtig ${missed.length === 1 ? 'ist' : 'sind'} ${missed.map((i) => BU[i]).join(' und ')}${q.richtig.length > missed.length ? ' ebenfalls' : ''}.</p>`, `<p>${missed.map((i) => BU[i]).join(' and ')} ${missed.length === 1 ? 'is' : 'are'}${q.richtig.length > missed.length ? ' also' : ''} correct.</p>`));
    $('warum').innerHTML = why.join('');
    $('erklaerung').innerHTML = q.erklaerung;
    const ch = chapterOf(q.kapitel);
    // Lernziel der Frage (wörtlich aus dem Skript), damit sich die Frage einordnen lässt
    $('lernziel').hidden = !q.lernziel;
    $('lernziel').innerHTML = q.lernziel ? t(`<b>Lernziel (Kap. ${ch.nr}):</b> ${q.lernziel}`, `<b>Learning goal (ch. ${ch.nr}):</b> ${q.lernziel}`) : '';
    const links = [t(`<a href="${notes}#${q.skript || ch.anchor}" target="_blank" rel="noopener" title="Öffnet in einem neuen Tab; das Quiz bleibt hier offen">Im Skript nachlesen</a>`, `<a href="${notes}#${q.skript || ch.anchor}" target="_blank" rel="noopener" title="Opens in a new tab; the quiz stays open here">Read about it in the notes</a>`)];
    if (q.app) links.push(t(`<a href="${app}${q.app}" target="_blank" rel="noopener" title="Öffnet in einem neuen Tab; das Quiz bleibt hier offen">In der App öffnen</a>`, `<a href="${app}${q.app}" target="_blank" rel="noopener" title="Opens in a new tab; the quiz stays open here">Open in the app</a>`));
    $('links').innerHTML = links.join('');
    $('quelle').textContent = t(`Quelle: ${q.quelle}`, `Source: ${q.quelle}`);
    $('rueck').hidden = false;
    $('fort').style.width = `${(100 * (roundNo.i + 1)) / roundNo.fragen.length}%`;
  }

  function next_() {
    if (!roundNo) return;
    if (roundNo.i + 1 < roundNo.fragen.length) { roundNo.i += 1; showQuestion(); view('frage-view'); saveRun(); return; }
    showEnd();
  }

  function showEnd() {
    if (!roundNo) return;
    const a = roundNo.antworten;
    const r = a.filter((x) => x.ok).length;
    $('ergebnis').textContent = t(`${r} von ${a.length} richtig`, `${r} of ${a.length} right`);
    const ul = $('ende-kap');
    ul.innerHTML = '';
    for (const k of CHAPTERS) {
      const ak = a.filter((x) => x.frage.kapitel === k.nr);
      if (!ak.length) continue;
      const rk = ak.filter((x) => x.ok).length;
      const li = document.createElement('li');
      li.innerHTML = t(`<span>${k.nr} ${k.titel}</span><span class="bar"><i style="width:${(100 * rk) / ak.length}%"></i></span><span class="z">${rk} von ${ak.length}</span>`, `<span>${k.nr} ${k.titel}</span><span class="bar"><i style="width:${(100 * rk) / ak.length}%"></i></span><span class="z">${rk} of ${ak.length}</span>`);
      ul.append(li);
    }
    const wrong = a.filter((x) => !x.ok);
    const ol = $('falschliste');
    ol.innerHTML = '';
    for (const x of wrong) {
      const ch = chapterOf(x.frage.kapitel);
      const li = document.createElement('li');
      li.innerHTML = t(`${x.frage.frage} <a href="${notes}#${x.frage.skript || ch.anchor}" target="_blank" rel="noopener" title="Öffnet in einem neuen Tab; das Quiz bleibt hier offen">Skript →</a>`, `${x.frage.frage} <a href="${notes}#${x.frage.skript || ch.anchor}" target="_blank" rel="noopener" title="Opens in a new tab; the quiz stays open here">Notes →</a>`);
      ol.append(li);
    }
    $('falsch-card').hidden = !wrong.length;
    $('wiederholen').hidden = !wrong.length;
    deleteRun();
    view('ende');
    showSnapshot();
  }

  /** Ein laufendes Quiz dieses Tabs fortsetzen, an derselben Frage und mit der gegebenen Antwort. */
  function restore() {
    const l = loadRun();
    if (!l) return;
    const r = l.roundNo;
    roundNo = r;
    view('frage-view');
    showQuestion();
    selected = new Set(l.selected);
    const q = r.fragen[r.i];
    const lastOne = r.antworten[r.antworten.length - 1];
    if (l.answered && lastOne?.key === q.key) {
      answered = true;
      showFeedback(q, lastOne.ok);
    } else {
      for (const b of answerButtons()) b.setAttribute('aria-pressed', String(selected.has(Number(b.dataset.i))));
      button('pruefen').disabled = !selected.size;
    }
  }

  // ------------------------------------------------------------------ Start
  limitEnterKey(); // sonst überspringt eine gehaltene Taste die Rückmeldung: Nach der Antwort steht der Fokus auf „Weiter“
  showDesign();
  $('entwurf-schalter').addEventListener('change', (e) => {
    showDrafts = (e.target as HTMLInputElement).checked;
    try { localStorage.setItem(DRAFTS_KEY, showDrafts ? '1' : '0'); } catch { /* ohne Speicher weiter */ }
    showDesign();
  });
  $('stufen').addEventListener('change', (e) => { choice.stufe = (Number((e.target as HTMLInputElement).value) as Level); showChapters(); showSnapshot(); });
  $('kapitel').addEventListener('change', updateStart);
  $('auswahl').addEventListener('change', (e) => { const t = (e.target as HTMLInputElement); if (t.name === 'anzahl') choice.n = Number(t.value); });
  $('auswahl').addEventListener('submit', (e) => { e.preventDefault(); focusAfter('frage', () => startRun()); });
  $('pruefen').addEventListener('click', evaluate);
  const nextOne = () => focusAfter(roundNo && roundNo.i + 1 < roundNo.fragen.length ? 'frage' : 'ergebnis', next_);
  $('weiter').addEventListener('click', nextOne);
  $('abbrechen').addEventListener('click', () => {
    if (roundNo?.antworten.length) focusAfter('ergebnis', showEnd);
    else focusAfter('start-title', () => { deleteRun(); view('start'); showSnapshot(); });
  });
  $('neu').addEventListener('click', () => focusAfter('start-title', () => { view('start'); showSnapshot(); }));
  $('wiederholen').addEventListener('click', () => focusAfter('frage', () => { if (roundNo) startRun(roundNo.antworten.filter((x) => !x.ok).map((x) => x.key)); }));
  restore();
  $('reset').addEventListener('click', () => {
    if (!confirm(t('Den gespeicherten Stand für alle Fragen löschen?', 'Delete the saved progress for all questions?'))) return;
    progress = emptyProgress();
    save(progress);
    showSnapshot();
  });
  // Tastatur: 1–6 bzw. A–F wählt, Enter prüft oder geht weiter
  document.addEventListener('keydown', (e) => {
    if ($('frage-view').hidden || !roundNo || e.ctrlKey || e.metaKey || e.altKey) return;
    const target_ = (e.target as Element);
    if (target_.closest('a, input, textarea, select')) return;
    const q = roundNo.fragen[roundNo.i];
    let i = '123456'.indexOf(e.key);
    if (i < 0) i = 'abcdef'.indexOf(e.key.toLowerCase());
    if (i >= 0 && i < q.antworten.length && !answered && e.key.length === 1) { e.preventDefault(); choose(i); return; }
    if (e.key === 'Enter' && !target_.closest('button')) {
      if (answered) { e.preventDefault(); nextOne(); }
      else if (selected.size && !$('pruefen').hidden) { e.preventDefault(); evaluate(); }
    }
  });
  // Farbschema gewechselt: Bilder der aktuellen Frage mit den neuen Farben neu zeichnen
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if ($('frage-view').hidden || !roundNo) return;
    const q = roundNo.fragen[roundNo.i];
    if (q.bild) art($('bild')).innerHTML = imageSVG(q.bild, q.imageAlt, q.imageOpt);
    if (imageAnswers(q)) {
      const images = (q.antworten as ImageAnswer[]);
      $('antworten').querySelectorAll('.antwort .fig-art').forEach((el, i) => { el.innerHTML = imageSVG(images[i].app, images[i].alt, { ...q.imageOpt, small: true }); });
    }
  });
}
