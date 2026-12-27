// Checks js/types.ts with the type check (npx tsc -p .), not with node --test: every line after @ts-expect-error must
// report an error, otherwise the type check fails. This keeps it proven that the branded types detect mix-ups.

import type { Vec2, Vec3, Mat3, Direction, Normal, Degrees, Radians, Fractional, Cartesian } from '../js/types.ts';

const takeDirection = (r: Direction) => r;
const takeNormal = (n: Normal) => n;
const takeVec3 = (v: Vec3) => v;
const takeMat3 = (m: Mat3) => m;
const takeRadians = (x: Radians) => x;
const takeFractional = (p: Fractional<Vec2>) => p;

const r = ([1, 1, 0] as Direction);
const n = ([1, 1, 0] as Normal);
const g = (90 as Degrees);
const k = ([0.5, 0.5] as Cartesian<Vec2>);

takeDirection(r);
takeNormal(n);
takeVec3(r); // a direction is a Vec3
takeRadians((((g * Math.PI) / 180) as Radians));

// @ts-expect-error normal instead of direction
takeDirection(n);
// @ts-expect-error direction instead of normal
takeNormal(r);
// @ts-expect-error unmarked vector instead of direction
takeDirection([1, 1, 0]);
// @ts-expect-error 2D instead of 3D
takeVec3([1, 0]);
// @ts-expect-error vector instead of matrix
takeMat3([1, 0, 0]);
// @ts-expect-error degrees instead of radians
takeRadians(g);
// @ts-expect-error Cartesian instead of fractional
takeFractional(k);
