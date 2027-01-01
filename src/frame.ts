// What the frame of this app adds to the shared one (@symcrys/app-kit: js/menus.js, js/frame.js): the basis and lattice
// panel in full screen, the drawing alone during an explanation, the group menus. Without domain logic.

import { $, element, elements, button } from '@symcrys/app-kit/js/page.js';
import { t } from '@symcrys/app-kit/js/language.js';
import { largePanel, setLarge, setUpPanels } from '@symcrys/app-kit/js/frame.js';
import { keepDrawingInSight, setUpMenus, setUpPlacement } from '@symcrys/app-kit/js/menus.js';

/** @param redraw after a change of the size of the drawings */
export function setUpFrame(redraw: () => void) {
  const menus = setUpMenus();
  // explanation chosen: menu closed, the drawing is free again
  const explain = (document.getElementById('m-explanation') as HTMLDetailsElement);
  explain.querySelector('.menu')?.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('button')) return;
    const inside = explain.contains(document.activeElement);
    explain.open = false;
    if (inside) explain.querySelector('summary')?.focus(); // the button has disappeared with the menu
  });
  // while an explanation runs on a phone the container of the drawings has no box: the drawing shown takes its place
  keepDrawingInSight('#m-steps, #m-elements, #m-object, #m-au, #m-lattice, #m-view');
  setUpGroupMenus();
  setUpPhonePlacement();
  roomy.addEventListener('change', () => { fitDiagramAlone(); redraw(); });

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

  const panels = setUpPanels({ redraw, beforeFullscreen: () => motifPanel(false) });

  // Escape: first the open menu, then full screen
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (menus.escape()) return;
    if (document.body.classList.contains('motif-open')) { motifPanel(false); button('motif-button').focus(); return; }
    panels.escape();
  });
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
 * “Reset” lies in the header in a unit as well: the toolbar is full there. On a phone “2 × 2” lies in the options of
 * the elements: next to the drawing there is no room for it.
 */
function setUpPhonePlacement() {
  const cells = (element('#opt-cells', HTMLInputElement).closest('label') as HTMLLabelElement);
  const cellsHome = (cells.parentElement as HTMLElement);
  const cellsNext = cells.nextSibling;
  setUpPlacement({
    resetInHeader: () => document.body.classList.contains('in-unit'),
    placed: (compact) => {
      if (compact) element('#sec-elements .stack', HTMLElement).append(cells);
      else cellsHome.insertBefore(cells, cellsNext);
      cells.classList.toggle('chip', !compact);
      cells.classList.toggle('headChip', !compact);
    },
  });
}
