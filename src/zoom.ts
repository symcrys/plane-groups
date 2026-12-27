// Zoom and pan of the panels (#162, shared guide §5.1): mouse wheel and two-finger gesture over the drawing, buttons −
// / + / fit in the header of each panel; panel A can also be moved: two fingers, space + drag, drag on an empty spot
// (tool “select and drag”, via structure-ui.ts) and arrow keys when the drawing has the focus. State: z.zoomA, z.zoomB
// (link and storage), z.viewport[mode] (centre of panel A, only in storage).

import { ZOOM_A_RANGE, ZOOM_RANGE } from './state.ts';
import { $, button, graphic } from 'crystallography-shared/js/page.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { View } from './drawing.ts';
import type { AppState } from './state.ts';

/** Factor per click on − / + and per key press. */
export const ZOOM_STEP = 1.25;
/** Image centre of the panels (viewBox 520 × 520). */
const CENTRE = 260;

/**
 * New zoom in the range, rounded to 3 places as in the link (so that link and display agree).
 */
export const zoomClamped = (value_: number, [lo, hi]: [number, number]) => Math.round(Math.min(hi, Math.max(lo, value_)) * 1000) / 1000;

/**
 * Centre of the new section in image points of the old view when zooming by the factor f around the point q (image
 * points): q stays at its place in the image.
 */
export const centreAfterZoom = (q: Vec2, f: number): Vec2 => [q[0] + (CENTRE - q[0]) / f, q[1] + (CENTRE - q[1]) / f];

/**
 * Centre of the new section in image points of the view at the start of a two-finger gesture: the point below the
 * middle of the fingers at the start (p0) lies afterwards below the middle of the fingers now (p), at magnification f
 * relative to the start.
 */
export const centreAfterGesture = (p0: Vec2, p: Vec2, f: number): Vec2 => [p0[0] - (p[0] - CENTRE) / f, p0[1] - (p[1] - CENTRE) / f];

/**
 * Sets up zoom and pan.
 */
export function setUpZoom({ z, viewA, paused, update, svgPoint }: {
  z: AppState,
  viewA: () => View | null,
  paused: () => boolean,
  update: () => void,
  svgPoint: (e: { clientX: number, clientY: number }, svg?: SVGSVGElement) => Vec2,
}) {
  const imageA = graphic('image-a'); const imageB = graphic('image-b');
  /** Set the centre of panel A in the mode (fractional coordinates), none at zoom 1. */
  const setCentre = (p: Vec2 | null) => { z.viewport = { ...z.viewport, [z.mode]: z.zoomA > 1 ? p : null }; };

  /**
   * Zoom panel A by the factor f around the image point q (default: image centre).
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
  /** Zoom panel B by the factor f (around the middle of the cell). */
  function zoomB(f: number) {
    const fresh_ = zoomClamped(z.zoomB * f, ZOOM_RANGE);
    if (fresh_ === z.zoomB) return;
    z.zoomB = fresh_;
    update();
  }
  /** Pan panel A: the image centre by (dx, dy) image points of the view A0. */
  function shift_(A0: View, dx: number, dy: number) {
    if (paused() || z.zoomA <= 1) return;
    setCentre(A0.fromImage([CENTRE - dx, CENTRE - dy]));
    update();
  }

  // buttons
  $('zoom-a-in').addEventListener('click', () => zoomA(ZOOM_STEP));
  $('zoom-a-out').addEventListener('click', () => zoomA(1 / ZOOM_STEP));
  $('zoom-a-fit').addEventListener('click', () => { z.zoomA = 1; setCentre(null); update(); });
  $('zoom-b-in').addEventListener('click', () => zoomB(ZOOM_STEP));
  $('zoom-b-out').addEventListener('click', () => zoomB(1 / ZOOM_STEP));
  $('zoom-b-fit').addEventListener('click', () => { z.zoomB = 1; update(); });

  // mouse wheel (also two-finger gesture on the trackpad): panel A around the pointer, panel B around the middle
  const radiusFactor = (e: WheelEvent) => Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.002));
  imageA.addEventListener('wheel', (e) => {
    if (paused()) return; // rests: the page scrolls as otherwise
    e.preventDefault();
    zoomA(radiusFactor(e), svgPoint(e, imageA));
  }, { passive: false });
  imageB.addEventListener('wheel', (e) => { e.preventDefault(); zoomB(radiusFactor(e)); }, { passive: false });

  // two fingers (touch): zoom and pan in panel A; as long as the gesture runs the other pointer actions rest
  let gesture: { panel: 'a' | 'b', d0: number, p0: Vec2, zoom0: number, A0: View | null } | null = null;
  const fingerCentre = (e: TouchEvent, svg: SVGSVGElement) => {
    const [t0, t1] = [e.touches[0], e.touches[1]];
    const p = svgPoint({ clientX: (t0.clientX + t1.clientX) / 2, clientY: (t0.clientY + t1.clientY) / 2 }, svg);
    return { p, d: Math.hypot(t0.clientX - t1.clientX, t0.clientY - t1.clientY) };
  };
  /** finger moved: zoom, in panel A also pan. */
  function fingerMoved(e: TouchEvent) {
    if (!gesture || e.touches.length !== 2) return;
    e.preventDefault();
    const svg = gesture.panel === 'a' ? imageA : imageB;
    const { p, d } = fingerCentre(e, svg);
    const f = d / Math.max(1, gesture.d0);
    if (gesture.panel === 'b') { const fresh_ = zoomClamped(gesture.zoom0 * f, ZOOM_RANGE); if (fresh_ !== z.zoomB) { z.zoomB = fresh_; update(); } return; }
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
      gesture = { panel: panel, d0: d, p0: p, zoom0: panel === 'a' ? z.zoomA : z.zoomB, A0: panel === 'a' ? viewA() : null };
      // Touch events go to the element on which the finger landed, even if the panel removes it when redrawing; then
      // they reach neither panel nor document. Therefore the gesture listens at these elements themselves.
      for (const t of e.touches) {
        const target_ = t.target;
        target_.addEventListener('touchmove', (fingerMoved as EventListener), { passive: false });
        target_.addEventListener('touchend', (fingerGone as EventListener));
        target_.addEventListener('touchcancel', cancelGesture); // same functions: no duplicate a second time
      }
    }, { passive: false });
  }

  // dragging to pan (space + drag, drag on an empty spot): view and pointer at the start
  let move_: { A0: View, q0: Vec2, id: number } | null = null;
  /** Start panning (pointerdown on panel A). @returns started */
  function beginMove(e: PointerEvent): boolean {
    const A = viewA();
    if (!A || paused() || z.zoomA <= 1) return false;
    // hold on to the centre before it depends on the object or motif (a tap on an empty spot cancels the selection)
    if (!z.viewport[z.mode]) setCentre(A.fromImage([CENTRE, CENTRE]));
    move_ = { A0: A, q0: svgPoint(e, imageA), id: e.pointerId };
    imageA.setPointerCapture(e.pointerId);
    document.body.classList.add('shifts');
    return true;
  }
  /** @returns panned */
  function dragMove(e: PointerEvent): boolean {
    if (!move_ || e.pointerId !== move_.id) return false;
    const q = svgPoint(e, imageA);
    shift_(move_.A0, q[0] - move_.q0[0], q[1] - move_.q0[1]);
    return true;
  }
  /** @returns ended */
  function endMove(e: PointerEvent): boolean {
    if (!move_ || e.pointerId !== move_.id) return false;
    move_ = null;
    document.body.classList.remove('shifts');
    return true;
  }

  // space bar: as long as pressed and the pointer over panel A, dragging moves the section (also while drawing)
  let aboveA = false; let spaceKey = false;
  imageA.addEventListener('pointerenter', () => { aboveA = true; });
  imageA.addEventListener('pointerleave', () => { aboveA = false; });
  // If the pointer is over panel A, the space bar belongs to panning even if a button has the focus (Chrome leaves it
  // there after the click); otherwise only if panel A has the focus. Never in input fields.
  const inputField = (t: EventTarget | null) => t instanceof Element && !!t.closest('input, select, textarea, [contenteditable]');
  document.addEventListener('keydown', (e) => {
    if (e.key !== ' ' || inputField(e.target) || !(aboveA || document.activeElement === imageA)) return;
    e.preventDefault(); // otherwise the page scrolls
    if (!spaceKey) { spaceKey = true; document.body.classList.add('spaceKey'); }
  });
  document.addEventListener('keyup', (e) => { if (e.key === ' ') { spaceKey = false; document.body.classList.remove('spaceKey'); } });
  window.addEventListener('blur', () => { spaceKey = false; document.body.classList.remove('spaceKey'); });

  // keyboard when panel A has the focus: arrow keys pan, + and − zoom, 0 fits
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

  /** synchronise buttons and display (in syncControls). */
  function reconcile() {
    const r = paused();
    button('zoom-a-in').disabled = r || z.zoomA >= ZOOM_A_RANGE[1];
    button('zoom-a-out').disabled = r || z.zoomA <= ZOOM_A_RANGE[0];
    button('zoom-a-fit').disabled = r || z.zoomA === 1;
    $('zoom-a-value').textContent = `${Math.round((r ? 1 : z.zoomA) * 100)} %`;
    button('zoom-b-in').disabled = z.zoomB >= ZOOM_RANGE[1];
    button('zoom-b-out').disabled = z.zoomB <= ZOOM_RANGE[0];
    button('zoom-b-fit').disabled = z.zoomB === 1;
    $('zoom-b-value').textContent = `${Math.round(z.zoomB * 100)} %`;
  }

  return {
    reconcile,
    /** Is a two-finger gesture running? (then dragging and placing rest) */
    gesture: () => gesture !== null,
    /** space bar pressed: dragging pans. */
    spaceKey: () => spaceKey,
    beginMove, dragMove, endMove,
  };
}
