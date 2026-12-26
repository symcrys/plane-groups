// Rahmen der Oberfläche: Menüs (details.ausklapp), eine Zeichnung allein zeigen, Vollbild. Ohne Fachlogik.

import { elemente, knopf } from '../lib/common/js/seite.js';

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
    const offen = menues().find((m) => m.open);
    if (offen) { offen.open = false; /** @type {HTMLElement | null} */ (offen.querySelector('summary'))?.focus(); return; }
    if (document.body.classList.contains('vollbild')) vollbild(false);
  });
}
