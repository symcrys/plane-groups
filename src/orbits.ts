// Mode “design a pattern” (#136; before it “keep symmetry” in “lattice and basis”, #121): orbits of motifs under a
// plane group, representatives per orbit and conversion to the conventional cell of a determined group (transition from
// “lattice and basis”). Decisions in GUIDE.md (“Design a pattern”) and in the concept.
//
// The group stands in the given cell in the setting of ITA. Orientation of a motif: O = D(angle) · S^mirror with the
// rotation D (clockwise, y downwards, as in motifCart) and the reflection S in its own y axis (x → −x). The image under
// an operation with the Cartesian rotation part C has the orientation C · O.

import { t } from 'crystallography-shared/js/language.ts';
import { applyTo, mod1, pos, group } from './symmetry.ts';
import { planeGroup } from './plane-groups.ts';
import { TOL as TOL_DETERMINATION } from './determination.ts';
import { metric, cart, cartMatrix, degrees } from './drawing.ts';
import { MOTIFS, motifCart, chiral } from './motifs.ts';
import { LATTICE_START, latticeForGroup } from './state.ts';

import type { Vec2, Mat2, Degrees } from 'crystallography-shared/js/types.ts';
import type { Group, Op } from './symmetry.ts';
import type { Metric } from './drawing.ts';
import type { BasisEntry } from './motifs.ts';
import type { Determination } from './determination.ts';

/** Orientation as a matrix (Cartesian). */
export function orientation(e: Pick<BasisEntry, 'angle' | 'mirror'>): Mat2 {
  const w = ((e.angle ?? 0) * Math.PI) / 180;
  const c = Math.cos(w); const n = Math.sin(w); const sx = e.mirror ? -1 : 1;
  return [[c * sx, -n], [n * sx, c]];
}

/**
 * Angle and mirroring for an orthogonal matrix N (inverse of orientation()). For an achiral motif the mirroring is
 * dropped: it is symmetric about its y axis, D · S acts like D.
 */
export function fromOrientation(N: Mat2, motif: string): { angle: Degrees, mirror?: true } {
  const mirrored = N[0][0] * N[1][1] - N[0][1] * N[1][0] < 0;
  // D = N · S if mirrored (S² = 1); angle from the first column of D
  const d0 = mirrored ? -N[0][0] : N[0][0]; const d1 = mirrored ? -N[1][0] : N[1][0];
  const w = Math.round(((Math.atan2(d1, d0) * 180) / Math.PI) * 1e9) / 1e9;
  return { angle: degrees(wrapAngle(w)), ...(mirrored && chiral(motif) ? { mirror: (true as const) } : {}) };
}

/** Angle in 0° to below 360° (like turn() in state.ts, here without its dependencies). */
const wrapAngle = (w: number) => { const r = ((w % 360) + 360) % 360; return r >= 360 ? 0 : r; };

const times: (A: Mat2, B: Mat2) => Mat2 = (A, B) => [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]];

/** Distance modulo lattice (per component, fractional coordinates). */
const distanceMod = (p: Vec2, q: Vec2) => Math.max(...[0, 1].map((i) => { const d = p[i] - q[i]; return Math.abs(d - Math.round(d)); }));

/**
 * Orbit of a motif: its images under the operations of the group, positions in [0, 1)². Images that coincide
 * (sameMotif(): same motif, same position, same orientation, with the tolerance of the determination) occur only once,
 * the first in the order of g.all (the identity first, thus the representative). Images at the same position that
 * differ in orientation all remain: they overlap (concept “design a pattern”, section 2, point 14). The first image is
 * the entry itself, with its position in [0, 1)². The lattice M must fit the system of the group, otherwise an error.
 */
export const motifOrbit: (g: Group, M: Metric, e: BasisEntry) => BasisEntry[] = (g, M, e) => imagesWithOperation(g, M, e).map((b) => b.image);

/**
 * Image of a motif under an operation (position in [0, 1)²), without checking for coincidence. @param name symbol of
 * the group, for the error message
 */
export function imageUnder(op: Op, M: Metric, e: BasisEntry, name: string = ''): BasisEntry {
  const K = cartMatrix(M, op.R);
  // only if the lattice fits the system of the group (the caller ensures it); otherwise K would not be a rotation
  if (Math.abs(K[0][0] * K[0][0] + K[1][0] * K[1][0] - 1) > 1e-6 || Math.abs(K[0][0] * K[0][1] + K[1][0] * K[1][1]) > 1e-6) {
    throw new Error(t(`Gitter passt nicht zur Gruppe${name ? ` ${name}` : ''}`, `lattice does not fit the group${name ? ` ${name}` : ''}`));
  }
  const image: BasisEntry = { motif: e.motif, p: (applyTo(op, e.p).map(mod1) as Vec2), ...fromOrientation(times(K, orientation(e)), e.motif) };
  if (e.color !== undefined) image.color = e.color;
  if (e.size !== undefined) image.size = e.size;
  if (e.joint) image.joint = true;
  return image;
}

/**
 * Like motifOrbit(), with the number of the operation in g.all per image (for dragging and editing an image).
 */
export function imagesWithOperation(g: Group, M: Metric, e: BasisEntry): { image: BasisEntry, op: number }[] {
  const out: { image: BasisEntry, op: number }[] = [];
  g.all.forEach((op, i) => {
    const image = imageUnder(op, M, e, g.data.symbol);
    if (out.some((b) => sameMotif(b.image, image))) return;
    out.push({ image: image, op: i });
  });
  return out;
}

/**
 * Representative whose image under the operation op is the motif b (inverse of imageUnder(); position in [0, 1)²).
 * With it, dragging and editing an image act on the representative (GUIDE.md, “Design a pattern”).
 */
export function representativeOf(op: Op, M: Metric, b: BasisEntry): BasisEntry {
  const d = op.R[0][0] * op.R[1][1] - op.R[0][1] * op.R[1][0];
  const inv: Op = { R: [[op.R[1][1] / d, -op.R[0][1] / d], [-op.R[1][0] / d, op.R[0][0] / d]], t: [0, 0] };
  const t = [inv.R[0][0] * op.t[0] + inv.R[0][1] * op.t[1], inv.R[1][0] * op.t[0] + inv.R[1][1] * op.t[1]];
  inv.t = [-t[0], -t[1]];
  return imageUnder(inv, M, b);
}

/**
 * Does the motif of a representative not fit the site symmetry? Then an operation maps its position onto itself but
 * the motif onto another one; its images overlap (GUIDE.md, “Design a pattern”, coinciding images).
 */
export function notFittingPosition(g: Group, M: Metric, e: BasisEntry) {
  const p = (e.p.map(mod1) as Vec2);
  return g.all.some((op) => {
    const q = (applyTo(op, p).map(mod1) as Vec2);
    return distanceMod(q, p) < TOL_DETERMINATION && !sameMotif(imageUnder(op, M, { ...e, p }), { ...e, p });
  });
}

/**
 * How many different images of a representative lie at its position? 1, unless the motif does not fit the site
 * symmetry: then several overlap (in a crystal that would be disorder); for the key data.
 */
export function overlay(g: Group, M: Metric, e: BasisEntry) {
  const p = (e.p.map(mod1) as Vec2);
  return imagesWithOperation(g, M, e).filter((b) => distanceMod(b.image.p, p) < TOL_DETERMINATION).length;
}

/** All motifs of the structure: the orbits of the representatives one after another. */
export const writeOut = (g: Group, M: Metric, representative: BasisEntry[]) => representative.flatMap((e) => motifOrbit(g, M, e));

/**
 * Equal motifs: motif, colour and size equal, position equal modulo lattice and the same points (the own symmetry
 * counts: a square rotated by 90° is the same).
 */
export function sameMotif(a: BasisEntry, b: BasisEntry, tol: number = TOL_DETERMINATION) {
  if (a.motif !== b.motif || (a.color ?? 0) !== (b.color ?? 0) || Boolean(a.joint) !== Boolean(b.joint)) return false;
  const ga = a.size ?? MOTIFS[a.motif].size; const gb = b.size ?? MOTIFS[b.motif].size;
  if (Math.abs(ga - gb) > 1e-9 || distanceMod(a.p, b.p) >= tol) return false;
  // points relative to the centre (Cartesian, |a| = 1), with the same tolerance as the position, at least 1e-6 of the
  // size
  const pa = motifCart(a); const pb = motifCart(b);
  const t = Math.max(1e-6 * ga, tol);
  return pa.every((x) => pb.some((y) => x.kind === y.kind && Math.hypot(x.c[0] - y.c[0], x.c[1] - y.c[1]) < t));
}

/**
 * Representatives per orbit (at the transition from “lattice and basis”, adoptionFrom): every motif becomes a
 * representative unless it is already an image of an earlier representative (sameMotif()). Compared with the tolerance
 * of the determination, and with it a representative snaps to a special position: what the determination recognises as
 * symmetric thus coincides completely. For the determined group of a structure exactly one motif per orbit remains.
 */
export function representative(g: Group, M: Metric, basis: BasisEntry[], tol: number = TOL_DETERMINATION): BasisEntry[] {
  const out: BasisEntry[] = [];
  const images: BasisEntry[] = [];
  for (const e of basis) {
    if (images.some((b) => sameMotif(b, e, tol))) continue;
    const v = { ...e, p: pos(g, e.p, tol).point };
    out.push(v);
    images.push(...motifOrbit(g, M, v));
  }
  return out;
}

/**
 * Conventional cell with the same handedness as the given one (det > 0). determine() chooses among equivalent cells
 * the one nearest to the given one; that can be a left-handed one (e.g. −a, b). Since metric() shows every cell with
 * the same handedness, the conversion would then give a mirror image. Remedy without changing the setting, origin
 * fixed: a′ → −a′ (oblique, rectangular, square; the reflection x → −x belongs to the normaliser of these groups) or
 * a′ ↔ b′ (hexagonal, γ stays 120°). tests/orbits.test.ts checks that the group then stands in the new cell in the
 * setting of ITA.
 * @param Z columns: conventional a′, b′ in fractional coordinates of the given cell
 */
export function rightHanded(Z: Mat2, system: import('./plane-groups.ts').System): Mat2 {
  if (Z[0][0] * Z[1][1] - Z[0][1] * Z[1][0] > 0) return Z;
  return system === 'hexagonal' ? [[Z[0][1], Z[0][0]], [Z[1][1], Z[1][0]]] : [[-Z[0][0], Z[0][1]], [-Z[1][0], Z[1][1]]];
}

/**
 * Convert a structure to the conventional cell and the origin according to ITA of a determination r (adoption of the
 * determined group). The new cell is shown like every given cell with |a| = 1 and b horizontal (metric()); the image
 * thus rotates along, motifs rotate and scale in the same way. The cell is made right-handed first (rightHanded()), so
 * that the image is only rotated, not mirrored. Result: new metric and the motifs with positions in the new cell,
 * without duplicates (if the given cell is larger, motifs coincide). Not yet reduced to representatives; if the new
 * cell is centred and larger than the given one, the images under the centring are missing until representatives() and
 * writeOut() add them.
 */
export function convert(st: { ba: number, gamma: Degrees, basis: BasisEntry[] }, r: Determination): { ba: number, gamma: Degrees, basis: BasisEntry[] } {
  const M = metric(st);
  const Z = rightHanded(r.cell, r.group.system);
  const a = cart(M, [Z[0][0], Z[1][0]]); const b = cart(M, [Z[0][1], Z[1][1]]);
  const la = Math.hypot(...a); const lb = Math.hypot(...b);
  // exactly according to the system of the group (otherwise rounding errors decide which of the equivalent cells the
  // determination chooses afterwards, e.g. γ = 120.00000000000001); otherwise rounded to 1e-9
  const sys = r.group.system;
  const round_ = (x: number) => Math.round(x * 1e9) / 1e9;
  const ba = sys === 'square' || sys === 'hexagonal' ? 1 : round_(lb / la);
  const gamma = sys === 'hexagonal' ? 120 : sys === 'oblique'
    ? round_((Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (la * lb)))) * 180) / Math.PI) : 90;
  const M2 = metric({ ba, gamma: degrees(gamma) });
  // T maps the old Cartesian coordinates onto the new ones: T · a = M2.a, T · b = M2.b
  const alt: Mat2 = [[a[0], b[0]], [a[1], b[1]]];
  const d = alt[0][0] * alt[1][1] - alt[0][1] * alt[1][0];
  const oldInv: Mat2 = [[alt[1][1] / d, -alt[0][1] / d], [-alt[1][0] / d, alt[0][0] / d]];
  const T = times([[M2.a[0], M2.b[0]], [M2.a[1], M2.b[1]]], oldInv);
  const s = 1 / la; // scale: |a′| becomes 1
  const Q: Mat2 = [[T[0][0] / s, T[0][1] / s], [T[1][0] / s, T[1][1] / s]]; // rotation (cell right-handed)
  const dz = Z[0][0] * Z[1][1] - Z[0][1] * Z[1][0];
  const Zi = [[Z[1][1] / dz, -Z[0][1] / dz], [-Z[1][0] / dz, Z[0][0] / dz]];
  const basis: BasisEntry[] = [];
  for (const e of st.basis) {
    const v = [e.p[0] - r.origin[0], e.p[1] - r.origin[1]];
    const p: Vec2 = [mod1(Zi[0][0] * v[0] + Zi[0][1] * v[1]), mod1(Zi[1][0] * v[0] + Zi[1][1] * v[1])];
    const fresh_: BasisEntry = { motif: e.motif, p, ...fromOrientation(times(Q, orientation(e)), e.motif), size: (e.size ?? MOTIFS[e.motif].size) * s };
    if (e.color !== undefined) fresh_.color = e.color;
    if (e.joint) fresh_.joint = true;
    // if the given cell is a supercell of the conventional one, motifs coincide modulo the new lattice
    if (!basis.some((x) => sameMotif(x, fresh_, TOL_DETERMINATION))) basis.push(fresh_);
  }
  return { ba, gamma: degrees(gamma), basis };
}

/**
 * Can a converted structure be represented with the sliders of “lattice and basis”? Otherwise the adoption is locked
 * (GUIDE.md, “Design a pattern”): metric and size of every motif in the range.
 * @param range (STRUCTURE_RANGE)
 */
export function representable(u: { ba: number, gamma: number, basis: BasisEntry[] }, range: { ba: [number, number], gamma: [number, number], size: [number, number] }) {
  const inside: (x: number, b: [number, number]) => boolean = (x, [lo, hi]) => x >= lo - 1e-9 && x <= hi + 1e-9;
  return inside(u.ba, range.ba) && inside(u.gamma, range.gamma)
    && u.basis.every((e) => inside(e.size ?? MOTIFS[e.motif].size, range.size));
}

/**
 * Design for drawing: the orbits of the representatives written out. The lattice fits the system of the group
 * (checkDesign, latticeForGroup in state.ts).
 */
export function writtenOut<S extends { ba: number, gamma: Degrees, basis: BasisEntry[], group: string }>(st: S): S {
  return { ...st, basis: writeOut(group(st.group), metric(st), st.basis) };
}

// ---------------------------------------------------------------- operation (structure-ui.ts), testable without a page

/**
 * Operation under which the image of a representative is drawn that coincides with the image under op. If images
 * coincide, only the first is drawn (motifOrbit); a selection must show this one, otherwise the sliders would show an
 * invisible image. The first is the representative if it is among them, otherwise the one with the first operation of
 * ITA. @param op number in g.all
 */
export function visibleOp(g: Group, M: Metric, e: BasisEntry, op: number) {
  const image = imageUnder(g.all[op], M, e);
  return imagesWithOperation(g, M, e).find((b) => sameMotif(b.image, image))?.op ?? op;
}

/**
 * Choice of another group sym in the design (concept “design a pattern”, section 3.3): the representatives remain with
 * fractional coordinates, motif, angle and colour, their images are made anew under the new group. The lattice stays
 * if it fits the system (latticeForGroup), otherwise the start lattice of the system applies. null if the limit would
 * be exceeded.
 */
export function switchGroup(design: { ba: number, gamma: number, basis: BasisEntry[] }, sym: string, limit: number): { ba: number, gamma: Degrees, basis: BasisEntry[], group: string } | null {
  const latticeP = latticeForGroup(design.ba, design.gamma, sym) ?? LATTICE_START[planeGroup(sym).system];
  if (design.basis.length * group(sym).order > limit) return null;
  return { ba: latticeP.ba, gamma: degrees(latticeP.gamma), basis: design.basis, group: sym };
}

/**
 * Transition from “lattice and basis” into “design a pattern” with the determined group r: converted if necessary to
 * conventional cell and origin according to ITA, then one representative per orbit. With the change for the key data
 * (cell: cell in multiples of the previous one or '', origin: new origin or null), or { reason }.
 */
export function adoptionFrom(drawn: { ba: number, gamma: Degrees, basis: BasisEntry[] }, r: Determination | null, range: { ba: [number, number], gamma: [number, number], size: [number, number] }, limit: number): { structure: { ba: number, gamma: Degrees, basis: BasisEntry[], group: string }, conversion: { cell: Mat2 | null, origin: Vec2 | null } } | { reason: string } {
  if (!r) return { reason: t('Die Basis ist leer.', 'The basis is empty.') };
  let u = { ba: drawn.ba, gamma: drawn.gamma, basis: drawn.basis };
  const conversion: { cell: Mat2 | null, origin: Vec2 | null } = { cell: null, origin: null };
  const Z = rightHanded(r.cell, r.group.system);
  const sameCell = [[1, 0], [0, 1]].every((z, i) => z.every((x, j) => Math.abs(Z[i][j] - x) < 1e-9));
  const shifted = Math.abs(r.origin[0]) > 1e-9 || Math.abs(r.origin[1]) > 1e-9;
  if (!sameCell || shifted) {
    u = convert(drawn, r);
    if (!representable(u, range)) return { reason: t('Die konventionelle Zelle der bestimmten Gruppe liesse sich mit den Reglern nicht darstellen (Gitter oder Grösse eines Motivs ausserhalb des Bereichs).', 'The conventional cell of the determined group could not be represented with the sliders (lattice or size of a motif outside the range).') };
    if (!sameCell) conversion.cell = Z;
    if (shifted) conversion.origin = r.origin;
  }
  const g = group(r.symbol);
  const basis = representative(g, metric(u), u.basis);
  if (basis.length * g.order > limit) return { reason: t(`Im Entwurf wären es mehr als ${limit} Motive (jede Bahn zählt mit der Zähligkeit der allgemeinen Lage).`, `In the design there would be more than ${limit} motifs (each orbit counts with the multiplicity of the general position).`) };
  return { structure: { ba: u.ba, gamma: u.gamma, basis, group: r.symbol }, conversion };
}
