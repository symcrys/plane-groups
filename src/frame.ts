// Frame of the user interface: menus (details.ausklapp), show one drawing alone, full screen. Without domain logic.

import { $, element, elements, button } from '@symcrys/app-kit/js/page.js';
import { t } from '@symcrys/app-kit/js/language.js';

const menus = (): HTMLDetailsElement[] => (elements('details.expand') as HTMLDetailsElement[]);

/** Close all menus except those that contain `keep`; “First steps” (.stays) stays open, except with `alsoStaying`. */
function close_(keep: Node | null = null, alsoStaying = false) {
  for (const m of menus()) if (m.open && !(keep && m.contains(keep)) && (alsoStaying || !m.classList.contains('stays'))) m.open = false;
}

/**
 * The summaries of the sections in menus and cards are headings only: not in the tab order, and nothing folds. Not for a
 * phone, whose menu “View” opens the sections one by one (phone-view.ts).
 */
export function plainSectionHeads() {
  for (const s of document.querySelectorAll<HTMLElement>('.menu .sect > summary, .construction .sect > summary')) {
    s.tabIndex = -1;
    s.addEventListener('click', (e) => e.preventDefault());
  }
}

/** Sheets that the app opens by itself: the page stays where it is, so that the header is seen on arrival. */
const unasked = new Set<Element>();
export function openUnasked(m: HTMLDetailsElement) {
  if (m.open) return; // no toggle event would follow
  unasked.add(m);
  m.open = true;
}

/** @param redraw after a change of the size of the drawings */
export function setUpFrame(redraw: () => void) {
  // Tapped outside: menus closed. pointerdown, so that dragging on the drawing closes them too.
  document.addEventListener('pointerdown', (e) => close_((e.target as Node)));
  for (const m of menus()) {
    m.addEventListener('toggle', () => { if (m.open && !m.classList.contains('stays')) close_(m); });
  }
  // explanation chosen: menu closed, the drawing is free again
  const explain = (document.getElementById('m-explanation') as HTMLDetailsElement);
  explain.querySelector('.menu')?.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('button')) return;
    const inside = explain.contains(document.activeElement);
    explain.open = false;
    if (inside) explain.querySelector('summary')?.focus(); // the button has disappeared with the menu
  });
  for (const b of elements('[data-close]')) {
    b.addEventListener('click', () => {
      const m = (document.getElementById(b.dataset.close ?? '') as HTMLDetailsElement);
      m.open = false;
      (m.querySelector('summary') as HTMLElement | null)?.focus();
    });
  }

  // Phone: “Menu” shows the modes and menus of the header; if one of them is opened or something is chosen, it folds up
  const header_ = (document.querySelector('.header') as HTMLElement);
  const mainMenu = (an: boolean) => {
    header_.classList.toggle('opened', an);
    button('menu-button').setAttribute('aria-expanded', String(an));
  };
  button('menu-button').addEventListener('click', () => {
    const an = !header_.classList.contains('opened');
    if (an) close_(null, true);
    mainMenu(an);
  });
  document.addEventListener('pointerdown', (e) => { if (!header_.contains((e.target as Node))) mainMenu(false); });
  for (const m of header_.querySelectorAll('details.expand')) {
    m.addEventListener('toggle', () => { if ((m as HTMLDetailsElement).open) mainMenu(false); });
  }

  // Phone: for the sheets that act on the drawing, the drawing moves up and stays visible next to the sheet
  for (const m of elements('#m-steps, #m-elements, #m-object, #m-au, #m-lattice, #m-view')) {
    m.addEventListener('toggle', () => {
      const asked = !unasked.delete(m);
      if (!asked || !(m as HTMLDetailsElement).open || !matchMedia('(max-width: 719px), (max-height: 500px)').matches) return;
      // while an explanation runs on a phone the container has no box of its own: the drawing shown takes its place
      [...elements('.figs, .figs > .panel')].find((e) => e.getClientRects().length)?.scrollIntoView({ block: 'start' });
    });
  }

  setUpGroupMenus();
  setUpPhonePlacement();
  roomy.addEventListener('change', () => { fitDiagramAlone(); redraw(); });
  holdLegend();

  // Full screen, modes with a basis: basis and lattice as a panel over the drawings
  // the panel lies between the toolbar and the tools below the drawings, both of which stay usable
  const placeMotifPanel = () => {
    const root = document.documentElement.style;
    root.setProperty('--bar-bottom', `${element('.line.modes', HTMLElement).getBoundingClientRect().bottom}px`);
    const tools = element('.toolbar', HTMLElement).getBoundingClientRect();
    root.setProperty('--tools-top', tools.height ? `${tools.top}px` : '100dvh');
  };
  const motifPanel = (an: boolean) => {
    if (an) placeMotifPanel();
    document.body.classList.toggle('motif-open', an);
    button('motif-button').setAttribute('aria-expanded', String(an));
  };
  window.addEventListener('resize', () => { if (document.body.classList.contains('motif-open')) placeMotifPanel(); });
  button('motif-button').addEventListener('click', () => motifPanel(!document.body.classList.contains('motif-open')));

  const largeButtons = elements('[data-large]');
  const large = (panel: string | null) => {
    setLarge(panel);
    redraw();
  };
  for (const b of largeButtons) {
    b.addEventListener('click', () => large(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.large ?? null));
  }

  const fullscreen = (an: boolean) => {
    close_(null, true);
    motifPanel(false);
    document.body.classList.toggle('fullscreen', an);
    redraw();
    button(an ? 'fullscreen-off' : 'fullscreen-on').focus();
  };
  button('fullscreen-on').addEventListener('click', () => fullscreen(true));
  button('fullscreen-off').addEventListener('click', () => fullscreen(false));

  // Escape: first the open menu, then full screen
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (header_.classList.contains('opened')) { mainMenu(false); button('menu-button').focus(); return; }
    const opened = menus().find((m) => m.open);
    if (opened) { opened.open = false; (opened.querySelector('summary') as HTMLElement | null)?.focus(); return; }
    if (document.body.classList.contains('motif-open')) { motifPanel(false); button('motif-button').focus(); return; }
    if (document.body.classList.contains('fullscreen')) fullscreen(false);
  });
}

/** Panel shown alone (“a” or “b”), or both. */
const largePanel = () => (document.body.classList.contains('large-a') ? 'a' : document.body.classList.contains('large-b') ? 'b' : null);

function setLarge(panel: string | null) {
  for (const t of ['a', 'b']) document.body.classList.toggle(`large-${t}`, t === panel);
  for (const b of elements('[data-large]')) b.setAttribute('aria-pressed', String(b.dataset.large === panel));
}

/**
 * While an explanation runs on a tablet, the symmetry diagram is shown alone: there is not room for the pattern and the
 * text. Phones (too narrow, or too low when lying flat) and a mouse keep both drawings. The button of the drawing undoes
 * it at any time; when the explanation ends, or the window gets too small, what was shown before returns.
 */
const roomy = matchMedia('(min-width: 720px) and (min-height: 620px)');
let explained = false;
let byTouch = false;
let largeBefore: string | null = null;
export function diagramAlone(explaining: boolean, touch: boolean) {
  document.body.classList.toggle('explaining', explaining); // phones: the text moves up to the drawing (index.css)
  if (explaining === explained) return;
  explained = explaining;
  byTouch = explaining && touch;
  fitDiagramAlone();
}
function fitDiagramAlone() {
  const body = document.body.classList;
  const wanted = byTouch && roomy.matches;
  if (wanted === body.contains('explain-alone')) return; // also after the button: the choice stays
  body.toggle('explain-alone', wanted);
  if (wanted) { largeBefore = largePanel(); setLarge('a'); } else if (largePanel() === 'a') setLarge(largeBefore);
}

/**
 * A drag (slider, motif, object) can change the group and with it the number of lines of the legend. The legend keeps
 * its height as long as a pointer is down, so that drawing and controls do not move under the finger.
 */
function holdLegend() {
  const legend = element('#legend', HTMLElement);
  // only the first finger counts: a second one lifting does not release the hold of a running drag
  const release = (e: PointerEvent) => { if (e.isPrimary) legend.style.height = ''; };
  window.addEventListener('pointerdown', (e) => { if (e.isPrimary) legend.style.height = `${legend.getBoundingClientRect().height}px`; }, true);
  window.addEventListener('pointerup', release, true);
  window.addEventListener('pointercancel', release, true);
}

/**
 * Choice of the plane group as a menu: its button shows the chosen symbol, a choice closes it, ‹ and › step to the
 * neighbouring group. The buttons in the menu are built and marked by the app (aria-pressed).
 */
function setUpGroupMenus() {
  for (const id of ['picker', 'e-picker']) {
    const list = $(id);
    const menu = (list.closest('details') as HTMLDetailsElement);
    const summary = (menu.querySelector('summary') as HTMLElement);
    const symbol = (summary.querySelector('.symbol') as HTMLElement);
    const show = () => {
      const chosen = list.querySelector('[aria-pressed="true"]');
      if (!chosen || symbol.innerHTML === chosen.innerHTML) return;
      symbol.innerHTML = chosen.innerHTML;
      summary.setAttribute('aria-label', `${t('Ebenengruppe', 'Plane group')} ${chosen.textContent}`);
    };
    new MutationObserver(show).observe(list, { subtree: true, childList: true, attributeFilter: ['aria-pressed'] });
    show();
    list.addEventListener('click', (e) => {
      if (!(e.target as Element).closest('.pgb')) return;
      const inside = menu.contains(document.activeElement);
      menu.open = false;
      if (inside) summary.focus();
    });
  }
  for (const step of elements('button[data-step]')) {
    step.addEventListener('click', () => {
      const all = [...$(step.dataset.picker ?? '').querySelectorAll<HTMLButtonElement>('.pgb')];
      let i = all.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
      for (let n = 0; n < all.length; n++) {
        i = (i + Number(step.dataset.step) + all.length) % all.length;
        if (!all[i].disabled) { all[i].click(); return; }
      }
    });
  }
}

/**
 * Phone: the modes are a menu in the header and “2 × 2” lies in the options of the elements.
 * “Reset” lies in “☰ Menu” wherever the header has one. In a unit it lies in the header as well: the toolbar is full
 * there.
 */
function setUpPhonePlacement() {
  // a narrow window, and a phone however it is held
  const narrow = matchMedia('(max-width: 719px)');
  const compact = () => narrow.matches || document.documentElement.hasAttribute('data-phone');
  const slot = $('mode-slot');
  const menu = element('#m-mode', HTMLDetailsElement);
  const tabs = element('#mode-slot .tabs', HTMLElement);
  const reset = button('reset-all');
  const headtools = element('.headtools', HTMLElement);
  const cells = (element('#opt-cells', HTMLInputElement).closest('label') as HTMLLabelElement);
  const cellsHome = (cells.parentElement as HTMLElement);
  const cellsNext = cells.nextSibling;
  // the windows in which the header has “☰ Menu” (css: #menu-button)
  const folded = matchMedia('(max-width: 999px), (max-height: 500px)');
  const placeReset = () => {
    const target = compact() || folded.matches || document.body.classList.contains('in-unit') ? headtools : $('reset-slot');
    if (reset.parentElement !== target) target.append(reset);
  };
  new MutationObserver(placeReset).observe(document.body, { attributeFilter: ['class'] });
  const summary = (menu.querySelector('summary') as HTMLElement);
  const show = () => { summary.textContent = tabs.querySelector('[aria-selected="true"]')?.textContent ?? ''; };
  new MutationObserver(show).observe(tabs, { subtree: true, childList: true, attributeFilter: ['aria-selected'] });
  // a tap or Enter closes the menu; the arrow keys (a scripted click, modeTabs) leave it open and keep the focus
  tabs.addEventListener('click', (e) => {
    if (!e.isTrusted || !menu.open) return;
    const inside = menu.contains(document.activeElement);
    menu.open = false;
    if (inside) summary.focus();
  });
  const place = () => {
    if (compact()) (menu.querySelector('.menu') as HTMLElement).append(tabs);
    else slot.append(tabs);
    menu.hidden = !compact();
    menu.open = false;
    placeReset();
    // next to the drawing there is no room for it on the phone
    if (compact()) element('#sec-elements .stack', HTMLElement).append(cells);
    else cellsHome.insertBefore(cells, cellsNext);
    cells.classList.toggle('chip', !compact());
    cells.classList.toggle('headChip', !compact());
    show();
  };
  narrow.addEventListener('change', place);
  folded.addEventListener('change', placeReset);
  place();
}

/** A button that acts only on the second tap: the first turns its label into the question. */
export function confirmTwice(control: HTMLButtonElement, question: () => string, act: () => void) {
  let label = '', timer = 0;
  const disarm = () => {
    if (!timer) return;
    clearTimeout(timer); timer = 0;
    control.classList.remove('armed'); control.textContent = label;
  };
  let armedAt = 0;
  control.setAttribute('aria-live', 'polite');
  control.addEventListener('click', (e) => {
    if (timer) {
      // the second click of a double click is no answer
      if (e.detail > 1 || e.timeStamp - armedAt < 500) return;
      disarm(); act(); return;
    }
    label = control.textContent ?? '';
    armedAt = e.timeStamp;
    control.classList.add('armed'); control.textContent = question();
    timer = window.setTimeout(disarm, 4000);
  });
  control.addEventListener('keydown', (e) => {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); // a held key is one press
    if (e.key === 'Escape' && timer) { e.stopPropagation(); disarm(); }
  });
  document.addEventListener('pointerdown', (e) => { if (!control.contains((e.target as Node))) disarm(); });
  control.addEventListener('blur', disarm);
}
