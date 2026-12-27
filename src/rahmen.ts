// Rahmen der Oberfläche: Menüs (details.ausklapp), eine Zeichnung allein zeigen, Vollbild. Ohne Fachlogik.

import { elements, button } from 'kristallographie-gemeinsam/js/seite.ts';

const menus = (): HTMLDetailsElement[] => (elements('details.ausklapp') as HTMLDetailsElement[]);

/** Alle Menüs schliessen ausser denen, die `behalten` enthalten; „Üben“ (.bleibt) bleibt offen, ausser mit `auchBleibende`. */
function close_(keep: Node | null = null, alsoRemaining = false) {
  for (const m of menus()) if (m.open && !(keep && m.contains(keep)) && (alsoRemaining || !m.classList.contains('bleibt'))) m.open = false;
}

/** @param redraw nach einer Änderung der Grösse der Zeichnungen */
export function setUpFrame(redraw: () => void) {
  // Ausserhalb getippt: Menüs zu. pointerdown, damit auch ein Ziehen auf der Zeichnung schliesst.
  document.addEventListener('pointerdown', (e) => close_((e.target as Node)));
  for (const m of menus()) {
    m.addEventListener('toggle', () => { if (m.open && !m.classList.contains('bleibt')) close_(m); });
  }
  // Erklärung gewählt: Menü zu, die Zeichnung ist wieder frei
  const explain = (document.getElementById('m-erklaerung') as HTMLDetailsElement);
  explain.querySelector('.menue')?.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('button')) return;
    const inside = explain.contains(document.activeElement);
    explain.open = false;
    if (inside) explain.querySelector('summary')?.focus(); // der Knopf ist mit dem Menü verschwunden
  });
  for (const b of elements('[data-schliessen]')) {
    b.addEventListener('click', () => {
      const m = (document.getElementById(b.dataset.schliessen ?? '') as HTMLDetailsElement);
      m.open = false;
      (m.querySelector('summary') as HTMLElement | null)?.focus();
    });
  }

  // Telefon: „Menü“ zeigt die Wege und Menüs des Kopfs; wird eines davon geöffnet oder etwas gewählt, klappt es zu
  const header_ = (document.querySelector('.kopf') as HTMLElement);
  const mainMenu = (an: boolean) => {
    header_.classList.toggle('offen', an);
    button('menue-knopf').setAttribute('aria-expanded', String(an));
  };
  button('menue-knopf').addEventListener('click', () => {
    const an = !header_.classList.contains('offen');
    if (an) close_(null, true);
    mainMenu(an);
  });
  document.addEventListener('pointerdown', (e) => { if (!header_.contains((e.target as Node))) mainMenu(false); });
  for (const m of header_.querySelectorAll('details.ausklapp')) {
    m.addEventListener('toggle', () => { if ((m as HTMLDetailsElement).open) mainMenu(false); });
  }

  // Telefon: Zu den Blättern, die auf die Zeichnung wirken, rückt die Zeichnung nach oben und bleibt neben dem Blatt sichtbar
  for (const m of elements('#m-ueben, #m-darstellung, #m-gitter')) {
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

  const largeButtons = elements('[data-gross]');
  const large = (panel: string | null) => {
    for (const t of ['a', 'b']) document.body.classList.toggle(`gross-${t}`, t === panel);
    for (const b of largeButtons) b.setAttribute('aria-pressed', String(b.dataset.gross === panel));
    redraw();
  };
  for (const b of largeButtons) {
    b.addEventListener('click', () => large(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.gross ?? null));
  }

  const fullscreen = (an: boolean) => {
    close_(null, true);
    document.body.classList.toggle('vollbild', an);
    redraw();
    button(an ? 'vollbild-zu' : 'vollbild-an').focus();
  };
  button('vollbild-an').addEventListener('click', () => fullscreen(true));
  button('vollbild-zu').addEventListener('click', () => fullscreen(false));

  // Escape: erst das offene Menü, dann das Vollbild
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (header_.classList.contains('offen')) { mainMenu(false); button('menue-knopf').focus(); return; }
    const opened = menus().find((m) => m.open);
    if (opened) { opened.open = false; (opened.querySelector('summary') as HTMLElement | null)?.focus(); return; }
    if (document.body.classList.contains('vollbild')) fullscreen(false);
  });
}
