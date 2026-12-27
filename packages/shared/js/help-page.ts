// Hilfeseite einer App (Leitfaden Abschn. 5.3, #24, #114): eine Anleitung zur Bedienung. Aufbau (Entscheidung Thomas,
// 15.11.2026): Überblick (Zweck, Teile, Modi, Aufbau der Werkbank), Bedienkonzepte, je Modus Nachschlagen (Seitenleiste,
// Tafeln, Kenndaten), Anleitungen und Experimente, dann typische Fragen und zuletzt Link, Speicher, offline, Export,
// Geräte und Tastatur. Gemeinsame Texte in js/help-shared.ts, die der App in ihrer js/help-data.ts (Typ HilfeDaten),
// die Seite selbst in help.html.
//
// Bilder: tools/help-images.ts erzeugt sie im hellen Modus unter hilfe/: je Schritt einer Anleitung mit `zeige` einen
// Ausschnitt mit umrahmtem Bedienelement (<Ablauf>-<Nr>.png), je Bereich zum Nachschlagen einen Ausschnitt mit
// nummerierten Marken (<Modus>-<Bereich>.png, im Überblick <Bereich>.png). pruefeHilfe() ist für die Tests der App.

import { t } from './language.ts';
import { generated, withoutHTML, byChapter, chapterTitle } from './walkthrough.ts';
import { OVERVIEW, CONCEPTS, TECHNOLOGY } from './help-shared.ts';

import type { Walkthrough, ImageAction, Experiment, Step } from './walkthrough.ts';
import type { Chapter } from './quiz-core.ts';

/**
 * Modus der App: Kennung wie in `Ablauf.modus`, Name wie auf dem Tab, Link-Adresse, die ihn wählt (z. B. `#m=form`),
 * zweck: wozu er dient (HTML ohne Blockelemente, ein bis zwei Sätze; die Seite setzt ihn in ein `<p>` bzw. `<li>`).
 */
export type HelpMode = { id: string, name: string, hash: string, purpose?: string };
/** Abschnitt mit Text (HTML): Bedienkonzept oder gemeinsamer Text. */
export type HelpText = { id: string, title: string, text: string };
/**
 * Eintrag eines Bereichs: Name und Erklärung (HTML). zeige: Selektor des Elements, das im Bild eine nummerierte Marke
 * bekommt (möglichst mit `#id` am Anfang, dann prüft pruefeHilfe die ID; sonst z. B. `header.top`); Einträge ohne `zeige` stehen ohne Nummer darunter. id: Anker des Eintrags (auf der Seite
 * `<Modus>-<id>`), z. B. Ziel eines ⓘ.
 */
export type HelpEntry = { id?: string, showIt?: string, name: string, text: string };
/**
 * Bereich zum Nachschlagen (Seitenleiste, Tafel, Kenndaten) in einem Modus; ohne `modus` in jedem Modus, je mit eigenem
 * Bild. text: Einleitung (HTML mit Absätzen `<p>`); Name und Text eines Eintrags ohne Blockelemente. Anker auf der Seite `<Modus>-<id>`. Das Bild zeigt den Ausschnitt `ausschnitt` (Selektor; ohne: der Baustein um
 * die Marken, z. B. Karte oder Tafel) im Zustand `adresse` (ohne: die Adresse des Modus), die Einträge mit `zeige`
 * nummeriert in ihrer Reihenfolge.
 */
export type HelpArea = { id: string, mode?: string, title: string, text?: string, viewport?: string, urlState?: string,
  entryList: HelpEntry[] };
/**
 * Typische Frage: Antwort (HTML), app: Link-Adresse, die es in der App zeigt, skript: Anker im Skript.
 */
export type HelpQuestion = { id: string, question: string, answer: string, app?: string, notes?: string };
/**
 * Daten der Hilfeseite. modi: Modi der App; zweck: Zweck der App (HTML mit Absätzen `<p>`); ueberblick: Bereich „Aufbau der App“ (Bild der
 * ganzen App, Anker `aufbau`); konzepte: Bedienkonzepte der App (nach den gemeinsamen); bereiche: zum Nachschlagen je
 * Modus; ersteSchritte und anleitungen: Anleitungen je Modus (gleicher Typ, die Erste Schritte auch als Karte in der
 * App, die anleitungen nur hier); experimente: wie in der App; fragen: typische Fragen. ergaenzungen: HTML, das an einen
 * gemeinsamen Text (js/help-shared.ts, nach Kennung) angehängt wird; ohne: gemeinsame Texte, die für die App nicht
 * gelten. repo: GitHub-Repository (`owner/name`) für Rückmeldungen. app: Seite der App (Standard index.html), skript:
 * Seite des Skripts (Standard notes.html), bilder: Ordner der Bilder (Standard hilfe/), kapitel: Kapitel des Skripts wie
 * im Quiz (#107).
 */
export type HelpData = { modes: HelpMode[], firstStepsList: Walkthrough[], experiments: Experiment[], purpose?: string,
  overview?: HelpArea, concepts?: HelpText[], areas?: HelpArea[], guides?: Walkthrough[],
  questions?: HelpQuestion[], addenda?: Record<string, string>, without?: string[], repo?: string, app?: string,
  notes?: string, images?: string, chapter?: readonly Chapter[] };
/**
 * Ein Bild der Hilfeseite: Dateiname (ohne Ordner), Link-Adresse des Zustands, Bedienhandlungen davor (`vorher` des
 * Schritts: Klick auf einen Selektor oder Ziehen über Punkte in Bruchteilen seiner Breite und Höhe), Selektoren der
 * markierten Elemente (nummeriert, wenn `nummern`, sonst umrahmt), Ausschnitt (Selektor) und Herkunft für Meldungen.
 */
export type HelpImage = { file: string, urlState: string, previous?: ImageAction[], showIt: string[], numbers: boolean, viewport?: string,
  source: string };

/** Name des Parameters, mit dem die Hilfeseite ein Experiment in der App startet (`index.html?experiment=<id>#…`). */
export const EXPERIMENT_PARAM = 'experiment';

/** Attributwert maskieren. */
const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const modeOf = (d: HelpData, id: string | undefined) => d.modes.find((m) => m.id === id) ?? d.modes[0];
/** Anleitungen eines Modus (ohne Modus: der erste). */
const guidesIn = (d: HelpData, m: HelpMode) => [...d.firstStepsList, ...(d.guides ?? [])].filter((a) => (a.mode ?? d.modes[0].id) === m.id);
/** Bereiche eines Modus (ohne Modus: jeder). */
const areasIn = (d: HelpData, m: HelpMode) => (d.areas ?? []).filter((b) => b.mode === undefined || b.mode === m.id);
/** Experimente eines Modus (ohne Modus: jeder, wie in der App). */
const experimentsIn = (d: HelpData, m: HelpMode) => d.experiments.filter((e) => e.mode === undefined || e.mode === m.id);
/** Gemeinsame Texte einer Gruppe ohne die ausgelassenen. */
const shared = (d: HelpData, list: readonly HelpText[]) => list.filter((t) => !(d.without ?? []).includes(t.id));

/** Anker eines Bereichs bzw. Eintrags in einem Modus. */
const inMode = (m: HelpMode, id: string) => `${m.id}-${id}`;
/** Dateiname des Bildes eines Bereichs (ohne Modus: der Überblick). */
const areaFile = (b: HelpArea, m?: HelpMode) => `${m ? inMode(m, b.id) : b.id}.png`;

/**
 * Die Bilder der Hilfeseite. Anleitungen: je Schritt mit `zeige` eines; Zustand `bild` des Schritts, sonst die Adresse
 * des letzten Schritts davor, der eine hat (`handlung.hash` oder `bild`), sonst die des Modus. Aktionen der App
 * (`handlung.aktion`) wirken nicht auf die Bilder; ein Schritt nach einer Aktion braucht deshalb `bild`, wenn sein
 * Bild deren Wirkung zeigen soll, und `vorher` für Zustand, der nicht in der Adresse steht (gilt nur für sein Bild). Bereiche: je Bereich und Modus eines, wenn er Einträge mit `zeige` hat.
 */
export function helpImages(d: HelpData): HelpImage[] {
  const images: HelpImage[] = [];
  const range = (b: HelpArea, m: HelpMode, imm?: HelpMode) => {
    const showIt = b.entryList.flatMap((e) => (e.showIt ? [e.showIt] : []));
    if (showIt.length) images.push({ file: areaFile(b, imm), urlState: b.urlState ?? m.hash, showIt, numbers: true, ...(b.viewport ? { viewport: b.viewport } : {}), source: imm ? inMode(imm, b.id) : b.id });
  };
  if (d.overview) range(d.overview, d.modes[0]);
  for (const m of d.modes) for (const b of areasIn(d, m)) range(b, m, m);
  for (const a of [...d.firstStepsList, ...(d.guides ?? [])]) {
    let urlState = modeOf(d, a.mode)?.hash ?? '';
    a.steps.forEach((s, i) => {
      if (s.image) urlState = s.image;
      if (s.showIt) images.push({ file: `${a.id}-${i + 1}.png`, urlState, ...(s.previous ? { previous: s.previous } : {}), showIt: [s.showIt], numbers: false, source: t(`${a.id}, Schritt ${i + 1}`, `${a.id}, step ${i + 1}`) });
      if (s.action?.hash) urlState = s.action.hash;
    });
  }
  return images;
}

/** Erster Schritt eines Experiments (bei einem erzeugten der zum ersten Parameter, als Beispiel). */
const firstStep = (e: Experiment): Step | undefined => {
  if (!generated(e)) return e.steps[0];
  const p = e.params();
  return p.length ? e.make(p[0])[0] : undefined;
};

/** Bild als HTML. */
const imageHTML = (src: string, alt: string) => `<figure class="help-image"><img src="${attr(src)}" alt="${attr(alt)}"></figure>`;

/**
 * Gemeinsamer Text mit Ergänzung der App, als Abschnitt mit Überschrift (h3) und Anker `<praefix><id>`.
 */
const textHTML = (d: HelpData, t: HelpText, prefix: string) => `<section class="help-text" id="${attr(prefix + t.id)}">
<h3>${t.title}</h3>
${t.text}${d.addenda?.[t.id] ?? ''}
</section>`;

/**
 * Bereich zum Nachschlagen: Text, Bild mit nummerierten Marken, nummerierte Liste (Einträge mit `zeige`), weitere
 * Einträge ohne Nummer. m: Modus (ohne: Überblick).
 */
function areaHTML(d: HelpData, b: HelpArea, m?: HelpMode) {
  const anchor = m ? inMode(m, b.id) : b.id;
  const li = (e: HelpEntry) => `<li${e.id ? ` id="${attr(m ? inMode(m, e.id) : e.id)}"` : ''}><b>${e.name}</b>: ${e.text}</li>`;
  const numbered = b.entryList.filter((e) => e.showIt), further = b.entryList.filter((e) => !e.showIt);
  const image = numbered.length ? imageHTML((d.images ?? 'help/') + areaFile(b, m), t(`Ausschnitt der App: ${withoutHTML(b.title)}, die Bedienelemente nummeriert wie in der Liste darunter`, `Part of the app: ${withoutHTML(b.title)}, with the controls numbered as in the list below`)) : '';
  return `<section class="help-range" id="${attr(anchor)}">
<h3>${b.title}</h3>
${b.text ?? ''}
${image}
${numbered.length ? `<ol class="help-marks">\n${numbered.map(li).join('\n')}\n</ol>` : ''}
${further.length ? `<ul class="help-further">\n${further.map(li).join('\n')}\n</ul>` : ''}
</section>`;
}

/**
 * Anleitung (Erste Schritte oder weitere): je Schritt Text, Bild und, bei einer Link-Adresse, „In der App zeigen“.
 */
function guideHTML(d: HelpData, a: Walkthrough, m: HelpMode, images: Map<string, HelpImage>) {
  const app = d.app ?? 'index.html', folder = d.images ?? 'help/';
  const steps = a.steps.map((s, i) => {
    const image = images.get(`${a.id}-${i + 1}.png`);
    const h = s.action;
    const alt = t(`Ausschnitt der App${h ? `: ${withoutHTML(h.text)}` : ''}, das Bedienelement ist markiert`, `Part of the app${h ? `: ${withoutHTML(h.text)}` : ''}, with the control marked`);
    return `<li class="help-step">
  <p>${s.question}</p>
  ${image ? imageHTML(folder + image.file, alt) : ''}
  ${h?.hash ? t(`<p><a class="to-app" href="${attr(app + h.hash)}">In der App zeigen</a></p>`, `<p><a class="to-app" href="${attr(app + h.hash)}">Show in the app</a></p>`) : ''}
</li>`;
  }).join('\n');
  return t(`<section class="help-guide" id="${attr(a.id)}">
<h3>${a.title}</h3>
<p><a class="to-app" href="${attr(app + m.hash)}">App im Modus „${m.name}“ öffnen</a></p>
<ol class="help-steps">
${steps}
</ol>
</section>`, `<section class="help-guide" id="${attr(a.id)}">
<h3>${a.title}</h3>
<p><a class="to-app" href="${attr(app + m.hash)}">Open the app in the mode “${m.name}”</a></p>
<ol class="help-steps">
${steps}
</ol>
</section>`);
}

/**
 * Experimente eines Modus als Liste, nach Kapiteln wie in der App (nachKapitel in walkthrough.ts, #107); ein Experiment ohne
 * Modus erscheint wie in der App (ablaufKarte) in jedem Modus. Leer, wenn es keine gibt.
 */
function experimentsHTML(d: HelpData, m: HelpMode) {
  const app = d.app ?? 'index.html';
  const point = (e: Experiment) => {
    const s = firstStep(e);
    const href = `${app}?${EXPERIMENT_PARAM}=${encodeURIComponent(e.id)}${m.hash}`;
    const fresh_ = generated(e) ? t(' <span class="help-generated" aria-hidden="true">↻</span><span class="sr"> (immer neue Aufgaben)</span>', ' <span class="help-generated" aria-hidden="true">↻</span><span class="sr"> (new tasks each time)</span>') : '';
    return t(`<li><b>${e.title}</b>${fresh_}${s ? `<br>${s.question}` : ''}
  <br><a class="to-app" href="${attr(href)}">In der App ausprobieren</a></li>`, `<li><b>${e.title}</b>${fresh_}${s ? `<br>${s.question}` : ''}
  <br><a class="to-app" href="${attr(href)}">Try it in the app</a></li>`);
  };
  const groups = byChapter(experimentsIn(d, m), d.chapter);
  if (!groups.some((g) => g.entryList.length)) return '';
  const list = groups.map((g) => `${groups.length > 1 || g.chapter ? `<h4>${chapterTitle(g.chapter)}</h4>\n` : ''}<ul class="help-list">
${g.entryList.map(point).join('\n')}
</ul>`).join('\n');
  return t(`<section class="help-experiments" id="experiments-${attr(m.id)}">
<h3>Experimente</h3>
<p>Erst vermuten, dann in der App ausprobieren. Die Auflösung zeigt die App.</p>
${list}
</section>`, `<section class="help-experiments" id="experiments-${attr(m.id)}">
<h3>Experiments</h3>
<p>Guess first, then try it in the app. The app shows the answer.</p>
${list}
</section>`);
}

/**
 * Inhalt der Hilfeseite als HTML (Aufbau oben). Texte stammen aus den Daten der App und aus js/help-shared.ts
 * (HTML erlaubt, Leitfaden Abschn. 9).
 */
export function helpHTML(d: HelpData) {
  const app = d.app ?? 'index.html', notes = d.notes ?? 'notes.html';
  const images = new Map(helpImages(d).map((b) => [b.file, b]));
  const parts = [];

  // Überblick: Zweck, Teile, Modi, Aufbau der Werkbank, Familie, Rückmeldung
  const [partsText, ...remaining] = shared(d, OVERVIEW);
  const modes = d.modes.some((m) => m.purpose) ? t(`<section class="help-text" id="modes">
<h3>Die Modi</h3>
<ul class="help-modes">
${d.modes.map((m) => `<li><a href="#mode-${attr(m.id)}"><b>${m.name}</b></a>${m.purpose ? `: ${m.purpose}` : ''}</li>`).join('\n')}
</ul>
</section>`, `<section class="help-text" id="modes">
<h3>The modes</h3>
<ul class="help-modes">
${d.modes.map((m) => `<li><a href="#mode-${attr(m.id)}"><b>${m.name}</b></a>${m.purpose ? `: ${m.purpose}` : ''}</li>`).join('\n')}
</ul>
</section>`) : '';
  const feedback = d.repo ? t(`<section class="help-text" id="feedback">
<h3>Rückmeldung</h3>
<p>Einen Fehler gefunden, einen fachlichen Hinweis oder einen Vorschlag? Über
<a href="https://github.com/${attr(d.repo)}/issues/new/choose">GitHub</a> gibt es dafür je eine Vorlage.</p>
</section>`, `<section class="help-text" id="feedback">
<h3>Feedback</h3>
<p>Found a mistake, have a comment on the content or a suggestion? There is a template for each on
<a href="https://github.com/${attr(d.repo)}/issues/new/choose">GitHub</a>.</p>
</section>`) : '';
  parts.push(t(`<section class="help-part" id="overview">
<h2>Überblick</h2>
${d.purpose ?? ''}
${partsText ? textHTML(d, partsText, '') : ''}
${modes}
${d.overview ? areaHTML(d, d.overview) : ''}
${remaining.map((t) => textHTML(d, t, '')).join('\n')}
${feedback}
</section>`, `<section class="help-part" id="overview">
<h2>Overview</h2>
${d.purpose ?? ''}
${partsText ? textHTML(d, partsText, '') : ''}
${modes}
${d.overview ? areaHTML(d, d.overview) : ''}
${remaining.map((t) => textHTML(d, t, '')).join('\n')}
${feedback}
</section>`));

  // Bedienkonzepte: gemeinsame, dann die der App
  const concepts = [...shared(d, CONCEPTS), ...(d.concepts ?? [])];
  if (concepts.length) parts.push(t(`<section class="help-part" id="concepts">
<h2>Bedienkonzepte</h2>
${concepts.map((t) => textHTML(d, t, 'concept-')).join('\n')}
</section>`, `<section class="help-part" id="concepts">
<h2>How the controls work</h2>
${concepts.map((t) => textHTML(d, t, 'concept-')).join('\n')}
</section>`));

  // je Modus: Zweck, Nachschlagen, Anleitungen, Experimente
  for (const m of d.modes) {
    const content = [
      ...areasIn(d, m).map((b) => areaHTML(d, b, m)),
      ...guidesIn(d, m).map((a) => guideHTML(d, a, m, images)),
      experimentsHTML(d, m),
    ].filter(Boolean);
    if (!content.length) continue;
    parts.push(`<section class="help-mode" id="mode-${attr(m.id)}">
<h2>${m.name}</h2>
${m.purpose ? `<p>${m.purpose}</p>` : ''}
${content.join('\n')}
</section>`);
  }

  // typische Fragen
  if (d.questions?.length) parts.push(t(`<section class="help-part" id="questions">
<h2>Typische Fragen</h2>
${d.questions.map((f) => {
    const links = [
      ...(f.app ? [`<a class="to-app" href="${attr(app + f.app)}">In der App zeigen</a>`] : []),
      ...(f.notes ? [`<a href="${attr(`${notes}#${f.notes}`)}">Im Skript nachlesen</a>`] : []),
    ];
    return `<section class="help-question" id="question-${attr(f.id)}">
<h3>${f.question}</h3>
${f.answer}
${links.length ? `<p class="help-links">${links.join(' · ')}</p>` : ''}
</section>`;
  }).join('\n')}
</section>`, `<section class="help-part" id="questions">
<h2>Common questions</h2>
${d.questions.map((f) => {
    const links = [
      ...(f.app ? [`<a class="to-app" href="${attr(app + f.app)}">Show in the app</a>`] : []),
      ...(f.notes ? [`<a href="${attr(`${notes}#${f.notes}`)}">Read about it in the notes</a>`] : []),
    ];
    return `<section class="help-question" id="question-${attr(f.id)}">
<h3>${f.question}</h3>
${f.answer}
${links.length ? `<p class="help-links">${links.join(' · ')}</p>` : ''}
</section>`;
  }).join('\n')}
</section>`));

  // Link, Speicher, offline, Export, Geräte, Tastatur
  const technique = shared(d, TECHNOLOGY);
  if (technique.length) parts.push(t(`<section class="help-part" id="technique">
<h2>Link, Speicher, offline und Geräte</h2>
${technique.map((t) => textHTML(d, t, 'technique-')).join('\n')}
</section>`, `<section class="help-part" id="technique">
<h2>Link, storage, offline and devices</h2>
${technique.map((t) => textHTML(d, t, 'technique-')).join('\n')}
</section>`));
  return parts.join('\n');
}

/**
 * Inhaltsverzeichnis der Hilfeseite als HTML-Liste: die Teile, darunter ihre Abschnitte.
 */
export function helpContent(d: HelpData) {
  const a = (anchor: string, title: string) => `<a href="#${attr(anchor)}">${title}</a>`;
  const point = (anchor: string, title: string, under: string[]) => `<li>${a(anchor, title)}${under.length ? `<ol>${under.map((u) => `<li>${u}</li>`).join('')}</ol>` : ''}</li>`;
  const [partsText, ...remaining] = shared(d, OVERVIEW);
  const points = [point('overview', t('Überblick', 'Overview'), [
    ...(partsText ? [a(partsText.id, partsText.title)] : []),
    ...(d.modes.some((m) => m.purpose) ? [a('modes', t('Die Modi', 'The modes'))] : []),
    ...(d.overview ? [a(d.overview.id, d.overview.title)] : []),
    ...remaining.map((t) => a(t.id, t.title)),
    ...(d.repo ? [a('feedback', t('Rückmeldung', 'Feedback'))] : []),
  ])];
  const concepts = [...shared(d, CONCEPTS), ...(d.concepts ?? [])];
  if (concepts.length) points.push(point('concepts', t('Bedienkonzepte', 'How the controls work'), concepts.map((t) => a(`concept-${t.id}`, t.title))));
  for (const m of d.modes) {
    const under = [
      ...areasIn(d, m).map((b) => a(inMode(m, b.id), b.title)),
      ...guidesIn(d, m).map((x) => a(x.id, x.title)),
      ...(experimentsIn(d, m).length ? [a(`experiments-${m.id}`, t('Experimente', 'Experiments'))] : []),
    ];
    if (under.length) points.push(point(`mode-${m.id}`, m.name, under));
  }
  if (d.questions?.length) points.push(point('questions', t('Typische Fragen', 'Common questions'), []));
  const technique = shared(d, TECHNOLOGY);
  if (technique.length) points.push(point('technique', t('Link, Speicher, offline und Geräte', 'Link, storage, offline and devices'), technique.map((t) => a(`technique-${t.id}`, t.title))));
  return `<ol>${points.join('')}</ol>`;
}

/**
 * Alle Anker der Hilfeseite (Teile, Abschnitte, Bereiche, Einträge mit id, Anleitungen, Experimente, Fragen), z. B. für
 * die Verweise aus dem ⓘ (`Abschnitt.hilfe` in help.ts), in der Reihenfolge der Seite; doppelte bleiben doppelt.
 */
export function helpAnchor(d: HelpData): string[] {
  return [...helpHTML(d).matchAll(/\sid="([^"]+)"/g)].map((x) => x[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
}

/**
 * Hilfeseite füllen: Inhalt in `ziel`, Inhaltsverzeichnis in `inhalt` (falls angegeben).
 */
export function helpPage(target_: HTMLElement, d: HelpData, content?: HTMLElement) {
  target_.insertAdjacentHTML('beforeend', helpHTML(d));
  if (content) content.innerHTML = helpContent(d);
  // Bilder mit doppelter Auflösung (deviceScaleFactor 2) in ihrer Grösse in der App zeigen
  for (const img of target_.querySelectorAll('.help-image img')) {
    if (!(img instanceof HTMLImageElement)) continue;
    const place = () => { if (img.naturalWidth) img.style.width = `${img.naturalWidth / 2}px`; };
    if (img.complete) place(); else img.addEventListener('load', place, { once: true });
  }
  // Sprung an einen Anker, nachdem der Inhalt steht (ein fehlerhafter Anker wird übergangen). Die Bilder haben ihre Höhe
  // erst nach dem Laden; der Sprung wird deshalb wiederholt, bis alle geladen sind, solange man nicht selbst scrollt (die
  // Verweise aus dem ⓘ führen tief in die Seite; Safari hält die Lage beim Nachladen nicht)
  let anchor = location.hash.slice(1);
  try { anchor = decodeURIComponent(anchor); } catch { /* wie geschrieben */ }
  const jump = anchor ? document.getElementById(anchor) : null;
  if (jump) {
    jump.scrollIntoView();
    let userScrolled = false;
    const halt = () => { userScrolled = true; };
    for (const ev of ['wheel', 'touchstart', 'keydown', 'mousedown']) addEventListener(ev, halt, { once: true, passive: true });
    const opened = [...target_.querySelectorAll('.help-image img')].filter((i) => i instanceof HTMLImageElement && !i.complete);
    for (const img of opened) img.addEventListener('load', () => { if (!userScrolled) jump.scrollIntoView(); }, { once: true });
  }
}

/**
 * In der App: Experiment aus der Adresse starten (`?experiment=<id>`, von der Hilfeseite). Entfernt den Parameter aus
 * der Adresse und gibt die gestartete Kennung zurück (sonst null). experimente: die Experimente der App (Kennung und
 * Modus). o.modusWaehlen: wechselt in den Modus des Experiments, bevor es startet (sonst beendete der Abgleich der Karte
 * ein Experiment aus einem anderen Modus gleich wieder; #114); o.einstiegSchliessen: schliesst die Karte „Erste Schritte“,
 * die ohne Zustand in der Adresse sonst zugleich erschiene; o.oeffnen: macht die Karte der Experimente sichtbar
 * (Abschnitt aufklappen), vor dem Start, damit der Fokus auf der Frage landet.
 */
export function experimentFromUrl(card: { startIt: (id: string) => void }, experiments: readonly { id: string, mode?: string }[], o: { selectMode?: (mode: string) => void, closeFirstSteps?: () => void, open_?: () => void } = {}): string | null {
  const url = new URL(location.href);
  const id = url.searchParams.get(EXPERIMENT_PARAM);
  if (id === null) return null;
  url.searchParams.delete(EXPERIMENT_PARAM);
  history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  const e = experiments.find((x) => x.id === id);
  if (!e) return null;
  if (e.mode !== undefined) o.selectMode?.(e.mode);
  o.closeFirstSteps?.();
  o.open_?.();
  card.startIt(id);
  return id;
}

/**
 * Prüft die Daten der Hilfeseite, für die Tests der App: Modi der Abläufe und Bereiche bekannt, Adressen der Modi, jedes
 * `zeige` einer Anleitung beginnt mit `#id` (eines Bereichs: wenn es eine ID hat) und diese ID steht im HTML der App (der Rest des Selektors und Elemente, die erst das
 * Programm erzeugt, prüft erst tools/help-images.ts), zu jedem Bild eine Datei, keine überzähligen Bilder, kein Anker
 * doppelt, Ergänzungen und Auslassungen nur zu gemeinsamen Texten, Adressen der Fragen, erzeugte Experimente mit
 * Parametern, jeder Anker aus `verweise` (z. B. die Ziele der ⓘ, `Abschnitt.hilfe`; mit `{modus}` in mindestens einem
 * Modus) auf der Seite. Rückgabe: Liste der Fehler. html:
 * Inhalt von index.html; dateien: Namen der Dateien im Ordner der Bilder.
 */
export function checkHelp(d: HelpData, { html, files, links_ = [] }: { html: string, files: string[], links_?: string[] }) {
  const error: string[] = [];
  const modes = new Set(d.modes.map((m) => m.id));
  for (const a of [...d.firstStepsList, ...(d.guides ?? []), ...d.experiments, ...(d.areas ?? [])]) {
    if (a.mode !== undefined && !modes.has(a.mode)) error.push(`${a.id}: unbekannter Modus ${a.mode}`);
  }
  for (const m of d.modes) if (!m.hash.startsWith('#')) error.push(`Modus ${m.id}: Adresse muss mit # beginnen`);
  for (const f of d.questions ?? []) if (f.app !== undefined && !f.app.startsWith('#')) error.push(`Frage ${f.id}: Adresse muss mit # beginnen`);
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]));
  // Anleitungen: Selektor beginnt mit #id (Leitfaden 5.3); Bereiche dürfen auch Bausteine ohne ID markieren (z. B.
  // header.top), geprüft wird dann nur die ID am Anfang, wo es eine gibt
  const element = (sel: string, where_: string, strict: boolean) => {
    const id = sel.match(/^#([\w-]+)/)?.[1];
    if (!id) { if (strict) error.push(`${where_}: Selektor muss mit #id beginnen (${sel})`); }
    else if (!ids.has(id)) error.push(`${where_}: Element #${id} fehlt in der App`);
  };
  const images = helpImages(d);
  for (const b of images) {
    b.showIt.forEach((z) => element(z, b.source, !b.numbers));
    if (b.viewport) element(b.viewport, b.source, false);
    if (!files.includes(b.file)) error.push(`${b.source}: Bild ${b.file} fehlt (node packages/shared/tools/help-images.ts)`);
    for (const h of b.previous ?? []) {
      if ('click' in h) { element(h.click, `${b.source}, vorher`, true); continue; }
      element(h.drag, `${b.source}, vorher`, true);
      if (h.points.length < 2) error.push(`${b.source}, vorher: Ziehen braucht mindestens zwei Punkte`);
      if (h.points.some(([x, y]) => !(x >= 0 && x <= 1 && y >= 0 && y <= 1))) error.push(`${b.source}, vorher: Punkte zwischen 0 und 1 (Bruchteile des Elements)`);
    }
  }
  // vorher wirkt nur auf das Bild seines Schritts; ohne zeige gibt es keines
  for (const a of [...d.firstStepsList, ...(d.guides ?? [])]) {
    a.steps.forEach((s, i) => { if (s.previous && !s.showIt) error.push(`${a.id}, Schritt ${i + 1}: vorher ohne zeige bleibt ohne Wirkung`); });
  }
  for (const e of d.experiments) {
    if (!generated(e) && e.steps.some((s) => s.previous)) error.push(`${e.id}: vorher gilt nur in Anleitungen (Bilder der Hilfeseite)`);
  }
  const names = images.map((b) => b.file);
  for (const n of new Set(names.filter((n, i) => names.indexOf(n) !== i))) error.push(`Bild ${n} doppelt`);
  for (const e of d.experiments) if (generated(e) && !e.params().length) error.push(`${e.id}: keine Parameter`);
  const expected = new Set(names);
  for (const f of files) if (f.endsWith('.png') && !expected.has(f)) error.push(`überzähliges Bild ${f}`);
  const anchor = helpAnchor(d);
  for (const a of new Set(anchor.filter((a, i) => anchor.indexOf(a) !== i))) error.push(`Anker ${a} doppelt`);
  const sharedIds = new Set([...OVERVIEW, ...CONCEPTS, ...TECHNOLOGY].map((t) => t.id));
  for (const id of [...Object.keys(d.addenda ?? {}), ...(d.without ?? [])]) {
    if (!sharedIds.has(id)) error.push(`kein gemeinsamer Text ${id} (ergaenzungen, ohne)`);
  }
  for (const id of Object.keys(d.addenda ?? {})) if ((d.without ?? []).includes(id)) error.push(`${id}: ergänzt und ausgelassen`);
  // Verweise mit {modus}: in mindestens einem Modus vorhanden (welche Modi einen Abschnitt zeigen, weiss nur die App)
  const present = new Set(anchor);
  for (const v of links_) {
    const goals = v.includes('{mode}') ? d.modes.map((m) => v.replace('{mode}', m.id)) : [v];
    if (!goals.some((z) => present.has(z))) error.push(`Verweis auf #${v}: kein solcher Anker auf der Hilfeseite`);
  }
  return error;
}
