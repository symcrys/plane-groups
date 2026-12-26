// Prüft js/typen.ts mit der Typprüfung (npx tsc -p .), nicht mit node --test: Jede Zeile nach @ts-expect-error
// muss einen Fehler melden, sonst schlägt die Typprüfung fehl. So bleibt belegt, dass die gekennzeichneten Typen
// Vertauschungen erkennen.

import type { Vec2, Vec3, Mat3, Richtung, Normale, Grad, Bogenmass, Fraktional, Kartesisch } from '../js/typen.ts';

const nimmRichtung = (r: Richtung) => r;
const nimmNormale = (n: Normale) => n;
const nimmVec3 = (v: Vec3) => v;
const nimmMat3 = (m: Mat3) => m;
const nimmBogenmass = (x: Bogenmass) => x;
const nimmFraktional = (p: Fraktional<Vec2>) => p;

const r = ([1, 1, 0] as Richtung);
const n = ([1, 1, 0] as Normale);
const g = (90 as Grad);
const k = ([0.5, 0.5] as Kartesisch<Vec2>);

nimmRichtung(r);
nimmNormale(n);
nimmVec3(r); // eine Richtung ist ein Vec3
nimmBogenmass((((g * Math.PI) / 180) as Bogenmass));

// @ts-expect-error Normale statt Richtung
nimmRichtung(n);
// @ts-expect-error Richtung statt Normale
nimmNormale(r);
// @ts-expect-error ungekennzeichneter Vektor statt Richtung
nimmRichtung([1, 1, 0]);
// @ts-expect-error 2D statt 3D
nimmVec3([1, 0]);
// @ts-expect-error Vektor statt Matrix
nimmMat3([1, 0, 0]);
// @ts-expect-error Grad statt Bogenmass
nimmBogenmass(g);
// @ts-expect-error kartesisch statt fraktional
nimmFraktional(k);
