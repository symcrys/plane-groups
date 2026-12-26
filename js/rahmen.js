// Rahmen der Oberfläche: Menüs (details.ausklapp), eine Zeichnung allein zeigen, Vollbild. Ohne Fachlogik.

import { elemente, knopf } from 'kristallographie-gemeinsam/js/seite.js';

/** @returns {HTMLDetailsElement[]} */
const menues = () => /** @type {HTMLDetailsElement[]} */ (elemente('details.ausklapp'));

/** Alle Menüs schliessen ausser denen, die `behalten` enthalten; „Üben“ (.bleibt) bleibt offen, ausser mit `auchBleibende`. */
function schliessen(/** @type {Node | null} */ behalten = null, auchBleibende = false) {
  for (const m of menues()) if (m.open && !(behalten && m.contains(behalten)) && (auchBleibende || !m.classList.contains('bleibt'))) m.open = false;
}

/** @param {() => void} neuZeichnen nach einer Änderung der Grösse der Zeichnungen */
export function rahmenEinrichten(neuZeichnen) {
  // Ausserhalb getippt: Menüs zu. pointerdown, damit auch ein Ziehen auf der Zeichnung schliesst.
  document.addEventListener('pointerdown', (e) => schliessen(/** @type {Node} */ (e.target)));
  for (const m of menues()) {
    m.addEventListener('toggle', () => { if (m.open && !m.classList.contains('bleibt')) schliessen(m); });
  }
  // Erklärung gewählt: Menü zu, die Zeichnung ist wieder frei
  const erkl = /** @type {HTMLDetailsElement} */ (document.getElementById('m-erklaerung'));
  erkl.querySelector('.menue')?.addEventListener('click', (e) => { if (/** @type {Element} */ (e.target).closest('button')) erkl.open = false; });
  for (const b of elemente('[data-schliessen]')) {
    b.addEventListener('click', () => {
      const m = /** @type {HTMLDetailsElement} */ (document.getElementById(b.dataset.schliessen ?? ''));
      m.open = false;
      /** @type {HTMLElement | null} */ (m.querySelector('summary'))?.focus();
    });
  }

  // Telefon: „Menü“ zeigt die Wege und Menüs des Kopfs; wird eines davon geöffnet oder etwas gewählt, klappt es zu
  const kopf = /** @type {HTMLElement} */ (document.querySelector('.kopf'));
  /** @param {boolean} an */
  const hauptmenue = (an) => {
    kopf.classList.toggle('offen', an);
    knopf('menue-knopf').setAttribute('aria-expanded', String(an));
  };
  knopf('menue-knopf').addEventListener('click', () => {
    const an = !kopf.classList.contains('offen');
    if (an) schliessen(null, true);
    hauptmenue(an);
  });
  document.addEventListener('pointerdown', (e) => { if (!kopf.contains(/** @type {Node} */ (e.target))) hauptmenue(false); });
  for (const m of kopf.querySelectorAll('details.ausklapp')) {
    m.addEventListener('toggle', () => { if (/** @type {HTMLDetailsElement} */ (m).open) hauptmenue(false); });
  }

  // Telefon: Zu den Blättern, die auf die Zeichnung wirken, rückt die Zeichnung nach oben und bleibt neben dem Blatt sichtbar
  for (const m of elemente('#m-ueben, #m-darstellung, #m-gitter')) {
    m.addEventListener('toggle', () => {
      if (/** @type {HTMLDetailsElement} */ (m).open && matchMedia('(max-width: 719px), (max-height: 500px)').matches) document.querySelector('.figs')?.scrollIntoView({ block: 'start' });
    });
  }

  // Ist die Wahl der Gruppe ein Band zum Wischen (Telefon), bleibt die gewählte Gruppe im Blick
  for (const band of elemente('#picker, #e-picker')) {
    const zeigen = () => {
      const k = /** @type {HTMLElement | null} */ (band.querySelector('[aria-pressed="true"]'));
      if (!k || band.scrollWidth <= band.clientWidth) return;
      const links = k.getBoundingClientRect().left - band.getBoundingClientRect().left;
      if (links < 0 || links + k.offsetWidth > band.clientWidth - 24) band.scrollLeft += links - (band.clientWidth - k.offsetWidth) / 2;
    };
    new MutationObserver(zeigen).observe(band, { subtree: true, childList: true, attributeFilter: ['aria-pressed'] });
    new ResizeObserver(zeigen).observe(band);
  }

  const grossKnoepfe = elemente('[data-gross]');
  /** @param {string | null} tafel */
  const gross = (tafel) => {
    for (const t of ['a', 'b']) document.body.classList.toggle(`gross-${t}`, t === tafel);
    for (const b of grossKnoepfe) b.setAttribute('aria-pressed', String(b.dataset.gross === tafel));
    neuZeichnen();
  };
  for (const b of grossKnoepfe) {
    b.addEventListener('click', () => gross(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.gross ?? null));
  }

  /** @param {boolean} an */
  const vollbild = (an) => {
    schliessen(null, true);
    document.body.classList.toggle('vollbild', an);
    neuZeichnen();
    knopf(an ? 'vollbild-zu' : 'vollbild-an').focus();
  };
  knopf('vollbild-an').addEventListener('click', () => vollbild(true));
  knopf('vollbild-zu').addEventListener('click', () => vollbild(false));

  // Escape: erst das offene Menü, dann das Vollbild
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (kopf.classList.contains('offen')) { hauptmenue(false); knopf('menue-knopf').focus(); return; }
    const offen = menues().find((m) => m.open);
    if (offen) { offen.open = false; /** @type {HTMLElement | null} */ (offen.querySelector('summary'))?.focus(); return; }
    if (document.body.classList.contains('vollbild')) vollbild(false);
  });
}
