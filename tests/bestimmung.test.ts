// Symmetrie einer Struktur bestimmen (src/bestimmung.ts): Strukturen aus allen 17 Ebenengruppen
// erzeugen und wiedererkennen, auch mit verschobenem Ursprung, anderer Zelle und gedrehtem Bild
// (Konzept §8). Dazu das Dreiecksbeispiel (Konzept §3.2), auch mit Spitzen entlang a.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/ebenengruppen.ts';
import { group, applyTo, pointOnPosition, pos } from '../src/symmetrie.ts';
import { determine } from '../src/bestimmung.ts';
import { LATTICE_START } from '../src/zustand.ts';
import { metric } from '../src/zeichnung.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Determination, StructureData } from '../src/bestimmung.ts';
import type { PlaneGroup } from '../src/ebenengruppen.ts';
/** Struktur, wie die Tests sie aufschreiben (Gittervektoren und Lagen als Zahlenpaare). */
export type TestStructure = { a: number[], b: number[], points: readonly { p: number[], art: string }[] };

/** bestimme() mit den Strukturen der Tests; die Tests erwarten ein Ergebnis. */
const determined = (st: TestStructure) => (determine((st as StructureData)) as Determination);

/** Motiv ohne eigene Symmetrie: drei Punkte verschiedener Art um p (Bruchkoordinaten). */
const motif = (p: Vec2): { p: Vec2, art: string }[] => [{ d: [0, 0], art: 'A' }, { d: [0.031, 0.007], art: 'B' }, { d: [-0.004, 0.043], art: 'C' }].map((m) => ({ p: [p[0] + m.d[0], p[1] + m.d[1]], art: m.art }));

/** Struktur der Gruppe g: Motiv in allgemeiner Lage, dazu isotrope Punkte auf speziellen Lagen. */
function structure(id: string): TestStructure {
  const g = group(id);
  const d = (PLANE_GROUPS.find((x) => x.symbol === id) as PlaneGroup);
  const M = metric(LATTICE_START[d.system]);
  const points: { p: Vec2, art: string }[] = [];
  for (const op of g.alle) for (const m of motif([0.137, 0.291])) points.push({ p: applyTo(op, m.p), art: m.art });
  // eine spezielle Lage mit eigener Art (falls vorhanden): Bahn eines Punktes auf ihr
  const w = group(d.symbol).wyckoff[group(d.symbol).wyckoff.length - 1];
  if (w !== group(d.symbol).wyckoff[0]) {
    const s = pointOnPosition(g, w.b, [0.21, 0.37]);
    for (const op of g.alle) points.push({ p: applyTo(op, s), art: 'W' });
  }
  return { a: M.a, b: M.b, points };
}

/** Andere Zelle (ganzzahlige Matrix U, Spalten = neue a, b), Ursprung um o verschoben, gedreht. */
function converted(st: TestStructure, U: number[][], o: number[], angle: number): TestStructure {
  const c = Math.cos(angle); const s = Math.sin(angle);
  const rot = (v: number[]) => [c * v[0] - s * v[1], s * v[0] + c * v[1]];
  const newA = [U[0][0] * st.a[0] + U[1][0] * st.b[0], U[0][0] * st.a[1] + U[1][0] * st.b[1]];
  const newB = [U[0][1] * st.a[0] + U[1][1] * st.b[0], U[0][1] * st.a[1] + U[1][1] * st.b[1]];
  const d = U[0][0] * U[1][1] - U[0][1] * U[1][0];
  const Ui = [[U[1][1] / d, -U[0][1] / d], [-U[1][0] / d, U[0][0] / d]];
  // Punkte in der neuen Zelle: x' = U⁻¹ (x − o); alle Gitterbilder in der neuen Zelle sammeln
  const points: { p: number[], art: string }[] = [];
  for (const q of st.points) for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const v = [q.p[0] + i - o[0], q.p[1] + j - o[1]];
    const x = [Ui[0][0] * v[0] + Ui[0][1] * v[1], Ui[1][0] * v[0] + Ui[1][1] * v[1]];
    if (x.every((z) => z >= -1e-9 && z < 1 - 1e-9)) points.push({ p: x, art: q.art });
  }
  return { a: rot(newA), b: rot(newB), points };
}

for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: wiedererkannt, auch mit anderem Ursprung, anderer Zelle und gedreht`, () => {
    const st = structure(d.symbol);
    const r0 = determined(st);
    assert.equal(r0?.symbol, d.symbol, 'Standardaufstellung');
    assert.equal(r0.ordering, group(d.symbol).ordering);
    for (const [U, o, w] of ([
      [[[1, 0], [0, 1]], [0.173, 0.411], 0.7],
      [[[1, 1], [0, 1]], [0.05, 0.62], -1.1],
      [[[0, 1], [1, 0]], [0.33, 0.29], 2.0], // Achsen vertauscht
      [[[2, 1], [1, 1]], [0.71, 0.13], 0.3],
    ] as [number[][], number[], number][])) {
      const r = determined(converted(st, U, o, w));
      assert.equal(r?.symbol, d.symbol, `U = ${JSON.stringify(U)}`);
      // die konventionelle Zelle hat dieselbe Metrik wie die ursprüngliche (bis auf Vorzeichen)
      const l = (v: number[]) => Math.hypot(...v);
      assert.ok(Math.abs(Math.abs(r.a[0] * r.b[1] - r.a[1] * r.b[0]) - Math.abs(st.a[0] * st.b[1] - st.a[1] * st.b[0])) < 1e-6, 'Fläche');
      assert.deepEqual([l(r.a), l(r.b)].map((x) => x.toFixed(6)).sort(), [l(st.a), l(st.b)].map((x) => x.toFixed(6)).sort());
    }
  });
}

// Der Buchstabe kann sich ändern: ITA erlaubt gleichwertige Ursprünge (z. B. jeden Drehpunkt in
// p2), mit denen die Lagen a–d die Buchstaben tauschen. Gleich bleiben Zähligkeit und Lagesymmetrie.
test('Spezielle Lage: Die Punkte der Art W sitzen nach der Bestimmung auf einer gleichwertigen Lage', () => {
  for (const d of PLANE_GROUPS) {
    const w = group(d.symbol).wyckoff[group(d.symbol).wyckoff.length - 1];
    if (w === group(d.symbol).wyckoff[0]) continue;
    const r = determined(converted(structure(d.symbol), [[1, 0], [0, 1]], [0.3, 0.6], 0));
    const p = (r.points.find((q) => q.art === 'W') as { p: Vec2 }).p;
    const l = pos(group(d.symbol), p, 1e-6);
    assert.equal(l.zaehligkeit, w.n, d.symbol);
    assert.equal(l.symbol, w.sym, d.symbol);
  }
});

/** Dreieck mit Spiegellinie entlang der Spitze: Spitze in Richtung r (±b oder ±a). */
const triangle = (c: number[], r: number[], art: string = '') => {
  const q = [-r[1], r[0]]; // quer zur Spitze
  return [
    { p: [c[0] - 0.08 * q[0] - 0.06 * r[0], c[1] - 0.08 * q[1] - 0.06 * r[1]], art: `E${art}` },
    { p: [c[0] + 0.08 * q[0] - 0.06 * r[0], c[1] + 0.08 * q[1] - 0.06 * r[1]], art: `E${art}` },
    { p: [c[0] + 0.1 * r[0], c[1] + 0.1 * r[1]], art: `S${art}` },
  ];
};

test('Dreiecksbeispiel (Konzept §3.2): pm → cm → p2mg, Spitzen entlang b', () => {
  const a = [1, 0]; const b = [0, 1.35];
  const level = (centrePoint: number[], art: string) => determined({ a, b, points: [...triangle([0, 0], [0, 1]), ...triangle([0.5, 0.5], centrePoint, art)] });
  assert.equal(level([0, 1], '2').symbol, 'pm', 'Stufe 1: zentrales Dreieck andersfarbig');
  assert.equal(level([0, 1], '').symbol, 'cm', 'Stufe 2: gleiche Farbe, gleiche Richtung');
  const s3 = level([0, -1], '');
  assert.equal(s3.symbol, 'p2mg', 'Stufe 3: Spitze im Zentrum umgekehrt');
  // die Dreiecke liegen auf 2c (¼, y; ¾, −y), Lagesymmetrie .m.
  const g = group('p2mg');
  const centre = s3.points.filter((q) => q.art === 'S');
  assert.ok(centre.every((q) => Math.abs(q.p[0] - 0.25) < 1e-6 || Math.abs(q.p[0] - 0.75) < 1e-6), 'Spitzen auf x = ¼ bzw. ¾');
  void g;
});

test('Dreiecksbeispiel mit Spitzen entlang a: dieselben Gruppen, Achsen vertauscht', () => {
  const a = [1.35, 0]; const b = [0, 1];
  const level = (centrePoint: number[], art: string) => determined({ a, b, points: [...triangle([0, 0], [1, 0]), ...triangle([0.5, 0.5], centrePoint, art)] });
  for (const [z, art, symbol] of ([[[1, 0], '2', 'pm'], [[1, 0], '', 'cm'], [[-1, 0], '', 'p2mg']] as [number[], string, string][])) {
    const r = level(z, art);
    assert.equal(r.symbol, symbol);
    // konventionelle Achse a liegt nun entlang der gegebenen b (Spiegellinie ⊥ a nach ITA)
    assert.ok(Math.abs(r.zelle[0][0]) < 1e-9, `${symbol}: a′ = ±b`);
  }
});

test('Leeres Gitter mit einem Punkt: Holoedrie (p2, p2mm, c2mm, p4mm, p6mm)', () => {
  const one = [{ p: [0, 0], art: 'A' }];
  const c = Math.cos((105 * Math.PI) / 180); const s = Math.sin((105 * Math.PI) / 180);
  assert.equal(determined({ a: [1, 0], b: [1.25 * c, 1.25 * s], points: one }).symbol, 'p2');
  assert.equal(determined({ a: [1, 0], b: [0, 1.35], points: one }).symbol, 'p2mm');
  assert.equal(determined({ a: [1, 0], b: [0, 1.35], points: [...one, { p: [0.5, 0.5], art: 'A' }] }).symbol, 'c2mm');
  assert.equal(determined({ a: [1, 0], b: [0, 1], points: one }).symbol, 'p4mm');
  assert.equal(determined({ a: [1, 0], b: [-0.5, Math.sqrt(3) / 2], points: one }).symbol, 'p6mm');
  // rhombisches Gitter (gleich lange Vektoren, 70°) ist zentriert rechteckig
  const w = (70 * Math.PI) / 180;
  assert.equal(determined({ a: [1, 0], b: [Math.cos(w), Math.sin(w)], points: one }).symbol, 'c2mm');
});
