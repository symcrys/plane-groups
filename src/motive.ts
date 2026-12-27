// Motive für den Modus „Gitter und Basis“ (Konzept §3.2): je eine Form mit eigener Symmetrie.
// Ein Motiv besteht aus Punkten (lokal, kartesisch, Radius etwa 1) mit Art; diese Punkte gehen in
// die Symmetriebestimmung (bestimmung.ts) ein, ihre Symmetrie ist die des Motivs. Gezeichnet wird
// die Form (Polygon, Stäbchen, Kreis oder Fähnchen) aus denselben Koordinaten.
//
// Lokale Koordinaten: x nach rechts, y nach unten (wie das Bild); Drehung im Uhrzeigersinn.

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { metrik, bruchVon, ORNAMENT_EINHEIT, ornamentMitte } from './zeichnung.ts';

import type { Vec2, Grad, Kartesisch } from 'kristallographie-gemeinsam/js/typen.ts';
/**
 * Motiv (siehe MOTIVE).
 */
export type Motiv = { name: string, symmetrie: string, groesse: number, punkte: [number, number, string][], form: 'polygon' | 'stab' | 'kreis' | 'fahne' | 'ornament', deckkraft?: number, ornament?: string, fuge?: [number, number] };
/**
 * Eintrag der Basis: Motiv an der Lage p (Bruchkoordinaten), gedreht um winkel (Grad), mit
 * eigener Grösse und Farbe (Nummer). spiegel: an der eigenen y-Achse gespiegelt, vor der Drehung;
 * nur bei chiralen Motiven (chiral()), sonst fehlt das Feld (die übrigen sind zu dieser Achse symmetrisch).
 */
export type Basiseintrag = { motiv: string, p: Vec2, winkel?: Grad, groesse?: number, farbe?: number, spiegel?: true, fuge?: true };
/**
 * Gezeichneter Strich im Modus „Muster entwerfen“: Punkte in Bruchkoordinaten der gegebenen Zelle und Farbe (Nummer der
 * Atomsorte wie bei den Motiven).
 */
export type Strich = { punkte: Vec2[], farbe: number };
/** Struktur im Modus „Gitter und Basis“; im Entwurf kommen die Striche dazu. */
export type Struktur = import('./zeichnung.ts').Gitter & { basis: Basiseintrag[], bindungen?: boolean, striche?: Strich[] };

/** Lokaler Punkt eines Motivs: x, y, Art. */
export type Motivpunkt = [number, number, string];

const rad = (g: number) => (g * Math.PI) / 180;
const polar = (r: number, w: number): [number, number] => [r * Math.cos(rad(w)), r * Math.sin(rad(w))];

/** Windrad mit n Flügeln: Symmetrie n (Drehungen), keine Spiegelung (Flügel schief). */
function windrad(n: number) {
  const pts: Motivpunkt[] = [];
  for (let k = 0; k < n; k++) {
    const w = (360 * k) / n;
    pts.push([...polar(1, w), 'w'], [...polar(0.62, w + 32), 'w'], [...polar(0.3, w + 75), 'w']);
  }
  return pts;
}
/** Regelmässiges n-Eck: Symmetrie nmm (bzw. 3m). */
const vieleck = (n: number, start: number = -90): Motivpunkt[] => Array.from({ length: n }, (_, k) => [...polar(1, start + (360 * k) / n), 'e']);

/**
 * Kennzeichnende Punkte eines Ornaments (#104) aus Punkten auf seinen Pfaden (Bildpunkte, Fuss im Ursprung; Anfang, Ende
 * oder Mitte t = ½ eines Bézier-Abschnitts, nicht dessen Kontrollpunkte; tests/struktur.test.ts misst den Abstand), in lokalen
 * Koordinaten um die Mitte des Ornaments. Jeder Punkt hat eine eigene Art: Eine Symmetrie müsste jeden Punkt auf sich
 * selbst abbilden, und das tut bei drei Punkten, die nicht auf einer Geraden liegen, nur die Identität. Ein Ornament
 * hat also keine eigene Symmetrie (tests/struktur.test.ts prüft es für jedes).
 */
function ornamentPunkte(ornament: string, px: Vec2[]): Motivpunkt[] {
  const [mx, my] = ornamentMitte(ornament);
  return px.map(([x, y], k) => [(x - mx) / ORNAMENT_EINHEIT, (y - my) / ORNAMENT_EINHEIT, `o${k}`]);
}

/**
 * Motive: name, symmetrie (Punktgruppe der Ebene), groesse (Standard, kartesisch bei |a| = 1),
 * punkte (lokal, mit Art), form ('polygon' | 'stab' | 'kreis' | 'fahne' | 'ornament'; bei einem Ornament sagt
 * `ornament`, welches aus ORNAMENTE in zeichnung.ts), deckkraft (Füllung, Standard 0,9).
 */
export const MOTIVE: Record<string, Motiv> = {
  atom: { name: t('Atom', 'Atom'), symmetrie: '∞m', groesse: 0.045, punkte: [[0, 0, 'a']], form: 'kreis' },
  fahne: {
    name: t('Fähnchen', 'Flag'), symmetrie: '1', groesse: 0.1, form: 'fahne',
    punkte: [[0, 0, 'f0'], [0, -2, 'f1'], [0.85, -1.6, 'f2'], [0, -1.2, 'f3']], // Fuss im Ursprung (die Lage), wie die Form des Objekts in „Ebenengruppen“
  },
  // Ornamente (#104): chiral wie das Fähnchen; die Pfade stehen in ORNAMENTE (zeichnung.ts), eine lokale Einheit
  // sind ORNAMENT_EINHEIT Bildpunkte der Pfade (das Ornament ist etwa zwei Einheiten hoch)
  blatt: { name: t('Blatt', 'Leaf'), symmetrie: '1', groesse: 0.1, form: 'ornament', ornament: 'blatt', punkte: ornamentPunkte('blatt', [[0, 0], [4, -9], [13, -26], [2.875, -18.625]]) },
  tropfen: { name: t('Tropfen', 'Drop'), symmetrie: '1', groesse: 0.1, form: 'ornament', ornament: 'tropfen', punkte: ornamentPunkte('tropfen', [[0, -1], [-6.75, -10.5], [0, -20], [8.375, -16.5], [9, 2]]) },
  ranke: { name: t('Ranke', 'Tendril'), symmetrie: '1', groesse: 0.1, form: 'ornament', ornament: 'ranke', punkte: ornamentPunkte('ranke', [[0, 0], [11, -17], [15, -9], [3, -10], [-3, -21]]) },
  w2: { name: t('Windrad 2', 'Pinwheel 2'), symmetrie: '2', groesse: 0.1, punkte: windrad(2), form: 'polygon' },
  dreieck: { name: t('Dreieck (gleichschenklig)', 'Triangle (isosceles)'), symmetrie: 'm', groesse: 0.12, punkte: [[0, -1, 's'], [0.4, 0.6, 'e'], [-0.4, 0.6, 'e']], form: 'polygon' }, // schmal (Spitze etwa 28°), damit es sich in der Auswahl klar vom gleichseitigen unterscheidet
  // Insel: abgerundetes Stäbchen wie die Nanomagnete künstlicher Spin-Eis- und Toroidal-Gitter (Länge : Breite
  // etwa 3 : 1, vgl. J. Lehmann, Toroidal Order in Magnetic Metamaterials, Springer Theses 2022, Abb. 6.2, S. 118:
  // 450 × 150 nm²); Punkte an den Enden und Seiten wie bisher
  insel: { name: t('Insel (länglich)', 'Island (elongated)'), symmetrie: '2mm', groesse: 0.15, punkte: [[1, 0, 'e'], [0, 0.32, 's'], [-1, 0, 'e'], [0, -0.32, 's']], form: 'stab' },
  w3: { name: t('Windrad 3', 'Pinwheel 3'), symmetrie: '3', groesse: 0.1, punkte: windrad(3), form: 'polygon' },
  dreieck3: { name: t('Dreieck (gleichseitig)', 'Triangle (equilateral)'), symmetrie: '3m', groesse: 0.1, punkte: vieleck(3), form: 'polygon' },
  w4: { name: t('Windrad 4', 'Pinwheel 4'), symmetrie: '4', groesse: 0.1, punkte: windrad(4), form: 'polygon' },
  quadrat: { name: t('Quadrat', 'Square'), symmetrie: '4mm', groesse: 0.09, punkte: vieleck(4, -45), form: 'polygon' },
  w6: { name: t('Windrad 6', 'Pinwheel 6'), symmetrie: '6', groesse: 0.1, punkte: windrad(6), form: 'polygon' },
  sechseck: { name: t('Sechseck', 'Hexagon'), symmetrie: '6mm', groesse: 0.1, punkte: vieleck(6, 0), form: 'polygon' },
  // Ziegel im Format 2 : 1, die Grösse ist die halbe Länge: ohne Fuge füllt er sein Raster von 2 × 1 Einheiten lückenlos.
  // Mit Fuge (Schalter) 1,9 × 0,9 Einheiten im Raster 2 × 1 (Kap. 7), also gleich breite Fugen von 0,1 Einheiten
  // (`fuge`: Faktoren für die lokalen Punkte, 1,9/2 und 0,9/1). Die Kantenmitten (s) halten die Bestimmung richtig,
  // wenn die Ziegel ohne Fuge aneinanderstossen: Allein die Ecken ergäben dann beim Läuferverband ein Quadratgitter (p4mm). Heller gefüllt, damit die Symmetrieelemente auf den grossen Flächen sichtbar bleiben
  ziegel: { name: t('Ziegel', 'Brick'), symmetrie: '2mm', groesse: 0.12, deckkraft: 0.45, punkte: [[1, 0.5, 'e'], [0, 0.5, 's'], [-1, 0.5, 'e'], [-1, 0, 's'], [-1, -0.5, 'e'], [0, -0.5, 's'], [1, -0.5, 'e'], [1, 0, 's']], form: 'polygon', fuge: [0.95, 0.9] },
};

/**
 * Zeilen der Motivauswahl (Konzept „Muster entwerfen“, Abschn. 2, Punkt 1): die Motive nach ihrer eigenen Symmetrie. Ein
 * Motiv erscheint auf einer speziellen Lage nur dann einmal, wenn es deren Lagesymmetrie hat; die Zeilen zeigen,
 * welches Motiv wohin passt (tests/struktur.test.ts prüft sie gegen `symmetrie`).
 */
export const MOTIVZEILEN: { name: string, motive: string[] }[] = [
  { name: t('Atom', 'Atom'), motive: ['atom'] },
  { name: t('Ohne Eigensymmetrie', 'No symmetry of its own'), motive: ['fahne', 'blatt', 'tropfen', 'ranke'] },
  { name: t('Nur Drehsymmetrie', 'Rotational symmetry only'), motive: ['w2', 'w3', 'w4', 'w6'] },
  { name: t('Mit Spiegelsymmetrie', 'With mirror symmetry'), motive: ['dreieck', 'ziegel', 'insel', 'dreieck3', 'quadrat', 'sechseck'] },
];

/**
 * Chirales Motiv: seine eigene Symmetrie hat keine Spiegellinie, das Spiegelbild ist ein anderes Motiv
 * (Fähnchen, Ornamente, Windräder). Nur bei ihnen wirkt „gespiegelt“.
 */
export const chiral = (motiv: string) => !MOTIVE[motiv].symmetrie.includes('m');

/** Hat das Motiv eine Fuge, die sich schalten lässt (Ziegel)? */
export const hatFuge = (motiv: string) => Boolean(MOTIVE[motiv].fuge);

/**
 * Lokale Punkte eines Basiseintrags, gespiegelt (an der eigenen y-Achse, x → −x), gedreht und skaliert (kartesisch).
 */
export function motivKart(e: Pick<Basiseintrag, 'motiv' | 'winkel' | 'groesse' | 'spiegel' | 'fuge'>): { c: Kartesisch<Vec2>, art: string }[] {
  const f = e.fuge ? MOTIVE[e.motiv].fuge ?? [1, 1] : [1, 1]; // Fuge: das Rechteck schrumpft um gleich breite Fugen
  return MOTIVE[e.motiv].punkte.map(([u, v, art]) => ({ c: lokalKart(e, [u * f[0], v * f[1]]), art }));
}

/**
 * Ein lokaler Punkt des Motivs (nicht nur einer der Punkte aus MOTIVE), gespiegelt, gedreht und skaliert wie in motivKart().
 */
export function lokalKart(e: Pick<Basiseintrag, 'motiv' | 'winkel' | 'groesse' | 'spiegel'>, [u0, v]: Vec2): Kartesisch<Vec2> {
  const s = e.groesse ?? MOTIVE[e.motiv].groesse;
  const c = Math.cos(rad(e.winkel ?? 0)); const n = Math.sin(rad(e.winkel ?? 0));
  const u = (e.spiegel ? -1 : 1) * u0;
  return ([s * (c * u - n * v), s * (n * u + c * v)] as Kartesisch<Vec2>);
}

/**
 * Punkte der Struktur für bestimme(): je Motiv seine Punkte in Bruchkoordinaten der Zelle, mit
 * Art aus Farbe, Motiv und Punktart (verschiedene Farben = verschiedene Atomsorten).
 */
export function strukturPunkte(st: Struktur): { p: Vec2, art: string }[] {
  const M = metrik({ ba: st.ba, gamma: st.gamma });
  const out: { p: Vec2, art: string }[] = [];
  for (const e of st.basis) {
    for (const q of motivKart(e)) {
      const f = bruchVon(M, q.c);
      out.push({ p: [e.p[0] + f[0], e.p[1] + f[1]], art: `${e.farbe ?? 0}|${e.motiv}|${q.art}` });
    }
  }
  return out;
}
