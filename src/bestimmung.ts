// Symmetrie einer 2D-Struktur bestimmen (Konzept §8): Gitter und Basis → Ebenengruppe in der
// Standardaufstellung der ITA, konventionelle Zelle und Ursprung.
//
// Eine Struktur ist { a, b, punkte }: Gittervektoren a, b kartesisch, Punkte { p: [x, y] in
// Bruchkoordinaten von a, b; art: beliebiger Schlüssel }. Punkte gleicher Art sind gleichwertig,
// Punkte sind isotrop. Ein Motiv mit eigener (geringerer) Symmetrie wird als mehrere Punkte
// verschiedener Art beschrieben.
//
// Verfahren:
// 1. Translationen: alle Vektoren, die die Struktur auf sich abbilden; daraus die kleinste
//    (primitive) Zelle als die zwei kürzesten unabhängigen Gittervektoren (in 2D eine Basis).
// 2. Punktsymmetrie: Kandidaten sind die Matrizen der Holoedrie des Gitters (ganzzahlig in der
//    reduzierten Basis, Einträge −1, 0, 1, metrikerhaltend); zu jeder die Translationen, mit
//    denen sie die Struktur auf sich abbildet.
// 3. Standardaufstellung: Für jede der 17 Ebenengruppen gleicher Ordnung und jede Wahl der
//    konventionellen Zelle (Achsen vertauscht oder umgekehrt, bei rechteckigen Gruppen entlang
//    der Spiegel- und Gleitspiegellinien, auch zentriert) wird ein Ursprung gesucht, mit dem die
//    Operationen genau die der ITA-Liste sind (modulo Gitter).

import { PLANE_GROUPS } from './ebenengruppen.ts';
import { group, mod1 } from './symmetrie.ts';

import type { Vec2, Mat2, Cartesian } from 'kristallographie-gemeinsam/js/typen.ts';
import type { PlaneGroup, System } from './ebenengruppen.ts';
import type { Op } from './symmetrie.ts';
/** Punkt der Struktur: Lage p in Bruchkoordinaten, art beliebiger Schlüssel. */
export type StructurePoint = { p: Vec2, art: string };
/** Struktur für bestimme(): Gittervektoren a, b kartesisch, Punkte. */
export type StructureData = { a: Cartesian<Vec2>, b: Cartesian<Vec2>, points: readonly StructurePoint[] };
/** Punkte nach Art: [Art, Lagen in [0, 1)²]. */
export type Kinds = [string, Vec2[]][];
/**
 * Ergebnis von bestimme() (siehe dort).
 */
export type Determination = { symbol: string, gruppe: PlaneGroup, ordering: number, system: System, a: Cartesian<Vec2>, b: Cartesian<Vec2>, zelle: Mat2, origin: Vec2, points: StructurePoint[], primitive: number };

/** Toleranz für Lagen in Bruchteilen der Zelle (auch beim Zusammenfassen zu Vertretern, bahnen.ts). */
export const TOL = 1e-4;
// Toleranz der Metrik, relativ zum Quadrat der längeren Achse. Sie fängt nur Rundungsfehler auf (gemessen höchstens
// 6·10⁻¹⁶; die Translationen sind gerundet, siehe bestimme()) und liegt unter jeder Abweichung, die Regler und Link
// ergeben, auch wo diese nur quadratisch wirkt: Die kleinste im Raster des Links hat b/a = 1,732 bei γ = 150°, 2,6·10⁻⁹
// neben einem rhombischen Gitter (#126), die nächsten liegen bei 9·10⁻⁸ (tests/toleranzen.test.ts).
const TOL_METRIC = 1e-9;

const mat: (a: Mat2, b: Mat2) => Mat2 = (a, b) => [[a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]], [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]]];
const vec: (m: Mat2, v: Vec2) => Vec2 = (m, v) => [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]];
const det = (m: Mat2) => m[0][0] * m[1][1] - m[0][1] * m[1][0];
const inv: (m: Mat2) => Mat2 = (m) => { const d = det(m); return [[m[1][1] / d, -m[0][1] / d], [-m[1][0] / d, m[0][0] / d]]; };
const trans: (m: Mat2) => Mat2 = (m) => [[m[0][0], m[1][0]], [m[0][1], m[1][1]]];
const columns: (u: Vec2, v: Vec2) => Mat2 = (u, v) => [[u[0], v[0]], [u[1], v[1]]];
const whole = (x: number, tol = TOL) => Math.abs(x - Math.round(x)) < tol;
const equalMod1 = (u: Vec2, v: Vec2, tol = TOL) => whole(u[0] - v[0], tol) && whole(u[1] - v[1], tol);
const gcd: (x: number, y: number) => number = (x, y) => (y === 0 ? Math.abs(x) : gcd(y, x % y));
const r = (x: number) => Math.round(x);

/** Punkte nach Art gruppiert; die Art mit den wenigsten Punkten zuerst. */
function byKind(points: readonly StructurePoint[]): Kinds {
  const m: Map<string, Vec2[]> = new Map();
  for (const q of points) {
    let list = m.get(q.art);
    if (!list) { list = []; m.set(q.art, list); }
    list.push((q.p.map(mod1) as Vec2));
  }
  return [...m.entries()].sort((u, v) => u[1].length - v[1].length);
}

/** Bildet {R, t} die Punkte (nach Art) auf sich ab (modulo Gitter)? */
function mapsOnto(kinds: Kinds, R: Mat2, t: Vec2) {
  for (const [, ps] of kinds) {
    for (const p of ps) {
      const q = vec(R, p); q[0] += t[0]; q[1] += t[1];
      if (!ps.some((s) => equalMod1(q, s))) return false;
    }
  }
  return true;
}

/** Alle Operationen mit Matrix R, die die Struktur auf sich abbilden (t modulo 1). */
function translationsFor(kinds: Kinds, R: Mat2) {
  const [, ref] = kinds[0];
  const p0 = ref[0];
  const Rp = vec(R, p0);
  const out: Vec2[] = [];
  for (const q of ref) {
    const t: Vec2 = [mod1(q[0] - Rp[0]), mod1(q[1] - Rp[1])];
    if (out.some((u) => equalMod1(u, t))) continue;
    if (mapsOnto(kinds, R, t)) out.push(t);
  }
  return out;
}

/**
 * Kleinste Zelle: die zwei kürzesten unabhängigen Gittervektoren (kartesische Metrik G der
 * gegebenen Zelle). Rückgabe: Matrix P (Spalten in Bruchkoordinaten der gegebenen Zelle).
 * @param T Translationen (aus translationenZu())
 * @param G Metrik
 */
function primitiveCell(T: readonly Vec2[], G: Mat2) {
  const lang = (v: Vec2) => Math.sqrt(vec(G, v)[0] * v[0] + vec(G, v)[1] * v[1]);
  const cand: Vec2[] = [];
  for (const t of T) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const v: Vec2 = [t[0] + i, t[1] + j];
    if (Math.abs(v[0]) < TOL && Math.abs(v[1]) < TOL) continue;
    cand.push(v);
  }
  cand.sort((u, v) => lang(u) - lang(v));
  const v1 = cand[0];
  const area = 1 / T.length;
  // Die Translationen bilden ein Gitter mit T.length Punkten je Zelle; v2 ergänzt v1 zu einer Basis
  const v2 = (cand.find((v) => Math.abs(Math.abs(det(columns(v1, v))) - area) < TOL) as Vec2);
  return columns(v1, v2);
}

/** Lagrange-Reduktion einer Basis (Spalten in Bruchkoordinaten) bezüglich der Metrik G. */
function reduce_(P: Mat2, G: Mat2) {
  let u: Vec2 = [P[0][0], P[1][0]];
  let v: Vec2 = [P[0][1], P[1][1]];
  const sk = (x: Vec2, y: Vec2) => { const Gy = vec(G, y); return x[0] * Gy[0] + x[1] * Gy[1]; };
  for (let k = 0; k < 50; k++) {
    if (sk(u, u) > sk(v, v)) [u, v] = [v, u];
    const m = Math.round(sk(u, v) / sk(u, u));
    if (m === 0) break;
    v = [v[0] - m * u[0], v[1] - m * u[1]];
  }
  if (sk(u, u) > sk(v, v) + 1e-12) [u, v] = [v, u];
  return columns(u, v);
}

/** Holoedrie: ganzzahlige Matrizen mit Einträgen −1, 0, 1, die die Metrik G erhalten. */
function holohedry(G: Mat2) {
  const out: Mat2[] = [];
  const s = Math.max(Math.abs(G[0][0]), Math.abs(G[1][1]));
  for (let i = 0; i < 81; i++) {
    const R: Mat2 = [[(i % 3) - 1, (Math.floor(i / 3) % 3) - 1], [(Math.floor(i / 9) % 3) - 1, (Math.floor(i / 27) % 3) - 1]];
    if (Math.abs(Math.abs(det(R)) - 1) > 1e-9) continue;
    const H = mat(trans(R), mat(G, R));
    if ([0, 1].every((a) => [0, 1].every((b) => Math.abs(H[a][b] - G[a][b]) < TOL_METRIC * s))) out.push(R);
  }
  return out;
}

/** Kristallsystem aus der Punktgruppe (Drehungen und Spiegelungen der Matrizen). */
function system(mats: readonly Mat2[]): System {
  const ord = (R: Mat2) => ({ 2: 1, '-2': 2, '-1': 3, 0: 4, 1: 6 } as Record<number, number>)[r(R[0][0] + R[1][1])];
  const n = Math.max(...mats.filter((R) => det(R) > 0).map(ord));
  const mirror = mats.some((R) => det(R) < 0);
  if (n === 3 || n === 6) return 'hexagonal';
  if (n === 4) return 'quadratisch';
  return mirror ? 'rechteckig' : 'schiefwinklig';
}

/** Kleinster ganzzahliger Vektor in Richtung v. */
function primitiveVector(v: Vec2): Vec2 {
  const a = r(v[0]); const b = r(v[1]); const g = gcd(a, b) || 1;
  return [a / g, b / g];
}

/** Kandidaten für die konventionelle Zelle (Spalten in Koordinaten der primitiven Zelle). */
function cellCandidates(sys: System, mats: readonly Mat2[], G: Mat2) {
  const bases: Mat2[] = [];
  if (sys === 'rechteckig') {
    // Achsen entlang der Normalen und der Richtung einer Spiegel- oder Gleitspiegellinie
    for (const R of mats.filter((M) => det(M) < 0)) {
      const RmI: Mat2 = [[R[0][0] - 1, R[0][1]], [R[1][0], R[1][1] - 1]];
      const RpI: Mat2 = [[R[0][0] + 1, R[0][1]], [R[1][0], R[1][1] + 1]];
      const sp: (M: Mat2) => Vec2 = (M) => (Math.abs(M[0][0]) + Math.abs(M[1][0]) > 0 ? [M[0][0], M[1][0]] : [M[0][1], M[1][1]]);
      bases.push(columns(primitiveVector(sp(RmI)), primitiveVector(sp(RpI))));
    }
  } else if (sys === 'hexagonal') {
    const [u, v]: [Vec2, Vec2] = [[1, 0], [0, 1]];
    const sk = (x: Vec2, y: Vec2) => { const Gy = vec(G, y); return x[0] * Gy[0] + x[1] * Gy[1]; };
    bases.push(sk(u, v) > 0 ? columns(u, [v[0] - u[0], v[1] - u[1]]) : columns(u, v));
  } else {
    bases.push([[1, 0], [0, 1]]);
  }
  // alle Vorzeichen und Vertauschungen
  const out: Mat2[] = [];
  for (const B of bases) {
    const u: Vec2 = [B[0][0], B[1][0]];
    const v: Vec2 = [B[0][1], B[1][1]];
    for (const [x, y] of [[u, v], [v, u]]) for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
      const C = columns([s1 * x[0], s1 * x[1]], [s2 * y[0], s2 * y[1]]);
      if (!out.some((D) => D.every((z, i) => z.every((w, j) => w === C[i][j])))) out.push(C);
    }
  }
  return out;
}

/** Ursprung s mit (R − I)·s ≡ v (mod 1): Kandidaten für einen Vergleich mit der ITA-Liste. */
function originCandidates(R: Mat2, v: Vec2) {
  const M: Mat2 = [[R[0][0] - 1, R[0][1]], [R[1][0], R[1][1] - 1]];
  const out: Vec2[] = [];
  const d = det(M);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const w: Vec2 = [v[0] + i, v[1] + j];
    if (Math.abs(d) > 1e-9) out.push(vec(inv(M), w));
    else {
      const n = M[0][0] ** 2 + M[0][1] ** 2 + M[1][0] ** 2 + M[1][1] ** 2;
      if (n < 1e-9) { out.push([0, 0]); continue; }
      const s = (vec(trans(M), w).map((x) => x / n) as Vec2); // kleinste Lösung (Pseudoinverse, Rang 1)
      const pr = vec(M, s);
      // lösbar bis auf die Toleranz der Lagen: Translationen tragen deren Abweichung (aus dem Link 10⁻⁶ je Lage)
      if (Math.abs(pr[0] - w[0]) < TOL && Math.abs(pr[1] - w[1]) < TOL) out.push(s);
    }
  }
  return out;
}

/** Stimmen zwei Operationsmengen modulo Gitter überein? */
function equalSets(a: readonly Op[], b: readonly Op[]) {
  if (a.length !== b.length) return false;
  return a.every((x) => b.some((y) => x.R.every((z, i) => z.every((w, j) => w === y.R[i][j])) && equalMod1(x.t, y.t)));
}

/**
 * Symmetrie der Struktur. Ergebnis: {
 *   symbol, gruppe (Daten nach ITA), ordnung: Operationen je konventioneller Zelle,
 *   a, b: konventionelle Gittervektoren (kartesisch),
 *   zelle: Matrix (Spalten: konventionelle a, b in Bruchkoordinaten der gegebenen Zelle),
 *   ursprung: Ursprung nach ITA in Bruchkoordinaten der gegebenen Zelle,
 *   punkte: die Punkte in Bruchkoordinaten der konventionellen Zelle (in [0, 1)),
 *   primitiv: Zahl der Gitterpunkte je gegebener Zelle
 * } oder null, wenn keine Ebenengruppe passt (sollte nicht vorkommen).
 */
export function determine(st: StructureData): Determination | null {
  const A0 = columns(st.a, st.b); // kartesisch
  const G0 = mat(trans(A0), A0);
  // kleinster Abstand eines Punkts (Bruchkoordinaten der gegebenen Zelle) zu einem Gitterpunkt;
  // in der reduzierten Basis genügen die Nachbarn der nächsten Gitterpunkte, auch in schiefen Zellen
  const R0 = reduce_([[1, 0], [0, 1]], G0);
  const R0i = inv(R0);
  const distanceToLattice = (u: Vec2) => {
    const w = vec(R0i, u);
    const f = w.map(Math.floor);
    let d = Infinity;
    for (let i = -1; i <= 2; i++) for (let j = -1; j <= 2; j++) {
      const c = vec(A0, vec(R0, [w[0] - f[0] - i, w[1] - f[1] - j]));
      d = Math.min(d, Math.hypot(c[0], c[1]));
    }
    return d;
  };
  const kinds0 = byKind(st.points);
  if (!kinds0.length) return null;
  // 1. Translationen und kleinste Zelle
  // Die N Translationen bilden eine Gruppe der Ordnung N modulo Gitter; jede ist deshalb ein Vielfaches von 1/N. Gerundet
  // tragen sie die Abweichung der Lagen (bis TOL, aus dem Link 10⁻⁶) nicht in die Metrik der kleinsten Zelle (#126). Die
  // Rundung trifft, solange N · TOL < ½ (N ist höchstens die Zahl der Punkte der seltensten Art, in der App einige Dutzend).
  const T1 = translationsFor(kinds0, [[1, 0], [0, 1]]);
  const T = T1.map((t) => (t.map((x) => mod1(Math.round(x * T1.length) / T1.length)) as Vec2));
  const P = reduce_(primitiveCell(T, G0), G0);
  const Pi = inv(P);
  const inPrimitive = (p: Vec2) => (vec(Pi, p).map(mod1) as Vec2);
  const pointsP: StructurePoint[] = [];
  for (const q of st.points) {
    const x = inPrimitive(q.p);
    if (!pointsP.some((u) => u.art === q.art && equalMod1(u.p, x))) pointsP.push({ p: x, art: q.art });
  }
  const kinds = byKind(pointsP);
  const G = mat(trans(P), mat(G0, P));
  // 2. Punktsymmetrie
  const ops: Op[] = [];
  for (const R of holohedry(G)) for (const t of translationsFor(kinds, R)) ops.push({ R, t });
  const mats: Mat2[] = [];
  for (const o of ops) if (!mats.some((M) => M.every((z, i) => z.every((w, j) => w === o.R[i][j])))) mats.push(o.R);
  const sys = system(mats);
  // 3. Standardaufstellung
  // die der gegebenen Zelle nächsten Kandidaten zuerst, damit die konventionelle Zelle ohne Not
  // nicht vertauscht oder umgekehrt wird
  const distance = (C: Mat2) => { const Z = mat(P, C); return Math.abs(Z[0][0] - 1) + Math.abs(Z[0][1]) + Math.abs(Z[1][0]) + Math.abs(Z[1][1] - 1); };
  for (const C of cellCandidates(sys, mats, G).sort((u, v) => distance(u) - distance(v))) {
    const n = Math.round(Math.abs(det(C)));
    const Ci = inv(C);
    // Gitter der primitiven Zelle in der konventionellen: Zentrierungsvektoren
    const centr: Vec2[] = [[0, 0]];
    for (const v of ([[1, 0], [0, 1], [1, 1]] as Vec2[])) {
      const z = (vec(Ci, v).map(mod1) as Vec2);
      if (!centr.some((u) => equalMod1(u, z))) centr.push(z);
    }
    if (centr.length !== n) continue;
    const conv: Op[] = [];
    for (const o of ops) {
      const R = (mat(Ci, mat(o.R, C)).map((z) => z.map(r)) as Mat2);
      const t0 = vec(Ci, o.t);
      for (const z of centr) {
        const t: Vec2 = [mod1(t0[0] + z[0]), mod1(t0[1] + z[1])];
        if (!conv.some((u) => u.R.every((zz, i) => zz.every((w, j) => w === R[i][j])) && equalMod1(u.t, t))) conv.push({ R, t });
      }
    }
    for (const d of PLANE_GROUPS) {
      if (d.system !== sys) continue;
      const g = group(d.symbol);
      if (g.ordering !== conv.length || g.centr.length !== n) continue;
      // Ursprung aus einer Drehung (legt ihn fest); ohne Drehung aus einer Spiegelung (entlang
      // der Linie ist der Ursprung dann frei, ITA: „auf m“ bzw. „auf g“); geprüft an allen
      const rotation = (o: Op) => det(o.R) > 0 && !(o.R[0][0] === 1 && o.R[1][1] === 1 && !o.R[0][1] && !o.R[1][0]);
      const probeIt = conv.find(rotation) ?? conv.find((o) => det(o.R) < 0) ?? conv[0];
      // Unter den erlaubten Ursprüngen (etwa den drei Punkten 3m in p3m1) den nächsten zum
      // gegebenen Ursprung, damit er ohne Not nicht wandert
      const cell = mat(P, C);
      const cart = (v: Vec2) => (vec(A0, v) as Cartesian<Vec2>); // A0 hat die kartesischen a, b als Spalten
      let best: { origin: Vec2, dist: number } | null = null;
      for (const target_ of g.alle.filter((o) => o.R.every((z, i) => z.every((w, j) => w === probeIt.R[i][j])))) {
        for (const s of originCandidates(probeIt.R, [target_.t[0] - probeIt.t[0], target_.t[1] - probeIt.t[1]])) {
          // Operation im neuen Ursprung s: x'' = x' − s → {R | t + R·s − s}
          const shifted = conv.map((o) => { const Rs = vec(o.R, s); return ({ R: o.R, t: [o.t[0] + Rs[0] - s[0], o.t[1] + Rs[1] - s[1]] } as Op); });
          if (!equalSets(shifted, g.alle)) continue;
          // Werte knapp unter 1 (innerhalb der Toleranz der Erkennung) als 0, aber nur, wenn die
          // Operationen auch mit dem gerundeten Ursprung noch stimmen
          const u0 = (vec(cell, s).map(mod1) as Vec2);
          let u = (u0.map((x) => (1 - x < TOL ? 0 : x)) as Vec2);
          if (u.some((x, i) => x !== u0[i])) {
            const sr = vec(inv(cell), u);
            const vr = conv.map((o) => { const Rs = vec(o.R, sr); return ({ R: o.R, t: [o.t[0] + Rs[0] - sr[0], o.t[1] + Rs[1] - sr[1]] } as Op); });
            if (!equalSets(vr, g.alle)) u = u0;
          }
          const dist = distanceToLattice(u);
          // bei gleichem Abstand: kleinere Koordinaten zuerst, damit die Wahl eindeutig ist
          const front = (x: Vec2, y: Vec2) => (Math.abs(x[0] - y[0]) > 1e-9 ? x[0] < y[0] : x[1] < y[1] - 1e-9);
          if (!best || dist < best.dist - 1e-9 || (Math.abs(dist - best.dist) <= 1e-9 && front(u, best.origin))) best = { origin: u, dist };
        }
      }
      if (best) {
        // Ergebnis in der gegebenen Zelle
        const { origin } = best;
        const Zi = inv(cell);
        const points = st.points.map((q) => {
          const x = vec(Zi, [q.p[0] - origin[0], q.p[1] - origin[1]]);
          return { p: (x.map(mod1) as Vec2), art: q.art };
        });
        return {
          symbol: d.symbol, gruppe: d, ordering: g.ordering, system: sys,
          a: cart([cell[0][0], cell[1][0]]), b: cart([cell[0][1], cell[1][1]]),
          zelle: cell, origin, points, primitive: T.length,
        };
      }
    }
  }
  return null;
}
