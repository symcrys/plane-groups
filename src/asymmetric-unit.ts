// Asymmetric unit from its conditions (e.g. “0 ≤ x ≤ 1/2; 0 ≤ y ≤ 1/2; x ≤ y”, from symcrys): the region in the cell in
// which one condition or several together are fulfilled. Without DOM, so that it can be tested.

import type { Vec2 } from 'crystallography-shared/js/types.ts';
/** Half-plane [cx, cy, c0]: cx·x + cy·y + c0 (≥ 0). */
export type Linear = [number, number, number];

/**
 * Condition of the asymmetric unit (coreConditions in src/core.ts): its text and the half-planes that apply together
 * (“0 ≤ x ≤ 1/2” and “y ≤ min(1 - x, 2x)” have two each).
 */
export type Condition = { text: string, halfPlanes: Linear[] };

/** Clip a polygon (fractional coordinates) to the half-plane h (Sutherland-Hodgman). */
function crop(poly: readonly Vec2[], h: Linear) {
  const value_ = (p: Vec2) => h[0] * p[0] + h[1] * p[1] + h[2];
  const from_: Vec2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]; const q = poly[(i + 1) % poly.length];
    const a = value_(p); const b = value_(q);
    if (a >= -1e-12) from_.push(p);
    if ((a >= -1e-12) !== (b >= -1e-12)) {
      const u = a / (a - b);
      from_.push([p[0] + u * (q[0] - p[0]), p[1] + u * (q[1] - p[1])]);
    }
  }
  return from_;
}

/**
 * Region in which all half-planes are fulfilled, inside the rectangle [x0, x1] × [y0, y1].
 * @param rectangle x0, y0, x1, y1
 */
export function range(halfPlanes: readonly Linear[], [x0, y0, x1, y1]: [number, number, number, number] = [0, 0, 1, 1]) {
  let poly: Vec2[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  for (const h of halfPlanes) { poly = crop(poly, h); if (!poly.length) break; }
  return poly;
}

/** Area of a polygon in fractional coordinates (share of the cell area). */
export function area(poly: readonly Vec2[]) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]; const q = poly[(i + 1) % poly.length];
    s += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(s) / 2;
}
