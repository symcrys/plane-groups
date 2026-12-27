// Zeichnung: Metrik, Ansicht, Zuordnung der Linien zu den Blickrichtungen, Tafeln ohne Fehler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/ebenengruppen.ts';
import { group } from '../src/symmetrie.ts';
import {
  metric, cart, fractionOf, cartMatrix, view, viewDirection, elementsInRange, panelA, panelB, images, objectScale, explaining, stepActs,
  degrees,
} from '../src/zeichnung.ts';
import { startState, LATTICE_START } from '../src/zustand.ts';
import { there } from './hilfen.ts';
import { ita2006 } from './ita2006.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Colors } from '../src/zeichnung.ts';
import type { AppState } from '../src/zustand.ts';

/** Farben ohne fc3, fc4 (die Tafeln brauchen sie nur in Erklärungen). */
const COLORS: Colors = ({
  paper: '#fff', ink: '#000', muted: '#666', line: '#ccc', accent: '#00f', accent2: '#f60', upper: '#036', crystal: '#9cf',
  dir: ['#a0a', '#0a0', '#aa0'],
} as Colors);
const nearby = (a: number, b: number, tol: number = 1e-9) => Math.abs(a - b) < tol;

test('Metrik: Länge von b ist b/a, Winkel zwischen a und b ist γ; b zeigt nach rechts', () => {
  for (const g of ([{ ba: 1, gamma: 90 }, { ba: 1.3, gamma: 90 }, { ba: 1, gamma: 120 }, { ba: 1.25, gamma: 105 }] as import('../src/zeichnung.ts').LatticeParams[])) {
    const M = metric(g);
    assert.ok(nearby(Math.hypot(...M.a), 1));
    assert.ok(nearby(Math.hypot(...M.b), g.ba));
    const cos = (M.a[0] * M.b[0] + M.a[1] * M.b[1]) / g.ba;
    assert.ok(nearby(Math.acos(cos) * 180 / Math.PI, g.gamma));
    assert.ok(M.b[0] > 0 && M.b[1] === 0);
    assert.ok(M.a[1] > 0, 'a zeigt nach unten');
  }
});

test('Ansicht: Bruchkoordinaten ↔ Bildpunkte umkehrbar', () => {
  const M = metric(({ ba: 1.25, gamma: 105 } as import('../src/zeichnung.ts').LatticeParams));
  const A = view(M, [-0.3, 0, 1.3, 1]);
  for (const p of ([[0, 0], [0.3, 0.7], [1, 1], [-0.2, 1.4]] as Vec2[])) {
    const q = A.fromImage(A.toImage(p));
    assert.ok(nearby(q[0], p[0]) && nearby(q[1], p[1]), String(p));
    const c = fractionOf(M, cart(M, p));
    assert.ok(nearby(c[0], p[0]) && nearby(c[1], p[1]));
  }
});

test('Operationen sind in der Metrik ihres Systems Isometrien (Objekte werden nicht verzerrt)', () => {
  for (const d of PLANE_GROUPS) {
    const M = metric(LATTICE_START[d.system]);
    for (const op of group(d.symbol).alle) {
      const C = cartMatrix(M, op.R);
      // CᵀC = I
      const s = (i: number, j: number) => C[0][i] * C[0][j] + C[1][i] * C[1][j];
      assert.ok(nearby(s(0, 0), 1, 1e-9) && nearby(s(1, 1), 1, 1e-9) && nearby(s(0, 1), 0, 1e-9), `${d.symbol}`);
    }
  }
});

test('Blickrichtungen: Linien an jeder Stelle passen zum vollständigen Hermann-Mauguin-Symbol', () => {
  // vollständiges Symbol: Zentrierung, Drehung, dann je eine Stelle für die 2. und 3. Blickrichtung
  for (const d of PLANE_GROUPS) {
    if (d.system === 'schiefwinklig') continue;
    const char = d.lang.slice(2).split('');
    const { lines } = elementsInRange(group(d.symbol), 1);
    for (const pos of [2, 3]) {
      const c = char[pos - 2] ?? '1';
      const here = lines.filter((l) => viewDirection(d.system, l.normale) === pos);
      if (c === 'm') assert.ok(here.some((l) => l.art === 'spiegel'), `${d.symbol}: Spiegellinie an Stelle ${pos}`);
      if (c === 'g') assert.ok(here.length > 0 && here.every((l) => l.art === 'gleit'), `${d.symbol}: nur Gleitspiegellinien an Stelle ${pos}`);
      if (c === '1') assert.equal(here.length, 0, `${d.symbol}: keine Linie an Stelle ${pos}`);
    }
  }
});

test('Tafeln: für alle Gruppen und Optionen gültiges SVG ohne NaN', () => {
  for (const d of PLANE_GROUPS) {
    for (const opt of [{}, { zellen: 2, ae: true, form: 'komma', musterElemente: true, farben: false }]) {
      const z: AppState = { ...startState(), gruppe: d.symbol, ...opt };
      const a = panelA(d.symbol, z, COLORS).svg;
      const b = panelB(d.symbol, z, COLORS).svg;
      for (const s of [a, b]) {
        assert.ok(!/NaN|undefined|Infinity/.test(s), `${d.symbol}: ${JSON.stringify(opt)}`);
        assert.equal((s.match(/</g) || []).length > 5, true);
      }
      // so viele Objekte wie Bilder in der Zelle (mit Rand)
      const n = images(group(d.symbol), z.punkt, 0, z.zellen).length;
      // Komma: Kreise in Papierfarbe in der Gruppe der Objekte (Radius je nach Massstab, objektMassstab)
      const groupObjects = (a.match(/<g class="objekte">(.*?)<\/g>/) || ['', ''])[1];
      const objects = z.form === 'komma' ? (groupObjects.match(new RegExp(`<circle [^>]*fill="${COLORS.paper}"`, 'g')) || []).length : (a.match(/<polygon [^>]*fill-opacity="0.85"/g) || []).length;
      assert.equal(objects, n, `${d.symbol}: Objekte in Tafel A`);
    }
  }
});

test('Bilder: in der Zelle so viele wie die Zähligkeit der allgemeinen Lage', () => {
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol);
    const inside_ = images(g, [0.123, 0.317], 0, 1, 0).filter((b) => b.punkt.every((v) => v >= 0 && v < 1));
    assert.equal(inside_.length, g.wyckoff[0].n, d.symbol);
  }
});

test('Ausgangsobjekt: Ring folgt dem Objekt auch in der zweiten Zelle (Review PR #2)', async () => {
  const { startPlace } = await import('../src/zeichnung.ts');
  assert.deepEqual(startPlace([1.3, 0.4], 2), [1.3, 0.4]);
  const r = startPlace([1.3, 0.4], 1);
  assert.ok(Math.abs(r[0] - 0.3) < 1e-12 && r[1] === 0.4);
  const z: AppState = { ...startState(), gruppe: 'p2', zellen: 2, punkt: [1.3, 0.4] };
  const { svg, view: A } = panelA('p2', z, COLORS);
  const [x, y] = A.toImage([1.3, 0.4]);
  const m = there(svg.match(/class="ausgang" cx="([\d.]+)" cy="([\d.]+)"/));
  assert.ok(Math.abs(Number(m[1]) - x) < 0.01 && Math.abs(Number(m[2]) - y) < 0.01);
});

test('Asymmetrische Einheit: alle Bedingungen zusammen ergeben genau die Fläche der ITA (alle 17 Gruppen)', async () => {
  const { range, area } = await import('../src/asymmetrie.ts');
  const { PLANE_GROUPS } = await import('../src/ebenengruppen.ts');
  const { group } = await import('../src/symmetrie.ts');
  for (const d of PLANE_GROUPS) {
    const b = group(d.symbol).aeConditions;
    const poly = range(b.flatMap((x) => x.halfPlanes));
    // Fläche = Zellfläche / Zahl der Operationen je Zelle, und gleich der Fläche der Ecken
    assert.ok(Math.abs(area(poly) - 1 / group(d.symbol).ordering) < 1e-9, `${d.symbol}: ${area(poly)}`);
    assert.ok(Math.abs(area(poly) - area(ita2006(d.symbol).corners)) < 1e-9, d.symbol);
    // jede Ecke der ITA liegt auf dem berechneten Bereich und umgekehrt
    for (const e of ita2006(d.symbol).corners) assert.ok(b.every((x) => x.halfPlanes.every(([cx, cy, c0]) => cx * e[0] + cy * e[1] + c0 > -1e-9)), `${d.symbol}: Ecke ${e}`);
    // jede einzelne Bedingung lässt mehr zu als alle zusammen (sonst wäre sie allein schon die Einheit)
    if (b.length > 1) for (const x of b) assert.ok(area(range(x.halfPlanes, [-1, -1, 2, 2])) > area(poly) + 1e-9, `${d.symbol}: ${x.text}`);
  }
});

test('Asymmetrische Einheit: gewählte Bedingungen in Tafel A und in der Link-Adresse', async () => {
  const { panelA } = await import('../src/zeichnung.ts');
  const { startState, hashOf, applyHash, checkState } = await import('../src/zustand.ts');
  const F: Colors = { paper: '#fff', ink: '#000', muted: '#666', line: '#ccc', accent: '#00f', accent2: '#f60', upper: '#036', crystal: '#9cf', dir: ['#a0a', '#0a0', '#aa0'], fc3: '#0aa', fc4: '#e80' };
  const z = { ...startState(), gruppe: 'p4mm', aeParts: [2] };
  const svg = panelA('p4mm', z, F).svg;
  assert.match(svg, /class="ae-teile"><polygon/);
  assert.equal((there(svg.match(/class="ae-teile-grenzen">.*?<\/g>/))[0].match(/<line/g) || []).length, 1, 'x ≤ y: eine Grenzlinie');
  assert.ok(svg.indexOf('ae-teile-grenzen') > svg.indexOf('class="elemente'), 'Grenzen über den Elementen');
  assert.match(hashOf(z), /aet=2/);
  const z2 = startState();
  applyHash(z2, '#m=eg&g=p4mm&aet=2,0,9,2');
  assert.deepEqual(z2.aeParts, [0, 2]);
  applyHash(z2, '#m=eg&g=p4mm&aet=x');
  assert.deepEqual(z2.aeParts, []);
  // Die Gruppe bestimmt, welche Nummern es gibt: p2mm hat zwei Bedingungen, p4mm drei, p3m1 vier
  for (const [g, num_] of ([['p2mm', 2], ['p4mm', 3], ['p3m1', 4]] as [string, number][])) {
    const link = startState();
    applyHash(link, `#m=eg&g=${g}&aet=0,1,2,3,4`);
    assert.deepEqual(link.aeParts, [0, 1, 2, 3].slice(0, num_), `Link ${g}`);
    const storage = checkState({ ...startState(), gruppe: g, aeParts: [0, 1, 2, 3, 4] });
    assert.deepEqual(storage.aeParts, [0, 1, 2, 3].slice(0, num_), `Speicher ${g}`);
  }
});

test('Bilder rund um die Zelle (wie ITA): Gruppen um Ecken vollständig, Ansicht grösser', async () => {
  const { images, NEIGHBOUR_MARGIN, panelA } = await import('../src/zeichnung.ts');
  const { group } = await import('../src/symmetrie.ts');
  const { startState, hashOf, applyHash } = await import('../src/zustand.ts');
  const F = { paper: '#fff', ink: '#000', muted: '#666', line: '#ccc', accent: '#00f', accent2: '#f60', upper: '#036', crystal: '#9cf', dir: ['#a0a', '#0a0', '#aa0'], fc3: '#0aa', fc4: '#e80' };
  const g = group('p4mm');
  const b = images(g, [0.12, 0.31], 0, 1, NEIGHBOUR_MARGIN).map((x) => x.punkt);
  // die 8 Bilder um den Ursprung (Lagesymmetrie 4mm der Ecke), auch die ausserhalb der Zelle
  for (const [x, y] of [[0.12, 0.31], [-0.12, 0.31], [0.12, -0.31], [-0.12, -0.31], [0.31, 0.12], [-0.31, 0.12], [0.31, -0.12], [-0.31, -0.12]]) {
    assert.ok(b.some((q) => Math.abs(q[0] - x) < 1e-9 && Math.abs(q[1] - y) < 1e-9), `(${x}, ${y})`);
  }
  const num_ = (svg: string) => (svg.match(/class="objekte">.*?<\/g>/s)?.[0].match(/<circle|<path|<polygon/g) || []).length;
  const from_ = panelA('p4mm', { ...startState(), gruppe: 'p4mm', form: 'komma' }, F);
  const an = panelA('p4mm', { ...startState(), gruppe: 'p4mm', form: 'komma', orbit: true }, F);
  assert.ok(num_(an.svg) > num_(from_.svg), 'mehr Bilder');
  assert.ok(an.view.s < from_.view.s, 'Zelle kleiner gezeichnet');
  // Link-Adresse
  const z = { ...startState(), orbit: true };
  assert.match(hashOf(z), /orbit=1/);
  const z2 = startState(); applyHash(z2, '#m=eg&g=p4mm&orbit=1');
  assert.equal(z2.orbit, true);
  assert.doesNotMatch(hashOf(startState()), /orbit/);
});

test('Muster als Tapete: gleicher Massstab und gleich grosse Objekte wie ohne Tapete', () => {
  const z = startState(); z.gruppe = 'p4gm';
  const without = panelB('p4gm', z, COLORS);
  const with_ = panelB('p4gm', { ...z, tapete: true }, COLORS);
  assert.equal(with_.view.s, without.view.s);
  const zoom = panelB('p4gm', { ...z, zoomB: 2 }, COLORS);
  assert.ok(Math.abs(zoom.view.s / without.view.s - 2) < 1e-9);
});

/** Länge der Stange des ersten Fähnchens im SVG (Bildpunkte); in Tafel A in der Gruppe der Objekte. */
function rod(svg: string) {
  const m = /<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/.exec(svg);
  assert.ok(m, 'Fähnchen gefunden');
  return Math.hypot(Number(m[3]) - Number(m[1]), Number(m[4]) - Number(m[2]));
}

test('Objekt im Gitter: in Tafel A und B (Muster) im selben Verhältnis zur Zelle wie eine Zeichnung', () => {
  for (const [g, opt] of ([
    ['p4', {}], ['p2mm', {}], ['p1', {}], ['p6mm', {}], ['p31m', {}], ['p4', { zellen: 2 }], ['p4gm', { zoomB: 1.76, objectSize: 1.6 }],
    ['p2', { objectSize: 3 }], ['p4mm', { zoomA: 2 }], ['p2gg', { orbit: true }],
  ] as [string, Partial<AppState>][])) {
    const z = { ...startState(), gruppe: g, elemente: false, musterElemente: false, ...opt };
    const a = panelA(g, z, COLORS); const b = panelB(g, z, COLORS);
    const inA = rod((/<g class="objekte">(.*?)<\/g>/.exec(a.svg) || ['', ''])[1]) / a.view.s;
    const inB = rod(b.svg) / b.view.s;
    // Koordinaten auf 2 Stellen gerundet: Abweichung höchstens wenige Promille
    assert.ok(Math.abs(inA / inB - 1) < 5e-3, `${g} ${JSON.stringify(opt)}: A ${inA}, B ${inB}`);
  }
});

test('Objekt im Muster: 0,8 · k · Vergrösserung · Grösse Bildpunkte je Bildpunkt', () => {
  for (const g of ['p4', 'p2mm', 'p1', 'p6', 'p2gg']) for (const zoomB of [0.5, 1, 1.76]) for (const og of [0.5, 1, 2.65]) for (const k of [1, 1.15]) {
    const z = { ...startState(), gruppe: g, zoomB, objectSize: og };
    // auch Gitter mit b/a < 1: die Gleichheit hängt an max(|a|, |b|) = max(1, b/a)
    if (g === 'p1') z.gitter = { ...z.gitter, schiefwinklig: { ba: 0.8, gamma: degrees(75) } };
    if (g === 'p2mm') z.gitter = { ...z.gitter, rechteckig: { ba: 0.6, gamma: degrees(90) } };
    const { view: A } = panelB(g, z, COLORS, { k });
    const M = metric(z.gitter[group(g).data.system]);
    assert.ok(nearby(objectScale(M, A, og, k), 0.8 * k * zoomB * og, 1e-9), `${g} zoom ${zoomB} og ${og} k ${k}`);
  }
});

test('Objekt in Tafel A: Rand reicht für ein Objekt mit dem Fuss auf dem Zellrand (alle Gruppen, Grösse bis 3)', () => {
  for (const d of PLANE_GROUPS) for (const og of [0.5, 1, 2, 3]) for (const cells of [1, 2]) {
    const z = { ...startState(), gruppe: d.symbol, objectSize: og, zellen: cells };
    const { view: A } = panelA(d.symbol, z, COLORS);
    const M = metric(z.gitter[group(d.symbol).data.system]);
    const corners = ([[0, 0], [cells, 0], [0, cells], [cells, cells]] as Vec2[]).map((p) => A.toImage(p));
    const xs = corners.map((q) => q[0]); const ys = corners.map((q) => q[1]);
    const edge = Math.min(Math.min(...xs), 520 - Math.max(...xs), Math.min(...ys), 520 - Math.max(...ys));
    assert.ok(edge >= 30 * objectScale(M, A, og) - 1e-6, `${d.symbol} og ${og} zellen ${cells}: Rand ${edge}`);
  }
});

test('Zoom: Tafel A genau zoom-mal so gross wie ohne, auch mit grossem Objekt (#162)', () => {
  for (const [g, og] of ([['p4', 1], ['p6', 1], ['p2mm', 3], ['p31m', 0.5]] as [string, number][])) {
    for (const zoomA of [2, 5]) {
      const z = { ...startState(), gruppe: g, objectSize: og };
      const without = panelA(g, z, COLORS).view.s; const with_ = panelA(g, { ...z, zoomA }, COLORS).view.s;
      assert.ok(nearby(with_ / without, zoomA, 1e-9), `${g} og ${og}: ${with_ / without}`);
    }
  }
  // Mitte: ohne Angabe das Objekt, sonst die angegebene (im Innern der ganzen Ansicht)
  const z = { ...startState(), gruppe: 'p4', zoomA: 4 };
  const q = panelA('p4', z, COLORS, { centre: [0.5, 0.5] }).view.toImage([0.5, 0.5]);
  assert.ok(nearby(q[0], 260, 1e-6) && nearby(q[1], 260, 1e-6), `${q}`);
});

test('Erklärungen im Symmetriegerüst: Objekt in fester Grösse, keine eigene Zeichnung, Zoom ruht', () => {
  const basis = { ...startState(), gruppe: 'p4', aeFuell: true, zoomA: 2 };
  for (const opt of ([{ schritt: 2 }, { aufbau: 1 }, { herkunft: true }, { herkunft: true, erkl: '4;1/2,1/2' }] as Partial<AppState>[])) {
    const z = { ...basis, ...opt };
    assert.ok(explaining(z), JSON.stringify(opt));
    const a = panelA('p4', z, COLORS, { k: 1.4 });
    // Zoom ruht: Ausschnitt wie ohne Zoom
    assert.equal(a.zoom, 1, JSON.stringify(opt));
    assert.ok(nearby(a.view.s, panelA('p4', { ...z, zoomA: 1 }, COLORS, { k: 1.4 }).view.s), JSON.stringify(opt));
    // Objekt in fester Grösse (k), eigene Zeichnung nicht im Gerüst, aber im Muster
    assert.equal(a.scaleObject, 1.4, JSON.stringify(opt));
    assert.ok(!a.svg.includes('class="zeichnung"'), `${JSON.stringify(opt)}: Zeichnung im Gerüst`);
  }
  assert.ok(panelB('p4', { ...basis, schritt: 2 }, COLORS).svg.includes('class="zeichnung"'), 'Zeichnung im Muster');
  // ohne Erklärung: Zeichnung da, Zoom wirkt, Objekt im Gitter
  const normal = panelA('p4', basis, COLORS);
  assert.ok(!explaining(basis) && normal.zoom === 2 && normal.scaleObject > 1.5 && normal.svg.includes('class="zeichnung"'));
  // „Herkunft der Elemente“ ohne Symmetrieelemente wirkt nicht
  assert.ok(!explaining({ ...basis, herkunft: true, elemente: false }));
  // unbekanntes Element: keine Erklärung; ein Element ohne „Herkunft der Elemente“ zeichnet Tafel A nicht
  assert.equal(panelA('p4', { ...basis, herkunft: true, erkl: '4;1/3,0' }, COLORS).erklaerung, null);
  const without = panelA('p4', { ...basis, erkl: '4;1/2,1/2' }, COLORS);
  assert.ok(without.erklaerung === null && without.zoom === 2 && without.svg.includes('class="zeichnung"'));
  // ohne Symmetrieelemente ruht „Herkunft der Elemente“: das gewählte Element wird nicht gezeichnet (Leitfaden 5.2)
  assert.equal(panelA('p4', { ...basis, herkunft: true, erkl: '4;1/2,1/2', elemente: false }, COLORS).erklaerung, null);
  assert.notEqual(panelA('p4', { ...basis, herkunft: true, erkl: '4;1/2,1/2' }, COLORS).erklaerung, null);
});

test('Schritt für Schritt: wirkt nur mit Objekt', () => {
  const z = { ...startState(), gruppe: 'p4mm', schritt: 2 };
  assert.ok(stepActs(z));
  assert.ok(!stepActs({ ...z, objekt: false }) && !stepActs({ ...z, schritt: 0 }));
  assert.ok(panelA('p4mm', z, COLORS).svg.includes('class="schritte"'));
});
