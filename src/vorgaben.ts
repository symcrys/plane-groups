// Vorgaben für den Modus „Gitter und Basis“: Bravais-Gitter, das
// Dreiecksbeispiel (Konzept §3.2), 2D-Materialien in der Draufsicht, Archimedische Parkettierungen,
// Mauerwerk und Pflaster (Kap. 7), künstliches Spin-Eis und Muster (Kap. 8). Jede Vorgabe nennt die Ebenengruppe,
// die die Symmetriebestimmung ergeben muss (tests/struktur.test.ts).
//
// Gitter wie im Modus „Ebenengruppen“: a nach unten, b nach rechts (metrik() in zeichnung.ts).
// Winkel der Motive im Bild, im Uhrzeigersinn ab der Richtung von b.

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { metric, cart, fractionOf, degrees, lattice } from './zeichnung.ts';

import type { Vec2, Cartesian } from 'kristallographie-gemeinsam/js/typen.ts';
import type { LatticeParams } from './zeichnung.ts';
import type { BasisEntry } from './motive.ts';
/**
 * Vorgabe: Gitter und Basis, Gruppe der Auswahlliste, erwartete Ebenengruppe.
 */
export type Preset = { id: string, gruppe: string, name: string, gitter: LatticeParams, basis: BasisEntry[], expected: string };


const Q = lattice(1, 90);
const H = lattice(1, 120);
const R = lattice(1.35, 90);
const atom = (p: Vec2, color: number = 0): BasisEntry => ({ motiv: 'atom', farbe: color, p, winkel: degrees(0) });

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
const brick = (p: Vec2, angle: number, u: number): BasisEntry => ({ motiv: 'ziegel', farbe: 0, p, winkel: degrees(angle), groesse: u, fuge: true });
const F = lattice(2, 90); // Fischgrät: a = (1, 1), b = (2, −2) in Einheiten, |a| = √2

// Spin-Eis: längliche Inseln auf den Bindungen
const island = (p: Vec2, direction: Vec2, g: LatticeParams, size: number): BasisEntry => ({ motiv: 'insel', farbe: 0, p, winkel: degrees(angleOf(g, direction)), groesse: size });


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
  { id: 'quadratisch', gruppe: 'Bravais-Gitter', name: t('Quadratisch', 'Square'), gitter: Q, basis: [atom([0, 0])], expected: 'p4mm' },
  { id: 'rechteckig', gruppe: 'Bravais-Gitter', name: t('Rechteckig', 'Rectangular'), gitter: R, basis: [atom([0, 0])], expected: 'p2mm' },
  { id: 'zentriert', gruppe: 'Bravais-Gitter', name: t('Rechteckig zentriert', 'Rectangular centred'), gitter: R, basis: [atom([0, 0]), atom([0.5, 0.5])], expected: 'c2mm' },
  { id: 'hexagonal', gruppe: 'Bravais-Gitter', name: t('Hexagonal', 'Hexagonal'), gitter: H, basis: [atom([0, 0])], expected: 'p6mm' },
  { id: 'schiefwinklig', gruppe: 'Bravais-Gitter', name: t('Schiefwinklig', 'Oblique'), gitter: lattice(1.25, 105), basis: [atom([0, 0])], expected: 'p2' },

  // Dreiecksbeispiel (Konzept §3.2): Spitzen entlang b; das zentrale Dreieck andersfarbig, gleich, umgekehrt
  { id: 'dreieck1', gruppe: 'Dreiecksbeispiel', name: t('Stufe 1: Zentrum andersfarbig', 'Stage 1: centre in a different colour'), gitter: R, basis: [{ motiv: 'dreieck', farbe: 0, p: [0, 0], winkel: degrees(90) }, { motiv: 'dreieck', farbe: 1, p: [0.5, 0.5], winkel: degrees(90) }], expected: 'pm' },
  { id: 'dreieck2', gruppe: 'Dreiecksbeispiel', name: t('Stufe 2: gleiche Farbe, gleiche Richtung', 'Stage 2: same colour, same orientation'), gitter: R, basis: [{ motiv: 'dreieck', farbe: 0, p: [0, 0], winkel: degrees(90) }, { motiv: 'dreieck', farbe: 0, p: [0.5, 0.5], winkel: degrees(90) }], expected: 'cm' },
  { id: 'dreieck3', gruppe: 'Dreiecksbeispiel', name: t('Stufe 3: Spitze im Zentrum umgekehrt', 'Stage 3: tip in the centre reversed'), gitter: R, basis: [{ motiv: 'dreieck', farbe: 0, p: [0, 0], winkel: degrees(90) }, { motiv: 'dreieck', farbe: 0, p: [0.5, 0.5], winkel: degrees(270) }], expected: 'p2mg' },

  // 2D-Materialien, Draufsicht auf eine Lage
  { id: 'graphen', gruppe: '2D-Materialien', name: t('Graphen (Bienenwabe)', 'Graphene (honeycomb)'), gitter: H, basis: [atom([1 / 3, 2 / 3]), atom([2 / 3, 1 / 3])], expected: 'p6mm' },
  { id: 'hbn', gruppe: '2D-Materialien', name: t('h-BN (B und N)', 'h-BN (B and N)'), gitter: H, basis: [atom([1 / 3, 2 / 3], 0), atom([2 / 3, 1 / 3], 1)], expected: 'p3m1' },
  { id: 'mos2', gruppe: '2D-Materialien', name: t('MoS₂ (1H, Draufsicht)', 'MoS₂ (1H, top view)'), gitter: H, basis: [atom([0, 0], 0), atom([1 / 3, 2 / 3], 1)], expected: 'p3m1' },
  { id: 'kagome', gruppe: '2D-Materialien', name: t('Kagome', 'Kagome'), gitter: H, basis: [atom([0.5, 0]), atom([0, 0.5]), atom([0.5, 0.5])], expected: 'p6mm' },
  { id: 'lieb', gruppe: '2D-Materialien', name: t('Lieb-Gitter (CuO₂-Ebene)', 'Lieb lattice (CuO₂ plane)'), gitter: Q, basis: [atom([0, 0], 0), atom([0.5, 0], 1), atom([0, 0.5], 1)], expected: 'p4mm' },

  // Archimedische Parkettierungen: Ecken der Parkettierung als Atome
  { id: 'a488', gruppe: 'Archimedische Parkettierungen', name: '4.8.8', gitter: Q, basis: ([[e488 / 2, 0.5], [-e488 / 2, 0.5], [0.5, e488 / 2], [0.5, -e488 / 2]] as Vec2[]).map((p) => atom(p)), expected: 'p4mm' },
  { id: 'a3464', gruppe: 'Archimedische Parkettierungen', name: '3.4.6.4', gitter: H, basis: corners3464.map((p) => atom(p)), expected: 'p6mm' },
  { id: 'a33434', gruppe: 'Archimedische Parkettierungen', name: '3.3.4.3.4', gitter: Q, basis: ([[x33434, x33434 + 0.5], [-x33434, -x33434 + 0.5], [-x33434 + 0.5, x33434], [x33434 + 0.5, -x33434]] as Vec2[]).map((p) => atom(p)), expected: 'p4gm' },
  { id: 'a33336', gruppe: 'Archimedische Parkettierungen', name: '3.3.3.3.6 (chiral)', gitter: H, basis: p6([2 / 7, 6 / 7]).map((p) => atom(p)), expected: 'p6' },

  // Mauerwerk und Pflaster: Ziegel 2 : 1, Lagen quer zu a; Winkel 0 = Ziegel entlang b
  { id: 'reihen', gruppe: 'Mauerwerk und Pflaster', name: t('Ohne Versatz (Kreuzfugen)', 'Stack bond (no offset)'), gitter: lattice(2, 90), basis: [brick([0, 0], 0, 1)], expected: 'p2mm' },
  { id: 'laeufer', gruppe: 'Mauerwerk und Pflaster', name: t('Läuferverband (halb versetzt)', 'Running bond (offset by half)'), gitter: Q, basis: [brick([0, 0], 0, 0.5), brick([0.5, 0.5], 0, 0.5)], expected: 'c2mm' },
  { id: 'drittel', gruppe: 'Mauerwerk und Pflaster', name: t('Um ein Drittel versetzt', 'Offset by one third'), gitter: lattice(2 / 3, 90), basis: [0, 1, 2].map((k) => brick([k / 3, k / 3], 0, 1 / 3)), expected: 'p2' },
  { id: 'fisch', gruppe: 'Mauerwerk und Pflaster', name: t('Fischgrätverband', 'Herringbone bond'), gitter: F, basis: [brick([0.75, 0.125], angleOf(F, [0.5, 0.25]), Math.SQRT1_2), brick([0.25, 0.625], angleOf(F, [0.5, -0.25]), Math.SQRT1_2)], expected: 'p2gg' },
  { id: 'flecht', gruppe: 'Mauerwerk und Pflaster', name: t('Flechtverband', 'Basket weave'), gitter: Q, basis: [[0.125, 0.25, 0], [0.375, 0.25, 0], [0.25, 0.625, 90], [0.25, 0.875, 90], [0.75, 0.125, 90], [0.75, 0.375, 90], [0.875, 0.75, 0], [0.625, 0.75, 0]].map(([x, y, w]) => brick([x, y], w, 0.25)), expected: 'p4gm' },

  // künstliches Spin-Eis: Permalloy-Inseln auf den Bindungen
  { id: 'asi-quadrat', gruppe: 'Künstliches Spin-Eis', name: t('Square', 'Square'), gitter: Q, basis: [island([0.5, 0], [1, 0], Q, 0.17), island([0, 0.5], [0, 1], Q, 0.17)], expected: 'p4mm' },
  { id: 'asi-kagome', gruppe: 'Künstliches Spin-Eis', name: t('Kagome (Bienenwaben-Bindungen)', 'Kagome (honeycomb bonds)'), gitter: H, basis: [island([0.5, 0], [1 / 3, 2 / 3], H, 0.2), island([0, 0.5], [2 / 3, 1 / 3], H, 0.2), island([0.5, 0.5], [1 / 3, -1 / 3], H, 0.2)], expected: 'p6mm' },
  { id: 'asi-pinwheel', gruppe: 'Künstliches Spin-Eis', name: t('Pinwheel (Inseln um 45° gedreht)', 'Pinwheel (islands rotated by 45°)'), gitter: Q, basis: [{ ...island([0.5, 0], [1, 0], Q, 0.17), winkel: degrees(angleOf(Q, [1, 0]) + 45) }, { ...island([0, 0.5], [0, 1], Q, 0.17), winkel: degrees(angleOf(Q, [0, 1]) + 45) }], expected: 'p4gm' },

  // Muster (#86, Skript Kap. 8): Dreiergruppen um die Gitterpunkte auf der Lage 3c von p31m, (x, 0), (0, x), (−x, −x)
  { id: 'dreiergruppen', gruppe: 'Muster', name: t('Dreiergruppen', 'Groups of three'), gitter: H, basis: ([[0.3, 0], [0, 0.3], [-0.3, -0.3]] as Vec2[]).map((p) => atom(p)), expected: 'p31m' },
  // Ranken in allgemeiner Lage von p6 (Abb. 8.2f; früher als Tapete im Modus „Ebenengruppen“): die sechs Bilder einer Ranke, je um 60° gedreht
  { id: 'ranken', gruppe: 'Muster', name: t('Ranken', 'Tendrils'), gitter: H, basis: p6([0.12, 0.31]).map((p, k) => ({ motiv: 'ranke', farbe: 0, p, winkel: degrees([0, 240, 120, 180, 60, 300][k]), groesse: 0.19 })), expected: 'p6' },
];

export const preset = (id: string) => PRESETS.find((v) => v.id === id);
