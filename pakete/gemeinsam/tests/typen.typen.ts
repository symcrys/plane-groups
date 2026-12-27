// Prüft js/typen.ts mit der Typprüfung (npx tsc -p .), nicht mit node --test: Jede Zeile nach @ts-expect-error
// muss einen Fehler melden, sonst schlägt die Typprüfung fehl. So bleibt belegt, dass die gekennzeichneten Typen
// Vertauschungen erkennen.

import type { Vec2, Vec3, Mat3, Richtung, Normal, Degrees, Radians, Fractional, Cartesian } from '../js/typen.ts';

const takeDirection = (r: Richtung) => r;
const takeNormal = (n: Normal) => n;
const takeVec3 = (v: Vec3) => v;
const takeMat3 = (m: Mat3) => m;
const takeRadians = (x: Radians) => x;
const takeFractional = (p: Fractional<Vec2>) => p;

const r = ([1, 1, 0] as Richtung);
const n = ([1, 1, 0] as Normal);
const g = (90 as Degrees);
const k = ([0.5, 0.5] as Cartesian<Vec2>);

takeDirection(r);
takeNormal(n);
takeVec3(r); // eine Richtung ist ein Vec3
takeRadians((((g * Math.PI) / 180) as Radians));

// @ts-expect-error Normale statt Richtung
takeDirection(n);
// @ts-expect-error Richtung statt Normale
takeNormal(r);
// @ts-expect-error ungekennzeichneter Vektor statt Richtung
takeDirection([1, 1, 0]);
// @ts-expect-error 2D statt 3D
takeVec3([1, 0]);
// @ts-expect-error Vektor statt Matrix
takeMat3([1, 0, 0]);
// @ts-expect-error Grad statt Bogenmass
takeRadians(g);
// @ts-expect-error kartesisch statt fraktional
takeFractional(k);
