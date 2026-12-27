// Vorgaben für den Modus „Gitter und Basis“: Bravais-Gitter, das
// Dreiecksbeispiel (Konzept §3.2), 2D-Materialien in der Draufsicht, Archimedische Parkettierungen,
// Mauerwerk und Pflaster (Kap. 7), künstliches Spin-Eis und Muster (Kap. 8). Jede Vorgabe nennt die Ebenengruppe,
// die die Symmetriebestimmung ergeben muss (tests/structure.test.ts).
//
// Gitter wie im Modus „Ebenengruppen“: a nach unten, b nach rechts (metrik() in drawing.ts).
// Winkel der Motive im Bild, im Uhrzeigersinn ab der Richtung von b.

import { t } from 'crystallography-shared/js/language.ts';
import { metric, cart, fractionOf, degrees, lattice } from './drawing.ts';

import type { Vec2, Cartesian } from 'crystallography-shared/js/types.ts';
import type { LatticeParams } from './drawing.ts';
import type { BasisEntry } from './motifs.ts';
/**
 * Vorgabe: Gitter und Basis, Gruppe der Auswahlliste, erwartete Ebenengruppe.
 */
export type Preset = { id: string, group: string, name: string, lattice: LatticeParams, basis: BasisEntry[], expected: string };


const Q = lattice(1, 90);
const H = lattice(1, 120);
const R = lattice(1.35, 90);
const atom = (p: Vec2, color: number = 0): BasisEntry => ({ motif: 'atom', color: color, p, angle: degrees(0) });

/** Winkel (Grad, im Bild) eines Vektors in Bruchkoordinaten. */
function angleOf(g: LatticeParams, v: Vec2) {
  const c = cart(metric(g), v);
  return Math.round(((Math.atan2(c[1], c[0]) * 180) / Math.PI) * 1e6) / 1e6;
}

// 3.4.6.4: Sechsecke um die Gitterpunkte, Ecken unter 30° + k·60°, Kante e = 1/(1 + √3)
const e3464 = 1 / (1 + Math.sqrt(3));
const corners3464 = Array.from({ length: 6 }, (_, k) => {
  const w = ((30 + 60 * k) * Math.PI) / 180;
  return fractionOf(metric(H), ([e3464 * Math.cos(w), e3464 * Math.sin(w)] as Cartesian<Vec2>));
});
// 4.8.8: Achtecke um die Gitterpunkte, Kante e = 1/(1 + √2)
const e488 = 1 / (1 + Math.SQRT2);
// 3.3.4.3.4: Lage 4c von p4gm mit x = (3 − √3)/4 (alle Kanten gleich lang)
const x33434 = (3 - Math.sqrt(3)) / 4;
// 3.3.3.3.6: allgemeine Lage von p6 mit (x, y) = (2/7, 6/7)
const p6 = ([x, y]: Vec2): Vec2[] => [[x, y], [-y, x - y], [-x + y, -x], [-x, -y], [y, -x + y], [x - y, x]];

// Mauerwerk und Pflaster (Kap. 7): Ziegel 2 : 1 im Raster von 2 × 1 Einheiten. ziegel(m, w, u):
// Mitte m in Bruchkoordinaten, Winkel w im Bild, u = Länge einer Einheit bei |a| = 1; mit Fuge (0,1 Einheiten).
const brick = (p: Vec2, angle: number, u: number): BasisEntry => ({ motif: 'brick', color: 0, p, angle: degrees(angle), size: u, joint: true });
const F = lattice(2, 90); // Fischgrät: a = (1, 1), b = (2, −2) in Einheiten, |a| = √2

// Spin-Eis: längliche Inseln auf den Bindungen
const island = (p: Vec2, direction: Vec2, g: LatticeParams, size: number): BasisEntry => ({ motif: 'island', color: 0, p, angle: degrees(angleOf(g, direction)), size: size });


/** Anzeigename der Gruppen der Auswahl; `gruppe` selbst ist die Kennung. */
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

  // Dreiecksbeispiel (Konzept §3.2): Spitzen entlang b; das zentrale Dreieck andersfarbig, gleich, umgekehrt
  { id: 'triangle1', group: 'Dreiecksbeispiel', name: t('Stufe 1: Zentrum andersfarbig', 'Stage 1: centre in a different colour'), lattice: R, basis: [{ motif: 'triangle', color: 0, p: [0, 0], angle: degrees(90) }, { motif: 'triangle', color: 1, p: [0.5, 0.5], angle: degrees(90) }], expected: 'pm' },
  { id: 'triangle2', group: 'Dreiecksbeispiel', name: t('Stufe 2: gleiche Farbe, gleiche Richtung', 'Stage 2: same colour, same orientation'), lattice: R, basis: [{ motif: 'triangle', color: 0, p: [0, 0], angle: degrees(90) }, { motif: 'triangle', color: 0, p: [0.5, 0.5], angle: degrees(90) }], expected: 'cm' },
  { id: 'triangle3', group: 'Dreiecksbeispiel', name: t('Stufe 3: Spitze im Zentrum umgekehrt', 'Stage 3: tip in the centre reversed'), lattice: R, basis: [{ motif: 'triangle', color: 0, p: [0, 0], angle: degrees(90) }, { motif: 'triangle', color: 0, p: [0.5, 0.5], angle: degrees(270) }], expected: 'p2mg' },

  // 2D-Materialien, Draufsicht auf eine Lage
  { id: 'graphene', group: '2D-Materialien', name: t('Graphen (Bienenwabe)', 'Graphene (honeycomb)'), lattice: H, basis: [atom([1 / 3, 2 / 3]), atom([2 / 3, 1 / 3])], expected: 'p6mm' },
  { id: 'hbn', group: '2D-Materialien', name: t('h-BN (B und N)', 'h-BN (B and N)'), lattice: H, basis: [atom([1 / 3, 2 / 3], 0), atom([2 / 3, 1 / 3], 1)], expected: 'p3m1' },
  { id: 'mos2', group: '2D-Materialien', name: t('MoS₂ (1H, Draufsicht)', 'MoS₂ (1H, top view)'), lattice: H, basis: [atom([0, 0], 0), atom([1 / 3, 2 / 3], 1)], expected: 'p3m1' },
  { id: 'kagome', group: '2D-Materialien', name: t('Kagome', 'Kagome'), lattice: H, basis: [atom([0.5, 0]), atom([0, 0.5]), atom([0.5, 0.5])], expected: 'p6mm' },
  { id: 'lieb', group: '2D-Materialien', name: t('Lieb-Gitter (CuO₂-Ebene)', 'Lieb lattice (CuO₂ plane)'), lattice: Q, basis: [atom([0, 0], 0), atom([0.5, 0], 1), atom([0, 0.5], 1)], expected: 'p4mm' },

  // Archimedische Parkettierungen: Ecken der Parkettierung als Atome
  { id: 'a488', group: 'Archimedische Parkettierungen', name: '4.8.8', lattice: Q, basis: ([[e488 / 2, 0.5], [-e488 / 2, 0.5], [0.5, e488 / 2], [0.5, -e488 / 2]] as Vec2[]).map((p) => atom(p)), expected: 'p4mm' },
  { id: 'a3464', group: 'Archimedische Parkettierungen', name: '3.4.6.4', lattice: H, basis: corners3464.map((p) => atom(p)), expected: 'p6mm' },
  { id: 'a33434', group: 'Archimedische Parkettierungen', name: '3.3.4.3.4', lattice: Q, basis: ([[x33434, x33434 + 0.5], [-x33434, -x33434 + 0.5], [-x33434 + 0.5, x33434], [x33434 + 0.5, -x33434]] as Vec2[]).map((p) => atom(p)), expected: 'p4gm' },
  { id: 'a33336', group: 'Archimedische Parkettierungen', name: '3.3.3.3.6 (chiral)', lattice: H, basis: p6([2 / 7, 6 / 7]).map((p) => atom(p)), expected: 'p6' },

  // Mauerwerk und Pflaster: Ziegel 2 : 1, Lagen quer zu a; Winkel 0 = Ziegel entlang b
  { id: 'rows', group: 'Mauerwerk und Pflaster', name: t('Ohne Versatz (Kreuzfugen)', 'Stack bond (no offset)'), lattice: lattice(2, 90), basis: [brick([0, 0], 0, 1)], expected: 'p2mm' },
  { id: 'runners', group: 'Mauerwerk und Pflaster', name: t('Läuferverband (halb versetzt)', 'Running bond (offset by half)'), lattice: Q, basis: [brick([0, 0], 0, 0.5), brick([0.5, 0.5], 0, 0.5)], expected: 'c2mm' },
  { id: 'third', group: 'Mauerwerk und Pflaster', name: t('Um ein Drittel versetzt', 'Offset by one third'), lattice: lattice(2 / 3, 90), basis: [0, 1, 2].map((k) => brick([k / 3, k / 3], 0, 1 / 3)), expected: 'p2' },
  { id: 'fish', group: 'Mauerwerk und Pflaster', name: t('Fischgrätverband', 'Herringbone bond'), lattice: F, basis: [brick([0.75, 0.125], angleOf(F, [0.5, 0.25]), Math.SQRT1_2), brick([0.25, 0.625], angleOf(F, [0.5, -0.25]), Math.SQRT1_2)], expected: 'p2gg' },
  { id: 'weave', group: 'Mauerwerk und Pflaster', name: t('Flechtverband', 'Basket weave'), lattice: Q, basis: [[0.125, 0.25, 0], [0.375, 0.25, 0], [0.25, 0.625, 90], [0.25, 0.875, 90], [0.75, 0.125, 90], [0.75, 0.375, 90], [0.875, 0.75, 0], [0.625, 0.75, 0]].map(([x, y, w]) => brick([x, y], w, 0.25)), expected: 'p4gm' },

  // künstliches Spin-Eis: Permalloy-Inseln auf den Bindungen
  { id: 'asi-square', group: 'Künstliches Spin-Eis', name: t('Square', 'Square'), lattice: Q, basis: [island([0.5, 0], [1, 0], Q, 0.17), island([0, 0.5], [0, 1], Q, 0.17)], expected: 'p4mm' },
  { id: 'asi-kagome', group: 'Künstliches Spin-Eis', name: t('Kagome (Bienenwaben-Bindungen)', 'Kagome (honeycomb bonds)'), lattice: H, basis: [island([0.5, 0], [1 / 3, 2 / 3], H, 0.2), island([0, 0.5], [2 / 3, 1 / 3], H, 0.2), island([0.5, 0.5], [1 / 3, -1 / 3], H, 0.2)], expected: 'p6mm' },
  { id: 'asi-pinwheel', group: 'Künstliches Spin-Eis', name: t('Pinwheel (Inseln um 45° gedreht)', 'Pinwheel (islands rotated by 45°)'), lattice: Q, basis: [{ ...island([0.5, 0], [1, 0], Q, 0.17), angle: degrees(angleOf(Q, [1, 0]) + 45) }, { ...island([0, 0.5], [0, 1], Q, 0.17), angle: degrees(angleOf(Q, [0, 1]) + 45) }], expected: 'p4gm' },

  // Muster (#86, Skript Kap. 8): Dreiergruppen um die Gitterpunkte auf der Lage 3c von p31m, (x, 0), (0, x), (−x, −x)
  { id: 'triples', group: 'Muster', name: t('Dreiergruppen', 'Groups of three'), lattice: H, basis: ([[0.3, 0], [0, 0.3], [-0.3, -0.3]] as Vec2[]).map((p) => atom(p)), expected: 'p31m' },
  // Ranken in allgemeiner Lage von p6 (Abb. 8.2f; früher als Tapete im Modus „Ebenengruppen“): die sechs Bilder einer Ranke, je um 60° gedreht
  { id: 'tendrils', group: 'Muster', name: t('Ranken', 'Tendrils'), lattice: H, basis: p6([0.12, 0.31]).map((p, k) => ({ motif: 'tendril', color: 0, p, angle: degrees([0, 240, 120, 180, 60, 300][k]), size: 0.19 })), expected: 'p6' },
];

export const preset = (id: string) => PRESETS.find((v) => v.id === id);
