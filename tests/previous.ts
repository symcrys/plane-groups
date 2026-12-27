// Die frühere Rechnung der App (bis zur Umstellung auf symcrys, src/symmetry.ts und src/asymmetric-unit.ts): Art und
// Schreibweise der Operationen, Symmetrieelemente, Lagesymmetrie, Bahnen und Bedingungen der asymmetrischen Einheit.
// Sie bleibt als unabhängige Gegenprobe zu symcrys in den Tests (GUIDE.md, „Rechenkern symcrys“); die App selbst nutzt
// sie nicht mehr. Sie läuft über `g.alle`, das inzwischen aus symcrys kommt; dass es gleich der Abschrift der ITA 2006
// ist, prüft der erste Test in tests/core.test.ts.
//
// Dazu die Regel des Einrastens (lageRegel), unabhängig von symcrys aus der Abschrift der ITA 2006 gerechnet.

import { SYMMETRY_DIRECTIONS } from '../src/plane-groups.ts';
import { applyTo, fraction, clipLinie, lineText, mod1 } from '../src/symmetry.ts';
import { latticePeriod, readOp } from './helpers.ts';

import type { Vec2, Mat2 } from 'crystallography-shared/js/types.ts';
import type { Group, Op, Kind, RotationPoint, Line } from '../src/symmetry.ts';
import type { Transcript } from './ita2006.ts';
import type { Condition, Linear } from '../src/asymmetric-unit.ts';

const TOL_EXACT = 1e-9;
const matVec = (A: Mat2, v: Vec2): Vec2 => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
const det = (A: Mat2) => A[0][0] * A[1][1] - A[0][1] * A[1][0];
const nearby = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) < tol;
const parallel = (u: Vec2, v: Vec2) => nearby(u[0] * v[1] - u[1] * v[0], 0);
const rotFoldness = (R: Mat2) => ({ 2: 1, '-2': 2, '-1': 3, 0: 4, 1: 6 } as Record<number, number>)[Math.round(R[0][0] + R[1][1])];
const distanceModLattice = (p: Vec2, q: Vec2) => {
  const d0 = p[0] - q[0]; const d1 = p[1] - q[1];
  return Math.max(Math.abs(d0 - Math.round(d0)), Math.abs(d1 - Math.round(d1)));
};

/** Kleinster ganzzahliger Vektor in Richtung v (Vorzeichen: erste von 0 verschiedene Komponente positiv). */
function primitive(v: Vec2): Vec2 {
  const a = Math.round(v[0]); const b = Math.round(v[1]);
  const gcd: (x: number, y: number) => number = (x, y) => (y === 0 ? Math.abs(x) : gcd(y, x % y));
  const g = gcd(a, b) || 1;
  let d: Vec2 = [a / g, b / g];
  if (d[0] < 0 || (d[0] === 0 && d[1] < 0)) d = [-d[0], -d[1]];
  return [d[0] + 0, d[1] + 0]; // −0 vermeiden
}

/** Nicht verschwindende Spalte einer 2×2-Matrix (für Rang 1). */
function column(M: Mat2): Vec2 {
  if (!nearby(M[0][0], 0) || !nearby(M[1][0], 0)) return [M[0][0], M[1][0]];
  return [M[0][1], M[1][1]];
}

/** Löst (I − R)·p = s für eine Drehung (eindeutiger Fixpunkt). */
function fixedPoint(R: Mat2, s: Vec2): Vec2 {
  const A: Mat2 = [[1 - R[0][0], -R[0][1]], [-R[1][0], 1 - R[1][1]]];
  const d = det(A);
  return [(A[1][1] * s[0] - A[0][1] * s[1]) / d, (-A[1][0] * s[0] + A[0][0] * s[1]) / d];
}

/** Art einer Operation (ITA Abschn. 11.1.2), frühere Rechnung von art(). */
export function kindSoFar(op: Op): Kind {
  const { R, t } = op;
  if (nearby(det(R), 1)) {
    const n = rotFoldness(R);
    if (n === 1) return nearby(t[0], 0) && nearby(t[1], 0) ? { art: '1' } : { art: 't', t: [...t] };
    const sense = n === 2 ? '' : (R[1][0] > 0 ? '+' : '-');
    return { art: 'dreh', n, sense, punkt: fixedPoint(R, t) };
  }
  // Spiegelung: R² = I. Richtung der Linie: Eigenvektor zu +1 (Spalte von R + I),
  // Normale: Eigenvektor zu −1 (Spalte von R − I). Gleitkomponente w = (t + R·t)/2.
  const direction = primitive(column([[R[0][0] + 1, R[0][1]], [R[1][0], R[1][1] + 1]]));
  const normal_ = primitive(column([[R[0][0] - 1, R[0][1]], [R[1][0], R[1][1] - 1]]));
  const Rt = matVec(R, t);
  const w: Vec2 = [(t[0] + Rt[0]) / 2, (t[1] + Rt[1]) / 2];
  const s = [t[0] - w[0], t[1] - w[1]]; // (I − R)·p = s, s ist parallel zur Normalen
  // Punkt auf der Linie: p = λ·m mit (I − R)·m = 2m für m ∥ Normale
  const m = normal_;
  const lam = Math.abs(m[0]) > Math.abs(m[1]) ? s[0] / (2 * m[0]) : s[1] / (2 * m[1]);
  const point: Vec2 = [lam * m[0], lam * m[1]];
  const glides = !nearby(w[0], 0) || !nearby(w[1], 0);
  return { art: glides ? 'gleit' : 'spiegel', richtung: direction, normale: normal_, punkt: point, gleit: w };
}

const EPS = 1e-6;

/** Symmetrieelemente in der Elementarzelle, frühere Rechnung von elemente(). */
export function elementsSoFar(g: Group): { drehpunkte: RotationPoint[], lines: Line[] } {
  const rotationPoints: RotationPoint[] = [];
  // Linien im Aufbau: Spiegelung und Gleitung auf derselben Linie werden gesammelt, die Art erst am Schluss bestimmt
  const collected: { punkt: Vec2, richtung: Vec2, normale: Vec2, segment: [Vec2, Vec2], spiegel: boolean, glides: Vec2 | null }[] = [];
  for (const op of g.alle) {
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const o: Op = { R: op.R, t: [op.t[0] + i, op.t[1] + j] };
      const a = kindSoFar(o);
      if (a.art === 'dreh') {
        const p = a.punkt;
        if (p[0] < -EPS || p[0] > 1 + EPS || p[1] < -EPS || p[1] > 1 + EPS) continue;
        const there = rotationPoints.find((d) => nearby(d.punkt[0], p[0]) && nearby(d.punkt[1], p[1]));
        if (there) there.n = Math.max(there.n, a.n);
        else rotationPoints.push({ punkt: [p[0] + 0, p[1] + 0], n: a.n });
      } else if (a.art === 'spiegel' || a.art === 'gleit') {
        const segment = clipLinie(a.punkt, a.richtung);
        if (!segment || (nearby(segment[0][0], segment[1][0]) && nearby(segment[0][1], segment[1][1]))) continue;
        // Gleitkomponente modulo der Gitterperiode entlang der Linie
        const d = a.richtung;
        const per = latticePeriod(g, d);
        const mu = (Math.abs(d[0]) > Math.abs(d[1]) ? a.gleit[0] / d[0] : a.gleit[1] / d[1]) / per;
        const isMirror = nearby(mu - Math.round(mu), 0);
        const glide: Vec2 = isMirror ? [0, 0] : [d[0] * per / 2, d[1] * per / 2];
        // gleiche Linie? (Normale gleich, Punkt auf der Linie)
        const e = [-d[1], d[0]];
        const c = e[0] * a.punkt[0] + e[1] * a.punkt[1];
        const there = collected.find((l) => l.richtung[0] === d[0] && l.richtung[1] === d[1]
          && nearby(e[0] * l.punkt[0] + e[1] * l.punkt[1], c));
        if (there) {
          if (isMirror) there.spiegel = true; else there.glides = glide;
        } else {
          collected.push({ punkt: a.punkt, richtung: d, normale: a.normale, segment,
            spiegel: isMirror, glides: isMirror ? null : glide });
        }
      }
    }
  }
  // Spiegellinie hat Vorrang (eine Gleitung auf derselben Linie folgt dann aus einer Gittertranslation)
  const lines = collected.map(({ richtung: direction, normale: normal_, segment, spiegel: mirror, glides }) => ({
    punkt: [(segment[0][0] + segment[1][0]) / 2, (segment[0][1] + segment[1][1]) / 2],
    richtung: direction, normale: normal_, segment,
    art: mirror ? 'spiegel' : 'gleit',
    gleit: mirror ? [0, 0] : (glides as Vec2),
  } as Line));
  return { drehpunkte: rotationPoints, lines };
}

/**
 * Abstand (grösste Abweichung je Koordinate) des Punktes p von der nächsten Stelle { M·q + c + n }, n im Gitter.
 */
export function distanceToPosition(M: Mat2, c: Vec2, p: Vec2) {
  const k = [0, 1].filter((i) => M[0][i] !== 0 || M[1][i] !== 0);
  if (k.length === 2) return 0;
  let best = Infinity;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const v0 = p[0] - c[0] - i; const v1 = p[1] - c[1] - j;
    if (k.length === 0) { best = Math.min(best, Math.max(Math.abs(v0), Math.abs(v1))); continue; }
    // Gerade λ·(m0, m1): max(|v0 − λ m0|, |v1 − λ m1|) ist stückweise linear; das Minimum liegt an einem Knick
    const m0 = M[0][k[0]]; const m1 = M[1][k[0]];
    for (const lam of [v0 / m0, v1 / m1, (v0 - v1) / (m0 - m1), (v0 + v1) / (m0 + m1)]) {
      if (Number.isFinite(lam)) best = Math.min(best, Math.max(Math.abs(v0 - lam * m0), Math.abs(v1 - lam * m1)));
    }
  }
  return best;
}

/**
 * Regel des Einrastens: Unter den Wyckoff-Lagen, die näher als tol sind (je Koordinate), die mit der kleinsten
 * Zähligkeit, unter gleichen die nächste. Gibt alle Lagen mit diesem Abstand zurück (bei Gleichstand mehrere).
 */
export function posRule(ita: Transcript, p: Vec2, tol: number): string[] {
  const centr = ita.zentrierung ?? [[0, 0]];
  const near = ita.wyckoff.map((w) => ({
    b: w.b, n: w.n,
    d: Math.min(...w.koord.flatMap((k) => centr.map((z) => { const o = readOp(k); return distanceToPosition(o.R, [o.t[0] + z[0], o.t[1] + z[1]], p); }))),
  })).filter((x) => x.d < tol);
  const n = Math.min(...near.map((x) => x.n));
  const d = Math.min(...near.filter((x) => x.n === n).map((x) => x.d));
  return near.filter((x) => x.n === n && x.d < d + 1e-9).map((x) => x.b);
}

/** Operationen der Gruppe, die p festhalten (mit passender ganzzahliger Translation). */
export function stabilizerSoFar(g: Group, p: Vec2, tol = TOL_EXACT): Op[] {
  const out: Op[] = [];
  for (const op of g.alle) {
    const q = applyTo(op, p);
    if (distanceModLattice(q, p) >= tol) continue;
    out.push({ R: op.R, t: [op.t[0] - Math.round(q[0] - p[0]), op.t[1] - Math.round(q[1] - p[1])] });
  }
  return out;
}

/**
 * Orientiertes Symbol der Lagesymmetrie (ITA 2006, Abschn. 2.2.12), aus dem Stabilisator abgeleitet.
 */
export function posSymbolSoFar(g: Group, stab: readonly Op[]) {
  if (stab.length === 1) return '1';
  const system = g.data.system;
  const rotations = stab.filter((o) => nearby(det(o.R), 1));
  const n = Math.max(...rotations.map((o) => rotFoldness(o.R)));
  if (system === 'schiefwinklig') return String(n);
  const normals = stab.filter((o) => nearby(det(o.R), -1)).map((o) => (kindSoFar(o) as Extract<Kind, { normale: Vec2 }>).normale);
  let s = n > 1 ? String(n) : '.';
  for (const set_ of SYMMETRY_DIRECTIONS[system]) {
    const withMirror = set_.filter((r) => normals.some((nv) => parallel(nv, r)));
    if (withMirror.length === 0) { s += '.'; continue; }
    const orbits: Vec2[] = [];
    for (const r of withMirror) {
      if (orbits.some((b) => rotations.some((o) => parallel(matVec(o.R, b), r)))) continue;
      orbits.push(r);
    }
    s += 'm'.repeat(orbits.length);
  }
  return s;
}

/** Bahn von p: alle äquivalenten Punkte in [0, 1)², ohne Doppelte. */
export function orbitSoFar(g: Group, p: Vec2, tol = TOL_EXACT): Vec2[] {
  const out: Vec2[] = [];
  for (const op of g.alle) {
    const q = (applyTo(op, p).map(mod1) as Vec2);
    if (!out.some((r) => distanceModLattice(r, q) < tol)) out.push(q);
  }
  return out;
}

/** Operation wie in ITA „Symmetry operations“, frühere Rechnung von beschreibe(): „2 0,0“, „4+ 0,0“, „m 1/4,y“, „a x,0“, „g(1/2,1/2) x,x“. */
export function describeSoFar(op: Op) {
  const a = kindSoFar(op);
  if (a.art === '1') return '1';
  if (a.art === 't') return `t(${fraction(a.t[0])},${fraction(a.t[1])})`;
  if (a.art === 'dreh') return `${a.n}${a.sense} ${fraction(a.punkt[0])},${fraction(a.punkt[1])}`;
  const place_ = lineText(a.punkt, a.richtung);
  if (a.art === 'spiegel') return `m ${place_}`;
  const [w0, w1] = a.gleit;
  if (nearby(w1, 0) && nearby(Math.abs(w0), 1 / 2)) return `a ${place_}`;
  if (nearby(w0, 0) && nearby(Math.abs(w1), 1 / 2)) return `b ${place_}`;
  return `g(${fraction(w0)},${fraction(w1)}) ${place_}`;
}

/** Lineare Ausdrücke in x und y lesen: „1/2 − x“, „(1 + y)/2“, „2y“, „x/2“ → [cx, cy, c0]. */
function linear(text: string): Linear {
  const t = text.replace(/−/g, '-').replace(/\s+/g, '');
  let i = 0;
  const plus: (a: Linear, b: Linear, k?: number) => Linear = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
  const times: (a: Linear, k: number) => Linear = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const num_ = () => {
    const m = /^\d+(\.\d+)?/.exec(t.slice(i));
    if (!m) throw new Error(`Zahl erwartet in „${text}“`);
    i += m[0].length; return Number(m[0]);
  };
  const factor = (): Linear => {
    if (t[i] === '(') { i++; const e = total_(); if (t[i++] !== ')') throw new Error(`„)“ fehlt in „${text}“`); return e; }
    if (t[i] === 'x') { i++; return [1, 0, 0]; }
    if (t[i] === 'y') { i++; return [0, 1, 0]; }
    const k = num_();
    if (t[i] === 'x' || t[i] === 'y' || t[i] === '(') return times(factor(), k); // 2y, 2(…)
    return [0, 0, k];
  };
  const product = () => {
    let e = factor();
    while (t[i] === '/') { i++; e = times(e, 1 / num_()); }
    return e;
  };
  function total_(): Linear {
    let vz = 1;
    if (t[i] === '-') { vz = -1; i++; } else if (t[i] === '+') i++;
    let e = times(product(), vz);
    while (t[i] === '+' || t[i] === '-') { const k = t[i++] === '+' ? 1 : -1; e = plus(e, product(), k); }
    return e;
  }
  const e = total_();
  if (i !== t.length) throw new Error(`Unerwartet „${t.slice(i)}“ in „${text}“`);
  return e;
}

/** Seite einer Ungleichung: ein Ausdruck oder min(a, b) als Liste von Ausdrücken. */
function page(text: string) {
  const m = /^\s*min\((.*)\)\s*$/.exec(text);
  if (!m) return [linear(text)];
  // Komma auf oberster Klammerebene trennt die Argumente
  let depth = 0; let k = -1;
  for (let j = 0; j < m[1].length; j++) {
    if (m[1][j] === '(') depth++; else if (m[1][j] === ')') depth--; else if (m[1][j] === ',' && depth === 0) k = j;
  }
  return [linear(m[1].slice(0, k)), linear(m[1].slice(k + 1))];
}

/**
 * Bedingungen der asymmetrischen Einheit, frühere Rechnung aus dem Text der ITA: je Teil zwischen „;“ der Text und die Halbebenen
 * [cx, cy, c0] mit cx·x + cy·y + c0 ≥ 0. „L ≤ M ≤ R“ ergibt zwei, „y ≤ min(a, b)“ zwei Halbebenen.
 */
export function conditionsSoFar(text: string): Condition[] {
  return text.split(';').map((s) => s.trim()).filter(Boolean).map((part) => {
    const members = part.split('≤');
    const halfPlanes: Linear[] = [];
    for (let j = 0; j + 1 < members.length; j++) {
      const [l] = page(members[j]);
      for (const r of page(members[j + 1])) halfPlanes.push([r[0] - l[0], r[1] - l[1], r[2] - l[2]]);
    }
    return { text: part, halfPlanes };
  });
}
