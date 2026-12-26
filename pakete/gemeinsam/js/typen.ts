// Gemeinsame Typen der App-Familie für die Typprüfung (tsconfig.json; LEITFADEN.md, Abschn. 9).
// Nur Typen, kein Laufzeitcode; der Browser lädt diese Datei nie. Einbinden in einer App:
//
//   import type { Vec3, Mat3, Richtung, Normale } from 'kristallographie-gemeinsam/js/typen.ts';
//
// Vektoren und Matrizen sind Arrays fester Länge; Matrizen zeilenweise ([[a, b, c], [d, e, f], [g, h, i]]).
//
// Gekennzeichnete Typen (Richtung, Normale, Grad, Bogenmass, Fraktional, Kartesisch) unterscheiden Werte gleicher
// Form, die man leicht vertauscht. Sie tragen eine Kennzeichnung, die es nur für die Typprüfung gibt. Ein solcher
// Wert ist überall verwendbar, wo die Grundform verlangt ist (eine Richtung ist ein Vec3); umgekehrt braucht es
// eine ausdrückliche Umwandlung an der Stelle, an der die Bedeutung feststeht:
//
//   const n = [1, 1, 0] as Normale;
//   const phi = Number(params.get('phi')) as Grad;
//
// Rechnen mit gekennzeichneten Werten ergibt wieder die Grundform (Grad + Grad ist eine Zahl).

export {};

/** Vektor in der Ebene. */
export type Vec2 = [number, number];
/** Vektor im Raum. */
export type Vec3 = [number, number, number];
/** 2×2-Matrix, zeilenweise. */
export type Mat2 = [Vec2, Vec2];
/** 3×3-Matrix, zeilenweise. */
export type Mat3 = [Vec3, Vec3, Vec3];

/** Richtung [uvw]: Komponenten bezüglich der Gittervektoren a, b, c. */
export type Richtung = Vec3 & { readonly __art: 'richtung' };
/** Flächennormale (hkl): Millersche Indizes, Komponenten bezüglich des reziproken Gitters. */
export type Normale = Vec3 & { readonly __art: 'normale' };

/** Winkel in Grad. */
export type Grad = number & { readonly __einheit: 'grad' };
/** Winkel im Bogenmass. */
export type Bogenmass = number & { readonly __einheit: 'bogenmass' };

/**
 * Koordinaten bezüglich der Gittervektoren (Bruchkoordinaten).
 */
export type Fraktional<V> = V & { readonly __koord: 'fraktional' };
/**
 * Kartesische Koordinaten (orthonormale Achsen).
 */
export type Kartesisch<V> = V & { readonly __koord: 'kartesisch' };
