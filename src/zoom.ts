// Zoom und Verschieben der Tafeln (#162, Leitfaden Abschn. 5.1): Mausrad und Zwei-Finger-Geste über der Zeichnung,
// Knöpfe − / + / Einpassen im Kopf jeder Tafel; Tafel A zusätzlich verschieben: zwei Finger, Leertaste + Ziehen,
// Ziehen ins Leere (Werkzeug „Wählen und ziehen“, über struktur-ui.ts) und Pfeiltasten, wenn die Zeichnung den Fokus hat.
// Zustand: z.zoomA, z.zoomB (Link und Speicher), z.ausschnitt[modus] (Mitte von Tafel A, nur im Speicher).

import { ZOOM_A_RANGE, ZOOM_RANGE } from './zustand.ts';
import { $, button, graphic } from 'kristallographie-gemeinsam/js/seite.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { View } from './zeichnung.ts';
import type { AppState } from './zustand.ts';

/** Faktor je Klick auf − / + und je Tastendruck. */
export const ZOOM_STEP = 1.25;
/** Bildmitte der Tafeln (viewBox 520 × 520). */
const CENTRE = 260;

/**
 * Neuer Zoom im Bereich, auf 3 Stellen gerundet wie im Link (damit Link und Anzeige übereinstimmen).
 */
export const zoomClamped = (value_: number, [lo, hi]: [number, number]) => Math.round(Math.min(hi, Math.max(lo, value_)) * 1000) / 1000;

/**
 * Mitte des neuen Ausschnitts in Bildpunkten der alten Ansicht, wenn um den Faktor f um den Punkt q (Bildpunkte)
 * gezoomt wird: q bleibt an seiner Stelle im Bild.
 */
export const centreAfterZoom = (q: Vec2, f: number): Vec2 => [q[0] + (CENTRE - q[0]) / f, q[1] + (CENTRE - q[1]) / f];

/**
 * Mitte des neuen Ausschnitts in Bildpunkten der Ansicht zu Beginn einer Zwei-Finger-Geste: Der Punkt unter der
 * Fingermitte am Anfang (p0) liegt danach unter der Fingermitte jetzt (p), bei Vergrösserung f gegenüber dem Anfang.
 */
export const centreAfterGesture = (p0: Vec2, p: Vec2, f: number): Vec2 => [p0[0] - (p[0] - CENTRE) / f, p0[1] - (p[1] - CENTRE) / f];

/**
 * Richtet Zoom und Verschieben ein.
 */
export function setUpZoom({ z, viewA, paused, update, svgPunkt }: {
  z: AppState,
  viewA: () => View | null,
  paused: () => boolean,
  update: () => void,
  svgPunkt: (e: { clientX: number, clientY: number }, svg?: SVGSVGElement) => Vec2,
}) {
  const imageA = graphic('bild-a'); const imageB = graphic('bild-b');
  /** Mitte von Tafel A im Modus setzen (Bruchkoordinaten), bei Zoom 1 keine. */
  const setCentre = (p: Vec2 | null) => { z.ausschnitt = { ...z.ausschnitt, [z.modus]: z.zoomA > 1 ? p : null }; };

  /**
   * Tafel A um den Faktor f zoomen, um den Bildpunkt q (Standard: Bildmitte).
 */
  function zoomA(f: number, q: Vec2 = [CENTRE, CENTRE]) {
    const A = viewA();
    if (paused() || !A) return;
    const fresh_ = zoomClamped(z.zoomA * f, ZOOM_A_RANGE);
    if (fresh_ === z.zoomA) return;
    const c = centreAfterZoom(q, fresh_ / z.zoomA);
    z.zoomA = fresh_;
    setCentre(A.fromImage(c));
    update();
  }
  /** Tafel B um den Faktor f zoomen (um die Mitte der Zelle). */
  function zoomB(f: number) {
    const fresh_ = zoomClamped(z.zoomB * f, ZOOM_RANGE);
    if (fresh_ === z.zoomB) return;
    z.zoomB = fresh_;
    update();
  }
  /** Tafel A verschieben: die Bildmitte um (dx, dy) Bildpunkte der Ansicht A0. */
  function shift_(A0: View, dx: number, dy: number) {
    if (paused() || z.zoomA <= 1) return;
    setCentre(A0.fromImage([CENTRE - dx, CENTRE - dy]));
    update();
  }

  // Knöpfe
  $('zoom-a-ein').addEventListener('click', () => zoomA(ZOOM_STEP));
  $('zoom-a-aus').addEventListener('click', () => zoomA(1 / ZOOM_STEP));
  $('zoom-a-passen').addEventListener('click', () => { z.zoomA = 1; setCentre(null); update(); });
  $('zoom-b-ein').addEventListener('click', () => zoomB(ZOOM_STEP));
  $('zoom-b-aus').addEventListener('click', () => zoomB(1 / ZOOM_STEP));
  $('zoom-b-passen').addEventListener('click', () => { z.zoomB = 1; update(); });

  // Mausrad (auch Zwei-Finger-Geste auf dem Trackpad): Tafel A um den Zeiger, Tafel B um die Mitte
  const radiusFactor = (e: WheelEvent) => Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.002));
  imageA.addEventListener('wheel', (e) => {
    if (paused()) return; // ruht: die Seite scrollt wie sonst
    e.preventDefault();
    zoomA(radiusFactor(e), svgPunkt(e, imageA));
  }, { passive: false });
  imageB.addEventListener('wheel', (e) => { e.preventDefault(); zoomB(radiusFactor(e)); }, { passive: false });

  // Zwei Finger (Touch): zoomen und in Tafel A verschieben; solange die Geste läuft, ruhen die übrigen Zeigeraktionen
  let gesture: { tafel: 'a' | 'b', d0: number, p0: Vec2, zoom0: number, A0: View | null } | null = null;
  const fingerCentre = (e: TouchEvent, svg: SVGSVGElement) => {
    const [t0, t1] = [e.touches[0], e.touches[1]];
    const p = svgPunkt({ clientX: (t0.clientX + t1.clientX) / 2, clientY: (t0.clientY + t1.clientY) / 2 }, svg);
    return { p, d: Math.hypot(t0.clientX - t1.clientX, t0.clientY - t1.clientY) };
  };
  /** Finger bewegt: zoomen, in Tafel A auch verschieben. */
  function fingerMoved(e: TouchEvent) {
    if (!gesture || e.touches.length !== 2) return;
    e.preventDefault();
    const svg = gesture.tafel === 'a' ? imageA : imageB;
    const { p, d } = fingerCentre(e, svg);
    const f = d / Math.max(1, gesture.d0);
    if (gesture.tafel === 'b') { const fresh_ = zoomClamped(gesture.zoom0 * f, ZOOM_RANGE); if (fresh_ !== z.zoomB) { z.zoomB = fresh_; update(); } return; }
    if (!gesture.A0) return;
    z.zoomA = zoomClamped(gesture.zoom0 * f, ZOOM_A_RANGE);
    setCentre(gesture.A0.fromImage(centreAfterGesture(gesture.p0, p, z.zoomA / gesture.zoom0)));
    update();
  }
  const fingerGone = (e: TouchEvent) => { if (e.touches.length < 2) gesture = null; };
  const cancelGesture = () => { gesture = null; };
  for (const [panel, svg] of ([['a', imageA], ['b', imageB]] as ['a' | 'b', SVGSVGElement][])) {
    svg.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 2 || (panel === 'a' && paused())) return;
      e.preventDefault();
      const { p, d } = fingerCentre(e, svg);
      gesture = { tafel: panel, d0: d, p0: p, zoom0: panel === 'a' ? z.zoomA : z.zoomB, A0: panel === 'a' ? viewA() : null };
      // Touch-Ereignisse gehen an das Element, auf dem der Finger aufsetzte, auch wenn die Tafel es beim Neuzeichnen
      // entfernt; dann erreichen sie weder Tafel noch Dokument. Deshalb hört die Geste an diesen Elementen selbst.
      for (const t of e.touches) {
        const target_ = t.target;
        target_.addEventListener('touchmove', (fingerMoved as EventListener), { passive: false });
        target_.addEventListener('touchend', (fingerGone as EventListener));
        target_.addEventListener('touchcancel', cancelGesture); // gleiche Funktionen: kein Doppel bei einem zweiten Mal
      }
    }, { passive: false });
  }

  // Ziehen zum Verschieben (Leertaste + Ziehen, Ziehen ins Leere): Ansicht und Zeiger am Anfang
  let move_: { A0: View, q0: Vec2, id: number } | null = null;
  /** Verschieben beginnen (pointerdown auf Tafel A). @returns begonnen */
  function beginMove(e: PointerEvent): boolean {
    const A = viewA();
    if (!A || paused() || z.zoomA <= 1) return false;
    // die Mitte festhalten, ehe sie vom Objekt oder Motiv abhängt (ein Tippen ins Leere hebt die Wahl auf)
    if (!z.ausschnitt[z.modus]) setCentre(A.fromImage([CENTRE, CENTRE]));
    move_ = { A0: A, q0: svgPunkt(e, imageA), id: e.pointerId };
    imageA.setPointerCapture(e.pointerId);
    document.body.classList.add('verschiebt');
    return true;
  }
  /** @returns verschoben */
  function dragMove(e: PointerEvent): boolean {
    if (!move_ || e.pointerId !== move_.id) return false;
    const q = svgPunkt(e, imageA);
    shift_(move_.A0, q[0] - move_.q0[0], q[1] - move_.q0[1]);
    return true;
  }
  /** @returns beendet */
  function endMove(e: PointerEvent): boolean {
    if (!move_ || e.pointerId !== move_.id) return false;
    move_ = null;
    document.body.classList.remove('verschiebt');
    return true;
  }

  // Leertaste: solange gedrückt und der Zeiger über Tafel A, verschiebt Ziehen den Ausschnitt (auch beim Zeichnen)
  let aboveA = false; let spaceKey = false;
  imageA.addEventListener('pointerenter', () => { aboveA = true; });
  imageA.addEventListener('pointerleave', () => { aboveA = false; });
  // Liegt der Zeiger über Tafel A, gehört die Leertaste dem Verschieben, auch wenn ein Knopf den Fokus hat (Chrome lässt
  // ihn nach dem Klick dort); sonst nur, wenn Tafel A den Fokus hat. In Eingabefeldern nie.
  const inputField = (t: EventTarget | null) => t instanceof Element && !!t.closest('input, select, textarea, [contenteditable]');
  document.addEventListener('keydown', (e) => {
    if (e.key !== ' ' || inputField(e.target) || !(aboveA || document.activeElement === imageA)) return;
    e.preventDefault(); // sonst scrollt die Seite
    if (!spaceKey) { spaceKey = true; document.body.classList.add('leertaste'); }
  });
  document.addEventListener('keyup', (e) => { if (e.key === ' ') { spaceKey = false; document.body.classList.remove('leertaste'); } });
  window.addEventListener('blur', () => { spaceKey = false; document.body.classList.remove('leertaste'); });

  // Tastatur, wenn Tafel A den Fokus hat: Pfeiltasten verschieben, + und − zoomen, 0 passt ein
  imageA.addEventListener('keydown', (e) => {
    const A = viewA();
    if (!A) return;
    const step = 520 / 8;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => shift_(A, step, 0), ArrowRight: () => shift_(A, -step, 0),
      ArrowUp: () => shift_(A, 0, step), ArrowDown: () => shift_(A, 0, -step),
      '+': () => zoomA(ZOOM_STEP), '=': () => zoomA(ZOOM_STEP), '-': () => zoomA(1 / ZOOM_STEP),
      '0': () => { if (paused()) return; z.zoomA = 1; setCentre(null); update(); },
    };
    const t = keys[e.key];
    if (!t || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    t();
  });

  /** Knöpfe und Anzeige abgleichen (in bedienungAbgleichen). */
  function reconcile() {
    const r = paused();
    button('zoom-a-ein').disabled = r || z.zoomA >= ZOOM_A_RANGE[1];
    button('zoom-a-aus').disabled = r || z.zoomA <= ZOOM_A_RANGE[0];
    button('zoom-a-passen').disabled = r || z.zoomA === 1;
    $('zoom-a-wert').textContent = `${Math.round((r ? 1 : z.zoomA) * 100)} %`;
    button('zoom-b-ein').disabled = z.zoomB >= ZOOM_RANGE[1];
    button('zoom-b-aus').disabled = z.zoomB <= ZOOM_RANGE[0];
    button('zoom-b-passen').disabled = z.zoomB === 1;
    $('zoom-b-wert').textContent = `${Math.round(z.zoomB * 100)} %`;
  }

  return {
    reconcile,
    /** Läuft eine Zwei-Finger-Geste? (dann ruhen Ziehen und Setzen) */
    gesture: () => gesture !== null,
    /** Leertaste gedrückt: Ziehen verschiebt. */
    leertaste: () => spaceKey,
    beginMove, dragMove, endMove,
  };
}
