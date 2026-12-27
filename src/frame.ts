// Rahmen der Oberfläche: Menüs (details.ausklapp), eine Zeichnung allein zeigen, Vollbild. Ohne Fachlogik.

import { elements, button } from 'crystallography-shared/js/page.ts';

const menus = (): HTMLDetailsElement[] => (elements('details.expand') as HTMLDetailsElement[]);

/** Alle Menüs schliessen ausser denen, die `behalten` enthalten; „Üben“ (.bleibt) bleibt offen, ausser mit `auchBleibende`. */
function close_(keep: Node | null = null, alsoRemaining = false) {
  for (const m of menus()) if (m.open && !(keep && m.contains(keep)) && (alsoRemaining || !m.classList.contains('stays'))) m.open = false;
}

/** @param redraw nach einer Änderung der Grösse der Zeichnungen */
export function setUpFrame(redraw: () => void) {
  // Ausserhalb getippt: Menüs zu. pointerdown, damit auch ein Ziehen auf der Zeichnung schliesst.
  document.addEventListener('pointerdown', (e) => close_((e.target as Node)));
  for (const m of menus()) {
    m.addEventListener('toggle', () => { if (m.open && !m.classList.contains('stays')) close_(m); });
  }
  // Erklärung gewählt: Menü zu, die Zeichnung ist wieder frei
  const explain = (document.getElementById('m-explanation') as HTMLDetailsElement);
  explain.querySelector('.menu')?.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('button')) return;
    const inside = explain.contains(document.activeElement);
    explain.open = false;
    if (inside) explain.querySelector('summary')?.focus(); // der Knopf ist mit dem Menü verschwunden
  });
  for (const b of elements('[data-close]')) {
    b.addEventListener('click', () => {
      const m = (document.getElementById(b.dataset.close ?? '') as HTMLDetailsElement);
      m.open = false;
      (m.querySelector('summary') as HTMLElement | null)?.focus();
    });
  }

  // Telefon: „Menü“ zeigt die Wege und Menüs des Kopfs; wird eines davon geöffnet oder etwas gewählt, klappt es zu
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

  // Telefon: Zu den Blättern, die auf die Zeichnung wirken, rückt die Zeichnung nach oben und bleibt neben dem Blatt sichtbar
  for (const m of elements('#m-practise, #m-display, #m-lattice')) {
    m.addEventListener('toggle', () => {
      if ((m as HTMLDetailsElement).open && matchMedia('(max-width: 719px), (max-height: 500px)').matches) document.querySelector('.figs')?.scrollIntoView({ block: 'start' });
    });
  }

  // Ist die Wahl der Gruppe ein Band zum Wischen (Telefon), bleibt die gewählte Gruppe im Blick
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

  // Escape: erst das offene Menü, dann das Vollbild
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (header_.classList.contains('opened')) { mainMenu(false); button('menu-button').focus(); return; }
    const opened = menus().find((m) => m.open);
    if (opened) { opened.open = false; (opened.querySelector('summary') as HTMLElement | null)?.focus(); return; }
    if (document.body.classList.contains('fullscreen')) fullscreen(false);
  });
}
