// Motive für den Modus „Gitter und Basis“ (Konzept §3.2): je eine Form mit eigener Symmetrie.
// Ein Motiv besteht aus Punkten (lokal, kartesisch, Radius etwa 1) mit Art; diese Punkte gehen in
// die Symmetriebestimmung (determination.ts) ein, ihre Symmetrie ist die des Motivs. Gezeichnet wird
// die Form (Polygon, Stäbchen, Kreis oder Fähnchen) aus denselben Koordinaten.
//
// Lokale Koordinaten: x nach rechts, y nach unten (wie das Bild); Drehung im Uhrzeigersinn.

import { t } from 'crystallography-shared/js/language.ts';
import { metric, fractionOf, ORNAMENT_UNIT, ornamentCentre } from './drawing.ts';

import type { Vec2, Degrees, Cartesian } from 'crystallography-shared/js/types.ts';
/**
 * Motiv (siehe MOTIVE).
 */
export type Motif = { name: string, symmetry: string, size: number, points: [number, number, string][], form: 'polygon' | 'stab' | 'circle' | 'flag' | 'ornament', opacity?: number, ornament?: string, joint?: [number, number] };
/**
 * Eintrag der Basis: Motiv an der Lage p (Bruchkoordinaten), gedreht um winkel (Grad), mit
 * eigener Grösse und Farbe (Nummer). spiegel: an der eigenen y-Achse gespiegelt, vor der Drehung;
 * nur bei chiralen Motiven (chiral()), sonst fehlt das Feld (die übrigen sind zu dieser Achse symmetrisch).
 */
export type BasisEntry = { motif: string, p: Vec2, angle?: Degrees, size?: number, color?: number, mirror?: true, joint?: true };
/**
 * Gezeichneter Strich im Modus „Muster entwerfen“: Punkte in Bruchkoordinaten der gegebenen Zelle und Farbe (Nummer der
 * Atomsorte wie bei den Motiven).
 */
export type Stroke = { points: Vec2[], color: number };
/** Struktur im Modus „Gitter und Basis“; im Entwurf kommen die Striche dazu. */
export type Structure = import('./drawing.ts').LatticeParams & { basis: BasisEntry[], bonds?: boolean, strokes?: Stroke[] };

/** Lokaler Punkt eines Motivs: x, y, Art. */
export type MotifPoint = [number, number, string];

const rad = (g: number) => (g * Math.PI) / 180;
const polar = (r: number, w: number): [number, number] => [r * Math.cos(rad(w)), r * Math.sin(rad(w))];

/** Windrad mit n Flügeln: Symmetrie n (Drehungen), keine Spiegelung (Flügel schief). */
function pinwheel(n: number) {
  const pts: MotifPoint[] = [];
  for (let k = 0; k < n; k++) {
    const w = (360 * k) / n;
    pts.push([...polar(1, w), 'w'], [...polar(0.62, w + 32), 'w'], [...polar(0.3, w + 75), 'w']);
  }
  return pts;
}
/** Regelmässiges n-Eck: Symmetrie nmm (bzw. 3m). */
const polygon = (n: number, start: number = -90): MotifPoint[] => Array.from({ length: n }, (_, k) => [...polar(1, start + (360 * k) / n), 'e']);

/**
 * Kennzeichnende Punkte eines Ornaments (#104) aus Punkten auf seinen Pfaden (Bildpunkte, Fuss im Ursprung; Anfang, Ende
 * oder Mitte t = ½ eines Bézier-Abschnitts, nicht dessen Kontrollpunkte; tests/structure.test.ts misst den Abstand), in lokalen
 * Koordinaten um die Mitte des Ornaments. Jeder Punkt hat eine eigene Art: Eine Symmetrie müsste jeden Punkt auf sich
 * selbst abbilden, und das tut bei drei Punkten, die nicht auf einer Geraden liegen, nur die Identität. Ein Ornament
 * hat also keine eigene Symmetrie (tests/structure.test.ts prüft es für jedes).
 */
function ornamentPoints(ornament: string, px: Vec2[]): MotifPoint[] {
  const [mx, my] = ornamentCentre(ornament);
  return px.map(([x, y], k) => [(x - mx) / ORNAMENT_UNIT, (y - my) / ORNAMENT_UNIT, `o${k}`]);
}

/**
 * Motive: name, symmetrie (Punktgruppe der Ebene), groesse (Standard, kartesisch bei |a| = 1),
 * punkte (lokal, mit Art), form ('polygon' | 'stab' | 'kreis' | 'fahne' | 'ornament'; bei einem Ornament sagt
 * `ornament`, welches aus ORNAMENTE in drawing.ts), deckkraft (Füllung, Standard 0,9).
 */
export const MOTIFS: Record<string, Motif> = {
  atom: { name: t('Atom', 'Atom'), symmetry: '∞m', size: 0.045, points: [[0, 0, 'a']], form: 'circle' },
  flag: {
    name: t('Fähnchen', 'Flag'), symmetry: '1', size: 0.1, form: 'flag',
    points: [[0, 0, 'f0'], [0, -2, 'f1'], [0.85, -1.6, 'f2'], [0, -1.2, 'f3']], // Fuss im Ursprung (die Lage), wie die Form des Objekts in „Ebenengruppen“
  },
  // Ornamente (#104): chiral wie das Fähnchen; die Pfade stehen in ORNAMENTE (drawing.ts), eine lokale Einheit
  // sind ORNAMENT_EINHEIT Bildpunkte der Pfade (das Ornament ist etwa zwei Einheiten hoch)
  leaf: { name: t('Blatt', 'Leaf'), symmetry: '1', size: 0.1, form: 'ornament', ornament: 'leaf', points: ornamentPoints('leaf', [[0, 0], [4, -9], [13, -26], [2.875, -18.625]]) },
  drop: { name: t('Tropfen', 'Drop'), symmetry: '1', size: 0.1, form: 'ornament', ornament: 'drop', points: ornamentPoints('drop', [[0, -1], [-6.75, -10.5], [0, -20], [8.375, -16.5], [9, 2]]) },
  tendril: { name: t('Ranke', 'Tendril'), symmetry: '1', size: 0.1, form: 'ornament', ornament: 'tendril', points: ornamentPoints('tendril', [[0, 0], [11, -17], [15, -9], [3, -10], [-3, -21]]) },
  w2: { name: t('Windrad 2', 'Pinwheel 2'), symmetry: '2', size: 0.1, points: pinwheel(2), form: 'polygon' },
  triangle: { name: t('Dreieck (gleichschenklig)', 'Triangle (isosceles)'), symmetry: 'm', size: 0.12, points: [[0, -1, 's'], [0.4, 0.6, 'e'], [-0.4, 0.6, 'e']], form: 'polygon' }, // schmal (Spitze etwa 28°), damit es sich in der Auswahl klar vom gleichseitigen unterscheidet
  // Insel: abgerundetes Stäbchen wie die Nanomagnete künstlicher Spin-Eis- und Toroidal-Gitter (Länge : Breite
  // etwa 3 : 1, vgl. J. Lehmann, Toroidal Order in Magnetic Metamaterials, Springer Theses 2022, Abb. 6.2, S. 118:
  // 450 × 150 nm²); Punkte an den Enden und Seiten wie bisher
  island: { name: t('Insel (länglich)', 'Island (elongated)'), symmetry: '2mm', size: 0.15, points: [[1, 0, 'e'], [0, 0.32, 's'], [-1, 0, 'e'], [0, -0.32, 's']], form: 'stab' },
  w3: { name: t('Windrad 3', 'Pinwheel 3'), symmetry: '3', size: 0.1, points: pinwheel(3), form: 'polygon' },
  triangle3: { name: t('Dreieck (gleichseitig)', 'Triangle (equilateral)'), symmetry: '3m', size: 0.1, points: polygon(3), form: 'polygon' },
  w4: { name: t('Windrad 4', 'Pinwheel 4'), symmetry: '4', size: 0.1, points: pinwheel(4), form: 'polygon' },
  square: { name: t('Quadrat', 'Square'), symmetry: '4mm', size: 0.09, points: polygon(4, -45), form: 'polygon' },
  w6: { name: t('Windrad 6', 'Pinwheel 6'), symmetry: '6', size: 0.1, points: pinwheel(6), form: 'polygon' },
  hexagon: { name: t('Sechseck', 'Hexagon'), symmetry: '6mm', size: 0.1, points: polygon(6, 0), form: 'polygon' },
  // Ziegel im Format 2 : 1, die Grösse ist die halbe Länge: ohne Fuge füllt er sein Raster von 2 × 1 Einheiten lückenlos.
  // Mit Fuge (Schalter) 1,9 × 0,9 Einheiten im Raster 2 × 1 (Kap. 7), also gleich breite Fugen von 0,1 Einheiten
  // (`fuge`: Faktoren für die lokalen Punkte, 1,9/2 und 0,9/1). Die Kantenmitten (s) halten die Bestimmung richtig,
  // wenn die Ziegel ohne Fuge aneinanderstossen: Allein die Ecken ergäben dann beim Läuferverband ein Quadratgitter (p4mm). Heller gefüllt, damit die Symmetrieelemente auf den grossen Flächen sichtbar bleiben
  brick: { name: t('Ziegel', 'Brick'), symmetry: '2mm', size: 0.12, opacity: 0.45, points: [[1, 0.5, 'e'], [0, 0.5, 's'], [-1, 0.5, 'e'], [-1, 0, 's'], [-1, -0.5, 'e'], [0, -0.5, 's'], [1, -0.5, 'e'], [1, 0, 's']], form: 'polygon', joint: [0.95, 0.9] },
};

/**
 * Zeilen der Motivauswahl (Konzept „Muster entwerfen“, Abschn. 2, Punkt 1): die Motive nach ihrer eigenen Symmetrie. Ein
 * Motiv erscheint auf einer speziellen Lage nur dann einmal, wenn es deren Lagesymmetrie hat; die Zeilen zeigen,
 * welches Motiv wohin passt (tests/structure.test.ts prüft sie gegen `symmetrie`).
 */
export const MOTIF_ROWS: { name: string, motifs: string[] }[] = [
  { name: t('Atom', 'Atom'), motifs: ['atom'] },
  { name: t('Ohne Eigensymmetrie', 'No symmetry of its own'), motifs: ['flag', 'leaf', 'drop', 'tendril'] },
  { name: t('Nur Drehsymmetrie', 'Rotational symmetry only'), motifs: ['w2', 'w3', 'w4', 'w6'] },
  { name: t('Mit Spiegelsymmetrie', 'With mirror symmetry'), motifs: ['triangle', 'brick', 'island', 'triangle3', 'square', 'hexagon'] },
];

/**
 * Chirales Motiv: seine eigene Symmetrie hat keine Spiegellinie, das Spiegelbild ist ein anderes Motiv
 * (Fähnchen, Ornamente, Windräder). Nur bei ihnen wirkt „gespiegelt“.
 */
export const chiral = (motif: string) => !MOTIFS[motif].symmetry.includes('m');

/** Hat das Motiv eine Fuge, die sich schalten lässt (Ziegel)? */
export const hasJoint = (motif: string) => Boolean(MOTIFS[motif].joint);

/**
 * Lokale Punkte eines Basiseintrags, gespiegelt (an der eigenen y-Achse, x → −x), gedreht und skaliert (kartesisch).
 */
export function motifCart(e: Pick<BasisEntry, 'motif' | 'angle' | 'size' | 'mirror' | 'joint'>): { c: Cartesian<Vec2>, art: string }[] {
  const f = e.joint ? MOTIFS[e.motif].joint ?? [1, 1] : [1, 1]; // Fuge: das Rechteck schrumpft um gleich breite Fugen
  return MOTIFS[e.motif].points.map(([u, v, art]) => ({ c: localCart(e, [u * f[0], v * f[1]]), art }));
}

/**
 * Ein lokaler Punkt des Motivs (nicht nur einer der Punkte aus MOTIVE), gespiegelt, gedreht und skaliert wie in motivKart().
 */
export function localCart(e: Pick<BasisEntry, 'motif' | 'angle' | 'size' | 'mirror'>, [u0, v]: Vec2): Cartesian<Vec2> {
  const s = e.size ?? MOTIFS[e.motif].size;
  const c = Math.cos(rad(e.angle ?? 0)); const n = Math.sin(rad(e.angle ?? 0));
  const u = (e.mirror ? -1 : 1) * u0;
  return ([s * (c * u - n * v), s * (n * u + c * v)] as Cartesian<Vec2>);
}

/**
 * Punkte der Struktur für bestimme(): je Motiv seine Punkte in Bruchkoordinaten der Zelle, mit
 * Art aus Farbe, Motiv und Punktart (verschiedene Farben = verschiedene Atomsorten).
 */
export function structurePoints(st: Structure): { p: Vec2, art: string }[] {
  const M = metric({ ba: st.ba, gamma: st.gamma });
  const out: { p: Vec2, art: string }[] = [];
  for (const e of st.basis) {
    for (const q of motifCart(e)) {
      const f = fractionOf(M, q.c);
      out.push({ p: [e.p[0] + f[0], e.p[1] + f[1]], art: `${e.color ?? 0}|${e.motif}|${q.art}` });
    }
  }
  return out;
}
