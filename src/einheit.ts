// Ansicht einer Einheit: links die App wie sonst (rechnet mit), darunter Kenndaten, Operationen, Lagen oder
// Basis als Reiter; rechts Lesen (das Skript, auf die Abschnitte der Einheit beschränkt), Ausprobieren (die
// Experimente dazu) und Prüfen (die Fragen dazu, mit demselben Lernstand wie im Quiz).

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { walkthroughCard } from 'kristallographie-gemeinsam/js/ablauf.ts';
import { candidates, spots, check, progressFrom, noteDown, shuffle, priority } from 'kristallographie-gemeinsam/js/quiz-core.ts';
import { $, element } from 'kristallographie-gemeinsam/js/seite.ts';
import { UNITS, unitOfSection, unitOfExperiment, questionsPerUnit } from './einheiten.ts';
import { EXPERIMENTS } from './hilfe-daten.ts';
import { CHAPTERS, STORAGE } from './quiz-kapitel.ts';

import type { AppState } from './zustand.ts';

const QUIZ_PROGRESS = `${STORAGE}-v1`;
const BU = ['A', 'B', 'C', 'D', 'E', 'F'];
const COLOR_NAMES = ['paper', 'ink', 'muted', 'line', 'accent', 'accent2', 'upper', 'crystal', 'dir1', 'dir2', 'dir3', 'fc0', 'fc1', 'fc2', 'fc3', 'fc4', 'fc5'];

/** Stil des eingebetteten Skripts: nur der Text, ohne Kopf, Inhaltsverzeichnis und Fuss. */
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
`;

export type Context = {
  z: AppState;
  /** Zustand aus einer Link-Adresse, die Einheit bleibt */
  applyTo: (hash: string) => void;
  urlState: () => string;
  acts: Record<string, () => void>;
  update: () => void;
};

export function setUpUnit({ z, applyTo, urlState, acts, update }: Context) {
  let tabList: 'lesen' | 'probieren' | 'pruefen' = 'lesen';
  let dataTabs: 'kenndaten' | 'operationen' | 'lagen' | 'basis' = 'kenndaten';
  let shown = 0; // Einheit, die gerade aufgebaut ist
  let part = 0; // gezeigter Abschnitt im Lesen

  const body_ = document.body;
  const content = $('e-inhalt');
  const notesField = $('e-skript');
  let frame: HTMLIFrameElement | null = null;
  let notesReady = false;

  // ------------------------------------------------------------------ Liste der Einheiten
  const list = $('e-liste');
  list.innerHTML = CHAPTERS.map((k) => {
    const owned = UNITS.map((e, i) => ({ e, n: i + 1 })).filter(({ e }) => e.kapitel === k.nr);
    return `<div class="e-kap"><b>${k.nr} ${k.short}</b>${owned.map(({ e, n }) => `<button type="button" data-einheit="${n}" data-tip="${t('Zeichnung und Lesetext dieser Einheit öffnen.', 'Open the drawing and the text of this unit.')}">${n}. ${e.titel}</button>`).join('')}</div>`;
  }).join('') + t('<button type="button" class="knopf e-frei" data-einheit="0" data-tip="Alle Modi und Werkzeuge ohne Einheit.">Freie App (ohne Einheit)</button>', '<button type="button" class="knopf e-frei" data-einheit="0" data-tip="All modes and tools without a unit.">Full app (without a unit)</button>');

  /** Einheit öffnen (0: freie App). Zeigt die erste Abbildung der Einheit, sobald das Skript geladen ist. */
  function open_(n: number) {
    z.unit = n;
    part = 0; tabList = 'lesen'; dataTabs = 'kenndaten';
    const menu = element('#m-einheiten', HTMLDetailsElement);
    const vanishes = menu.contains(document.activeElement) || document.activeElement === $('e-frei');
    menu.open = false;
    startbild = n > 0;
    update();
    // der Knopf ist mit dem Menü bzw. der Einheit verschwunden; am Telefon steckt „Einheiten“ hinter „Menü“
    if (vanishes) [menu.querySelector('summary'), $('menue-knopf')].find((x) => x && x.getClientRects().length > 0)?.focus();
  }
  let startbild = false;

  $('m-einheiten').addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-einheit]');
    if (b instanceof HTMLElement) open_(Number(b.dataset.einheit));
  });
  $('e-zurueck').addEventListener('click', () => open_(Math.max(1, z.unit - 1)));
  $('e-vor').addEventListener('click', () => open_(Math.min(UNITS.length, z.unit + 1)));
  $('e-frei').addEventListener('click', () => open_(0));

  // ------------------------------------------------------------------ Kenndaten und Basis als Reiter
  // Die Karten der freien App ziehen in das Feld der Einheit um und beim Verlassen zurück (dieselben Elemente,
  // dieselbe Bedienung).
  const MOVE = ([['kenndaten', '#info'], ['operationen', '#karte-ops'], ['lagen', '#karte-lagen'], ['basis', '.bau']] as const);
  const moved_: { el: Element, room: Comment }[] = [];
  function indent() {
    for (const [name, sel] of MOVE) {
      const el = (document.querySelector(sel) as HTMLElement);
      const room = document.createComment(sel);
      el.before(room);
      el.dataset.reiter = name;
      $('e-daten-inhalt').append(el);
      moved_.push({ el, room });
    }
  }
  function pullOut() {
    for (const { el, room } of moved_.splice(0)) { el.removeAttribute('data-reiter'); room.replaceWith(el); }
  }
  $('e-daten-reiter').addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-daten]');
    if (b instanceof HTMLElement) { dataTabs = (b.dataset.daten as typeof dataTabs); showData(); }
  });
  function showData() {
    const namen = z.modus === 'eg' ? ['kenndaten', 'operationen', 'lagen'] : ['kenndaten', 'basis'];
    if (!namen.includes(dataTabs)) dataTabs = 'kenndaten';
    for (const b of $('e-daten-reiter').querySelectorAll('button')) {
      b.hidden = !namen.includes(b.dataset.daten ?? '');
      b.setAttribute('aria-selected', String(b.dataset.daten === dataTabs));
    }
    $('e-daten-inhalt').dataset.zeigt = dataTabs;
  }

  // ------------------------------------------------------------------ Lesen: das Skript
  function loadNotes() {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.title = t('Skript', 'Notes');
    frame.src = t('skript.de.html', 'skript.html');
    frame.addEventListener('load', () => {
      const d = frame?.contentDocument;
      if (!d) return;
      const style_ = d.createElement('style');
      style_.textContent = EMBEDDING;
      d.head.append(style_);
      for (const a of d.querySelectorAll('.to-app')) a.textContent = t('In der Zeichnung zeigen', 'Show in the drawing');
      d.addEventListener('click', notesClick);
      notesReady = true;
      showSection();
      firstFigure();
    });
    notesField.append(frame);
  }

  /** Links im eingebetteten Skript bleiben in der Einheit. */
  function notesClick(e: MouseEvent) {
    const a = (e.target as Element).closest?.('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') ?? '';
    if (href.startsWith('index.html#')) { // Abbildung: in der Zeichnung zeigen
      e.preventDefault();
      applyTo(href.slice('index.html'.length));
      if (window.matchMedia('(max-width: 999px)').matches) $('bild-a').scrollIntoView({ block: 'center', behavior: 'smooth' });
    } else if (href.startsWith('quiz.html')) {
      e.preventDefault();
      tabList = 'pruefen'; right_();
    } else if (href.startsWith('#')) {
      const anchor = href.slice(1);
      const d = (frame?.contentDocument as Document);
      const target_ = d.getElementById(anchor);
      if (target_?.offsetParent) return; // sichtbar: der Browser springt
      e.preventDefault();
      const n = unitOfSection(anchor);
      if (n) {
        if (n !== z.unit) open_(n);
        part = parts().findIndex((t) => t.id === anchor);
        startbild = false;
        tabList = 'lesen'; update(); right_();
      } else window.open(t(`skript.de.html#${anchor}`, `skript.html#${anchor}`), '_blank', 'noopener');
    }
  }

  /** Teile der Einheit im Skript: gegebenenfalls Einstieg des Kapitels, die Abschnitte, Rückblick. */
  function parts() {
    const e = UNITS[z.unit - 1];
    const equalOnes = UNITS.filter((x) => x.kapitel === e.kapitel);
    const d = frame?.contentDocument;
    const from_: { id: string, name: string }[] = e.abschnitte.map((id) => ({ id, name: d?.querySelector(`#${id} > h3`)?.textContent?.replace(/^\s*[\d.]+\s*/, '').trim() || id }));
    if (equalOnes[0] === e) from_.unshift({ id: 'einstieg', name: t('Einstieg', 'Introduction') });
    const ch = d?.getElementById(CHAPTERS[e.kapitel - 1].anchor);
    const lastItem = [...(ch?.querySelectorAll(':scope > section') ?? [])].at(-1);
    if (equalOnes.at(-1) === e && lastItem?.nextElementSibling) from_.push({ id: 'rueckblick', name: t('Rückblick', 'Review') });
    return from_;
  }

  function showSection() {
    const d = frame?.contentDocument;
    if (!d || !notesReady || !z.unit) return;
    const e = UNITS[z.unit - 1];
    const list2 = parts();
    part = Math.min(Math.max(0, part), list2.length - 1);
    const now = list2[part].id;
    const anchor = CHAPTERS[e.kapitel - 1].anchor;
    for (const ch of d.querySelectorAll('article > section')) {
      (ch as HTMLElement).hidden = ch.id !== anchor;
      if (ch.id !== anchor) continue;
      let seen = false;
      for (const child of ([...ch.children] as HTMLElement[])) {
        const section = child.tagName === 'SECTION' && !!child.id;
        if (section) seen = true;
        child.hidden = section ? child.id !== now : now !== (seen ? 'rueckblick' : 'einstieg');
      }
    }
    d.documentElement.scrollTop = 0;
    const choice = $('e-abschnitte');
    choice.innerHTML = list2.map((t, i) => `<button type="button" data-teil="${i}" aria-pressed="${i === part}">${t.name}</button>`).join('');
    $('e-weiter').textContent = part < list2.length - 1 ? t(`Weiter: ${list2[part + 1].name}`, `Next: ${list2[part + 1].name}`) : t(`Weiter: ${withExperiment() ? 'Ausprobieren' : 'Prüfen'}`, `Next: ${withExperiment() ? 'Try' : 'Test'}`);
  }

  /** Beim Öffnen einer Einheit die erste Abbildung ihrer Abschnitte in die Zeichnung holen. */
  function firstFigure() {
    const d = frame?.contentDocument;
    if (!startbild || !d || !notesReady || !z.unit) return;
    startbild = false;
    for (const id of UNITS[z.unit - 1].abschnitte) {
      const hash = d.querySelector(`#${id} figure[data-app]`)?.getAttribute('data-app');
      if (hash) { applyTo(hash); return; }
    }
  }

  $('e-abschnitte').addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-teil]');
    if (b instanceof HTMLElement) { part = Number(b.dataset.teil); showSection(); }
  });
  $('e-weiter').addEventListener('click', () => {
    if (part < parts().length - 1) { part += 1; showSection(); return; }
    tabList = withExperiment() ? 'probieren' : 'pruefen'; right_();
    element(`#e-reiter [data-r="${tabList}"]`).focus(); // „Weiter“ ist mit dem Lesetext verschwunden
  });

  // ------------------------------------------------------------------ Ausprobieren: Experimente
  const withExperiment = () => EXPERIMENTS.some((x) => unitOfExperiment(x) === z.unit);
  const cards: Map<number, HTMLElement> = new Map();
  function tryOut() {
    const owned = EXPERIMENTS.filter((x) => unitOfExperiment(x) === z.unit);
    let card = cards.get(z.unit);
    if (!card) {
      card = document.createElement('div');
      cards.set(z.unit, card);
      // ohne Modus: alle Experimente der Einheit stehen da; ihr erster Schritt stellt den Modus selbst ein
      walkthroughCard(card, owned.map((x) => ({ ...x, modus: undefined })), { applyTo, urlState, acts, notesUrl: (a) => `skript.html#${a}`, speicher: 'ebenen-experimente', kapitel: CHAPTERS }).modus(z.modus);
    }
    content.replaceChildren(card);
  }

  // ------------------------------------------------------------------ Prüfen: Fragen
  let quiz: Promise<{ fragen: ReturnType<typeof questionsPerUnit>, bild: (spec: string, alt: string | undefined, opt: import('kristallographie-gemeinsam/js/quiz-core.ts').ImageOptions) => string }> | null = null;
  function loadQuiz() {
    quiz ??= Promise.all([import('./quiz-bank.ts'), import('./quiz-gen.ts'), import('./quiz-bild.ts')]).then(([bank, gen, image]) => ({
      fragen: questionsPerUnit(candidates(bank.BANK, gen.GENERATORS)),
      bild: (spec, alt, opt) => {
        const st = getComputedStyle(document.documentElement);
        const colors = image.colorsOff(Object.fromEntries(COLOR_NAMES.map((n) => [n, st.getPropertyValue(`--${n}`).trim()])));
        return `<svg viewBox="0 0 520 520" role="img" aria-label="${alt || t('Abbildung', 'Figure')}">${image.imageContent(spec, colors, opt) ?? ''}</svg>`;
      },
    }));
    return quiz;
  }
  const readSnapshot = () => { try { return progressFrom(localStorage.getItem(QUIZ_PROGRESS)); } catch { return progressFrom(null); } };
  /** Reihenfolge je Einheit: nie beantwortet, zuletzt falsch, dann der Rest. */
  const roundIt: Map<number, { i: number, sequence: import('kristallographie-gemeinsam/js/quiz-core.ts').Candidate[] }> = new Map();

  async function question() {
    const n = z.unit;
    content.innerHTML = t('<p class="e-leer">Fragen werden geladen …</p>', '<p class="e-leer">Loading questions …</p>');
    const { fragen: questions, bild: image } = await loadQuiz();
    if (z.unit !== n || tabList !== 'pruefen') return;
    const all = questions.get(n) ?? [];
    if (!all.length) { content.innerHTML = t('<p class="e-leer">Zu dieser Einheit gibt es keine Frage.</p>', '<p class="e-leer">There is no question for this unit.</p>'); return; }
    let roundNo = roundIt.get(n);
    if (!roundNo) {
      const snapshot = readSnapshot();
      roundNo = { i: 0, sequence: shuffle(all, Math.random).sort((a, b) => priority(snapshot, a.key) - priority(snapshot, b.key)) };
      roundIt.set(n, roundNo);
    }
    const r = roundNo;
    const cand = r.sequence[r.i];
    const q = spots(cand);
    const mehr = q.typ === 'mehrfach' || q.richtig.length > 1;
    const images = q.typ === 'text-bild' || q.typ === 'bild-bild';
    const box = document.createElement('div');
    box.className = 'e-frage';
    box.innerHTML = t(`<p class="e-zaehler">Frage ${r.i + 1} von ${r.sequence.length} · Stufe ${q.stufe}${mehr ? ' · mehrere Antworten möglich' : ''}</p>
      <div class="e-text">${q.frage}</div>
      ${q.bild ? `<div class="e-bild">${image(q.bild, q.imageAlt, q.imageOpt ?? {})}</div>` : ''}
      <div class="e-antworten${images ? ' bilder' : ''}">${q.antworten.map((a, i) => `<button type="button" data-i="${i}" aria-pressed="false"><b>${BU[i]}</b> ${typeof a === 'string' ? `<span>${a}</span>` : image(a.app, a.alt, { ...q.imageOpt, small: true })}</button>`).join('')}</div>
      <div class="e-knoepfe"><button type="button" class="knopf" data-tun="pruefen"${mehr ? ' disabled' : ' hidden'}>Prüfen</button><button type="button" class="knopf" data-tun="weiter">${r.i + 1 < r.sequence.length ? 'Nächste Frage' : 'Von vorn'}</button></div>
      <div class="e-rueck" role="status" hidden></div>`, `<p class="e-zaehler">Question ${r.i + 1} of ${r.sequence.length} · level ${q.stufe}${mehr ? ' · several answers possible' : ''}</p>
      <div class="e-text">${q.frage}</div>
      ${q.bild ? `<div class="e-bild">${image(q.bild, q.imageAlt, q.imageOpt ?? {})}</div>` : ''}
      <div class="e-antworten${images ? ' bilder' : ''}">${q.antworten.map((a, i) => `<button type="button" data-i="${i}" aria-pressed="false"><b>${BU[i]}</b> ${typeof a === 'string' ? `<span>${a}</span>` : image(a.app, a.alt, { ...q.imageOpt, small: true })}</button>`).join('')}</div>
      <div class="e-knoepfe"><button type="button" class="knopf" data-tun="pruefen"${mehr ? ' disabled' : ' hidden'}>Check</button><button type="button" class="knopf" data-tun="weiter">${r.i + 1 < r.sequence.length ? 'Next question' : 'Start over'}</button></div>
      <div class="e-rueck" role="status" hidden></div>`);
    const choice: Set<number> = new Set();
    let done = false;
    const buttons = ([...box.querySelectorAll('.e-antworten button')] as HTMLButtonElement[]);
    const evaluate = () => {
      done = true;
      const ok = check(q, [...choice]);
      try { localStorage.setItem(QUIZ_PROGRESS, JSON.stringify(noteDown(readSnapshot(), cand.key, ok))); } catch { /* ohne Speicher weiter */ }
      buttons.forEach((b, i) => {
        b.disabled = true;
        if (q.richtig.includes(i)) b.classList.add('richtig');
        else if (choice.has(i)) b.classList.add('falsch');
      });
      const why = [...choice].sort().filter((i) => !q.richtig.includes(i) && q.notes_?.[i]).map((i) => `<p><b>${BU[i]}:</b> ${q.notes_?.[i]}</p>`).join('');
      const correct = ok ? '' : t(`<p>Richtig ${q.richtig.length === 1 ? 'ist' : 'sind'} ${q.richtig.map((i) => BU[i]).join(' und ')}.</p>`, `<p>${q.richtig.length === 1 ? 'The correct answer is' : 'The correct answers are'} ${q.richtig.map((i) => BU[i]).join(' and ')}.</p>`);
      const back_ = (box.querySelector('.e-rueck') as HTMLElement);
      back_.innerHTML = `<p><b>${ok ? t('Richtig.', 'Correct.') : t('Nicht richtig.', 'Not correct.')}</b></p>${why}${correct}<p>${q.erklaerung}</p>
        <p class="e-links">${q.skript && unitOfSection(q.skript) ? t(`<button type="button" data-lesen="${q.skript}">Im Skript nachlesen</button>`, `<button type="button" data-lesen="${q.skript}">Read it up in the notes</button>`) : ''}${q.app ? t(`<button type="button" data-app="${q.app.replace(/&/g, '&amp;')}">In der Zeichnung zeigen</button>`, `<button type="button" data-app="${q.app.replace(/&/g, '&amp;')}">Show in the drawing</button>`) : ''}</p>
        ${q.quelle ? t(`<p class="e-quelle">Quelle: ${q.quelle}</p>`, `<p class="e-quelle">Source: ${q.quelle}</p>`) : ''}`;
      back_.hidden = false;
      (box.querySelector('[data-tun="pruefen"]') as HTMLElement).hidden = true;
    };
    box.addEventListener('click', (e) => {
      const b = (e.target as Element).closest('button');
      if (!b) return;
      if (b.dataset.i !== undefined && !done) {
        const i = Number(b.dataset.i);
        if (!mehr) { choice.add(i); b.setAttribute('aria-pressed', 'true'); evaluate(); return; }
        if (choice.has(i)) choice.delete(i); else choice.add(i);
        b.setAttribute('aria-pressed', String(choice.has(i)));
        (box.querySelector('[data-tun="pruefen"]') as HTMLButtonElement).disabled = !choice.size;
      } else if (b.dataset.tun === 'pruefen') evaluate();
      else if (b.dataset.tun === 'weiter') { r.i = (r.i + 1) % r.sequence.length; question(); }
      else if (b.dataset.app) applyTo(b.dataset.app);
      else if (b.dataset.lesen) {
        const target_ = unitOfSection(b.dataset.lesen);
        if (target_ !== z.unit) open_(target_);
        startbild = false; tabList = 'lesen';
        part = parts().findIndex((t) => t.id === b.dataset.lesen);
        update(); right_();
      }
    });
    content.replaceChildren(box);
    content.scrollTop = 0;
  }

  // ------------------------------------------------------------------ Rechte Seite
  $('e-reiter').addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-r]');
    if (b instanceof HTMLElement) { tabList = (b.dataset.r as typeof tabList); right_(); }
  });
  function right_() {
    if (tabList === 'probieren' && !withExperiment()) tabList = 'lesen';
    for (const b of $('e-reiter').querySelectorAll('button')) {
      b.setAttribute('aria-selected', String(b.dataset.r === tabList));
      b.hidden = b.dataset.r === 'probieren' && !withExperiment();
    }
    notesField.hidden = tabList !== 'lesen';
    content.hidden = tabList === 'lesen';
    if (tabList === 'probieren') tryOut();
    else if (tabList === 'pruefen') question();
    else showSection();
  }

  return {
    /** Ansicht an den Zustand angleichen (bei jedem Aktualisieren). */
    reconcile() {
      const n = z.unit;
      body_.classList.toggle('in-einheit', n > 0);
      if (!n) {
        if (shown) { pullOut(); shown = 0; }
        return;
      }
      if (!shown) indent();
      showData();
      if (shown !== n) {
        shown = n;
        const e = UNITS[n - 1];
        $('e-titel').textContent = e.titel;
        $('e-meta').textContent = t(`Einheit ${n} von ${UNITS.length} · Kapitel ${e.kapitel}`, `Unit ${n} of ${UNITS.length} · chapter ${e.kapitel}`);
        ($('e-zurueck') as HTMLButtonElement).disabled = n === 1;
        ($('e-vor') as HTMLButtonElement).disabled = n === UNITS.length;
        for (const b of list.querySelectorAll('button[data-einheit]')) b.setAttribute('aria-current', String(Number((b as HTMLElement).dataset.einheit) === n));
        loadNotes();
        right_();
        firstFigure();
      }
    },
  };
}
