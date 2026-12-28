// Small helpers for all pages of an app (app, notes, quiz): elements of the page, entering the version number, held
// Enter key, “Reset all settings”, offline operation, image export (button with menu), mode selection as tabs.

// ------------------------------------------------------------------ Elements of the page
// The type check does not know the HTML. The helpers therefore check at run time whether the element is there and of
// the expected kind, and otherwise throw an error that names the ID or the selector: a mistake in the HTML shows up at
// the first access and not later somewhere else. Same task, same name in all apps. The helpers search the whole page;
// searches inside an element (e.g. a figure) stay in the file.

import { t } from './language.ts';

/**
 * Error for an element of the wrong kind. Same name but different kind: the element comes from another window or
 * document (e.g. an iframe), which has its own kinds.
 */
const wrongKind = (where_: string, el: Element, kind: { name: string }) => new Error(`${where_} is ${el.constructor.name}, expected ${kind.name}`
  + (el.constructor.name === kind.name ? ' (from another window or document)' : ''));

/**
 * Element of the page by ID, checked for the expected kind.
 * @param l expected kind, e.g. HTMLInputElement
 */
export function byId_<T extends Element = HTMLElement>(id: string, kind: { new (): T }): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Element #${id} is missing`);
  if (!(el instanceof kind)) throw wrongKind(`Element #${id}`, el, kind);
  return el;
}
/** HTML element by ID. */
export const $ = (id: string) => byId_(id, HTMLElement);
/** Input field (input) by ID. */
export const input_ = (id: string) => byId_(id, HTMLInputElement);
/** Selection field (select) by ID. */
export const selection = (id: string) => byId_(id, HTMLSelectElement);
/** Button by ID. */
export const button = (id: string) => byId_(id, HTMLButtonElement);
/** Collapsible section (details) by ID. */
export const section = (id: string) => byId_(id, HTMLDetailsElement);
/** SVG graphic (svg) by ID. */
export const graphic = (id: string) => byId_(id, SVGSVGElement);

/**
 * First element of the page matching the selector, checked for the expected kind (without it: HTML element).
 */
export function element<T extends Element = HTMLElement>(sel: string, kind: { new (): T } = ((HTMLElement as unknown) as { new (): T })): T {
  const el = document.querySelector(sel);
  if (!el) throw new Error(`No element for ${sel}`);
  if (!(el instanceof kind)) throw wrongKind(`Element for ${sel}`, el, kind);
  return el;
}
/**
 * All elements of the page matching the selector (also none), each checked for the expected kind (without it: HTML
 * element).
 */
export function elements<T extends Element = HTMLElement>(sel: string, kind: { new (): T } = ((HTMLElement as unknown) as { new (): T })): T[] {
  const list = [...document.querySelectorAll(sel)];
  for (const el of list) if (!(el instanceof kind)) throw wrongKind(`Element for ${sel}`, el, kind);
  return (list as T[]);
}

/** Write the version number into all elements with data-version. */
export function insertVersion(version: string) {
  document.querySelectorAll('[data-version]').forEach((el) => { el.textContent = version; });
}

// ------------------------------------------------------------------ keyboard

/**
 * A held Enter key only acts on the element on which it was pressed (shared guide §5.4): if the focus moves on
 * meanwhile, for instance from an answer to “Next” or from a button that disables itself, the key repeat does not
 * trigger the new element. Call once per page; in the quiz initQuiz does it. What is prevented is what the browser
 * triggers; a keydown handler of your own for the Enter key has to observe `defaultPrevented` itself.
 */
export function limitEnterKey() {
  let pressed: EventTarget | null = null;
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (!e.repeat) pressed = e.target;
    else if (e.target !== pressed) e.preventDefault();
  }, true);
}

// ------------------------------------------------------------------ Reset all settings

/**
 * “Reset all settings” (shared guide §5.2): deletes all entries in the browser storage that start with “<prefix>-”,
 * except the learning progress (quiz “<prefix>-quiz…”, experiments “<prefix>-experiments”), the chosen language
 * (“<prefix>-language”) and light or dark (“<prefix>-theme”), and reloads the page without a hash. This reliably reaches the start state, also for state
 * and entries that the app gets later, and the first-steps card appears again. Other apps at the same address have
 * prefixes of their own. Whatever the app still stores until pagehide when leaving the page is deleted again by
 * pagehide; after that (visibilitychange, unload) it must not store anything.
 * @param prefix prefix of the app, e.g. 'stereo' (shared guide §5.2)
 */
export function resetAllSettings(prefix: string) {
  const owned = prefix + '-', quiz = prefix + '-quiz', experiments = prefix + '-experiments'; // learning progress stays
  const remove_ = () => {
    try {
      const way = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        // the chosen language and light or dark are not settings of the view and stay
        if (k !== null && k.startsWith(owned) && !k.startsWith(quiz) && k !== experiments && k !== owned + 'language' && k !== owned + 'theme') way.push(k);
      }
      for (const k of way) localStorage.removeItem(k);
    } catch { /* go on without storage */ }
  };
  remove_();
  window.addEventListener('pagehide', remove_);
  location.replace(location.pathname + location.search);
}

// ------------------------------------------------------------------ offline operation

/**
 * Register the service worker (offline operation, e.g. in a lecture hall without Wi-Fi). Only over HTTPS; with local:
 * true also locally if the address contains ?sw (for testing). reload_: if a new version takes over the page, it
 * reloads once (the app itself; notes and quiz do not).
 */
export function offline({ file = 'sw.js', local = false, reloadPage = false }: { file?: string, local?: boolean, reloadPage?: boolean } = {}) {
  if (!('serviceWorker' in navigator)) return;
  if (!(location.protocol === 'https:' || (local && new URLSearchParams(location.search).has('sw')))) return;
  if (reloadPage) {
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !reloaded) { reloaded = true; location.reload(); }
    });
  }
  navigator.serviceWorker.register(file).catch(() => { /* go on without offline operation */ });
}

// ------------------------------------------------------------------ Image export: one button with a menu

/**
 * An entry of the export menu. run still runs inside the click handling (Safari requires that for the clipboard); if
 * it fails (error or rejected promise), the button shortly shows “Not possible”, otherwise success, if given.
 */
export type ExportEntry = { text: string, run: () => (void | Promise<unknown>), success?: string };

/**
 * Export as one button with a menu (shared guide §4 and §5.1; “Menu Button” pattern of the WAI-ARIA Authoring
 * Practices): the button (in an element .tools.export) opens a menu with the entries, e.g. copy, SVG, PNG. Keyboard:
 * Enter, space or arrow down open on the first entry, arrow up on the last; in the menu arrows (wrapping), Home and
 * End; Esc closes and returns the focus to the button, Tab closes. A click outside closes too. Feedback (“Copied”,
 * “Not possible”) shortly in the text of the button, because the menu is closed then, and for screen readers in a
 * status message; the name of the button (aria-label) stays the caption. Call once per button (the menu lives as long
 * as the page). The menu hangs below the button inside the panel, which clips with overflow: hidden: meant for few
 * entries, such as the three of the image export.
 * @param button button with id and only text as content (the feedback replaces it briefly); the menu is created as the
 * next sibling (id: <button-id>-menu)
 * @param entryList at least one
 */
export function exportMenu(button: HTMLButtonElement, entryList: ExportEntry[]): { menu: HTMLElement, close_: () => void } {
  if (!button.id) throw new Error('exportMenu: the button needs an id');
  if (button.hasAttribute('aria-controls')) throw new Error(`exportMenu: #${button.id} already has a menu`);
  if (!entryList.length) throw new Error('exportMenu: no entries');
  const menu = document.createElement('div');
  menu.className = 'export-menu';
  menu.id = `${button.id}-menu`;
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-labelledby', button.id);
  menu.hidden = true;
  const points = entryList.map((e) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    b.tabIndex = -1;
    b.textContent = e.text;
    return b;
  });
  menu.append(...points);
  const status = document.createElement('span');
  status.className = 'sr';
  status.setAttribute('role', 'status');
  button.after(menu, status);
  button.setAttribute('aria-haspopup', 'menu');
  button.setAttribute('aria-controls', menu.id);
  button.setAttribute('aria-expanded', 'false');

  const labelling = button.textContent ?? '';
  button.setAttribute('aria-label', labelling);
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Feedback in the text of the button and as a status message, after 1.6 s the caption again. */
  const report = (text: string) => {
    clearTimeout(timer);
    button.textContent = text;
    status.textContent = text;
    timer = setTimeout(() => { button.textContent = labelling; status.textContent = ''; }, 1600);
  };
  const opened = () => !menu.hidden;
  const focusEl = (i: number) => points[(i + points.length) % points.length]?.focus();
  /** @param i entry that gets the focus */
  const open_ = (i: number = 0) => {
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    // right-aligned below the button; if there is not enough room on the left (button at the start of a row),
    // left-aligned, so that the panel (overflow: hidden) clips nothing
    menu.classList.remove('links');
    const frame = (button.closest('.panel') ?? document.documentElement).getBoundingClientRect();
    if (menu.getBoundingClientRect().left < frame.left) menu.classList.add('links');
    focusEl(i);
  };
  const close_ = () => {
    if (!opened()) return;
    menu.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  };

  button.addEventListener('click', () => { if (opened()) close_(); else open_(); });
  button.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      open_(e.key === 'ArrowDown' ? 0 : -1);
    }
  });
  menu.addEventListener('keydown', (e) => {
    const i = points.findIndex((b) => b === document.activeElement);
    const target_: Record<string, number> = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: -1 };
    if (e.key in target_) { e.preventDefault(); focusEl(target_[e.key]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close_(); button.focus(); }
    else if (e.key === 'Tab') close_();
  });
  // focus leaves button and menu (e.g. click or tap elsewhere): close
  menu.addEventListener('focusout', (e) => {
    const after_ = (e.relatedTarget as Node | null);
    if (after_ && (menu.contains(after_) || after_ === button)) return;
    if (after_) close_();
  });
  document.addEventListener('pointerdown', (e) => {
    const t = (e.target as Node);
    if (opened() && !menu.contains(t) && !button.contains(t)) close_();
  });
  points.forEach((b, i) => b.addEventListener('click', () => {
    close_();
    button.focus();
    const { run, success } = entryList[i];
    let result: void | Promise<unknown>;
    try { result = run(); } catch { report(t('Nicht möglich', 'Not possible')); return; }
    Promise.resolve(result).then(() => { if (success) report(success); }, () => report(t('Nicht möglich', 'Not possible')));
  }));
  return { menu, close_ };
}

/** Download a file (image export). */
export function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/**
 * PNG to the clipboard (image export; pastes into slides as an image). Call still inside the click handling: Safari
 * requires that, and the PNG therefore goes to ClipboardItem as a promise. png only creates it once the clipboard is
 * there (otherwise an error while creating it would go unhandled).
 */
export function toClipboard(png: () => Promise<Blob>) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') return Promise.reject(new Error('no clipboard for images'));
  return navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]);
}

// ------------------------------------------------------------------ choice of mode as tabs

/**
 * Mode selection as a complete tab pattern (WAI-ARIA Authoring Practices, tabs with automatic activation; shared guide
 * §5.4): buttons with role="tab" in an element with role="tablist", one shared element with role="tabpanel" for the
 * content. Arrow keys left/right (wrapping), Home and End select the next tab that is not disabled and fire its click;
 * the app reacts in the click as before. Only the selected tab is in the focus order (tabindex); if it is disabled,
 * the first free one. The app calls markIt(id) wherever a change of mode passes through (also when loading from a link
 * or from storage) instead of setting aria-selected itself, and calls modeTabs before the first change of mode.
 * @param list element with role="tablist"
 * @param content element with role="tabpanel" (needs an id; not the <main>, otherwise the main landmark is missing)
 */
export function modeTabs(list: HTMLElement, content: HTMLElement): { markIt: (id: string) => void } {
  const tabs = ([...list.querySelectorAll('[role="tab"]')] as HTMLButtonElement[]);
  if (!content.id) throw new Error('modeTabs: the element with role="tabpanel" needs an id');
  for (const t of tabs) t.setAttribute('aria-controls', content.id);
  const markIt = (id: string) => {
    const selected = tabs.find((t) => t.id === id);
    if (!selected) throw new Error(`modeTabs: no tab with the id “${id}”`);
    // in the focus order: the selected tab, or the first free one if it is disabled
    const focusEl = selected.disabled ? (tabs.find((t) => !t.disabled) ?? selected) : selected;
    for (const t of tabs) {
      t.setAttribute('aria-selected', String(t === selected));
      t.tabIndex = t === focusEl ? 0 : -1;
    }
    content.setAttribute('aria-labelledby', id);
  };
  list.addEventListener('keydown', (ev) => {
    const e = (ev as KeyboardEvent);
    if (e.altKey || e.ctrlKey || e.metaKey) return; // e.g. Alt+arrow left: back in the browser
    const free = tabs.filter((t) => !t.disabled);
    const i = free.findIndex((t) => t === document.activeElement);
    if (i < 0 || !free.length) return;
    const target_: Record<string, number> = { ArrowRight: (i + 1) % free.length, ArrowLeft: (i - 1 + free.length) % free.length, Home: 0, End: free.length - 1 };
    if (!(e.key in target_)) return;
    e.preventDefault();
    const t = free[target_[e.key]];
    t.focus();
    if (t.getAttribute('aria-selected') !== 'true') t.click();
  });
  const selected = tabs.find((t) => t.getAttribute('aria-selected') === 'true') ?? tabs[0];
  if (selected) markIt(selected.id);
  return { markIt };
}
