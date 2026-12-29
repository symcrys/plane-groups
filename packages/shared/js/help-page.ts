// Help page of an app (shared guide §5.3, #24, #114): a manual for operating it. Structure (decision of Thomas,
// 15.11.2026): overview (purpose, parts, modes, layout of the workbench), operating concepts, per mode a reference
// (sidebar, panels, data panel), instructions and experiments, then typical questions and finally link, storage,
// offline, export, devices and keyboard. Shared texts in js/help-shared.ts, those of the app in its js/help-data.ts
// (type HelpData), the page itself in help.html.
//
// Images: tools/help-images.ts creates them in light mode under help/: per step of an instruction with `showIt` a
// section with the control framed (<walkthrough>-<no>.png), per area for reference a section with numbered markers
// (<mode>-<area>.png, in the overview <area>.png). checkHelp() is for the tests of the app.

import { t } from './language.ts';
import { generated, withoutHTML, byChapter, chapterTitle } from './walkthrough.ts';
import { OVERVIEW, CONCEPTS, TECHNOLOGY } from './help-shared.ts';

import type { Walkthrough, ImageAction, Experiment, Step } from './walkthrough.ts';
import type { Chapter } from './quiz-core.ts';

/**
 * Mode of the app: id as in `Walkthrough.mode`, name as on the tab, link address that selects it (e.g. `#m=form`),
 * purpose: what it is for (HTML without block elements, one or two sentences; the page puts it into a `<p>` or
 * `<li>`).
 */
export type HelpMode = { id: string, name: string, hash: string, purpose?: string };
/** Section with text (HTML): operating concept or shared text. */
export type HelpText = { id: string, title: string, text: string };
/**
 * Entry of an area: name and explanation (HTML). showIt: selector of the element that gets a numbered marker in the
 * image (if possible with `#id` at the start, then checkHelp checks the ID; otherwise e.g. `header.top`); entries
 * without `showIt` are listed below without a number. id: anchor of the entry (on the page `<mode>-<id>`), e.g. target
 * of an ⓘ.
 */
export type HelpEntry = { id?: string, showIt?: string, name: string, text: string };
/**
 * Area for reference (sidebar, panel, data panel) in one mode; without `mode` in every mode, each with its own image.
 * text: introduction (HTML with paragraphs `<p>`); name and text of an entry without block elements. Anchor on the
 * page `<mode>-<id>`. The image shows the section `viewport` (selector; without: the block around the markers, e.g.
 * card or panel) in the state `urlState` (without: the address of the mode), the entries with `showIt` numbered in
 * their order. page: page of the app that the image shows, if not `app` (then `urlState` without a value is empty);
 * open: clicks that lead to the view, before the elements are looked for.
 */
export type HelpArea = { id: string, mode?: string, title: string, text?: string, viewport?: string, urlState?: string,
  page?: string, open?: Extract<ImageAction, { click: string }>[], entryList: HelpEntry[] };
/**
 * Further part of the page after the modes, for something that is no mode (e.g. a learning area); anchor `id`, its
 * areas like those of a mode (`<id>-<area>`). purpose: HTML without block elements; urlState: address that the images
 * of its areas start from.
 */
export type HelpPart = { id: string, title: string, purpose?: string, urlState: string, areas: HelpArea[] };
/**
 * Typical question: answer (HTML), app: link address that shows it in the app, notes: anchor in the notes.
 */
export type HelpQuestion = { id: string, question: string, answer: string, app?: string, notes?: string };
/**
 * Data of the help page. modes: modes of the app; purpose: purpose of the app (HTML with paragraphs `<p>`); overview:
 * area “layout of the app” (image of the whole app, anchor `buildUp`); concepts: operating concepts of the app (after
 * the shared ones); areas: for reference per mode; firstSteps and instructions: instructions per mode (same type, the
 * first steps also as a card in the app, the instructions only here); experiments: as in the app; questions: typical
 * questions. addenda: HTML that is appended to a shared text (js/help-shared.ts, by id); replaced: HTML in place of the
 * body of a shared text (by id; the heading stays); without: shared texts that do not apply to the app. repo: GitHub repository (`owner/name`) for feedback. app: page of the app (default
 * index.html), notes: page of the notes (default notes.html), images: folder of the images (default help/), chapters:
 * chapters of the notes as in the quiz (#107). parts: further parts after the modes.
 */
export type HelpData = { modes: HelpMode[], firstStepsList: Walkthrough[], experiments: Experiment[], purpose?: string,
  overview?: HelpArea, concepts?: HelpText[], areas?: HelpArea[], guides?: Walkthrough[],
  questions?: HelpQuestion[], addenda?: Record<string, string>, replaced?: Record<string, string>, without?: string[], repo?: string, app?: string,
  notes?: string, images?: string, chapter?: readonly Chapter[], parts?: HelpPart[] };
/**
 * An image of the help page: file name (without folder), link address of the state, operating actions before it
 * (`previous` of the step: click on a selector or drag over points in fractions of its width and height), selectors of
 * the marked elements (numbered if `numbers`, otherwise framed), section (selector) and origin for messages; page and
 * open as in `HelpArea`.
 */
export type HelpImage = { file: string, urlState: string, previous?: ImageAction[], showIt: string[], numbers: boolean, viewport?: string,
  source: string, page?: string, open?: HelpArea['open'] };

/** Name of the parameter with which the help page starts an experiment in the app (`index.html?experiment=<id>#…`). */
export const EXPERIMENT_PARAM = 'experiment';

/** Escape an attribute value. */
const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const modeOf = (d: HelpData, id: string | undefined) => d.modes.find((m) => m.id === id) ?? d.modes[0];
/** Instructions of a mode (without mode: the first). */
const guidesIn = (d: HelpData, m: HelpMode) => [...d.firstStepsList, ...(d.guides ?? [])].filter((a) => (a.mode ?? d.modes[0].id) === m.id);
/** Areas of a mode (without mode: every one). */
const areasIn = (d: HelpData, m: HelpMode) => (d.areas ?? []).filter((b) => b.mode === undefined || b.mode === m.id);
/** Experiments of a mode (without mode: every one, as in the app). */
const experimentsIn = (d: HelpData, m: HelpMode) => d.experiments.filter((e) => e.mode === undefined || e.mode === m.id);
/** Shared texts of a group without the omitted ones. */
const shared = (d: HelpData, list: readonly HelpText[]) => list.filter((t) => !(d.without ?? []).includes(t.id));

/** A further part, where the functions for areas expect a mode (anchors and file names). */
const asMode = (p: HelpPart): HelpMode => ({ id: p.id, name: p.title, hash: p.urlState });

/** Anchor of an area or entry in a mode. */
const inMode = (m: HelpMode, id: string) => `${m.id}-${id}`;
/** File name of the image of an area (without mode: the overview). */
const areaFile = (b: HelpArea, m?: HelpMode) => `${m ? inMode(m, b.id) : b.id}.png`;

/**
 * The images of the help page. Instructions: one per step with `showIt`; state `image` of the step, otherwise the
 * address of the last step before it that has one (`action.hash` or `image`), otherwise that of the mode. Actions of
 * the app (`action.act`) do not affect the images; a step after an action therefore needs `image` if its image is to
 * show the effect, and `previous` for state that is not in the address (applies to its image only). Areas: one per
 * area and mode if it has entries with `showIt`.
 */
export function helpImages(d: HelpData): HelpImage[] {
  const images: HelpImage[] = [];
  const range = (b: HelpArea, m: HelpMode, imm?: HelpMode) => {
    const showIt = b.entryList.flatMap((e) => (e.showIt ? [e.showIt] : []));
    if (showIt.length) images.push({ file: areaFile(b, imm), urlState: b.urlState ?? (b.page ? '' : m.hash), showIt, numbers: true, ...(b.viewport ? { viewport: b.viewport } : {}), ...(b.page ? { page: b.page } : {}), ...(b.open ? { open: b.open } : {}), source: imm ? inMode(imm, b.id) : b.id });
  };
  if (d.overview) range(d.overview, d.modes[0]);
  for (const m of d.modes) for (const b of areasIn(d, m)) range(b, m, m);
  for (const p of d.parts ?? []) for (const b of p.areas) range(b, asMode(p), asMode(p));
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

/** First step of an experiment (for a generated one the step for the first parameter, as an example). */
const firstStep = (e: Experiment): Step | undefined => {
  if (!generated(e)) return e.steps[0];
  const p = e.params();
  return p.length ? e.make(p[0])[0] : undefined;
};

/** Image as HTML. */
const imageHTML = (src: string, alt: string) => `<figure class="help-image"><img src="${attr(src)}" alt="${attr(alt)}"></figure>`;

/**
 * Shared text with the addendum of the app, as a section with heading (h3) and anchor `<prefix><id>`.
 */
const textHTML = (d: HelpData, t: HelpText, prefix: string) => `<section class="help-text" id="${attr(prefix + t.id)}">
<h3>${t.title}</h3>
${d.replaced?.[t.id] ?? t.text}${d.addenda?.[t.id] ?? ''}
</section>`;

/**
 * Area for reference: text, image with numbered markers, numbered list (entries with `showIt`), further entries
 * without a number. m: mode (without: overview).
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
 * Instruction (first steps or further ones): per step text, image and, with a link address, “Show in the app”.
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
 * Experiments of a mode as a list, by chapters as in the app (byChapter in walkthrough.ts, #107); an experiment
 * without a mode appears in every mode, as in the app (walkthroughCard). Empty if there are none.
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
 * Content of the help page as HTML (structure above). Texts come from the data of the app and from js/help-shared.ts
 * (HTML allowed, shared guide §9).
 */
export function helpHTML(d: HelpData) {
  const app = d.app ?? 'index.html', notes = d.notes ?? 'notes.html';
  const images = new Map(helpImages(d).map((b) => [b.file, b]));
  const parts = [];

  // Overview: purpose, parts, modes, layout of the workbench, family, feedback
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

  // Operating concepts: shared ones, then those of the app
  const concepts = [...shared(d, CONCEPTS), ...(d.concepts ?? [])];
  if (concepts.length) parts.push(t(`<section class="help-part" id="concepts">
<h2>Bedienkonzepte</h2>
${concepts.map((t) => textHTML(d, t, 'concept-')).join('\n')}
</section>`, `<section class="help-part" id="concepts">
<h2>How the controls work</h2>
${concepts.map((t) => textHTML(d, t, 'concept-')).join('\n')}
</section>`));

  // per mode: purpose, reference, instructions, experiments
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

  // further parts
  for (const p of d.parts ?? []) parts.push(`<section class="help-mode" id="${attr(p.id)}">
<h2>${p.title}</h2>
${p.purpose ? `<p>${p.purpose}</p>` : ''}
${p.areas.map((b) => areaHTML(d, b, asMode(p))).join('\n')}
</section>`);

  // typical questions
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

  // Link, storage, offline, export, devices, keyboard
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
 * Table of contents of the help page as an HTML list: the parts, below them their sections.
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
  for (const p of d.parts ?? []) points.push(point(p.id, p.title, p.areas.map((b) => a(inMode(asMode(p), b.id), b.title))));
  if (d.questions?.length) points.push(point('questions', t('Typische Fragen', 'Common questions'), []));
  const technique = shared(d, TECHNOLOGY);
  if (technique.length) points.push(point('technique', t('Link, Speicher, offline und Geräte', 'Link, storage, offline and devices'), technique.map((t) => a(`technique-${t.id}`, t.title))));
  return `<ol>${points.join('')}</ol>`;
}

/**
 * All anchors of the help page (parts, sections, areas, entries with id, instructions, experiments, questions), e.g.
 * for the references from the ⓘ (`Section.help` in help.ts), in the order of the page; duplicates remain duplicates.
 */
export function helpAnchor(d: HelpData): string[] {
  return [...helpHTML(d).matchAll(/\sid="([^"]+)"/g)].map((x) => x[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
}

/**
 * Fill the help page: content into `target_`, table of contents into `content` (if given).
 */
export function helpPage(target_: HTMLElement, d: HelpData, content?: HTMLElement) {
  target_.insertAdjacentHTML('beforeend', helpHTML(d));
  if (content) content.innerHTML = helpContent(d);
  // Show images with double resolution (deviceScaleFactor 2) at their size in the app
  for (const img of target_.querySelectorAll('.help-image img')) {
    if (!(img instanceof HTMLImageElement)) continue;
    const place = () => { if (img.naturalWidth) img.style.width = `${img.naturalWidth / 2}px`; };
    if (img.complete) place(); else img.addEventListener('load', place, { once: true });
  }
  // Jump to an anchor after the content is there (a faulty anchor is skipped). The images only have their height after
  // loading; the jump is therefore repeated until all are loaded, as long as the user does not scroll (the references
  // from the ⓘ lead deep into the page; Safari does not keep the position while loading)
  let anchor = location.hash.slice(1);
  try { anchor = decodeURIComponent(anchor); } catch { /* as written */ }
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
 * In the app: start an experiment from the address (`?experiment=<id>`, from the help page). Removes the parameter
 * from the address and returns the started id (otherwise null). experiments: the experiments of the app (id and mode).
 * o.selectMode: switches to the mode of the experiment before it starts (otherwise the synchronisation of the card
 * would end an experiment from another mode at once; #114); o.closeIntro: closes the card “First steps”, which would
 * appear at the same time without a state in the address; o.open: makes the card of the experiments visible (open the
 * section) before the start, so that the focus lands on the question.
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
 * Checks the data of the help page, for the tests of the app: modes of the walkthroughs and areas known, addresses of
 * the modes, every `showIt` of an instruction starts with `#id` (of an area: if it has an ID) and this ID is in the
 * HTML of the app (the rest of the selector and elements that only the program creates are only checked by
 * tools/help-images.ts), a file for every image, no surplus images, no anchor twice, addenda and omissions only for
 * shared texts, addresses of the questions, generated experiments with parameters, every anchor from `links_` (e.g.
 * the targets of the ⓘ, `Section.help`; with `{mode}` in at least one mode) on the page. Returns: list of errors.
 * html: content of index.html; files: names of the files in the image folder; pages: content of the other pages that
 * areas show (`HelpArea.page`), without it their selectors are not checked.
 */
export function checkHelp(d: HelpData, { html, files, links_ = [], pages = {} }: { html: string, files: string[], links_?: string[], pages?: Record<string, string> }) {
  const error: string[] = [];
  const modes = new Set(d.modes.map((m) => m.id));
  for (const a of [...d.firstStepsList, ...(d.guides ?? []), ...d.experiments, ...(d.areas ?? []), ...(d.parts ?? []).flatMap((p) => p.areas)]) {
    if (a.mode !== undefined && !modes.has(a.mode)) error.push(`${a.id}: unknown mode ${a.mode}`);
  }
  for (const m of d.modes) if (!m.hash.startsWith('#')) error.push(`Mode ${m.id}: address has to start with #`);
  for (const p of d.parts ?? []) if (!p.urlState.startsWith('#')) error.push(`Part ${p.id}: address has to start with #`);
  for (const f of d.questions ?? []) if (f.app !== undefined && !f.app.startsWith('#')) error.push(`Question ${f.id}: address has to start with #`);
  const idsOf = (page: string) => new Set([...page.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]));
  const ids = idsOf(html);
  // Instructions: selector starts with #id (shared guide §5.3); areas may also mark blocks without an ID (e.g.
  // header.top), then only the ID at the start is checked, where there is one
  const element = (sel: string, where_: string, strict: boolean, known: Set<string> | null = ids) => {
    const id = sel.match(/^#([\w-]+)/)?.[1];
    if (!id) { if (strict) error.push(`${where_}: selector has to start with #id (${sel})`); }
    else if (known && !known.has(id)) error.push(`${where_}: element #${id} is missing in the app`);
  };
  const images = helpImages(d);
  for (const b of images) {
    const known = b.page === undefined ? ids : b.page in pages ? idsOf(pages[b.page]) : null;
    b.showIt.forEach((z) => element(z, b.source, !b.numbers, known));
    if (b.viewport) element(b.viewport, b.source, false, known);
    for (const h of b.open ?? []) element(h.click, `${b.source}, open`, false, known);
    if (!files.includes(b.file)) error.push(`${b.source}: image ${b.file} is missing (node packages/shared/tools/help-images.ts)`);
    for (const h of b.previous ?? []) {
      if ('click' in h) { element(h.click, `${b.source}, vorher`, true); continue; }
      element(h.drag, `${b.source}, vorher`, true);
      if (h.points.length < 2) error.push(`${b.source}, before: dragging needs at least two points`);
      if (h.points.some(([x, y]) => !(x >= 0 && x <= 1 && y >= 0 && y <= 1))) error.push(`${b.source}, before: points between 0 and 1 (fractions of the element)`);
    }
  }
  // previous only affects the image of its step; without showIt there is none
  for (const a of [...d.firstStepsList, ...(d.guides ?? [])]) {
    a.steps.forEach((s, i) => { if (s.previous && !s.showIt) error.push(`${a.id}, step ${i + 1}: before without show has no effect`); });
  }
  for (const e of d.experiments) {
    if (!generated(e) && e.steps.some((s) => s.previous)) error.push(`${e.id}: before only applies in guides (images of the help page)`);
  }
  const names = images.map((b) => b.file);
  for (const n of new Set(names.filter((n, i) => names.indexOf(n) !== i))) error.push(`image ${n} twice`);
  for (const e of d.experiments) if (generated(e) && !e.params().length) error.push(`${e.id}: no parameters`);
  const expected = new Set(names);
  for (const f of files) if (f.endsWith('.png') && !expected.has(f)) error.push(`surplus image ${f}`);
  const anchor = helpAnchor(d);
  for (const a of new Set(anchor.filter((a, i) => anchor.indexOf(a) !== i))) error.push(`anchor ${a} twice`);
  const sharedIds = new Set([...OVERVIEW, ...CONCEPTS, ...TECHNOLOGY].map((t) => t.id));
  const changed = [...Object.keys(d.addenda ?? {}), ...Object.keys(d.replaced ?? {})];
  for (const id of [...changed, ...(d.without ?? [])]) {
    if (!sharedIds.has(id)) error.push(`no shared text ${id} (additions, replacements, without)`);
  }
  for (const id of new Set(changed)) if ((d.without ?? []).includes(id)) error.push(`${id}: changed and left out`);
  // References with {mode}: present in at least one mode (which modes show a section is known only to the app)
  const present = new Set(anchor);
  for (const v of links_) {
    const goals = v.includes('{mode}') ? d.modes.map((m) => v.replace('{mode}', m.id)) : [v];
    if (!goals.some((z) => present.has(z))) error.push(`Reference to #${v}: no such anchor on the help page`);
  }
  return error;
}
