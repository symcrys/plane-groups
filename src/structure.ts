// Modes “lattice and basis” (concept §3.2) and “design a pattern” (concept “design a pattern”, section 3.3): panels and
// key data, without DOM. Structure = lattice (b/a, γ as in metric()) and basis of motifs (motifs.ts). The symmetry is
// determined with determine() (determination.ts); panel A shows the structure with conventional cell, symmetry elements
// and asymmetric unit of the found group, panel B a larger section.

import { t } from 'crystallography-shared/js/language.ts';
import { metric, cart, fractionOf, view, elementsInRange, elementsSVG, aeFilling, copies, zoomViewport, ornamentSVG, ornamentCentre, ORNAMENT_UNIT, f2, pt, fieldFrame } from './drawing.ts';
import { group, pos, mod1 } from './symmetry.ts';
import { determine } from './determination.ts';
import { MOTIFS, motifCart, localCart, structurePoints } from './motifs.ts';
import { notFittingPosition, imagesWithOperation, overlay } from './orbits.ts';
import { vectorText } from './derivation-text.ts';
import { coordText, posHTML, symbolHTML } from './text.ts';
import { schoenfliesHTML } from './symbols.ts';
import { FACT_TIPS } from './help-texts.ts';
import { SYSTEMS, BRAVAIS } from './plane-groups.ts';

import type { Vec2, Mat2, Cartesian, Degrees } from 'crystallography-shared/js/types.ts';
import type { Metric, View, Colors } from './drawing.ts';
import type { BasisEntry, Structure } from './motifs.ts';
import type { Determination } from './determination.ts';
/** Range [[lo, hi], [lo, hi]] in fractional coordinates. */
export type Area = [[number, number], [number, number]];
/**
 * What panel A shows; colors: symmetry elements in the colours of the viewing directions, k: size of the symbols,
 * fill: the asymmetric unit of the determined group filled with all images, zoom: zoom of panel A with the centre of
 * the section (fractional coordinates of the given cell; without specification the whole view, #162).
 */
export type Display = { elements?: boolean, cell?: boolean, au?: boolean, bonds?: boolean, colors?: boolean, k?: number, fill?: boolean, zoom?: { factor: number, centre: Vec2 } | null };


/** Colours of the atom types (motif colours). */
export const motifColors = (f: Colors) => [f.upper, f.accent2, f.dir[1], f.dir[0]];

/**
 * The drawn strokes of the design with all operations of the group in the region [lo, hi]², each in the colour of its
 * atom type (like the motifs); mirror images get no colour of their own. A: view of the cell in which g applies.
 * @param width stroke width in image points
 */
export function strokeSVG(g: import('./symmetry.ts').Group, A: View, strokes: import('./motifs.ts').Stroke[], lo: number, hi: number, colors: Colors, width: number) {
  const cs = motifColors(colors);
  const parts: string[] = [];
  for (const s of strokes) {
    if (s.points.length < 2) continue;
    for (const k of copies(g, s.points, lo, hi)) {
      const d = k.points.map((p, i) => `${i ? 'L' : 'M'}${pt(A.toImage(p))}`).join('');
      parts.push(`<path d="${d}" fill="none" stroke="${cs[s.color] ?? cs[0]}" stroke-width="${f2(width)}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  }
  return parts.length ? `<g class="strokes">${parts.join('')}</g>` : '';
}

/** Symmetry of the structure st = { ba, gamma, basis }: result of determine() or null. */
export function structureSymmetry(st: Structure) {
  if (!st.basis.length) return null;
  // Cache: the same structure is determined several times per change (panel, key data, operation); the determination is
  // the most expensive step (docs/entscheidungen-bis-2026-12.md, “design a pattern”, limit)
  const key_ = JSON.stringify([st.ba, st.gamma, st.basis]);
  const alt = LAST.find((x) => x.key_ === key_);
  if (alt) return alt.r;
  const M = metric(st);
  const r = determine({ a: M.a, b: M.b, points: structurePoints(st) });
  LAST.unshift({ key_, r });
  LAST.length = Math.min(LAST.length, 4);
  return r;
}
/**
 * The chosen group of a design as a result like that of determine(): conventional cell = given cell, origin at 0, 0
 * (in the design the group stands in the setting of ITA). With it panels A and B draw the design with the same
 * building blocks as a determined structure; the points of the structure are missing (nothing is determined).
 */
export function fixedDetermination(en: { ba: number, gamma: Degrees, group: string }): Determination {
  const g = group(en.group); const M = metric(en);
  return { symbol: en.group, group: g.data, order: g.order, system: g.data.system, a: M.a, b: M.b, cell: [[1, 0], [0, 1]], origin: [0, 0], points: [], primitive: 1 };
}
/** Structures determined last (at most 4). The result is changed nowhere. */
const LAST: { key_: string, r: Determination | null }[] = [];

/** Fractional coordinates (given cell) of a point x in the conventional cell of the result. */
export const fromConventional: (r: Determination, x: Vec2) => Vec2 = (r, x) => [r.origin[0] + r.cell[0][0] * x[0] + r.cell[0][1] * x[1], r.origin[1] + r.cell[1][0] * x[0] + r.cell[1][1] * x[1]];
/** Reverse: point p (given cell) in fractional coordinates of the conventional cell, without reduction to [0, 1). */
function convRaw(r: Determination, p: Vec2): Vec2 {
  const Z = r.cell; const d = Z[0][0] * Z[1][1] - Z[0][1] * Z[1][0];
  const v = [p[0] - r.origin[0], p[1] - r.origin[1]];
  return [(Z[1][1] * v[0] - Z[0][1] * v[1]) / d, (-Z[1][0] * v[0] + Z[0][0] * v[1]) / d];
}
/** Reverse: position p (given cell) in the conventional cell, in [0, 1). */
export function inConventional(r: Determination, p: Vec2): Vec2 {
  return (convRaw(r, p).map(mod1) as Vec2);
}
/**
 * Region [lo, hi]² in fractional coordinates of the conventional cell that covers the whole image of the view A (given
 * cell); for the images of the asymmetric unit.
 */
function convRange(r: Determination, A: View): [number, number] {
  const [dx, dy] = A.above ?? [0, 0];
  const all = ([[-dx, -dy], [A.size + dx, -dy], [-dx, A.size + dy], [A.size + dx, A.size + dy]] as Vec2[]).flatMap((q) => convRaw(r, A.fromImage(q)));
  return [Math.floor(Math.min(...all)) - 1, Math.ceil(Math.max(...all)) + 1];
}

/**
 * A motif as SVG, at the position p (fractional coordinates of the given cell).
 */
export function motifSVG(e: BasisEntry, p: Vec2, A: View, M: Metric, color: string, paper: string, { selection: selection = false }: { selection?: boolean } = {}) {
  const d = MOTIFS[e.motif];
  const image = (c: Cartesian<Vec2>) => { const f = fractionOf(M, c); return A.toImage([p[0] + f[0], p[1] + f[1]]); };
  const q = motifCart(e).map((x) => image(x.c));
  const centre = A.toImage(p);
  const s = (e.size ?? d.size) * A.s;
  let svg;
  if (d.form === 'circle') svg = `<circle cx="${f2(centre[0])}" cy="${f2(centre[1])}" r="${f2(s)}" fill="${color}" stroke="${paper}" stroke-width="1"/>`;
  else if (d.form === 'flag') {
    svg = `<line x1="${f2(q[0][0])}" y1="${f2(q[0][1])}" x2="${f2(q[1][0])}" y2="${f2(q[1][1])}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>`
      + `<polygon points="${[q[1], q[2], q[3]].map(pt).join(' ')}" fill="${color}"/>`;
  } else if (d.form === 'ornament') {
    // paths of the ornament: image points around its centre, into local units, then like the points of the motif
    const [mx, my] = ornamentCentre((d.ornament as string));
    svg = ornamentSVG((d.ornament as string), ([x, y]) => image(localCart(e, [(x - mx) / ORNAMENT_UNIT, (y - my) / ORNAMENT_UNIT])), color, paper, s / ORNAMENT_UNIT);
  } else if (d.form === 'bar') {
    // rounded bar through the end points (local ±1, 0) and the sides (0, ±0.32): half circles with radius 0.32 around
    // (±0.68, 0), straight sides between them
    const rad = ((e.angle ?? 0) * Math.PI) / 180; const g = e.size ?? d.size;
    const r = 0.32; const n = 14;
    const local: [number, number][] = [];
    for (const [cx, w0] of ([[1 - r, -Math.PI / 2], [-(1 - r), Math.PI / 2]] as [number, number][])) {
      for (let k = 0; k <= n; k++) { const w = w0 + (Math.PI * k) / n; local.push([cx + r * Math.cos(w), r * Math.sin(w)]); }
    }
    const outline_ = local.map(([u, v]) => image(([g * (Math.cos(rad) * u - Math.sin(rad) * v), g * (Math.sin(rad) * u + Math.cos(rad) * v)] as Cartesian<Vec2>)));
    svg = `<polygon points="${outline_.map(pt).join(' ')}" fill="${color}" fill-opacity="0.9" stroke="${paper}" stroke-width="0.8"/>`;
  } else svg = `<polygon points="${q.map(pt).join(' ')}" fill="${color}" fill-opacity="${d.opacity ?? 0.9}" stroke="${paper}" stroke-width="0.8" stroke-linejoin="round"/>`;
  if (selection) svg += `<circle cx="${f2(centre[0])}" cy="${f2(centre[1])}" r="${f2(Math.max(14, s * 1.35))}" fill="none" stroke="${color}" stroke-width="1.8" stroke-dasharray="3 2.5"/>`;
  return svg;
}

/**
 * Small image of a motif for the motif selection (square, side length SYMBOL px), in such a size that every motif
 * fills the field; the colours may be CSS variables.
 */
export function motifSymbol(motif: string, color: string, paper: string) {
  const M = metric({ ba: 1, gamma: (90 as Degrees) });
  const A = view(M, [0, 0, 1, 1], SYMBOL, 0);
  // the atom is a circle with radius size · s, the other motifs reach about one unit far
  const size = MOTIFS[motif].form === 'circle' ? 0.2 : 0.4;
  // the centre of the rectangle around the points into the middle of the field: the flag lies with its foot on the
  // position and protrudes two units upwards; placed on the middle, the pennant would lie outside the field
  const f = motifCart({ motif: motif, size: size }).map((q) => fractionOf(M, q.c));
  const means = (i: number) => (Math.min(...f.map((q) => q[i])) + Math.max(...f.map((q) => q[i]))) / 2;
  const p = ([0.5 - means(0), 0.5 - means(1)] as Vec2);
  return `<svg class="motifSym" width="${SYMBOL}" height="${SYMBOL}" viewBox="0 0 ${SYMBOL} ${SYMBOL}" aria-hidden="true" focusable="false">${motifSVG({ motif: motif, p, size: size }, p, A, M, color, paper)}</svg>`;
}
/** Side length of the symbol of a motif in the selection, in image points. */
const SYMBOL = 30;

/** Region of the fractional coordinates (given cell) that the image of the view A shows, with margin. */
function imageRange(A: View, margin = 0.3): Area {
  const corners = ([[0, 0], [A.size, 0], [0, A.size], [A.size, A.size]] as Vec2[]).map((q) => A.fromImage(q));
  return ([0, 1].map((i) => [Math.min(...corners.map((e) => e[i])) - margin, Math.max(...corners.map((e) => e[i])) + margin]) as Area);
}

/**
 * All lattice images of the basis in the region [[lo, hi], [lo, hi]] (fractional coordinates of the given cell).
 * @param selection number of the selected basis entry
 */
function basisSVG(st: Structure, A: View, M: Metric, range: Area, colors: Colors, selection: number | null = null) {
  const f = motifColors(colors);
  const [[lo0, hi0], [lo1, hi1]] = range;
  const out: string[] = [];
  st.basis.forEach((e, k) => {
    const p0 = e.p.map(mod1);
    // extent of the motif in fractional coordinates: copies whose centre lies just outside still reach into the image
    // with large motifs (e.g. bricks)
    const r = [0, 1].map((n) => Math.max(0, ...motifCart(e).map((q) => Math.abs(fractionOf(M, q.c)[n]))));
    const [a0, b0, a1, b1] = [lo0 - r[0], hi0 + r[0], lo1 - r[1], hi1 + r[1]];
    for (let i = Math.floor(a0) - 1; i <= Math.ceil(b0); i++) for (let j = Math.floor(a1) - 1; j <= Math.ceil(b1); j++) {
      const p: Vec2 = [p0[0] + i, p0[1] + j];
      if (p[0] < a0 || p[0] > b0 || p[1] < a1 || p[1] > b1) continue;
      out.push(motifSVG(e, p, A, M, f[(e.color ?? 0) % f.length], colors.paper, { selection: selection === k && !i && !j }));
    }
  });
  return out.join('');
}

/**
 * Bonds between nearest neighbours: lines between the centres of the atoms (motif “atom”) whose distance is at most 5
 * % above the smallest distance of two atoms. The bonds are determined once in the periodic cell (per atom of the
 * basis the partners with lattice shift) and then transferred to the lattice images in the region; the effort thus
 * grows only linearly with the number of atoms in the image.
 */
export function bondsBasis(st: Structure, M: Metric): { k: number, l: number, t: Vec2, from: number[], to: number[] }[] {
  const atoms = st.basis.filter((e) => e.motif === 'atom').map((e) => e.p.map(mod1));
  if (!atoms.length) return [];
  const a = cart(M, [1, 0]); const b = cart(M, [0, 1]);
  const area = Math.abs(a[0] * b[1] - a[1] * b[0]);
  if (!(area > 1e-12)) return [];
  const distance = (k: number, l: number, t: Vec2) => {
    const c = cart(M, [atoms[l][0] + t[0] - atoms[k][0], atoms[l][1] + t[1] - atoms[k][1]]);
    return Math.hypot(c[0], c[1]);
  };
  // upper bound for the smallest distance: shortest lattice vector among (±1, ±1)
  const L = Math.min(Math.hypot(...a), Math.hypot(...b), Math.hypot(a[0] + b[0], a[1] + b[1]), Math.hypot(a[0] - b[0], a[1] - b[1]));
  // bonds are at most 1.05 L long; |fractional coordinate| ≤ length · |reciprocal vector|, basis differences < 1
  const D = 1.05 * L + 1e-9;
  const R = [Math.ceil((D * Math.hypot(...b)) / area) + 1, Math.ceil((D * Math.hypot(...a)) / area) + 1];
  const candidates: { k: number, l: number, t: Vec2, d: number }[] = [];
  for (let k = 0; k < atoms.length; k++) for (let l = k; l < atoms.length; l++) {
    for (let i = -R[0]; i <= R[0]; i++) for (let j = -R[1]; j <= R[1]; j++) {
      // each bond only once: (k, l, t) and (l, k, −t) are the same
      if (k === l && (i < 0 || (i === 0 && j <= 0))) continue;
      const d = distance(k, l, [i, j]);
      if (d > 1e-6 && d <= D) candidates.push({ k, l, t: [i, j], d });
    }
  }
  const dmin = Math.min(...candidates.map((x) => x.d));
  return candidates.filter((x) => x.d <= dmin * 1.05).map(({ k, l, t }) => ({ k, l, t, from: atoms[k], to: atoms[l] }));
}

function bondsSVG(st: Structure, A: View, M: Metric, range: Area, color: string) {
  const [[lo0, hi0], [lo1, hi1]] = range;
  const inside = (p: Vec2) => p[0] >= lo0 && p[0] <= hi0 && p[1] >= lo1 && p[1] <= hi1;
  const out: string[] = [];
  for (const { t, from, to: after_ } of bondsBasis(st, M)) {
    for (let i = Math.floor(lo0) - 1; i <= Math.ceil(hi0); i++) for (let j = Math.floor(lo1) - 1; j <= Math.ceil(hi1); j++) {
      const p: Vec2 = [from[0] + i, from[1] + j];
      const q: Vec2 = [after_[0] + t[0] + i, after_[1] + t[1] + j];
      if (!inside(p) || !inside(q)) continue;
      const u = A.toImage(p); const v = A.toImage(q);
      out.push(`M${f2(u[0])} ${f2(u[1])}L${f2(v[0])} ${f2(v[1])}`);
    }
  }
  return out.length ? `<path d="${out.join('')}" stroke="${color}" stroke-width="1.6" stroke-linecap="round" fill="none"/>` : '';
}

/** View of the conventional cell: fractional coordinates of the conventional cell → image. */
const convView: (A: View, r: Determination) => View = (A, r) => ({ ...A, toImage: (x) => A.toImage(fromConventional(r, x)) });

/**
 * Is the conventional cell the given one (same axes, origin at 0, 0)? With tolerance: for centred lattices the cell
 * arises from the primitive one and carries rounding errors (e.g. 0.9999999999999999).
 */
export const isGiven = (r: Determination) => [[1, 0], [0, 1]].every((z, i) => z.every((x, j) => Math.abs(r.cell[i][j] - x) < 1e-9))
  && Math.abs(r.origin[0]) < 1e-9 && Math.abs(r.origin[1]) < 1e-9;

/**
 * Labels of the axes of a cell (view Az of the cell): outside, at the edge midpoints. A halo in the paper colour keeps
 * them readable where they lie on motifs (contrast, shared guide §5.4, #114).
 */
function axesSVG(Az: View, names: [string, string], color: string, paper: string, size: string) {
  const m = Az.toImage([0.5, 0.5]);
  const mark = (p: Vec2, text: string) => {
    const q = Az.toImage(p); const v = [q[0] - m[0], q[1] - m[1]]; const l = Math.hypot(...v) || 1;
    return `<text x="${f2(q[0] + (14 * v[0]) / l)}" y="${f2(q[1] + (14 * v[1]) / l)}">${text}</text>`;
  };
  const o = Az.toImage([0, 0]);
  return `<g font-family="Source Serif 4, serif" font-style="italic" font-size="${size}" fill="${color}" stroke="${paper}" stroke-width="${f2(Number(size) / 4)}" stroke-linejoin="round" paint-order="stroke" text-anchor="middle" dominant-baseline="middle">${mark([0.36, 0], names[0])}${mark([0, 0.36], names[1])}</g>`
    + `<circle cx="${f2(o[0])}" cy="${f2(o[1])}" r="2.6" fill="${color}"/>`;
}

/**
 * Panel A: the given and the conventional cell with the structure around, above it symmetry elements and asymmetric
 * unit of the found group (in the conventional cell, as in ITA). fixed: view that stays the same while dragging.
 * Returns { svg, view, result }.
 * @param selection number of the selected basis entry
 * @param given result that applies instead of the determination (design: fixedDetermination)
 */
export function structurePanelA(st: Structure, display: Display, colors: Colors, selection: number | null = null, fixed: View | null = null, given: Determination | null | undefined = undefined): { svg: string, view: View, result: Determination | null } {
  const M = metric(st);
  const r = given === undefined ? structureSymmetry(st) : given;
  let A0 = fixed;
  if (!A0) {
    const corners: Vec2[] = [[0, 0], [1, 0], [0, 1], [1, 1]];
    if (r) for (const c of ([[0, 0], [1, 0], [0, 1], [1, 1]] as Vec2[])) corners.push(fromConventional(r, c));
    const cs = corners.map((p) => cart(M, p));
    const margin = 0.3;
    const box: [number, number, number, number] = [Math.min(...cs.map((c) => c[0])) - margin, Math.min(...cs.map((c) => c[1])) - margin, Math.max(...cs.map((c) => c[0])) + margin, Math.max(...cs.map((c) => c[1])) + margin];
    // zoom: the section smaller by the factor zoom around the centre, without margin (like panel A of “plane groups”)
    const from_ = display.zoom ? zoomViewport(M, box, 20, display.zoom.factor, display.zoom.centre) : { box, margin: 20 };
    A0 = view(M, from_.box, 520, from_.margin);
  }
  const A = A0;
  const isCell = r && isGiven(r);
  const parts = [`<rect width="520" height="520" fill="${colors.paper}"/>`];
  // lattice of the given cells (thin) in the whole image
  const [[lo0, hi0], [lo1, hi1]] = imageRange(A, 1);
  const line = (p: Vec2, q: Vec2) => { const [a, b] = [A.toImage(p), A.toImage(q)]; return `<line x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="${colors.field}" stroke-width="1"/>`; };
  for (let i = Math.floor(lo0); i <= Math.ceil(hi0); i++) parts.push(line([i, lo1], [i, hi1]));
  for (let j = Math.floor(lo1); j <= Math.ceil(hi1); j++) parts.push(line([lo0, j], [hi0, j]));
  if (!isCell) {
    // dashed beside the conventional cell; without it the given cell is the only one
    const poly = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Vec2[]).map((p) => pt(A.toImage(p))).join(' ');
    parts.push(display.cell || !r
      ? `<polygon points="${poly}" fill="none" stroke="${colors.muted}" stroke-width="1.4" stroke-dasharray="4 3"/>`
      : `<polygon points="${poly}" fill="none" stroke="${colors.accent}" stroke-width="2.2"/>`);
  }
  if (r) {
    const Ak = convView(A, r);
    const cell = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Vec2[]).map((p) => pt(Ak.toImage(p))).join(' ');
    if (display.au) {
      const ae = group(r.symbol).au.map((p) => pt(Ak.toImage(p))).join(' ');
      parts.push(`<polygon points="${ae}" fill="${colors.crystal}" fill-opacity="0.6" stroke="${colors.accent}" stroke-width="1.4" stroke-dasharray="5 3"/>`);
    }
    if (display.fill) {
      const [lo, hi] = convRange(r, A);
      parts.push(...aeFilling(group(r.symbol), Ak, lo, hi, colors, null, true));
    }
    if (display.cell) parts.push(`<polygon class="conv-cell" points="${cell}" fill="none" stroke="${colors.accent}" stroke-width="2.2"/>`);
  }
  if (display.bonds) parts.push(bondsSVG(st, A, M, imageRange(A), colors.muted));
  if (r && st.strokes?.length) {
    const [[a0, a1], [b0, b1]] = imageRange(A);
    parts.push(strokeSVG(group(r.symbol), convView(A, r), st.strokes, Math.floor(Math.min(a0, b0)), Math.ceil(Math.max(a1, b1)), colors, 2.6 * Math.min(display.k ?? 1, 1.4)));
  }
  parts.push(basisSVG(st, A, M, imageRange(A), colors, selection));
  // symmetry elements above the motifs, so that rotation points on atoms remain visible
  if (r && display.elements) parts.push(elementsSVG(group(r.symbol), elementsInRange(group(r.symbol), 1), convView(A, r), colors, display.colors, { k: display.k ?? 1 }));
  // axes: given cell a, b; conventional a′, b′ (only if different)
  // labels of the axes as in panel A of the plane groups (drawing.ts): grows with the symbol size k
  const font = f2(19 * Math.min(display.k ?? 1, 1.4));
  parts.push(axesSVG(A, ['a', 'b'], isCell || !display.cell ? colors.accent : colors.muted, colors.paper, font));
  if (r && !isCell && display.cell) parts.push(axesSVG(convView(A, r), ['a′', 'b′'], colors.accent, colors.paper, font));
  return { svg: parts.join(''), view: A, result: r };
}

/**
 * Panel B: larger section of the structure, conventional cell highlighted; zoom > 1 shows a smaller section larger.
 * Omit the cell (cell) and lay symmetry elements over the whole pattern (elements, in the notes ch. 8 and with
 * “symmetry elements in the pattern” of the app); directionColors: the elements in the colours of their viewing
 * direction; fill: the asymmetric unit of the determined group filled with all images, single-coloured (wallpaper) in
 * one colour.
 */
export function structurePanelB(st: Structure, colors: Colors, r: Determination | null, zoom: number = 1, { cell: withCell = true, elements: elements = false, directionColors = false, fill: fill = false, monochrome = false, field: field = 1 }: { cell?: boolean, elements?: boolean, directionColors?: boolean, fill?: boolean, monochrome?: boolean, field?: number } = {}): { svg: string, view: View, viewBox: string } {
  const M = metric(st);
  const centre = cart(M, [0.5, 0.5]);
  const w = (4.4 * Math.max(1, st.ba)) / zoom;
  const box: [number, number, number, number] = [centre[0] - w / 2, centre[1] - w / 2, centre[0] + w / 2, centre[1] + w / 2];
  const { above, viewBox, frame } = fieldFrame(field);
  const [dx, dy] = above;
  const A = { ...view(M, box, 520, 10), above };
  // corners of the section (Cartesian) in fractional coordinates, with the protrusion of the field
  const [ux, uy] = [dx / A.s, dy / A.s];
  const corners = ([[box[0] - ux, box[1] - uy], [box[2] + ux, box[1] - uy], [box[0] - ux, box[3] + uy], [box[2] + ux, box[3] + uy]] as Cartesian<Vec2>[]).map((c) => fractionOf(M, c));
  const lo = Math.floor(Math.min(...corners.flat())) - 1; const hi = Math.ceil(Math.max(...corners.flat())) + 1;
  const parts = [`<defs><clipPath id="viewport-s"><rect ${frame} rx="6"/></clipPath></defs>`,
    `<rect x="${-dx}" y="${-dy}" width="${520 + 2 * dx}" height="${520 + 2 * dy}" fill="${colors.paper}"/>`, '<g clip-path="url(#viewport-s)">'];
  if (r && withCell) {
    const Ak = convView(A, r);
    const cell = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Vec2[]).map((p) => pt(Ak.toImage(p))).join(' ');
    parts.push(`<polygon points="${cell}" fill="${colors.crystal}" fill-opacity="0.35" stroke="${colors.accent}" stroke-width="2"/>`);
  }
  if (r && fill) {
    const [lo1, hi1] = convRange(r, A);
    parts.push(...aeFilling(group(r.symbol), convView(A, r), lo1, hi1, colors, monochrome ? colors.upper : null, true));
  }
  if (st.bonds !== false) parts.push(bondsSVG(st, A, M, [[lo, hi], [lo, hi]], colors.muted));
  if (r && st.strokes?.length) parts.push(strokeSVG(group(r.symbol), convView(A, r), st.strokes, lo, hi, colors, 2));
  parts.push(basisSVG(st, A, M, [[lo, hi], [lo, hi]], colors));
  if (r && elements) {
    // elements of one conventional cell, repeated over the whole section (the section cuts off)
    const g = group(r.symbol);
    const e = elementsInRange(g, 1);
    const all: { rotationPoints: typeof e.rotationPoints, lines: typeof e.lines } = { rotationPoints: [], lines: [] };
    const Ak = convView(A, r);
    const n = Math.ceil(hi - lo) + 2;
    // only what reaches into the image (with margin for the symbols)
    const inImage = (q: Vec2) => { const b = Ak.toImage(q); return b[0] > -40 - dx && b[0] < 560 + dx && b[1] > -40 - dy && b[1] < 560 + dy; };
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      for (const d of e.rotationPoints) {
        const q: Vec2 = [d.point[0] + i, d.point[1] + j];
        if (inImage(q)) all.rotationPoints.push({ ...d, point: q });
      }
      for (const l of e.lines) {
        const st = (l.segment.map((q) => [q[0] + i, q[1] + j]) as [Vec2, Vec2]);
        if (inImage(st[0]) || inImage(st[1]) || inImage([(st[0][0] + st[1][0]) / 2, (st[0][1] + st[1][1]) / 2])) all.lines.push({ ...l, segment: st });
      }
    }
    parts.push(elementsSVG(g, all, Ak, colors, directionColors));
  }
  parts.push('</g>');
  parts.push(`<rect ${frame} rx="6" fill="none" stroke="${colors.line}" stroke-width="1"/>`);
  return { svg: parts.join(''), view: A, viewBox };
}

/**
 * Position of every basis entry in the found group (Wyckoff position of the motif centre).
 */
export function basisPositions(st: Structure, r: Determination | null): { x: Vec2, multiplicity: number, letter: string, symbol: string }[] {
  if (!r) return [];
  const g = group(r.symbol);
  return st.basis.map((e) => {
    const x = inConventional(r, (e.p.map(mod1) as Vec2));
    const l = pos(g, x, 1e-4);
    return { x, multiplicity: l.multiplicity, letter: l.letter, symbol: l.symbol };
  });
}

/** Conventional cell in a, b; null if it is (up to sign) the given one. */
export function cellText(z: Mat2) {
  const a: Vec2 = [z[0][0], z[1][0]];
  const b: Vec2 = [z[0][1], z[1][1]];
  const equal = (u: Vec2, v: Vec2) => Math.abs(Math.abs(u[0]) - v[0]) < 1e-9 && Math.abs(Math.abs(u[1]) - v[1]) < 1e-9;
  if (equal(a, [1, 0]) && equal(b, [0, 1])) return null;
  return `<i>a</i>′ = ${vectorText(a)}, <i>b</i>′ = ${vectorText(b)}`;
}

/**
 * Key data in the mode “design a pattern” (HTML), like a list of atoms: the chosen group, per motif its position
 * (Wyckoff position, multiplicity, site symmetry) and the number of its images. If images overlap because the motif
 * lacks the site symmetry in its orientation, it says how many different ones lie at every place (in a crystal that
 * would be disorder). Nothing is determined: which symmetry the pattern actually has is shown by “lattice and basis”.
 * @param conversion after the transition from “lattice and basis”: the new cell in multiples of the previous one and
 * the new origin
 */
export function designHTML(en: import('./state.ts').DesignState, colors: Colors, conversion: { cell: Mat2 | null, origin: Vec2 | null } | null = null) {
  const g = group(en.group); const d = g.data; const M = metric(en);
  const f = motifColors(colors);
  const parts = [t(`
    <div class="info-head">
      <div class="hm-big">${symbolHTML(en.group)}</div>
      <div class="hm-meta"><span>Ebenengruppe Nr. ${d.no} · ${SYSTEMS[d.system].name}</span><span>gewählt, nicht bestimmt · <button class="linkbtn" type="button" data-to-group="${en.group}" data-tip="Die Gruppe mit Symmetriegerüst, Lagen und Operationen ansehen.">im Modus „Ebenengruppen“ ansehen</button></span></div>
    </div>`, `
    <div class="info-head">
      <div class="hm-big">${symbolHTML(en.group)}</div>
      <div class="hm-meta"><span>Plane group No. ${d.no} · ${SYSTEMS[d.system].name}</span><span>chosen, not determined · <button class="linkbtn" type="button" data-to-group="${en.group}" data-tip="See the group with its symmetry diagram, positions and operations.">view in the mode “Plane groups”</button></span></div>
    </div>`)];
  if (conversion && (conversion.cell || conversion.origin)) {
    const cell = conversion.cell ? cellText(conversion.cell) : null;
    parts.push(t(`<p class="note">Beim Übergang auf die konventionelle Zelle umgestellt: ${[
      cell ? `${cell} der vorherigen Zelle` : '',
      conversion.origin ? `neuer Ursprung bei ${coordText(conversion.origin)} der vorherigen Zelle` : '',
    ].filter(Boolean).join(', ')}. ${cell ? 'Das Bild ist dabei gedreht, weil <i>b</i>′ waagrecht liegt.' : 'Das Bild ist dabei nur verschoben.'}</p>`, `<p class="note">Converted to the conventional cell: ${[
      cell ? `${cell} of the previous cell` : '',
      conversion.origin ? `new origin at ${coordText(conversion.origin)} of the previous cell` : '',
    ].filter(Boolean).join(', ')}. ${cell ? 'The picture is rotated in the process, because <i>b</i>′ lies horizontally.' : 'The picture is only shifted in the process.'}</p>`));
  }
  parts.push(t(`<dl class="facts">
      <div data-tip="${FACT_TIPS.bravais}"><dt>Bravais-Gitter</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div data-tip="${FACT_TIPS.pointGroup}"><dt>Punktgruppe</dt><dd>${symbolHTML(d.pointGroup)} <span class="muted">(${schoenfliesHTML(d.pointGroup)})</span></dd></div>
      <div data-tip="${FACT_TIPS.operations}"><dt>Operationen je Zelle</dt><dd class="num">${g.order}</dd></div>
    </dl>`, `<dl class="facts">
      <div data-tip="${FACT_TIPS.bravais}"><dt>Bravais lattice</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div data-tip="${FACT_TIPS.pointGroup}"><dt>Point group</dt><dd>${symbolHTML(d.pointGroup)} <span class="muted">(${schoenfliesHTML(d.pointGroup)})</span></dd></div>
      <div data-tip="${FACT_TIPS.operations}"><dt>Operations per cell</dt><dd class="num">${g.order}</dd></div>
    </dl>`));
  if (!en.basis.length) {
    parts.push(t('<p>Der Entwurf ist leer<span class="not-phone">: Mit „Hinzufügen“ ein Motiv in die Zelle setzen. Es erscheint mit allen Operationen der Gruppe</span><span class="only-phone">; entworfen wird auf Tablet oder Computer</span>.</p>', '<p>The design is empty<span class="not-phone">: place a motif in the cell with “Add”. It appears with all operations of the group</span><span class="only-phone">; patterns are designed on a tablet or computer</span>.</p>'));
    return parts.join('');
  }
  const rows = en.basis.map((e) => {
    const l = pos(g, e.p, 1e-4);
    const images = imagesWithOperation(g, M, e).length;
    const mehr = overlay(g, M, e);
    return `<tr><td><i class="sw" style="background:${f[(e.color ?? 0) % f.length]}"></i> ${MOTIFS[e.motif].name}${e.mirror ? t(' (gespiegelt)', ' (mirrored)') : ''}</td><td data-title="${t('Eigene Symmetrie', 'Own symmetry')}">${posHTML(MOTIFS[e.motif].symmetry)}</td>
      <td data-title="${t('Lage (x, y)', 'Position (x, y)')}">${coordText(e.p.map(mod1))}</td><td class="num" data-title="${t('Wyckoff-Lage', 'Wyckoff position')}">${l.multiplicity} <span class="wy">${l.letter}</span></td><td data-title="${t('Lagesymmetrie', 'Site symmetry')}">${posHTML(l.symbol)}</td>
      <td class="num" data-title="${t('Bilder je Zelle', 'Images per cell')}">${images}${mehr > 1 ? t(`, davon ${mehr} überlagert`, `, ${mehr} of them superimposed`) : ''}</td></tr>`;
  }).join('');
  parts.push(t(`<h3>Motive</h3>
    <div class="tabwrap"><table class="itatab blocks"><thead><tr><th>Motiv</th><th>Eigene Symmetrie</th><th>Lage (<i>x</i>, <i>y</i>)</th><th>Wyckoff-Lage</th><th>Lagesymmetrie</th><th>Bilder je Zelle</th></tr></thead><tbody>${rows}</tbody></table></div>`, `<h3>Motifs</h3>
    <div class="tabwrap"><table class="itatab blocks"><thead><tr><th>Motif</th><th>Own symmetry</th><th>Position (<i>x</i>, <i>y</i>)</th><th>Wyckoff position</th><th>Site symmetry</th><th>Images per cell</th></tr></thead><tbody>${rows}</tbody></table></div>`));
  const unfitting = en.basis.filter((e) => notFittingPosition(g, M, e));
  if (unfitting.length) {
    const list = unfitting.map((e) => t(`<li>${MOTIFS[e.motif].name}${e.mirror ? ', gespiegelt' : ''}: ${overlay(g, M, e)} verschiedene Bilder an derselben Stelle</li>`, `<li>${MOTIFS[e.motif].name}${e.mirror ? ', mirrored' : ''}: ${overlay(g, M, e)} different images at the same place</li>`)).join('');
    parts.push(t(`<div class="explainBox"><strong>Überlagerte Bilder.</strong> Diese Motive haben die Lagesymmetrie ihrer Lage nicht in ihrer Ausrichtung:<ul>${list}</ul>Ihre Bilder fallen auf dieselbe Stelle, aber nicht aufeinander; in einem Kristall wäre das Fehlordnung. Ein Motiv mit mindestens der Lagesymmetrie, passend ausgerichtet, erscheint dort nur einmal.</div>`, `<div class="explainBox"><strong>Superimposed images.</strong> These motifs do not have the site symmetry of their position in their orientation:<ul>${list}</ul>Their images fall on the same place but not onto each other; in a crystal this would be disorder. A motif with at least the site symmetry, suitably oriented, appears there only once.</div>`));
  }
  parts.push(t('<p class="note">Gruppe und Zelle bleiben fest, die App bestimmt die Symmetrie des Musters nicht. Was ein Muster tatsächlich für eine Symmetrie hat, zeigt der Modus „Gitter und Basis“.</p>', '<p class="note">Group and cell stay fixed, the app does not determine the symmetry of the pattern. The mode “Lattice and basis” shows which symmetry a pattern really has.</p>'));
  return parts.join('');
}

/**
 * Key data (HTML). st: structure; r: result; previous: symbol before the last change (or null); colors: motif colours.
 * The button data-to-group opens the group in the mode “plane groups”; next_: the transition “continue in ‘design a
 * pattern’” with reason and consequence (HTML, structure-ui.ts), for the determined group (shared guide §5.1, #162).
 */
export function structureHTML(st: Structure, r: Determination | null, previous: string | null, colors: Colors, next_: { button: string, note_: string } = { button: '', note_: '' }) {
  if (!r) return t('<p>Die Basis ist leer<span class="not-phone">: Mit „Hinzufügen“ ein Motiv in die Struktur setzen</span><span class="only-phone">: eine Vorgabe wählen</span>.</p>', '<p>The basis is empty<span class="not-phone">: place a motif in the structure with “Add”</span><span class="only-phone">: choose a preset</span>.</p>');
  const d = r.group;
  const f = motifColors(colors);
  const positions = basisPositions(st, r);
  const cell = cellText(r.cell);
  const modification = previous && previous !== r.symbol
    ? t(`<div class="explainBox"><strong>Geändert: ${symbolHTML(previous)} → ${symbolHTML(r.symbol)}</strong> (Operationen je Zelle ${group(previous).order} → ${r.order})</div>`, `<div class="explainBox"><strong>Changed: ${symbolHTML(previous)} → ${symbolHTML(r.symbol)}</strong> (operations per cell ${group(previous).order} → ${r.order})</div>`) : '';
  const rows = st.basis.map((e, k) => {
    const l = positions[k];
    return `<tr><td><i class="sw" style="background:${f[(e.color ?? 0) % f.length]}"></i> ${MOTIFS[e.motif].name}${e.mirror ? t(' (gespiegelt)', ' (mirrored)') : ''}</td><td data-title="${t('Eigene Symmetrie', 'Own symmetry')}">${posHTML(MOTIFS[e.motif].symmetry)}</td>
      <td data-title="${t('Lage (a, b)', 'Position (a, b)')}">${coordText(e.p.map(mod1))}</td><td data-title="${t('Lage (a′, b′)', 'Position (a′, b′)')}">${coordText(l.x)}</td>
      <td class="num" data-title="${t('Wyckoff-Lage', 'Wyckoff position')}">${l.multiplicity} <span class="wy">${l.letter}</span></td><td data-title="${t('Lagesymmetrie', 'Site symmetry')}">${posHTML(l.symbol)}</td></tr>`;
  }).join('');
  return t(`
    <div class="info-head">
      <div class="hm-big">${symbolHTML(r.symbol)}</div>
      <div class="hm-meta"><span>Ebenengruppe Nr. ${d.no} · ${SYSTEMS[d.system].name}</span><span>bestimmt aus Gitter und Basis · <button class="linkbtn" type="button" data-to-group="${r.symbol}" data-tip="Die Gruppe mit Symmetriegerüst, Lagen und Operationen ansehen.">im Modus „Ebenengruppen“ ansehen</button>${next_.button ? ` · ${next_.button}` : ''}</span></div>
    </div>
    ${next_.note_}
    ${modification}
    <dl class="facts">
      <div data-tip="${FACT_TIPS.bravais}"><dt>Bravais-Gitter</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div data-tip="${FACT_TIPS.pointGroup}"><dt>Punktgruppe</dt><dd>${symbolHTML(d.pointGroup)} <span class="muted">(${schoenfliesHTML(d.pointGroup)})</span></dd></div>
      <div data-tip="${FACT_TIPS.operations}"><dt>Operationen je Zelle</dt><dd class="num">${r.order}</dd></div>
      <div class="wide" data-tip="${FACT_TIPS.cell}"><dt>Konventionelle Zelle</dt><dd>${cell ?? 'die gegebene Zelle (<i>a</i>, <i>b</i>)'}${r.primitive > 1 ? `; die gegebene Zelle enthält ${r.primitive} Gitterpunkte, die kleinste Zelle ist ${r.primitive}-mal kleiner` : ''}</dd></div>
      <div class="wide" data-tip="${FACT_TIPS.givenOrigin}"><dt>Ursprung</dt><dd>bei ${coordText(r.origin)} der gegebenen Zelle</dd></div>
    </dl>
    <h3>Basis</h3>
    <div class="tabwrap"><table class="itatab blocks"><thead><tr><th>Motiv</th><th>Eigene Symmetrie</th><th>Lage (<i>a</i>, <i>b</i>)</th><th>Lage (<i>a</i>′, <i>b</i>′)</th><th>Wyckoff-Lage</th><th>Lagesymmetrie</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="note">Die Lagesymmetrie einer Motivmitte ist höchstens so hoch wie die eigene Symmetrie des Motivs. Ist sie kleiner, nutzt die Struktur nicht die ganze Symmetrie des Motivs.</p>`, `
    <div class="info-head">
      <div class="hm-big">${symbolHTML(r.symbol)}</div>
      <div class="hm-meta"><span>Plane group No. ${d.no} · ${SYSTEMS[d.system].name}</span><span>determined from lattice and basis · <button class="linkbtn" type="button" data-to-group="${r.symbol}" data-tip="See the group with its symmetry diagram, positions and operations.">view in the mode “Plane groups”</button>${next_.button ? ` · ${next_.button}` : ''}</span></div>
    </div>
    ${next_.note_}
    ${modification}
    <dl class="facts">
      <div data-tip="${FACT_TIPS.bravais}"><dt>Bravais lattice</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div data-tip="${FACT_TIPS.pointGroup}"><dt>Point group</dt><dd>${symbolHTML(d.pointGroup)} <span class="muted">(${schoenfliesHTML(d.pointGroup)})</span></dd></div>
      <div data-tip="${FACT_TIPS.operations}"><dt>Operations per cell</dt><dd class="num">${r.order}</dd></div>
      <div class="wide" data-tip="${FACT_TIPS.cell}"><dt>Conventional cell</dt><dd>${cell ?? 'the given cell (<i>a</i>, <i>b</i>)'}${r.primitive > 1 ? `; the given cell contains ${r.primitive} lattice points, the smallest cell is ${r.primitive} times smaller` : ''}</dd></div>
      <div class="wide" data-tip="${FACT_TIPS.givenOrigin}"><dt>Origin</dt><dd>at ${coordText(r.origin)} of the given cell</dd></div>
    </dl>
    <h3>Basis</h3>
    <div class="tabwrap"><table class="itatab blocks"><thead><tr><th>Motif</th><th>Own symmetry</th><th>Position (<i>a</i>, <i>b</i>)</th><th>Position (<i>a</i>′, <i>b</i>′)</th><th>Wyckoff position</th><th>Site symmetry</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="note">The site symmetry of a motif centre is at most as high as the motif’s own symmetry. If it is lower, the structure does not use the whole symmetry of the motif.</p>`);
}
