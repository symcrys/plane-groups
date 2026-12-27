// Presets for the mode “lattice and basis”: Bravais lattices, the triangle example (concept §3.2), 2D materials in plan
// view, Archimedean tilings, masonry and paving (ch. 7), artificial spin ice and patterns (ch. 8). Each preset names
// the plane group that the determination of symmetry has to give (tests/structure.test.ts).
//
// Lattice as in the mode “plane groups”: a downwards, b to the right (metric() in drawing.ts). Angles of the motifs in
// the image, clockwise from the direction of b.

import { t } from 'crystallography-shared/js/language.ts';
import { metric, cart, fractionOf, degrees, lattice } from './drawing.ts';

import type { Vec2, Cartesian } from 'crystallography-shared/js/types.ts';
import type { LatticeParams } from './drawing.ts';
import type { BasisEntry } from './motifs.ts';
/**
 * Preset: lattice and basis, group of the selection list, expected plane group.
 */
export type Preset = { id: string, group: string, name: string, lattice: LatticeParams, basis: BasisEntry[], expected: string };


const Q = lattice(1, 90);
const H = lattice(1, 120);
const R = lattice(1.35, 90);
const atom = (p: Vec2, color: number = 0): BasisEntry => ({ motif: 'atom', color: color, p, angle: degrees(0) });

/** Angle (degrees, in the image) of a vector in fractional coordinates. */
function angleOf(g: LatticeParams, v: Vec2) {
  const c = cart(metric(g), v);
  return Math.round(((Math.atan2(c[1], c[0]) * 180) / Math.PI) * 1e6) / 1e6;
}

// 3.4.6.4: hexagons around the lattice points, vertices at 30° + k·60°, edge e = 1/(1 + √3)
const e3464 = 1 / (1 + Math.sqrt(3));
const corners3464 = Array.from({ length: 6 }, (_, k) => {
  const w = ((30 + 60 * k) * Math.PI) / 180;
  return fractionOf(metric(H), ([e3464 * Math.cos(w), e3464 * Math.sin(w)] as Cartesian<Vec2>));
});
// 4.8.8: octagons around the lattice points, edge e = 1/(1 + √2)
const e488 = 1 / (1 + Math.SQRT2);
// 3.3.4.3.4: position 4c of p4gm with x = (3 − √3)/4 (all edges equally long)
const x33434 = (3 - Math.sqrt(3)) / 4;
// 3.3.3.3.6: general position of p6 with (x, y) = (2/7, 6/7)
const p6 = ([x, y]: Vec2): Vec2[] => [[x, y], [-y, x - y], [-x + y, -x], [-x, -y], [y, -x + y], [x - y, x]];

// Masonry and paving (ch. 7): bricks 2 : 1 in the grid of 2 × 1 units. brick(p, angle, u): centre p in fractional
// coordinates, angle in the image, u = length of one unit at |a| = 1; with joint (0.1 units).
const brick = (p: Vec2, angle: number, u: number): BasisEntry => ({ motif: 'brick', color: 0, p, angle: degrees(angle), size: u, joint: true });
const F = lattice(2, 90); // herringbone: a = (1, 1), b = (2, −2) in units, |a| = √2

// spin ice: elongated islands on the bonds
const island = (p: Vec2, direction: Vec2, g: LatticeParams, size: number): BasisEntry => ({ motif: 'island', color: 0, p, angle: degrees(angleOf(g, direction)), size: size });


/** display name of the group of the selection; `group` itself is the id. */
export const GROUP_NAMES: Record<string, string> = {
  'Bravais-Gitter': t('Bravais-Gitter', 'Bravais lattices'),
  'Dreiecksbeispiel': t('Dreiecksbeispiel', 'Triangle example'),
  'Archimedische Parkettierungen': t('Archimedische Parkettierungen', 'Archimedean tilings'),
  'Mauerwerk und Pflaster': t('Mauerwerk und Pflaster', 'Brickwork and paving'),
  'Künstliches Spin-Eis': t('Künstliches Spin-Eis', 'Artificial spin ice'),
  'Muster': t('Muster', 'Patterns'),
  '2D-Materialien': t('2D-Materialien', '2D materials'),
};

export const PRESETS: Preset[] = [
  { id: 'square', group: 'Bravais-Gitter', name: t('Quadratisch', 'Square'), lattice: Q, basis: [atom([0, 0])], expected: 'p4mm' },
  { id: 'rectangular', group: 'Bravais-Gitter', name: t('Rechteckig', 'Rectangular'), lattice: R, basis: [atom([0, 0])], expected: 'p2mm' },
  { id: 'centred', group: 'Bravais-Gitter', name: t('Rechteckig zentriert', 'Rectangular centred'), lattice: R, basis: [atom([0, 0]), atom([0.5, 0.5])], expected: 'c2mm' },
  { id: 'hexagonal', group: 'Bravais-Gitter', name: t('Hexagonal', 'Hexagonal'), lattice: H, basis: [atom([0, 0])], expected: 'p6mm' },
  { id: 'oblique', group: 'Bravais-Gitter', name: t('Schiefwinklig', 'Oblique'), lattice: lattice(1.25, 105), basis: [atom([0, 0])], expected: 'p2' },

  // triangle example (concept §3.2): tips along b; the central triangle in another colour, equal, reversed
  { id: 'triangle1', group: 'Dreiecksbeispiel', name: t('Stufe 1: Zentrum andersfarbig', 'Stage 1: centre in a different colour'), lattice: R, basis: [{ motif: 'triangle', color: 0, p: [0, 0], angle: degrees(90) }, { motif: 'triangle', color: 1, p: [0.5, 0.5], angle: degrees(90) }], expected: 'pm' },
  { id: 'triangle2', group: 'Dreiecksbeispiel', name: t('Stufe 2: gleiche Farbe, gleiche Richtung', 'Stage 2: same colour, same orientation'), lattice: R, basis: [{ motif: 'triangle', color: 0, p: [0, 0], angle: degrees(90) }, { motif: 'triangle', color: 0, p: [0.5, 0.5], angle: degrees(90) }], expected: 'cm' },
  { id: 'triangle3', group: 'Dreiecksbeispiel', name: t('Stufe 3: Spitze im Zentrum umgekehrt', 'Stage 3: tip in the centre reversed'), lattice: R, basis: [{ motif: 'triangle', color: 0, p: [0, 0], angle: degrees(90) }, { motif: 'triangle', color: 0, p: [0.5, 0.5], angle: degrees(270) }], expected: 'p2mg' },

  // 2D materials, plan view of one layer
  { id: 'graphene', group: '2D-Materialien', name: t('Graphen (Bienenwabe)', 'Graphene (honeycomb)'), lattice: H, basis: [atom([1 / 3, 2 / 3]), atom([2 / 3, 1 / 3])], expected: 'p6mm' },
  { id: 'hbn', group: '2D-Materialien', name: t('h-BN (B und N)', 'h-BN (B and N)'), lattice: H, basis: [atom([1 / 3, 2 / 3], 0), atom([2 / 3, 1 / 3], 1)], expected: 'p3m1' },
  { id: 'mos2', group: '2D-Materialien', name: t('MoS₂ (1H, Draufsicht)', 'MoS₂ (1H, top view)'), lattice: H, basis: [atom([0, 0], 0), atom([1 / 3, 2 / 3], 1)], expected: 'p3m1' },
  { id: 'kagome', group: '2D-Materialien', name: t('Kagome', 'Kagome'), lattice: H, basis: [atom([0.5, 0]), atom([0, 0.5]), atom([0.5, 0.5])], expected: 'p6mm' },
  { id: 'lieb', group: '2D-Materialien', name: t('Lieb-Gitter (CuO₂-Ebene)', 'Lieb lattice (CuO₂ plane)'), lattice: Q, basis: [atom([0, 0], 0), atom([0.5, 0], 1), atom([0, 0.5], 1)], expected: 'p4mm' },

  // Archimedean tilings: vertices of the tiling as atoms
  { id: 'a488', group: 'Archimedische Parkettierungen', name: '4.8.8', lattice: Q, basis: ([[e488 / 2, 0.5], [-e488 / 2, 0.5], [0.5, e488 / 2], [0.5, -e488 / 2]] as Vec2[]).map((p) => atom(p)), expected: 'p4mm' },
  { id: 'a3464', group: 'Archimedische Parkettierungen', name: '3.4.6.4', lattice: H, basis: corners3464.map((p) => atom(p)), expected: 'p6mm' },
  { id: 'a33434', group: 'Archimedische Parkettierungen', name: '3.3.4.3.4', lattice: Q, basis: ([[x33434, x33434 + 0.5], [-x33434, -x33434 + 0.5], [-x33434 + 0.5, x33434], [x33434 + 0.5, -x33434]] as Vec2[]).map((p) => atom(p)), expected: 'p4gm' },
  { id: 'a33336', group: 'Archimedische Parkettierungen', name: '3.3.3.3.6 (chiral)', lattice: H, basis: p6([2 / 7, 6 / 7]).map((p) => atom(p)), expected: 'p6' },

  // masonry and paving: bricks 2 : 1, positions across a; angle 0 = brick along b
  { id: 'stack-bond', group: 'Mauerwerk und Pflaster', name: t('Ohne Versatz (Kreuzfugen)', 'Stack bond (no offset)'), lattice: lattice(2, 90), basis: [brick([0, 0], 0, 1)], expected: 'p2mm' },
  { id: 'running-bond', group: 'Mauerwerk und Pflaster', name: t('Läuferverband (halb versetzt)', 'Running bond (offset by half)'), lattice: Q, basis: [brick([0, 0], 0, 0.5), brick([0.5, 0.5], 0, 0.5)], expected: 'c2mm' },
  { id: 'third', group: 'Mauerwerk und Pflaster', name: t('Um ein Drittel versetzt', 'Offset by one third'), lattice: lattice(2 / 3, 90), basis: [0, 1, 2].map((k) => brick([k / 3, k / 3], 0, 1 / 3)), expected: 'p2' },
  { id: 'herringbone', group: 'Mauerwerk und Pflaster', name: t('Fischgrätverband', 'Herringbone bond'), lattice: F, basis: [brick([0.75, 0.125], angleOf(F, [0.5, 0.25]), Math.SQRT1_2), brick([0.25, 0.625], angleOf(F, [0.5, -0.25]), Math.SQRT1_2)], expected: 'p2gg' },
  { id: 'weave', group: 'Mauerwerk und Pflaster', name: t('Flechtverband', 'Basket weave'), lattice: Q, basis: [[0.125, 0.25, 0], [0.375, 0.25, 0], [0.25, 0.625, 90], [0.25, 0.875, 90], [0.75, 0.125, 90], [0.75, 0.375, 90], [0.875, 0.75, 0], [0.625, 0.75, 0]].map(([x, y, w]) => brick([x, y], w, 0.25)), expected: 'p4gm' },

  // artificial spin ice: permalloy islands on the bonds
  { id: 'asi-square', group: 'Künstliches Spin-Eis', name: t('Square', 'Square'), lattice: Q, basis: [island([0.5, 0], [1, 0], Q, 0.17), island([0, 0.5], [0, 1], Q, 0.17)], expected: 'p4mm' },
  { id: 'asi-kagome', group: 'Künstliches Spin-Eis', name: t('Kagome (Bienenwaben-Bindungen)', 'Kagome (honeycomb bonds)'), lattice: H, basis: [island([0.5, 0], [1 / 3, 2 / 3], H, 0.2), island([0, 0.5], [2 / 3, 1 / 3], H, 0.2), island([0.5, 0.5], [1 / 3, -1 / 3], H, 0.2)], expected: 'p6mm' },
  { id: 'asi-pinwheel', group: 'Künstliches Spin-Eis', name: t('Pinwheel (Inseln um 45° gedreht)', 'Pinwheel (islands rotated by 45°)'), lattice: Q, basis: [{ ...island([0.5, 0], [1, 0], Q, 0.17), angle: degrees(angleOf(Q, [1, 0]) + 45) }, { ...island([0, 0.5], [0, 1], Q, 0.17), angle: degrees(angleOf(Q, [0, 1]) + 45) }], expected: 'p4gm' },

  // pattern (#86, notes ch. 8): groups of three around the lattice points on the position 3c of p31m, (x, 0), (0, x),
  // (−x, −x)
  { id: 'triples', group: 'Muster', name: t('Dreiergruppen', 'Groups of three'), lattice: H, basis: ([[0.3, 0], [0, 0.3], [-0.3, -0.3]] as Vec2[]).map((p) => atom(p)), expected: 'p31m' },
  // tendrils in general position of p6 (Fig. 8.2f; formerly as wallpaper in the mode “plane groups”): the six images of
  // a tendril, each rotated by 60°
  { id: 'tendrils', group: 'Muster', name: t('Ranken', 'Tendrils'), lattice: H, basis: p6([0.12, 0.31]).map((p, k) => ({ motif: 'tendril', color: 0, p, angle: degrees([0, 240, 120, 180, 60, 300][k]), size: 0.19 })), expected: 'p6' },
];

export const preset = (id: string) => PRESETS.find((v) => v.id === id);
