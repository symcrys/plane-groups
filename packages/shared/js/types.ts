// Shared types of the app family for the type check (tsconfig.json; shared guide §9). Types only, no run-time code; the
// browser never loads this file. Use in an app:
//
//   import type { Vec3, Mat3, Direction, Normal } from 'crystallography-shared/js/types.ts';
//
// Vectors and matrices are arrays of fixed length; matrices row by row ([[a, b, c], [d, e, f], [g, h, i]]).
//
// Branded types (direction, normal, degrees, radians, fractional, Cartesian) distinguish values of the same shape that
// are easily mixed up. They carry a brand that exists only for the type check. Such a value can be used wherever the
// basic shape is asked for (a direction is a Vec3); the other way round it needs an explicit conversion at the place
// where the meaning is certain:
//
//   const n = [1, 1, 0] as Normal;
//   const phi = Number(params.get('phi')) as Degrees;
//
// Calculating with branded values gives the basic shape again (degrees + degrees is a number).

export {};

/** Vector in the plane. */
export type Vec2 = [number, number];
/** Vector in space. */
export type Vec3 = [number, number, number];
/** 2×2 matrix, row by row. */
export type Mat2 = [Vec2, Vec2];
/** 3×3 matrix, row by row. */
export type Mat3 = [Vec3, Vec3, Vec3];

/** Direction [uvw]: components with respect to the lattice vectors a, b, c. */
export type Direction = Vec3 & { readonly __kind: 'direction' };
/** Plane normal (hkl): Miller indices, components with respect to the reciprocal lattice. */
export type Normal = Vec3 & { readonly __kind: 'normal' };

/** Angle in degrees. */
export type Degrees = number & { readonly __unit: 'degrees' };
/** Angle in radians. */
export type Radians = number & { readonly __unit: 'radians' };

/**
 * Coordinates with respect to the lattice vectors (fractional coordinates).
 */
export type Fractional<V> = V & { readonly __coord: 'fractional' };
/**
 * Cartesian coordinates (orthonormal axes).
 */
export type Cartesian<V> = V & { readonly __coord: 'cartesian' };
