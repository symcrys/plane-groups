// Motifs for the mode “lattice and basis” (concept §3.2): each a shape with its own symmetry. A motif consists of
// points (local, Cartesian, radius about 1) with a kind; these points enter the determination of symmetry
// (determination.ts), their symmetry is that of the motif. The shape (polygon, bar, circle or flag) is drawn from the
// same coordinates.
//
// Local coordinates: x to the right, y downwards (as the image); rotation clockwise.

import { t } from 'crystallography-shared/js/language.ts';
import { metric, fractionOf, ORNAMENT_UNIT, ornamentCentre } from './drawing.ts';

import type { Vec2, Degrees, Cartesian } from 'crystallography-shared/js/types.ts';
/**
 * Motif (see MOTIFS).
 */
export type Motif = { name: string, symmetry: string, size: number, points: [number, number, string][], form: 'polygon' | 'bar' | 'circle' | 'flag' | 'ornament', opacity?: number, ornament?: string, joint?: [number, number] };
/**
 * Entry of the basis: motif at the position p (fractional coordinates), rotated by angle (degrees), with its own size
 * and colour (number). mirror: reflected in its own y axis, before the rotation; only for chiral motifs (chiral()),
 * otherwise the field is missing (the others are symmetric about this axis).
 */
export type BasisEntry = { motif: string, p: Vec2, angle?: Degrees, size?: number, color?: number, mirror?: true, joint?: true };
/**
 * Drawn stroke in the mode “design a pattern”: points in fractional coordinates of the given cell and colour (number
 * of the atom type as for the motifs).
 */
export type Stroke = { points: Vec2[], color: number };
/** Structure in the mode “lattice and basis”; in the design the strokes are added. */
export type Structure = import('./drawing.ts').LatticeParams & { basis: BasisEntry[], bonds?: boolean, strokes?: Stroke[] };

/** Local point of a motif: x, y, kind. */
export type MotifPoint = [number, number, string];

const rad = (g: number) => (g * Math.PI) / 180;
const polar = (r: number, w: number): [number, number] => [r * Math.cos(rad(w)), r * Math.sin(rad(w))];

/** Pinwheel with n blades: symmetry n (rotations), no reflection (blades slanted). */
function pinwheel(n: number) {
  const pts: MotifPoint[] = [];
  for (let k = 0; k < n; k++) {
    const w = (360 * k) / n;
    pts.push([...polar(1, w), 'w'], [...polar(0.62, w + 32), 'w'], [...polar(0.3, w + 75), 'w']);
  }
  return pts;
}
/** Regular n-gon: symmetry nmm (or 3m). */
const polygon = (n: number, start: number = -90): MotifPoint[] => Array.from({ length: n }, (_, k) => [...polar(1, start + (360 * k) / n), 'e']);

/**
 * Characteristic points of an ornament (#104) from points on its paths (image points, foot in the origin; start, end
 * or middle t = ½ of a Bézier segment, not its control points; tests/structure.test.ts measures the distance), in
 * local coordinates around the centre of the ornament. Every point has its own kind: a symmetry would have to map
 * every point onto itself, and with three points that do not lie on a line only the identity does that. An ornament
 * thus has no own symmetry (tests/structure.test.ts checks it for each one).
 */
function ornamentPoints(ornament: string, px: Vec2[]): MotifPoint[] {
  const [mx, my] = ornamentCentre(ornament);
  return px.map(([x, y], k) => [(x - mx) / ORNAMENT_UNIT, (y - my) / ORNAMENT_UNIT, `o${k}`]);
}

/**
 * Motifs: name, symmetry (point group of the plane), size (default, Cartesian at |a| = 1), points (local, with kind),
 * form ('polygon' | 'bar' | 'circle' | 'flag' | 'ornament'; for an ornament, `ornament` says which one of ORNAMENTS
 * in drawing.ts), opacity (of the fill, default 0.9).
 */
export const MOTIFS: Record<string, Motif> = {
  atom: { name: t('Atom', 'Atom'), symmetry: '∞m', size: 0.045, points: [[0, 0, 'a']], form: 'circle' },
  flag: {
    name: t('Fähnchen', 'Flag'), symmetry: '1', size: 0.1, form: 'flag',
    points: [[0, 0, 'f0'], [0, -2, 'f1'], [0.85, -1.6, 'f2'], [0, -1.2, 'f3']], // foot in the origin (the position), like the form of the object in “plane groups”
  },
  // Ornaments (#104): chiral like the flag; the paths are in ORNAMENTS (drawing.ts), one local unit is ORNAMENT_UNIT
  // image points of the paths (the ornament is about two units high)
  leaf: { name: t('Blatt', 'Leaf'), symmetry: '1', size: 0.1, form: 'ornament', ornament: 'leaf', points: ornamentPoints('leaf', [[0, 0], [4, -9], [13, -26], [2.875, -18.625]]) },
  drop: { name: t('Tropfen', 'Drop'), symmetry: '1', size: 0.1, form: 'ornament', ornament: 'drop', points: ornamentPoints('drop', [[0, -1], [-6.75, -10.5], [0, -20], [8.375, -16.5], [9, 2]]) },
  tendril: { name: t('Ranke', 'Tendril'), symmetry: '1', size: 0.1, form: 'ornament', ornament: 'tendril', points: ornamentPoints('tendril', [[0, 0], [11, -17], [15, -9], [3, -10], [-3, -21]]) },
  w2: { name: t('Windrad 2', 'Pinwheel 2'), symmetry: '2', size: 0.1, points: pinwheel(2), form: 'polygon' },
  triangle: { name: t('Dreieck (gleichschenklig)', 'Triangle (isosceles)'), symmetry: 'm', size: 0.12, points: [[0, -1, 's'], [0.4, 0.6, 'e'], [-0.4, 0.6, 'e']], form: 'polygon' }, // narrow (tip about 28°), so that it clearly differs from the
                                                                                                                                                                                     // equilateral one in the selection
                                                                                                                                                                                     // island: rounded bar like the nanomagnets of artificial spin
                                                                                                                                                                                     // ice and toroidal lattices (length : width about 3 : 1, cf.
                                                                                                                                                                                     // J. Lehmann, Toroidal Order in Magnetic Metamaterials,
                                                                                                                                                                                     // Springer Theses 2022, Fig. 6.2, p. 118: 450 × 150 nm²);
                                                                                                                                                                                     // points at the ends and sides as before
  island: { name: t('Insel (länglich)', 'Island (elongated)'), symmetry: '2mm', size: 0.15, points: [[1, 0, 'e'], [0, 0.32, 's'], [-1, 0, 'e'], [0, -0.32, 's']], form: 'bar' },
  w3: { name: t('Windrad 3', 'Pinwheel 3'), symmetry: '3', size: 0.1, points: pinwheel(3), form: 'polygon' },
  triangle3: { name: t('Dreieck (gleichseitig)', 'Triangle (equilateral)'), symmetry: '3m', size: 0.1, points: polygon(3), form: 'polygon' },
  w4: { name: t('Windrad 4', 'Pinwheel 4'), symmetry: '4', size: 0.1, points: pinwheel(4), form: 'polygon' },
  square: { name: t('Quadrat', 'Square'), symmetry: '4mm', size: 0.09, points: polygon(4, -45), form: 'polygon' },
  w6: { name: t('Windrad 6', 'Pinwheel 6'), symmetry: '6', size: 0.1, points: pinwheel(6), form: 'polygon' },
  hexagon: { name: t('Sechseck', 'Hexagon'), symmetry: '6mm', size: 0.1, points: polygon(6, 0), form: 'polygon' },
  // Brick in the format 2 : 1, the size is half the length: without joint it fills its grid of 2 × 1 units without
  // gaps. With joint (switch) 1.9 × 0.9 units in the grid 2 × 1 (ch. 7), thus joints of equal width of 0.1 units
  // (`joint`: factors for the local points, 1.9/2 and 0.9/1). The edge midpoints (s) keep the determination correct
  // when the bricks touch without joint: the corners alone would then give a square lattice (p4mm) for the running
  // bond. Filled lighter, so that the symmetry elements remain visible on the large areas
  brick: { name: t('Ziegel', 'Brick'), symmetry: '2mm', size: 0.12, opacity: 0.75, points: [[1, 0.5, 'e'], [0, 0.5, 's'], [-1, 0.5, 'e'], [-1, 0, 's'], [-1, -0.5, 'e'], [0, -0.5, 's'], [1, -0.5, 'e'], [1, 0, 's']], form: 'polygon', joint: [0.95, 0.9] },
};

/**
 * Rows of the motif selection (concept “design a pattern”, section 2, point 1): the motifs by their own symmetry. On a
 * special position a motif appears only once if it has the site symmetry of that position; the rows show which motif
 * fits where (tests/structure.test.ts checks them against `symmetry`).
 */
export const MOTIF_ROWS: { name: string, motifs: string[] }[] = [
  { name: t('Atom', 'Atom'), motifs: ['atom'] },
  { name: t('Ohne Eigensymmetrie', 'No symmetry of its own'), motifs: ['flag', 'leaf', 'drop', 'tendril'] },
  { name: t('Nur Drehsymmetrie', 'Rotational symmetry only'), motifs: ['w2', 'w3', 'w4', 'w6'] },
  { name: t('Mit Spiegelsymmetrie', 'With mirror symmetry'), motifs: ['triangle', 'brick', 'island', 'triangle3', 'square', 'hexagon'] },
];

/**
 * Chiral motif: its own symmetry has no mirror line, the mirror image is a different motif (flag, ornaments,
 * pinwheels). Only for these “mirrored” has an effect.
 */
export const chiral = (motif: string) => !MOTIFS[motif].symmetry.includes('m');

/** Does the motif have a joint that can be switched (brick)? */
export const hasJoint = (motif: string) => Boolean(MOTIFS[motif].joint);

/**
 * Local points of a basis entry, mirrored (in its own y axis, x → −x), rotated and scaled (Cartesian).
 */
export function motifCart(e: Pick<BasisEntry, 'motif' | 'angle' | 'size' | 'mirror' | 'joint'>): { c: Cartesian<Vec2>, kind: string }[] {
  const f = e.joint ? MOTIFS[e.motif].joint ?? [1, 1] : [1, 1]; // joint: the rectangle shrinks by joints of equal width
  return MOTIFS[e.motif].points.map(([u, v, kind]) => ({ c: localCart(e, [u * f[0], v * f[1]]), kind }));
}

/**
 * A local point of the motif (not only one of the points from MOTIFS), mirrored, rotated and scaled as in motifCart().
 */
export function localCart(e: Pick<BasisEntry, 'motif' | 'angle' | 'size' | 'mirror'>, [u0, v]: Vec2): Cartesian<Vec2> {
  const s = e.size ?? MOTIFS[e.motif].size;
  const c = Math.cos(rad(e.angle ?? 0)); const n = Math.sin(rad(e.angle ?? 0));
  const u = (e.mirror ? -1 : 1) * u0;
  return ([s * (c * u - n * v), s * (n * u + c * v)] as Cartesian<Vec2>);
}

/**
 * Points of the structure for determine(): per motif its points in fractional coordinates of the cell, with a kind of
 * colour, motif and point kind (different colours = different kinds of atoms).
 */
export function structurePoints(st: Structure): { p: Vec2, kind: string }[] {
  const M = metric({ ba: st.ba, gamma: st.gamma });
  const out: { p: Vec2, kind: string }[] = [];
  for (const e of st.basis) {
    for (const q of motifCart(e)) {
      const f = fractionOf(M, q.c);
      out.push({ p: [e.p[0] + f[0], e.p[1] + f[1]], kind: `${e.color ?? 0}|${e.motif}|${q.kind}` });
    }
  }
  return out;
}
