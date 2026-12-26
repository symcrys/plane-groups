// Die frühere Rechnung der App (bis zur Umstellung auf symcrys, src/symmetrie.ts und src/asymmetrie.ts): Art und
// Schreibweise der Operationen, Symmetrieelemente, Lagesymmetrie, Bahnen und Bedingungen der asymmetrischen Einheit.
// Sie bleibt als unabhängige Gegenprobe zu symcrys in den Tests (GUIDE.md, „Rechenkern symcrys“); die App selbst nutzt
// sie nicht mehr. Sie läuft über `g.alle`, das inzwischen aus symcrys kommt; dass es gleich der Abschrift der ITA 2006
// ist, prüft der erste Test in tests/kern.test.ts.
//
// Dazu die Regel des Einrastens (lageRegel), unabhängig von symcrys aus der Abschrift der ITA 2006 gerechnet.

import { SYMMETRIERICHTUNGEN } from '../src/ebenengruppen.ts';
import { anwenden, bruch, clipLinie, linieText, mod1 } from '../src/symmetrie.ts';
import { gitterperiode, liesOp } from './hilfen.ts';

import type { Vec2, Mat2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Gruppe, Op, Art, Drehpunkt, Linie } from '../src/symmetrie.ts';
import type { Abschrift } from './ita2006.ts';
import type { Bedingung, Linear } from '../src/asymmetrie.ts';

const TOL_EXAKT = 1e-9;
const matVec = (A: Mat2, v: Vec2): Vec2 => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
const det = (A: Mat2) => A[0][0] * A[1][1] - A[0][1] * A[1][0];
const nahe = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) < tol;
const parallel = (u: Vec2, v: Vec2) => nahe(u[0] * v[1] - u[1] * v[0], 0);
const drehZaehligkeit = (R: Mat2) => ({ 2: 1, '-2': 2, '-1': 3, 0: 4, 1: 6 } as Record<number, number>)[Math.round(R[0][0] + R[1][1])];
const abstandModGitter = (p: Vec2, q: Vec2) => {
  const d0 = p[0] - q[0]; const d1 = p[1] - q[1];
  return Math.max(Math.abs(d0 - Math.round(d0)), Math.abs(d1 - Math.round(d1)));
};

/** Kleinster ganzzahliger Vektor in Richtung v (Vorzeichen: erste von 0 verschiedene Komponente positiv). */
function primitiv(v: Vec2): Vec2 {
  const a = Math.round(v[0]); const b = Math.round(v[1]);
  const ggt: (x: number, y: number) => number = (x, y) => (y === 0 ? Math.abs(x) : ggt(y, x % y));
  const g = ggt(a, b) || 1;
  let d: Vec2 = [a / g, b / g];
  if (d[0] < 0 || (d[0] === 0 && d[1] < 0)) d = [-d[0], -d[1]];
  return [d[0] + 0, d[1] + 0]; // −0 vermeiden
}

/** Nicht verschwindende Spalte einer 2×2-Matrix (für Rang 1). */
function spalte(M: Mat2): Vec2 {
  if (!nahe(M[0][0], 0) || !nahe(M[1][0], 0)) return [M[0][0], M[1][0]];
  return [M[0][1], M[1][1]];
}

/** Löst (I − R)·p = s für eine Drehung (eindeutiger Fixpunkt). */
function fixpunkt(R: Mat2, s: Vec2): Vec2 {
  const A: Mat2 = [[1 - R[0][0], -R[0][1]], [-R[1][0], 1 - R[1][1]]];
  const d = det(A);
  return [(A[1][1] * s[0] - A[0][1] * s[1]) / d, (-A[1][0] * s[0] + A[0][0] * s[1]) / d];
}

/** Art einer Operation (ITA Abschn. 11.1.2), frühere Rechnung von art(). */
export function artBisher(op: Op): Art {
  const { R, t } = op;
  if (nahe(det(R), 1)) {
    const n = drehZaehligkeit(R);
    if (n === 1) return nahe(t[0], 0) && nahe(t[1], 0) ? { art: '1' } : { art: 't', t: [...t] };
    const sinn = n === 2 ? '' : (R[1][0] > 0 ? '+' : '-');
    return { art: 'dreh', n, sinn, punkt: fixpunkt(R, t) };
  }
  // Spiegelung: R² = I. Richtung der Linie: Eigenvektor zu +1 (Spalte von R + I),
  // Normale: Eigenvektor zu −1 (Spalte von R − I). Gleitkomponente w = (t + R·t)/2.
  const richtung = primitiv(spalte([[R[0][0] + 1, R[0][1]], [R[1][0], R[1][1] + 1]]));
  const normale = primitiv(spalte([[R[0][0] - 1, R[0][1]], [R[1][0], R[1][1] - 1]]));
  const Rt = matVec(R, t);
  const w: Vec2 = [(t[0] + Rt[0]) / 2, (t[1] + Rt[1]) / 2];
  const s = [t[0] - w[0], t[1] - w[1]]; // (I − R)·p = s, s ist parallel zur Normalen
  // Punkt auf der Linie: p = λ·m mit (I − R)·m = 2m für m ∥ Normale
  const m = normale;
  const lam = Math.abs(m[0]) > Math.abs(m[1]) ? s[0] / (2 * m[0]) : s[1] / (2 * m[1]);
  const punkt: Vec2 = [lam * m[0], lam * m[1]];
  const gleitet = !nahe(w[0], 0) || !nahe(w[1], 0);
  return { art: gleitet ? 'gleit' : 'spiegel', richtung, normale, punkt, gleit: w };
}

const EPS = 1e-6;

/** Symmetrieelemente in der Elementarzelle, frühere Rechnung von elemente(). */
export function elementeBisher(g: Gruppe): { drehpunkte: Drehpunkt[], linien: Linie[] } {
  const drehpunkte: Drehpunkt[] = [];
  // Linien im Aufbau: Spiegelung und Gleitung auf derselben Linie werden gesammelt, die Art erst am Schluss bestimmt
  const gesammelt: { punkt: Vec2, richtung: Vec2, normale: Vec2, strecke: [Vec2, Vec2], spiegel: boolean, gleitet: Vec2 | null }[] = [];
  for (const op of g.alle) {
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const o: Op = { R: op.R, t: [op.t[0] + i, op.t[1] + j] };
      const a = artBisher(o);
      if (a.art === 'dreh') {
        const p = a.punkt;
        if (p[0] < -EPS || p[0] > 1 + EPS || p[1] < -EPS || p[1] > 1 + EPS) continue;
        const da = drehpunkte.find((d) => nahe(d.punkt[0], p[0]) && nahe(d.punkt[1], p[1]));
        if (da) da.n = Math.max(da.n, a.n);
        else drehpunkte.push({ punkt: [p[0] + 0, p[1] + 0], n: a.n });
      } else if (a.art === 'spiegel' || a.art === 'gleit') {
        const strecke = clipLinie(a.punkt, a.richtung);
        if (!strecke || (nahe(strecke[0][0], strecke[1][0]) && nahe(strecke[0][1], strecke[1][1]))) continue;
        // Gleitkomponente modulo der Gitterperiode entlang der Linie
        const d = a.richtung;
        const per = gitterperiode(g, d);
        const mu = (Math.abs(d[0]) > Math.abs(d[1]) ? a.gleit[0] / d[0] : a.gleit[1] / d[1]) / per;
        const istSpiegel = nahe(mu - Math.round(mu), 0);
        const gleit: Vec2 = istSpiegel ? [0, 0] : [d[0] * per / 2, d[1] * per / 2];
        // gleiche Linie? (Normale gleich, Punkt auf der Linie)
        const e = [-d[1], d[0]];
        const c = e[0] * a.punkt[0] + e[1] * a.punkt[1];
        const da = gesammelt.find((l) => l.richtung[0] === d[0] && l.richtung[1] === d[1]
          && nahe(e[0] * l.punkt[0] + e[1] * l.punkt[1], c));
        if (da) {
          if (istSpiegel) da.spiegel = true; else da.gleitet = gleit;
        } else {
          gesammelt.push({ punkt: a.punkt, richtung: d, normale: a.normale, strecke,
            spiegel: istSpiegel, gleitet: istSpiegel ? null : gleit });
        }
      }
    }
  }
  // Spiegellinie hat Vorrang (eine Gleitung auf derselben Linie folgt dann aus einer Gittertranslation)
  const linien = gesammelt.map(({ richtung, normale, strecke, spiegel, gleitet }) => ({
    punkt: [(strecke[0][0] + strecke[1][0]) / 2, (strecke[0][1] + strecke[1][1]) / 2],
    richtung, normale, strecke,
    art: spiegel ? 'spiegel' : 'gleit',
    gleit: spiegel ? [0, 0] : (gleitet as Vec2),
  } as Linie));
  return { drehpunkte, linien };
}

/**
 * Abstand (grösste Abweichung je Koordinate) des Punktes p von der nächsten Stelle { M·q + c + n }, n im Gitter.
 */
export function abstandZurLage(M: Mat2, c: Vec2, p: Vec2) {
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
export function lageRegel(ita: Abschrift, p: Vec2, tol: number): string[] {
  const zentr = ita.zentrierung ?? [[0, 0]];
  const nah = ita.wyckoff.map((w) => ({
    b: w.b, n: w.n,
    d: Math.min(...w.koord.flatMap((k) => zentr.map((z) => { const o = liesOp(k); return abstandZurLage(o.R, [o.t[0] + z[0], o.t[1] + z[1]], p); }))),
  })).filter((x) => x.d < tol);
  const n = Math.min(...nah.map((x) => x.n));
  const d = Math.min(...nah.filter((x) => x.n === n).map((x) => x.d));
  return nah.filter((x) => x.n === n && x.d < d + 1e-9).map((x) => x.b);
}

/** Operationen der Gruppe, die p festhalten (mit passender ganzzahliger Translation). */
export function stabilisatorBisher(g: Gruppe, p: Vec2, tol = TOL_EXAKT): Op[] {
  const out: Op[] = [];
  for (const op of g.alle) {
    const q = anwenden(op, p);
    if (abstandModGitter(q, p) >= tol) continue;
    out.push({ R: op.R, t: [op.t[0] - Math.round(q[0] - p[0]), op.t[1] - Math.round(q[1] - p[1])] });
  }
  return out;
}

/**
 * Orientiertes Symbol der Lagesymmetrie (ITA 2006, Abschn. 2.2.12), aus dem Stabilisator abgeleitet.
 */
export function lagesymbolBisher(g: Gruppe, stab: readonly Op[]) {
  if (stab.length === 1) return '1';
  const system = g.daten.system;
  const drehungen = stab.filter((o) => nahe(det(o.R), 1));
  const n = Math.max(...drehungen.map((o) => drehZaehligkeit(o.R)));
  if (system === 'schiefwinklig') return String(n);
  const normalen = stab.filter((o) => nahe(det(o.R), -1)).map((o) => (artBisher(o) as Extract<Art, { normale: Vec2 }>).normale);
  let s = n > 1 ? String(n) : '.';
  for (const menge of SYMMETRIERICHTUNGEN[system]) {
    const mitSpiegel = menge.filter((r) => normalen.some((nv) => parallel(nv, r)));
    if (mitSpiegel.length === 0) { s += '.'; continue; }
    const bahnen: Vec2[] = [];
    for (const r of mitSpiegel) {
      if (bahnen.some((b) => drehungen.some((o) => parallel(matVec(o.R, b), r)))) continue;
      bahnen.push(r);
    }
    s += 'm'.repeat(bahnen.length);
  }
  return s;
}

/** Bahn von p: alle äquivalenten Punkte in [0, 1)², ohne Doppelte. */
export function bahnBisher(g: Gruppe, p: Vec2, tol = TOL_EXAKT): Vec2[] {
  const out: Vec2[] = [];
  for (const op of g.alle) {
    const q = (anwenden(op, p).map(mod1) as Vec2);
    if (!out.some((r) => abstandModGitter(r, q) < tol)) out.push(q);
  }
  return out;
}

/** Operation wie in ITA „Symmetry operations“, frühere Rechnung von beschreibe(): „2 0,0“, „4+ 0,0“, „m 1/4,y“, „a x,0“, „g(1/2,1/2) x,x“. */
export function beschreibeBisher(op: Op) {
  const a = artBisher(op);
  if (a.art === '1') return '1';
  if (a.art === 't') return `t(${bruch(a.t[0])},${bruch(a.t[1])})`;
  if (a.art === 'dreh') return `${a.n}${a.sinn} ${bruch(a.punkt[0])},${bruch(a.punkt[1])}`;
  const ort = linieText(a.punkt, a.richtung);
  if (a.art === 'spiegel') return `m ${ort}`;
  const [w0, w1] = a.gleit;
  if (nahe(w1, 0) && nahe(Math.abs(w0), 1 / 2)) return `a ${ort}`;
  if (nahe(w0, 0) && nahe(Math.abs(w1), 1 / 2)) return `b ${ort}`;
  return `g(${bruch(w0)},${bruch(w1)}) ${ort}`;
}

/** Lineare Ausdrücke in x und y lesen: „1/2 − x“, „(1 + y)/2“, „2y“, „x/2“ → [cx, cy, c0]. */
function linear(text: string): Linear {
  const t = text.replace(/−/g, '-').replace(/\s+/g, '');
  let i = 0;
  const plus: (a: Linear, b: Linear, k?: number) => Linear = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
  const mal: (a: Linear, k: number) => Linear = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const zahl = () => {
    const m = /^\d+(\.\d+)?/.exec(t.slice(i));
    if (!m) throw new Error(`Zahl erwartet in „${text}“`);
    i += m[0].length; return Number(m[0]);
  };
  const faktor = (): Linear => {
    if (t[i] === '(') { i++; const e = summe(); if (t[i++] !== ')') throw new Error(`„)“ fehlt in „${text}“`); return e; }
    if (t[i] === 'x') { i++; return [1, 0, 0]; }
    if (t[i] === 'y') { i++; return [0, 1, 0]; }
    const k = zahl();
    if (t[i] === 'x' || t[i] === 'y' || t[i] === '(') return mal(faktor(), k); // 2y, 2(…)
    return [0, 0, k];
  };
  const produkt = () => {
    let e = faktor();
    while (t[i] === '/') { i++; e = mal(e, 1 / zahl()); }
    return e;
  };
  function summe(): Linear {
    let vz = 1;
    if (t[i] === '-') { vz = -1; i++; } else if (t[i] === '+') i++;
    let e = mal(produkt(), vz);
    while (t[i] === '+' || t[i] === '-') { const k = t[i++] === '+' ? 1 : -1; e = plus(e, produkt(), k); }
    return e;
  }
  const e = summe();
  if (i !== t.length) throw new Error(`Unerwartet „${t.slice(i)}“ in „${text}“`);
  return e;
}

/** Seite einer Ungleichung: ein Ausdruck oder min(a, b) als Liste von Ausdrücken. */
function seite(text: string) {
  const m = /^\s*min\((.*)\)\s*$/.exec(text);
  if (!m) return [linear(text)];
  // Komma auf oberster Klammerebene trennt die Argumente
  let tiefe = 0; let k = -1;
  for (let j = 0; j < m[1].length; j++) {
    if (m[1][j] === '(') tiefe++; else if (m[1][j] === ')') tiefe--; else if (m[1][j] === ',' && tiefe === 0) k = j;
  }
  return [linear(m[1].slice(0, k)), linear(m[1].slice(k + 1))];
}

/**
 * Bedingungen der asymmetrischen Einheit, frühere Rechnung aus dem Text der ITA: je Teil zwischen „;“ der Text und die Halbebenen
 * [cx, cy, c0] mit cx·x + cy·y + c0 ≥ 0. „L ≤ M ≤ R“ ergibt zwei, „y ≤ min(a, b)“ zwei Halbebenen.
 */
export function bedingungenBisher(text: string): Bedingung[] {
  return text.split(';').map((s) => s.trim()).filter(Boolean).map((teil) => {
    const glieder = teil.split('≤');
    const halbebenen: Linear[] = [];
    for (let j = 0; j + 1 < glieder.length; j++) {
      const [l] = seite(glieder[j]);
      for (const r of seite(glieder[j + 1])) halbebenen.push([r[0] - l[0], r[1] - l[1], r[2] - l[2]]);
    }
    return { text: teil, halbebenen };
  });
}
