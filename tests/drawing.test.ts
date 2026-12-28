// Drawing: metric, view, assignment of the lines to the viewing directions, panels without errors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/plane-groups.ts';
import { group } from '../src/symmetry.ts';
import {
  metric, cart, fractionOf, cartMatrix, view, viewDirection, elementsInRange, panelA, panelB, images, objectScale, explaining, stepActs,
  degrees,
} from '../src/drawing.ts';
import { startState, LATTICE_START } from '../src/state.ts';
import { there } from './helpers.ts';
import { ita2006 } from './ita2006.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { Colors } from '../src/drawing.ts';
import type { AppState } from '../src/state.ts';

/** Colours without fc3, fc4 (the panels need them only in explanations). */
const COLORS: Colors = ({
  paper: '#fff', ink: '#000', muted: '#666', line: '#ccc', field: '#888', accent: '#00f', accent2: '#f60', upper: '#036', crystal: '#9cf',
  dir: ['#a0a', '#0a0', '#aa0'],
} as Colors);
const nearby = (a: number, b: number, tol: number = 1e-9) => Math.abs(a - b) < tol;

test('metric: length of b is b/a, angle between a and b is γ; b points to the right', () => {
  for (const g of ([{ ba: 1, gamma: 90 }, { ba: 1.3, gamma: 90 }, { ba: 1, gamma: 120 }, { ba: 1.25, gamma: 105 }] as import('../src/drawing.ts').LatticeParams[])) {
    const M = metric(g);
    assert.ok(nearby(Math.hypot(...M.a), 1));
    assert.ok(nearby(Math.hypot(...M.b), g.ba));
    const cos = (M.a[0] * M.b[0] + M.a[1] * M.b[1]) / g.ba;
    assert.ok(nearby(Math.acos(cos) * 180 / Math.PI, g.gamma));
    assert.ok(M.b[0] > 0 && M.b[1] === 0);
    assert.ok(M.a[1] > 0, 'a points downwards');
  }
});

test('view: fractional coordinates ↔ pixels reversible', () => {
  const M = metric(({ ba: 1.25, gamma: 105 } as import('../src/drawing.ts').LatticeParams));
  const A = view(M, [-0.3, 0, 1.3, 1]);
  for (const p of ([[0, 0], [0.3, 0.7], [1, 1], [-0.2, 1.4]] as Vec2[])) {
    const q = A.fromImage(A.toImage(p));
    assert.ok(nearby(q[0], p[0]) && nearby(q[1], p[1]), String(p));
    const c = fractionOf(M, cart(M, p));
    assert.ok(nearby(c[0], p[0]) && nearby(c[1], p[1]));
  }
});

test('operations are isometries in the metric of their system (objects are not distorted)', () => {
  for (const d of PLANE_GROUPS) {
    const M = metric(LATTICE_START[d.system]);
    for (const op of group(d.symbol).all) {
      const C = cartMatrix(M, op.R);
      // CᵀC = I
      const s = (i: number, j: number) => C[0][i] * C[0][j] + C[1][i] * C[1][j];
      assert.ok(nearby(s(0, 0), 1, 1e-9) && nearby(s(1, 1), 1, 1e-9) && nearby(s(0, 1), 0, 1e-9), `${d.symbol}`);
    }
  }
});

test('viewing directions: lines at every place fit the full Hermann-Mauguin symbol', () => {
  // full symbol: centring, rotation, then one place each for the 2nd and 3rd viewing direction
  for (const d of PLANE_GROUPS) {
    if (d.system === 'oblique') continue;
    const char = d.lang.slice(2).split('');
    const { lines } = elementsInRange(group(d.symbol), 1);
    for (const pos of [2, 3]) {
      const c = char[pos - 2] ?? '1';
      const here = lines.filter((l) => viewDirection(d.system, l.normal) === pos);
      if (c === 'm') assert.ok(here.some((l) => l.kind === 'mirror'), `${d.symbol}: mirror line at place ${pos}`);
      if (c === 'g') assert.ok(here.length > 0 && here.every((l) => l.kind === 'glide'), `${d.symbol}: only glide lines at place ${pos}`);
      if (c === '1') assert.equal(here.length, 0, `${d.symbol}: no line at place ${pos}`);
    }
  }
});

test('panels: valid SVG without NaN for all groups and options', () => {
  for (const d of PLANE_GROUPS) {
    for (const opt of [{}, { cells: 2, au: true, form: 'comma', patternElements: true, colors: false }]) {
      const z: AppState = { ...startState(), group: d.symbol, ...opt };
      const a = panelA(d.symbol, z, COLORS).svg;
      const b = panelB(d.symbol, z, COLORS).svg;
      for (const s of [a, b]) {
        assert.ok(!/NaN|undefined|Infinity/.test(s), `${d.symbol}: ${JSON.stringify(opt)}`);
        assert.equal((s.match(/</g) || []).length > 5, true);
      }
      // as many objects as images in the cell (with margin)
      const n = images(group(d.symbol), z.point, 0, z.cells).length;
      // comma: circles in the paper colour in the group of the objects (radius depending on the scale, objectScale)
      const groupObjects = (a.match(/<g class="objects">(.*?)<\/g>/) || ['', ''])[1];
      const objects = z.form === 'comma' ? (groupObjects.match(new RegExp(`<circle [^>]*fill="${COLORS.paper}"`, 'g')) || []).length : (a.match(/<polygon [^>]*fill-opacity="0.85"/g) || []).length;
      assert.equal(objects, n, `${d.symbol}: objects in panel A`);
    }
  }
});

test('images: as many in the cell as the multiplicity of the general position', () => {
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol);
    const inside_ = images(g, [0.123, 0.317], 0, 1, 0).filter((b) => b.point.every((v) => v >= 0 && v < 1));
    assert.equal(inside_.length, g.wyckoff[0].n, d.symbol);
  }
});

test('start object: the ring follows the object also in the second cell (review PR #2)', async () => {
  const { startPlace } = await import('../src/drawing.ts');
  assert.deepEqual(startPlace([1.3, 0.4], 2), [1.3, 0.4]);
  const r = startPlace([1.3, 0.4], 1);
  assert.ok(Math.abs(r[0] - 0.3) < 1e-12 && r[1] === 0.4);
  const z: AppState = { ...startState(), group: 'p2', cells: 2, point: [1.3, 0.4] };
  const { svg, view: A } = panelA('p2', z, COLORS);
  const [x, y] = A.toImage([1.3, 0.4]);
  const m = there(svg.match(/class="initial" cx="([\d.]+)" cy="([\d.]+)"/));
  assert.ok(Math.abs(Number(m[1]) - x) < 0.01 && Math.abs(Number(m[2]) - y) < 0.01);
});

test('asymmetric unit: all conditions together give exactly the area of ITA (all 17 groups)', async () => {
  const { range, area } = await import('../src/asymmetric-unit.ts');
  const { PLANE_GROUPS } = await import('../src/plane-groups.ts');
  const { group } = await import('../src/symmetry.ts');
  for (const d of PLANE_GROUPS) {
    const b = group(d.symbol).aeConditions;
    const poly = range(b.flatMap((x) => x.halfPlanes));
    // area = cell area / number of operations per cell, and equal to the area of the corners
    assert.ok(Math.abs(area(poly) - 1 / group(d.symbol).order) < 1e-9, `${d.symbol}: ${area(poly)}`);
    assert.ok(Math.abs(area(poly) - area(ita2006(d.symbol).corners)) < 1e-9, d.symbol);
    // every corner of ITA lies on the calculated region and vice versa
    for (const e of ita2006(d.symbol).corners) assert.ok(b.every((x) => x.halfPlanes.every(([cx, cy, c0]) => cx * e[0] + cy * e[1] + c0 > -1e-9)), `${d.symbol}: corner ${e}`);
    // each single condition allows more than all together (otherwise it alone would already be the unit)
    if (b.length > 1) for (const x of b) assert.ok(area(range(x.halfPlanes, [-1, -1, 2, 2])) > area(poly) + 1e-9, `${d.symbol}: ${x.text}`);
  }
});

test('asymmetric unit: chosen conditions in panel A and in the link address', async () => {
  const { panelA } = await import('../src/drawing.ts');
  const { startState, hashOf, applyHash, checkState } = await import('../src/state.ts');
  const F: Colors = { paper: '#fff', ink: '#000', muted: '#666', line: '#ccc', field: '#888', accent: '#00f', accent2: '#f60', upper: '#036', crystal: '#9cf', dir: ['#a0a', '#0a0', '#aa0'], fc3: '#0aa', fc4: '#e80' };
  const z = { ...startState(), group: 'p4mm', aeParts: [2] };
  const svg = panelA('p4mm', z, F).svg;
  assert.match(svg, /class="au-parts"><polygon/);
  assert.equal((there(svg.match(/class="au-parts-bounds">.*?<\/g>/))[0].match(/<line/g) || []).length, 1, 'x ≤ y: one boundary line');
  assert.ok(svg.indexOf('au-parts-bounds') > svg.indexOf('class="elements'), 'boundaries above the elements');
  assert.match(hashOf(z), /aup=2/);
  const z2 = startState();
  applyHash(z2, '#m=group&g=p4mm&aup=2,0,9,2');
  assert.deepEqual(z2.aeParts, [0, 2]);
  applyHash(z2, '#m=group&g=p4mm&aup=x');
  assert.deepEqual(z2.aeParts, []);
  // the group determines which numbers exist: p2mm has two conditions, p4mm three, p3m1 four
  for (const [g, num_] of ([['p2mm', 2], ['p4mm', 3], ['p3m1', 4]] as [string, number][])) {
    const link = startState();
    applyHash(link, `#m=group&g=${g}&aup=0,1,2,3,4`);
    assert.deepEqual(link.aeParts, [0, 1, 2, 3].slice(0, num_), `link ${g}`);
    const storage = checkState({ ...startState(), group: g, aeParts: [0, 1, 2, 3, 4] });
    assert.deepEqual(storage.aeParts, [0, 1, 2, 3].slice(0, num_), `storage ${g}`);
  }
});

test('images around the cell (as ITA): groups around corners complete, view larger', async () => {
  const { images, NEIGHBOUR_MARGIN, panelA } = await import('../src/drawing.ts');
  const { group } = await import('../src/symmetry.ts');
  const { startState, hashOf, applyHash } = await import('../src/state.ts');
  const F = { paper: '#fff', ink: '#000', muted: '#666', line: '#ccc', field: '#888', accent: '#00f', accent2: '#f60', upper: '#036', crystal: '#9cf', dir: ['#a0a', '#0a0', '#aa0'], fc3: '#0aa', fc4: '#e80' };
  const g = group('p4mm');
  const b = images(g, [0.12, 0.31], 0, 1, NEIGHBOUR_MARGIN).map((x) => x.point);
  // the 8 images around the origin (site symmetry 4mm of the corner), also those outside the cell
  for (const [x, y] of [[0.12, 0.31], [-0.12, 0.31], [0.12, -0.31], [-0.12, -0.31], [0.31, 0.12], [-0.31, 0.12], [0.31, -0.12], [-0.31, -0.12]]) {
    assert.ok(b.some((q) => Math.abs(q[0] - x) < 1e-9 && Math.abs(q[1] - y) < 1e-9), `(${x}, ${y})`);
  }
  const num_ = (svg: string) => (svg.match(/class="objects">.*?<\/g>/s)?.[0].match(/<circle|<path|<polygon/g) || []).length;
  const from_ = panelA('p4mm', { ...startState(), group: 'p4mm', form: 'comma' }, F);
  const an = panelA('p4mm', { ...startState(), group: 'p4mm', form: 'comma', orbit: true }, F);
  assert.ok(num_(an.svg) > num_(from_.svg), 'more images');
  assert.ok(an.view.s < from_.view.s, 'cell drawn smaller');
  // link address
  const z = { ...startState(), orbit: true };
  assert.match(hashOf(z), /orbit=1/);
  const z2 = startState(); applyHash(z2, '#m=group&g=p4mm&orbit=1');
  assert.equal(z2.orbit, true);
  assert.doesNotMatch(hashOf(startState()), /orbit/);
});

test('pattern as wallpaper: same scale and objects of the same size as without wallpaper', () => {
  const z = startState(); z.group = 'p4gm';
  const without = panelB('p4gm', z, COLORS);
  const with_ = panelB('p4gm', { ...z, wallpaper: true }, COLORS);
  assert.equal(with_.view.s, without.view.s);
  const zoom = panelB('p4gm', { ...z, zoomB: 2 }, COLORS);
  assert.ok(Math.abs(zoom.view.s / without.view.s - 2) < 1e-9);
});

/** Length of the pole of the first flag in the SVG (image points); in panel A in the group of the objects. */
function rod(svg: string) {
  const m = /<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/.exec(svg);
  assert.ok(m, 'flag found');
  return Math.hypot(Number(m[3]) - Number(m[1]), Number(m[4]) - Number(m[2]));
}

test('object in the lattice: in panel A and B (pattern) in the same proportion to the cell as a drawing', () => {
  for (const [g, opt] of ([
    ['p4', {}], ['p2mm', {}], ['p1', {}], ['p6mm', {}], ['p31m', {}], ['p4', { cells: 2 }], ['p4gm', { zoomB: 1.76, objectSize: 1.6 }],
    ['p2', { objectSize: 3 }], ['p4mm', { zoomA: 2 }], ['p2gg', { orbit: true }],
  ] as [string, Partial<AppState>][])) {
    const z = { ...startState(), group: g, elements: false, patternElements: false, ...opt };
    const a = panelA(g, z, COLORS); const b = panelB(g, z, COLORS);
    const inA = rod((/<g class="objects">(.*?)<\/g>/.exec(a.svg) || ['', ''])[1]) / a.view.s;
    const inB = rod(b.svg) / b.view.s;
    // coordinates rounded to 2 places: deviation at most a few per mille
    assert.ok(Math.abs(inA / inB - 1) < 5e-3, `${g} ${JSON.stringify(opt)}: A ${inA}, B ${inB}`);
  }
});

test('object in the pattern: 0.8 · k · zoom · size pixels per pixel', () => {
  for (const g of ['p4', 'p2mm', 'p1', 'p6', 'p2gg']) for (const zoomB of [0.5, 1, 1.76]) for (const og of [0.5, 1, 2.65]) for (const k of [1, 1.15]) {
    const z = { ...startState(), group: g, zoomB, objectSize: og };
    // also lattices with b/a < 1: the equality depends on max(|a|, |b|) = max(1, b/a)
    if (g === 'p1') z.lattice = { ...z.lattice, oblique: { ba: 0.8, gamma: degrees(75) } };
    if (g === 'p2mm') z.lattice = { ...z.lattice, rectangular: { ba: 0.6, gamma: degrees(90) } };
    const { view: A } = panelB(g, z, COLORS, { k });
    const M = metric(z.lattice[group(g).data.system]);
    assert.ok(nearby(objectScale(M, A, og, k), 0.8 * k * zoomB * og, 1e-9), `${g} zoom ${zoomB} og ${og} k ${k}`);
  }
});

test('object in panel A: the margin suffices for an object with its foot on the cell edge (all groups, size up to 3)', () => {
  for (const d of PLANE_GROUPS) for (const og of [0.5, 1, 2, 3]) for (const cells of [1, 2]) {
    const z = { ...startState(), group: d.symbol, objectSize: og, cells: cells };
    const { view: A } = panelA(d.symbol, z, COLORS);
    const M = metric(z.lattice[group(d.symbol).data.system]);
    const corners = ([[0, 0], [cells, 0], [0, cells], [cells, cells]] as Vec2[]).map((p) => A.toImage(p));
    const xs = corners.map((q) => q[0]); const ys = corners.map((q) => q[1]);
    const edge = Math.min(Math.min(...xs), 520 - Math.max(...xs), Math.min(...ys), 520 - Math.max(...ys));
    assert.ok(edge >= 30 * objectScale(M, A, og) - 1e-6, `${d.symbol} og ${og} cells ${cells}: margin ${edge}`);
  }
});

test('zoom: panel A exactly zoom times as large as without, also with a large object (#162)', () => {
  for (const [g, og] of ([['p4', 1], ['p6', 1], ['p2mm', 3], ['p31m', 0.5]] as [string, number][])) {
    for (const zoomA of [2, 5]) {
      const z = { ...startState(), group: g, objectSize: og };
      const without = panelA(g, z, COLORS).view.s; const with_ = panelA(g, { ...z, zoomA }, COLORS).view.s;
      assert.ok(nearby(with_ / without, zoomA, 1e-9), `${g} og ${og}: ${with_ / without}`);
    }
  }
  // centre: without specification the object, otherwise the specified one (inside the whole view)
  const z = { ...startState(), group: 'p4', zoomA: 4 };
  const q = panelA('p4', z, COLORS, { centre: [0.5, 0.5] }).view.toImage([0.5, 0.5]);
  assert.ok(nearby(q[0], 260, 1e-6) && nearby(q[1], 260, 1e-6), `${q}`);
});

test('explanations in the symmetry framework: object of fixed size, no own drawing, zoom rests', () => {
  const basis = { ...startState(), group: 'p4', aeFill: true, zoomA: 2 };
  for (const opt of ([{ step: 2 }, { buildUp: 1 }, { derivation: true }, { derivation: true, explain: '4;1/2,1/2' }] as Partial<AppState>[])) {
    const z = { ...basis, ...opt };
    assert.ok(explaining(z), JSON.stringify(opt));
    const a = panelA('p4', z, COLORS, { k: 1.4 });
    // zoom rests: section as without zoom
    assert.equal(a.zoom, 1, JSON.stringify(opt));
    assert.ok(nearby(a.view.s, panelA('p4', { ...z, zoomA: 1 }, COLORS, { k: 1.4 }).view.s), JSON.stringify(opt));
    // object in fixed size (k), own drawing not in the framework but in the pattern
    assert.equal(a.scaleObject, 1.4, JSON.stringify(opt));
    assert.ok(!a.svg.includes('class="drawing"'), `${JSON.stringify(opt)}: drawing in the framework`);
  }
  assert.ok(panelB('p4', { ...basis, step: 2 }, COLORS).svg.includes('class="drawing"'), 'drawing in the pattern');
  // without explanation: drawing there, zoom in effect, object in the lattice
  const normal = panelA('p4', basis, COLORS);
  assert.ok(!explaining(basis) && normal.zoom === 2 && normal.scaleObject > 1.5 && normal.svg.includes('class="drawing"'));
  // “origin of the elements” has no effect without symmetry elements
  assert.ok(!explaining({ ...basis, derivation: true, elements: false }));
  // unknown element: no explanation; panel A does not draw an element without “origin of the elements”
  assert.equal(panelA('p4', { ...basis, derivation: true, explain: '4;1/3,0' }, COLORS).explanation, null);
  const without = panelA('p4', { ...basis, explain: '4;1/2,1/2' }, COLORS);
  assert.ok(without.explanation === null && without.zoom === 2 && without.svg.includes('class="drawing"'));
  // without symmetry elements “origin of the elements” rests: the chosen element is not drawn (guide 5.2)
  assert.equal(panelA('p4', { ...basis, derivation: true, explain: '4;1/2,1/2', elements: false }, COLORS).explanation, null);
  assert.notEqual(panelA('p4', { ...basis, derivation: true, explain: '4;1/2,1/2' }, COLORS).explanation, null);
});

test('step by step: only takes effect with an object', () => {
  const z = { ...startState(), group: 'p4mm', step: 2 };
  assert.ok(stepActs(z));
  assert.ok(!stepActs({ ...z, object: false }) && !stepActs({ ...z, step: 0 }));
  assert.ok(panelA('p4mm', z, COLORS).svg.includes('class="step-overlay"'));
});
