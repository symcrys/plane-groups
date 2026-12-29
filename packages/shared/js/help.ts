// Help: tooltips (laptop: mouse or keyboard focus) and ⓘ explanations per section (all devices, #140). The app provides
// the texts (initHelp); only the mechanics are here. Styles in css/app.css (.tip, .infobtn, .helpbox). The pointing
// device used last is on <html> as `data-pointer` (mouse | touch); the texts for mouse and touch (.only-fine,
// .only-coarse) follow it, also in the ⓘ, and so do the touch targets (--target in css/app.css, #135), such as the ⓘ
// with 28 px for the mouse and 40 px for touch. A pen counts as touch (no tooltip, texts say “tap”). The device only
// changes on pointerdown and pointermove, not on pointerover: if the layout changes after a tap, the browser reports a
// pointerover of type mouse under the resting mouse pointer on its own (review of #152). checkTooltips() is for the
// tests of the app.

import { t } from './language.ts';
import { esc } from './format.ts';

/**
 * Explanations of an area: heading is the selector of its heading (h2, summary, the head of a panel or of the key
 * data), intro the introductory paragraphs, body further HTML made on opening, ids the element IDs of the controls, help
 * the anchor of the matching place on the help page (at the end of the explanations “More in the help”, #114); `{mode}`
 * in it stands for the mode when opening (anchor of an area of the help page: `{mode}-<id>`). Several sections may have
 * the same heading: `mode` says in which mode each one holds, and in other modes there is no ⓘ. overlay: the
 * explanations lie over the content below the heading and close on a tap elsewhere or Escape.
 */
export type Section = { heading: string, mode?: string, intro?: string | string[], body?: () => string, ids: string[],
  help?: string, overlay?: boolean };
/** Element with a tooltip (data-tip), also in SVG. */
export type WithTip = HTMLElement | SVGElement;
/**
 * Texts of the help (HTML) per element ID. helpMode: id of the mode that is being shown (for `{mode}` in
 * `Section.help`; without: the placeholder becomes empty).
 */
export type HelpTexts = { tips?: Record<string, string>, sections?: Section[], labels?: Record<string, string>,
  helpMode?: () => string };

/**
 * Maximum length of a tooltip in characters (without markup). The guide value of the rule is one sentence (shared
 * guide §5.3, decision of Thomas, 9.11.2026, #114); only the length is checked, anything more detailed belongs in the
 * ⓘ and on the help page.
 */
export const TIP_MAX = 120;
/** Maximum length of a tooltip that the app names as an exception (`longer` in `checkTooltips`, shared guide §5.3). */
export const TIP_MAX_EXCEPTION = 160;

/**
 * Tags that need a tooltip as controls (with id; input except type="hidden"). Attribute values in quotes may contain
 * `>`. An HTML comment is found as a whole and skipped (without a tag).
 */
const CONTROL = /<!--[\s\S]*?-->|<(button|input|select|textarea|a)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
/** Value of an attribute (in quotes or without), not of one that merely ends the same, such as data-id. */
const attributeName = (attrs: string, name: string) => {
  const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3]) : undefined;
};

/**
 * Checks the tooltips of an app, for its tests: every control with id in `html` (button, input, select, textarea, a)
 * has an entry in `tips`, unless it is listed in `without` (exceptions according to the shared guide §5.3:
 * self-explanatory links, close “×”, export buttons with text). Every exception has to occur in the HTML and must not
 * have a tooltip, so that the list does not get out of date. An element with a tooltip has no `title` (the browser
 * would otherwise show two). No tooltip is longer than `max` characters (without markup; entities and characters with
 * an overbar count as one). Elements without id, elements in comments and those that the app only creates in code
 * (`setTip`) are not seen by this check. Exceptions to the length (shared guide §5.3) are named by `longer`: they may
 * have up to `TIP_MAX_EXCEPTION` characters and must be longer than `max`, so that the list does not get out of date.
 * Returns: list of errors (empty if everything is right).
 * @param html content of index.html
 * @param tips texts of the tooltips per id (TIPS of the app)
 */
export function checkTooltips(html: string, tips: Record<string, string>, { without: without = [], max = TIP_MAX, longer = [] }: { without?: string[], max?: number, longer?: string[] } = {}): string[] {
  const f: string[] = [];
  const ids: Set<string> = new Set();
  for (const [, tag, attrs] of html.matchAll(CONTROL)) {
    if (tag === undefined) continue; // comment
    const id = attributeName(attrs, 'id');
    if (!id || attributeName(attrs, 'type')?.toLowerCase() === 'hidden') continue;
    ids.add(id);
    if (!(id in tips) && !without.includes(id)) f.push(`${tag.toLowerCase()}#${id}: no tooltip`);
    if (id in tips && attributeName(attrs, 'title') !== undefined) f.push(`${tag.toLowerCase()}#${id}: title and tooltip (remove title)`);
  }
  for (const id of without) {
    if (!ids.has(id)) f.push(`${id}: exception, but no control with this id in the HTML`);
    if (id in tips) f.push(`${id}: exception, but has a tooltip`);
  }
  for (const [id, text] of Object.entries(tips)) {
    // for counting only: remove tags repeatedly until there is nothing left to remove (like withoutHTML in
    // walkthrough.ts), then remaining angle brackets; entities count as one character, combining characters (x̄) not in
    // addition
    let t = text;
    for (let alt = ''; alt !== t;) { alt = t; t = t.replace(/<[^<>]*>/g, ''); }
    const n = [...t.replace(/[<>]/g, '').replace(/&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/gi, '_').replace(/\p{M}/gu, '')].length;
    const limit = longer.includes(id) ? TIP_MAX_EXCEPTION : max;
    if (n > limit) f.push(`${id}: tooltip with ${n} characters, longer than ${limit}`);
    else if (longer.includes(id) && n <= max) f.push(`${id}: length exception, but only ${n} characters (remove from “longer”)`);
  }
  for (const id of longer) if (!(id in tips)) f.push(`${id}: length exception without tooltip`);
  return f;
}

let cfg: Required<HelpTexts> = { tips: {}, sections: [], labels: {}, helpMode: () => '' };
let tipEl: HTMLElement | null = null;
let tipFor: WithTip | null = null;
let tipDesc: Element | null = null;
let showTimer: ReturnType<typeof setTimeout> | undefined;
/** Element whose tooltip is to appear after the delay. */
let planned: WithTip | null = null;
// Whether tooltips appear is decided by the device used last, not by the primary pointing device of the browser (media
// query): laptops with a touchscreen often report `pointer: coarse` under Windows, even with a mouse connected (#114).
// Mouse: tooltip on hover; keyboard: on focus; tapping on the touchscreen: none.
/** Did the last pointer movement come from a mouse? */
let mouse: boolean = false;
/** Has the keyboard been used since the last tap or click? */
let keyboard: boolean = false;

/**
 * Element at which the tooltip of an ID appears (for inputs the whole row).
 */
function anchorOf(id: string): HTMLElement | null {
  const el = document.getElementById(id);
  if (!el) return null;
  return el.matches('input, select, output') ? el.closest('.check, .range, .field') || el : el;
}

/**
 * Set the tooltip text of an element (also for dynamically created buttons). HTML allowed.
 */
export function setTip(el: WithTip | null, html: string) {
  if (!el) return;
  el.dataset.tip = html;
  el.removeAttribute('title'); // otherwise two tooltips
}

/**
 * Show the tooltip above (otherwise below) the area below at position x.
 */
function place(tipEl: HTMLElement, x: number, y: number, below: { top: number, bottom: number }) {
  const r = tipEl.getBoundingClientRect();
  const m = 8;
  const left = Math.min(Math.max(m, x - r.width / 2), window.innerWidth - r.width - m);
  let top = below.top - r.height - 10;
  if (top < m) top = below.bottom + 10;
  tipEl.style.left = `${left}px`;
  tipEl.style.top = `${top}px`;
}

/**
 * Show the tooltip at an element; the description goes to the element being operated (with focus the input field).
 */
function showFor(el: WithTip, desc: Element = el) {
  if (!tipEl) return;
  tipFor = el;
  tipDesc = desc;
  tipEl.innerHTML = el.dataset.tip ?? '';
  tipEl.hidden = false;
  desc.setAttribute('aria-describedby', 'tip');
  const b = el.getBoundingClientRect();
  place(tipEl, b.left + b.width / 2, b.top, b);
}

/**
 * Show the tooltip at a screen position (e.g. above a pole).
 */
export function showTipAt(html: string, x: number, y: number) {
  if (!tipEl || !mouse) return;
  clearTimeout(showTimer);
  tipFor = null;
  tipEl.innerHTML = html;
  tipEl.hidden = false;
  place(tipEl, x, y, { top: y - 6, bottom: y + 14 });
}

export function hideTip() {
  clearTimeout(showTimer);
  planned = null;
  if (!tipEl) return;
  tipEl.hidden = true;
  if (tipDesc) tipDesc.removeAttribute('aria-describedby');
  tipFor = null; tipDesc = null;
}

/**
 * Element with a tooltip in which an event took place (with pointer and focus the target is always an element).
 */
const tipOf = (target_: EventTarget | null) => ((target_ as Element).closest('[data-tip]') as WithTip | null);

function buildHelpBox(sec: Section) {
  const box = document.createElement('div');
  box.className = 'helpbox';
  const rows = sec.ids.map((id) => {
    const a = anchorOf(id);
    if (!a || a.closest('[hidden]')) return '';
    // not a control of a menu that does not exist here (e.g. export on the phone)
    const menu = a.closest('details');
    if (menu && getComputedStyle(menu).display === 'none') return '';
    // cfg.labels: HTML of the app; otherwise the visible text of the control, escaped as text
    const lab = cfg.labels[id] || esc((a.querySelector('label') || a).textContent.trim().replace(/\s+/g, ' ').replace(/\d[\d.,]*\s*°?$/, '').trim());
    return `<dt>${lab}</dt><dd>${cfg.tips[id]}</dd>`;
  }).join('');
  // Reference to the help page (#114), with the mode at this moment; without a mode to the start of the page instead of
  // an anchor that does not exist
  const mode = cfg.helpMode();
  const anchor = sec.help && (!sec.help.includes('{mode}') || mode) ? `#${encodeURIComponent(sec.help.replace('{mode}', mode))}` : '';
  const more = sec.help ? t(`<p class="help-reference"><a href="${esc(`help.html${anchor}`)}">Mehr in der Hilfe</a></p>`, `<p class="help-reference"><a href="${esc(`help.html${anchor}`)}">More in Help</a></p>`) : '';
  const intro = [sec.intro ?? []].flat().filter(Boolean).map((p) => `<p>${p}</p>`).join('');
  box.innerHTML = `${intro}${sec.body?.() ?? ''}${rows ? `<dl>${rows}</dl>` : ''}${more}`;
  return box;
}

/**
 * Attaches the ⓘ to the last word of a title, inside an element that does not wrap (`.nobr`): when the title wraps,
 * the ⓘ moves to the new line together with the last word, never alone (condition of Thomas, #140). If the title ends
 * with an element (e.g. a symbol), that element is kept together with the ⓘ as a whole; the title of a `summary` is
 * therefore plain text inside it, not wholly inside one element (otherwise it would no longer wrap).
 */
function pin(title: HTMLElement, btn: HTMLElement) {
  const nobr = document.createElement('span');
  nobr.className = 'nobr';
  let lastItem = title.lastChild;
  // skip whitespace and comments at the end
  while (lastItem && (lastItem.nodeType === Node.COMMENT_NODE || (lastItem.nodeType === Node.TEXT_NODE && !lastItem.textContent?.trim()))) {
    const before_ = lastItem.previousSibling;
    lastItem.remove();
    lastItem = before_;
  }
  if (lastItem && lastItem.nodeType === Node.TEXT_NODE) {
    const text = (lastItem as Text);
    const t = text.data.trimEnd();
    const i = t.search(/\S+$/);
    text.data = t.slice(0, i);
    nobr.append(t.slice(i));
    if (!text.data) text.remove();
  } else if (lastItem) nobr.append(lastItem);
  nobr.append(btn);
  title.append(nobr);
}

/**
 * Set up tooltips and ⓘ explanations. tips: tooltip text (HTML) per element ID; for input fields it appears on the
 * whole row (.check, .range, .field). sections: the areas with an ⓘ (`Section`). labels: caption per ID in the ⓘ explanation where the text of
 * the element does not fit.
 */
export function initHelp({ tips = {}, sections = [], labels = {}, helpMode = () => '' }: HelpTexts = {}) {
  cfg = { tips, sections, labels, helpMode };
  const tip = document.createElement('div');
  tip.id = 'tip';
  tip.className = 'tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.appendChild(tip);
  tipEl = tip;
  for (const [id, text] of Object.entries(tips)) setTip(anchorOf(id), text);

  // Laptop: mouse (delayed) and keyboard focus. The device counts per event, not the media query.
  const device = (e: PointerEvent) => {
    mouse = e.pointerType === 'mouse';
    // for CSS (.only-fine, .only-coarse, touch targets): write only on a change
    const pointer = mouse ? 'mouse' : 'touch';
    const d = document.documentElement.dataset;
    if (d.pointer !== pointer) d.pointer = pointer;
  };
  document.addEventListener('pointerdown', (e) => { device(e); keyboard = false; }, true);
  document.addEventListener('keydown', () => { keyboard = true; }, true);
  /** Show the tooltip of an element after the delay if it is not already shown or scheduled. */
  const plan = (el: WithTip | null) => {
    if (el === tipFor || el === planned) return;
    hideTip();
    if (!el) return;
    planned = el;
    showTimer = setTimeout(() => { planned = null; showFor(el); }, 450);
  };
  document.addEventListener('pointermove', (e) => { device(e); if (mouse) plan(tipOf(e.target)); }, true);
  // no change of device here (above); after a tap a tooltip only appears once the mouse moves
  document.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && mouse) plan(tipOf(e.target)); });
  document.addEventListener('pointerout', (e) => {
    const el = tipOf(e.target);
    if (el && !el.contains((e.relatedTarget as Node | null))) hideTip();
  });
  document.addEventListener('focusin', (e) => {
    const target_ = (e.target as Element);
    const el = tipOf(target_);
    if (el && target_.matches(':focus-visible') && (mouse || keyboard)) showFor(el, target_);
  });
  document.addEventListener('focusout', hideTip);
  document.addEventListener('pointerdown', hideTip, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
  window.addEventListener('scroll', hideTip, true);

  // ⓘ at the headings of the areas opens their explanations (on all devices, #140). The app renders some headings again
  // and again; the ⓘ and open explanations are put back into them.
  slots = [...new Set(sections.map((s) => s.heading))].map((heading) => makeSlot(heading, sections.filter((s) => s.heading === heading)));
  placeHelp();
  new MutationObserver(placeHelp).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  document.addEventListener('pointerdown', (e) => {
    for (const s of slots) if (s.open?.overlay && !s.box?.contains(e.target as Node) && !s.btn.contains(e.target as Node)) s.close();
  }, true);
  // in the capture phase and stopped there: Escape closes the explanations only, not full screen or a menu as well
  document.addEventListener('keydown', (e) => {
    const open = e.key === 'Escape' ? slots.filter((s) => s.open?.overlay) : [];
    if (!open.length) return;
    hideTip();
    for (const s of open) s.close();
    e.preventDefault(); e.stopPropagation();
  }, true);
}

/** The ⓘ of one heading and its explanations. */
type Slot = { btn: HTMLButtonElement, box: HTMLElement | null, open: Section | null, place: () => void, close: () => void };
let slots: Slot[] = [];

/**
 * Put the ⓘ and open explanations back into headings that have been rendered again. The app calls it right after
 * rendering, so that the page does not lose its scroll position in between; otherwise it happens on its own.
 */
export function placeHelp() {
  for (const s of slots) s.place();
}

function makeSlot(heading: string, list: Section[]): Slot {
  const current = () => list.find((s) => !s.mode || s.mode === cfg.helpMode()) ?? null;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'infobtn';
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-label', t('Erklärungen zu diesem Bereich', 'Explanations for this area'));
  setTip(btn, t('Erklärungen zu diesem Bereich ein- und ausklappen.', 'Show or hide the explanations for this area.'));
  btn.innerHTML = '<span aria-hidden="true">i</span>';
  let openedByHelp = false;
  // A section that the explanation opens is closed again on closing and not remembered (data-quiet: a toggle listener
  // of the app that remembers open sections should not store this change).
  const setOpenQuietly = (details: HTMLDetailsElement | null | undefined, open: boolean) => {
    if (details && details.open !== open) { details.dataset.quiet = '1'; details.open = open; }
  };
  const slot: Slot = {
    btn, box: null, open: null,
    close() {
      if (!slot.box) return;
      if (slot.box.contains(document.activeElement)) btn.focus();
      slot.box.remove(); slot.box = null; slot.open = null; btn.setAttribute('aria-expanded', 'false');
      if (openedByHelp) setOpenQuietly(document.querySelector(heading)?.closest('details'), false);
      openedByHelp = false;
    },
    place() {
      const h = document.querySelector<HTMLElement>(heading);
      const sec = current();
      if (btn.hidden !== !sec) btn.hidden = !sec;
      if (slot.open && slot.open !== sec) slot.close();
      if (!h) return;
      // in the head of a panel the ⓘ follows the title, also for the keyboard
      if (!h.contains(btn)) { if (list[0]?.overlay && h.firstElementChild) h.firstElementChild.after(btn); else attach(h, btn); }
      // the heading was rendered again: the explanations too, with what they read from the page now
      if (slot.open && !slot.box?.isConnected) show(h, slot.open);
    },
  };
  const show = (h: HTMLElement, sec: Section) => {
    const top = slot.box?.scrollTop ?? 0;
    slot.box?.remove();
    const box = slot.box = buildHelpBox(sec);
    slot.open = sec;
    box.setAttribute('aria-live', 'off'); // not read out again with every rendering of a live region around it
    // the explanations of a panel lie inside its head, so that they can hang below it
    if (sec.overlay) { box.classList.add('overlay'); h.append(box); keepInside(box); } else h.after(box);
    box.scrollTop = top;
  };
  btn.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation(); // click on ⓘ in <summary>: do not count as opening or closing
    if (slot.box) { slot.close(); return; }
    const h = document.querySelector<HTMLElement>(heading);
    const sec = current();
    if (!h || !sec) return;
    // The explanations refer to the controls; the section is therefore opened temporarily
    const details = h.closest('details');
    if (details && !details.open) { openedByHelp = true; setOpenQuietly(details, true); }
    show(h, sec);
    btn.setAttribute('aria-expanded', 'true');
  });
  return slot;
}

/** Shift explanations that would stick out of the window at the side. */
function keepInside(box: HTMLElement) {
  const r = box.getBoundingClientRect();
  const right = document.documentElement.clientWidth - 8;
  const dx = r.left < 8 ? 8 - r.left : r.right > right ? right - r.right : 0;
  if (dx) box.style.translate = `${dx}px 0`;
}

function attach(h: HTMLElement, btn: HTMLButtonElement) {
  if (h.tagName === 'SUMMARY') {
    // Title (without .sumhint) in an element of its own, the ⓘ fixed to the last word (#140)
    const title = document.createElement('span');
    title.className = 'sumTitle';
    const notes_ = [...h.childNodes].filter((n) => n instanceof Element && n.classList.contains('sumhint'));
    title.append(...[...h.childNodes].filter((n) => !notes_.includes(n)));
    pin(title, btn);
    const label = document.createElement('span');
    label.className = 'sumlabel';
    label.append(title, ...notes_);
    h.append(label);
  } else h.append(btn);
}
