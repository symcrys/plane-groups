// Frame of the user interface: menus (details.ausklapp), show one drawing alone, full screen. Without domain logic.

import { elements, button } from 'crystallography-shared/js/page.ts';

const menus = (): HTMLDetailsElement[] => (elements('details.expand') as HTMLDetailsElement[]);

/** Close all menus except those that contain `keep`; “Practise” (.stays) stays open, except with `alsoStaying`. */
function close_(keep: Node | null = null, alsoStaying = false) {
  for (const m of menus()) if (m.open && !(keep && m.contains(keep)) && (alsoStaying || !m.classList.contains('stays'))) m.open = false;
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
  for (const m of elements('#m-practise, #m-display, #m-lattice')) {
    m.addEventListener('toggle', () => {
      if ((m as HTMLDetailsElement).open && matchMedia('(max-width: 719px), (max-height: 500px)').matches) document.querySelector('.figs')?.scrollIntoView({ block: 'start' });
    });
  }

  // If the choice of the group is a strip to swipe (phone), the chosen group stays in view
  for (const strip of elements('#picker, #e-picker')) {
    const show = () => {
      const k = (strip.querySelector('[aria-pressed="true"]') as HTMLElement | null);
      if (!k || strip.scrollWidth <= strip.clientWidth) return;
      const links = k.getBoundingClientRect().left - strip.getBoundingClientRect().left;
      if (links < 0 || links + k.offsetWidth > strip.clientWidth - 24) strip.scrollLeft += links - (strip.clientWidth - k.offsetWidth) / 2;
    };
    new MutationObserver(show).observe(strip, { subtree: true, childList: true, attributeFilter: ['aria-pressed'] });
    new ResizeObserver(show).observe(strip);
  }

  const largeButtons = elements('[data-large]');
  const large = (panel: string | null) => {
    for (const t of ['a', 'b']) document.body.classList.toggle(`large-${t}`, t === panel);
    for (const b of largeButtons) b.setAttribute('aria-pressed', String(b.dataset.large === panel));
    redraw();
  };
  for (const b of largeButtons) {
    b.addEventListener('click', () => large(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.large ?? null));
  }

  const fullscreen = (an: boolean) => {
    close_(null, true);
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
    if (document.body.classList.contains('fullscreen')) fullscreen(false);
  });
}
