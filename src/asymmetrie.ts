// Asymmetrische Einheit aus ihren Bedingungen (z. B. „0 ≤ x ≤ 1/2; 0 ≤ y ≤ 1/2; x ≤ y“, aus symcrys): der Bereich in der
// Zelle, in dem eine Bedingung oder mehrere zusammen erfüllt sind. Ohne DOM, damit es sich testen lässt.

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
/** Halbebene [cx, cy, c0]: cx·x + cy·y + c0 (≥ 0). */
export type Linear = [number, number, number];

/**
 * Bedingung der asymmetrischen Einheit (kernBedingungen in src/kern.ts): ihr Text und die Halbebenen, die zusammen gelten
 * („0 ≤ x ≤ 1/2“ und „y ≤ min(1 - x, 2x)“ haben je zwei).
 */
export type Condition = { text: string, halfPlanes: Linear[] };

/** Polygon (Bruchkoordinaten) auf die Halbebene h beschneiden (Sutherland-Hodgman). */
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
 * Bereich, in dem alle Halbebenen erfüllt sind, innerhalb des Rechtecks [x0, x1] × [y0, y1].
 * @param rechteck x0, y0, x1, y1
 */
export function range(halfPlanes: readonly Linear[], [x0, y0, x1, y1]: [number, number, number, number] = [0, 0, 1, 1]) {
  let poly: Vec2[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  for (const h of halfPlanes) { poly = crop(poly, h); if (!poly.length) break; }
  return poly;
}

/** Fläche eines Polygons in Bruchkoordinaten (Anteil an der Zellfläche). */
export function area(poly: readonly Vec2[]) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]; const q = poly[(i + 1) % poly.length];
    s += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(s) / 2;
}
