// Round-trip tests according to shared guide §9 (crystallography-common#63, #96): state → link → state, state → storage
// → state, old or damaged storage → valid state, reset the same before and after reloading. The expectations stand here
// independently of the code (fixed lists and ranges).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startState, hashOf, applyHash, fromStorage, storageState, structureStart, designStart, sizeFromSlider, sliderFromSize, SIZE_STEPS, STRUCTURE_RANGE } from '../src/state.ts';
import { PRESETS } from '../src/presets.ts';
import { degrees } from '../src/drawing.ts';
import { writtenOut } from '../src/orbits.ts';
import { structureSymmetry } from '../src/structure.ts';
import { readFileSync } from 'node:fs';

import type { AppState } from '../src/state.ts';

// recorded independently of the code: the 17 symbols, systems with fixed values, ranges of the sliders
const SYMBOL_SET = ['p1', 'p2', 'pm', 'pg', 'cm', 'p2mm', 'p2mg', 'p2gg', 'c2mm', 'p4', 'p4mm', 'p4gm', 'p3', 'p3m1', 'p31m', 'p6', 'p6mm'];
const FIXED = { rectangular: { gamma: 90 }, square: { ba: 1, gamma: 90 }, hexagonal: { ba: 1, gamma: 120 } };
const RANGE = { ba: [0.5, 2], gamma: [60, 150] }; // one range for all modes (design concept, decision 12)
                                                  // system and multiplicity of the general position of each group (ITA
                                                  // Vol. A, Part 6), for the design mode
const GENERAL: Record<string, [string, number]> = {
  p1: ['oblique', 1], p2: ['oblique', 2], pm: ['rectangular', 2], pg: ['rectangular', 2], cm: ['rectangular', 4],
  p2mm: ['rectangular', 4], p2mg: ['rectangular', 4], p2gg: ['rectangular', 4], c2mm: ['rectangular', 8], p4: ['square', 4],
  p4mm: ['square', 8], p4gm: ['square', 8], p3: ['hexagonal', 3], p3m1: ['hexagonal', 6], p31m: ['hexagonal', 6],
  p6: ['hexagonal', 6], p6mm: ['hexagonal', 12],
};

/** Reload: storage as in the browser (JSON), then the link, as main.ts does. */
const reloadPage = (z: AppState, hash?: string) => {
  const n = fromStorage(JSON.parse(JSON.stringify(storageState(z))));
  if (hash) applyHash(n, hash);
  return n;
};

/** Valid according to the fixed expectations above. */
function checkValid(z: AppState) {
  assert.ok(SYMBOL_SET.includes(z.group), `group ${z.group}`);
  assert.ok(['group', 'structure', 'design'].includes(z.mode), `mode ${z.mode}`);
  assert.ok(Array.isArray(z.point) && z.point.length === 2 && z.point.every(Number.isFinite), 'point');
  for (const [sys, g] of Object.entries(z.lattice)) {
    for (const k of (['ba', 'gamma'] as const)) {
      const fixed = (FIXED as Record<string, Record<string, number>>)[sys]?.[k];
      if (fixed !== undefined) assert.equal(g[k], fixed, `${sys}.${k}`);
      else assert.ok(g[k] >= RANGE[k][0] && g[k] <= RANGE[k][1], `${sys}.${k} = ${g[k]}`);
    }
  }
  assert.ok(Number.isInteger(z.step) && z.step >= 0 && z.step <= 25, `step ${z.step}`);
  assert.ok(Number.isInteger(z.buildUp) && z.buildUp >= 0 && z.buildUp <= 20, `buildUp ${z.buildUp}`);
  assert.ok(z.zoomB >= 0.5 && z.zoomB <= 3 && z.objectSize >= 0.5 && z.objectSize <= 3, 'zoomB, objectSize');
  assert.ok(Array.isArray(z.aeParts) && z.aeParts.every((i, k) => Number.isInteger(i) && i >= 0 && (k === 0 || i > z.aeParts[k - 1])), `aeParts ${z.aeParts}`);
  assert.equal(typeof z.derivation, 'boolean', 'derivation');
  assert.ok(PRESETS.some((v) => v.id === z.structure.preset), `structure.preset ${z.structure.preset}`);
  assert.ok(Array.isArray(z.structure.basis) && z.structure.basis.length > 0, 'structure.basis');
  // design: one of the 17 groups, lattice according to the system, limit 48 by multiplicity, draws without errors
  const en = z.design;
  assert.ok(SYMBOL_SET.includes(en.group), `design.group ${en.group}`);
  const [sys, n] = GENERAL[en.group];
  const fixed = (FIXED as Record<string, Record<string, number>>)[sys] ?? {};
  for (const k of (['ba', 'gamma'] as const)) if (fixed[k] !== undefined) assert.equal(en[k], fixed[k], `${en.group}: ${k}`);
  assert.ok(en.basis.length * n <= 48, `${en.group}: ${en.basis.length} representatives`);
  assert.doesNotThrow(() => writtenOut(en), en.group);
  assert.equal(typeof en.elements, 'boolean'); assert.equal(typeof en.au, 'boolean');
  assert.deepEqual(Object.keys(z).sort(), Object.keys(startState()).sort(), 'only the fields of the state');
  assert.equal(typeof hashOf(z), 'string');
}

/** States for the round trip: every group, both modes, lattice, switches, presets. */
function examples(): AppState[] {
  const out: AppState[] = [];
  for (const g of SYMBOL_SET) {
    const z = startState();
    Object.assign(z, { group: g, point: [0.21, 0.37], au: true, cells: 2, form: 'comma', step: 3, buildUp: 0 });
    z.lattice.oblique = { ba: 1.4, gamma: degrees(110) };
    z.lattice.rectangular = { ba: 0.8, gamma: degrees(90) };
    out.push(z);
    // build-up from generators (excludes “Step by step”, #162)
    out.push({ ...startState(), group: g, buildUp: 2 });
  }
  for (const v of PRESETS) {
    const z = startState();
    z.mode = 'structure'; z.structure = structureStart(v.id);
    out.push(z);
  }
  // limits of the lattice range and “derivation of the elements”
  for (const [g, ba, gamma] of ([['p1', 0.5, 60], ['p2', 2, 150], ['pm', 2, 90]] as [string, number, number][])) {
    const z = startState();
    Object.assign(z, { group: g, derivation: true, explain: 'm;1/2,0;0,1' });
    z.lattice.oblique = { ba, gamma: degrees(gamma) };
    z.lattice.rectangular = { ba, gamma: degrees(90) };
    out.push(z);
  }
  // changed compared with the preset (reset must know the preset)
  const z = startState();
  z.mode = 'structure'; z.structure = structureStart('graphene'); z.structure.ba = 1.3; z.structure.basis.pop();
  out.push(z);
  // “Display” and zoom in “Lattice and basis” (keys colors, patternElements, wallpaper, aeFill, zoomA, zoomB as in
  // “Plane groups”)
  for (const v of [{ colors: false }, { patternElements: true, wallpaper: true }, { aeFill: true, zoomA: 2.5, zoomB: 1.7 }, { colors: false, patternElements: true, wallpaper: true, aeFill: true, zoomA: 8, zoomB: 0.6 }]) {
    const zd = startState();
    zd.mode = 'structure'; zd.structure = structureStart('square'); Object.assign(zd, v);
    out.push(zd);
  }
  // mirrored motifs (link field m)
  const zs = startState();
  zs.mode = 'structure'; zs.structure = structureStart('triangle1');
  zs.structure.basis = [{ motif: 'flag', color: 0, p: [0.2, 0.3], angle: degrees(30) }, { motif: 'flag', color: 0, p: [0.8, 0.3], angle: degrees(150), mirror: true }];
  out.push(zs);
  // design a pattern (#136): group, lattice, representatives, displays; empty design in every group
  for (const g of SYMBOL_SET) {
    const ze = startState();
    ze.mode = 'design'; ze.design = designStart(g);
    out.push(ze);
  }
  for (const [sg, ba, gamma, basis] of ([
    ['p4mm', 1, 90, [{ motif: 'flag', color: 0, p: [0.1, 0.2], angle: degrees(0) }, { motif: 'atom', color: 1, p: [0.5, 0], angle: degrees(0) }]],
    ['p6', 1, 120, [{ motif: 'flag', color: 2, p: [0.15, 0.3], angle: degrees(40), mirror: true, size: 0.2 }]],
    ['c2mm', 1.6, 90, [{ motif: 'triangle', color: 0, p: [0, 0.25], angle: degrees(90) }]],
    ['p2', 1.25, 105, [{ motif: 'w2', color: 0, p: [0.5, 0.5], angle: degrees(20) }]],
    ['p3', 1, 120, [{ motif: 'tendril', color: 1, p: [0.25, 0.25], angle: degrees(30), mirror: true, size: 0.15 }, { motif: 'drop', color: 2, p: [0.6, 0.1], angle: degrees(0) }, { motif: 'leaf', color: 3, p: [0.1, 0.8], angle: degrees(300) }]],
    ['pm', 1.5, 90, [{ motif: 'flag', color: 0, p: [0.2, 0.3], angle: degrees(0) }]],
  ] as [string, number, number, import('../src/motifs.ts').BasisEntry[]][])) {
    const zf = startState();
    zf.mode = 'design'; zf.design = { ...designStart(sg), ba, gamma: degrees(gamma), basis };
    out.push(zf);
  }
  // displays and “Display” in the design
  for (const v of [{ colors: false }, { patternElements: true, wallpaper: true }, { aeFill: true, zoomA: 2.5, zoomB: 1.7 }]) {
    const zd = startState();
    zd.mode = 'design'; zd.design = { ...designStart('p4gm'), elements: false, au: true, bonds: false, basis: [{ motif: 'flag', color: 0, p: [0.1, 0.2], angle: degrees(0) }] }; Object.assign(zd, v);
    out.push(zd);
  }
  return out;
}

test('round trip: state → link → state (the link address is stable)', () => {
  for (const z of examples()) {
    const h = hashOf(z);
    const z2 = startState();
    assert.equal(applyHash(z2, h), true, h);
    assert.equal(hashOf(z2), h);
    checkValid(z2);
  }
});

test('round trip: state → storage → state (everything stays, also what is not in the link)', () => {
  for (const z of examples()) {
    if (z.mode === 'design') z.design.strokes = [{ points: [[0.1, 0.1], [0.4, 0.2]], color: 2 }];
    const z2 = reloadPage(z);
    assert.deepEqual(JSON.parse(JSON.stringify(z2)), JSON.parse(JSON.stringify(z)), hashOf(z));
  }
});

test('round trip: old or damaged storage → valid state, without error (#96)', () => {
  const states: unknown[] = [
    null, 'x', 42, { v: 5 }, { v: 5, z: null }, { v: 5, z: {} },
    // wrong types in all fields
    { v: 5, z: { group: '<b>', mode: 'panel', point: [1, 'a'], lattice: { oblique: { ba: 'large', gamma: NaN }, rectangular: { ba: 9, gamma: 45 }, hexagonal: { ba: 2, gamma: 90 } }, step: 999, buildUp: -3, zoomB: 'x', objectSize: 50, aeParts: [7, -1, 'a'], strokes: [[1, 2]], structure: { preset: 'noSuch' } } },
    { v: 5, z: { lattice: 'broken', step: 2.5, form: 'stern', explain: '<img>', draw: true, erase: true, derivation: 'yes' } },
    { v: 5, z: { lattice: { square: { ba: 1.3, gamma: 100 } } } }, // values that the system does not allow
                                                                   // design: wrong kind, unknown group, lattice does not fit the
                                                                   // system, too many representatives, not a design
    ...[5, 'p7', '<b>', true, null].map((group) => ({ v: 5, z: { mode: 'design', design: { group: group, ba: 1, gamma: 90, basis: [{ motif: 'flag', p: [0.1, 0.2] }] } } })),
    { v: 5, z: { mode: 'design', design: { group: 'p6', ba: 1, gamma: 90, basis: [{ motif: 'flag', p: [0.1, 0.2] }] } } },
    { v: 5, z: { mode: 'design', design: { group: 'p4mm', ba: 1.3, gamma: 90, basis: [{ motif: 'flag', p: [0.1, 0.2] }] } } },
    { v: 5, z: { mode: 'design', design: { group: 'p4mm', ba: 1, gamma: 90, basis: Array.from({ length: 9 }, (_, i) => ({ motif: 'atom', p: [i / 10, 0.3] })) } } },
    { v: 5, z: { mode: 'design' } }, { v: 5, z: { mode: 'design', design: 'x' } }, { v: 5, z: { mode: 'design', design: { group: 'p2', basis: 'x', elements: 3, au: 'yes', bonds: 'no' } } },
  ];
  for (const s of states) {
    const z = fromStorage(JSON.parse(JSON.stringify(s) ?? 'null'));
    checkValid(z);
    // stable: saved and loaded once more it stays the same
    assert.deepEqual(JSON.parse(JSON.stringify(reloadPage(z))), JSON.parse(JSON.stringify(z)));
  }
  // valid values are kept
  const z = fromStorage({ v: 5, z: { lattice: { oblique: { ba: 1.5, gamma: 100 }, rectangular: { ba: 0.7, gamma: 90 } }, step: 4 } });
  assert.deepEqual([z.lattice.oblique.ba, z.lattice.oblique.gamma, z.lattice.rectangular.ba, z.step], [1.5, 100, 0.7, 4]);
});

test('round trip: reset the same before and after reloading (storage and link)', () => {
  for (const z of examples().filter((x) => x.mode === 'structure')) {
    // “Restore preset” resets to structureStart(preset) (structure-ui.ts)
    const previous = structureStart(z.structure.preset);
    for (const n of [reloadPage(z), reloadPage(startState(), hashOf(z))]) {
      assert.equal(n.structure.preset, z.structure.preset);
      assert.deepEqual(structureStart(n.structure.preset), previous);
    }
  }
});

test('round trip: limits and dependencies the same in link and storage (review #97)', () => {
  const storage = (fields: Record<string, unknown>) => fromStorage({ v: 5, z: fields });
  // lattice: limits of the sliders included, beyond them the nearest valid value (shared guide 5.2), no number: start
  // value
  const g = (ba: number) => storage({ lattice: { oblique: { ba, gamma: 110 } } }).lattice.oblique.ba;
  assert.equal(g(2), 2); assert.equal(g(0.5), 0.5); assert.equal(g(2.05), 2); assert.equal(g(0.45), 0.5);
  const gg = (gamma: number) => storage({ lattice: { oblique: { ba: 1.25, gamma } } }).lattice.oblique.gamma;
  assert.deepEqual([gg(150), gg(60), gg(151), gg(59)], [150, 60, 150, 60]);
  assert.equal(storage({ lattice: { oblique: { ba: '1.3', gamma: 110 } } }).lattice.oblique.ba, 1.25);
  const lg = (ba: string) => { const z = startState(); applyHash(z, `#m=group&g=p1&ba=${ba}`); return z.lattice.oblique.ba; };
  assert.deepEqual([lg('2'), lg('0.5'), lg('2.05'), lg('0.45'), lg('x')], [2, 0.5, 2, 0.5, 1.25]);
  const lgg = (gamma: string) => { const z = startState(); applyHash(z, `#m=group&g=p1&gamma=${gamma}`); return z.lattice.oblique.gamma; };
  assert.deepEqual([lgg('150'), lgg('60'), lgg('151'), lgg('59'), lgg('x')], [150, 60, 150, 60, 105]);
  // “Step by step” and build-up exclude each other: both together to the start value, on both routes (#162)
  assert.deepEqual([storage({ step: 3, buildUp: 2 }).step, storage({ step: 3, buildUp: 2 }).buildUp], [0, 0]);
  { const z = startState(); applyHash(z, '#m=group&step=3&build=2'); assert.deepEqual([z.step, z.buildUp], [0, 0]); }
  { const z = startState(); applyHash(z, '#m=group&build=2'); assert.deepEqual([z.step, z.buildUp], [0, 2]); }
  // “derivation of the elements” is the third explanation: with `step` or `buildUp` all to the start value, also the
  // element
  for (const [h, sp] of ([['#m=group&g=p4mm&derivation=1&explain=4;0,0&build=2', { derivation: true, explain: '4;0,0', buildUp: 2 }], ['#m=group&g=p4mm&derivation=1&step=3', { derivation: true, step: 3 }]] as const)) {
    const z = startState(); applyHash(z, h);
    assert.deepEqual([z.step, z.buildUp, z.derivation, z.explain], [0, 0, false, null], h);
    const zs = storage({ group: 'p4mm', ...sp });
    assert.deepEqual([zs.step, zs.buildUp, zs.derivation, zs.explain], [0, 0, false, null], JSON.stringify(sp));
  }
  { const z = startState(); applyHash(z, '#m=group&g=p4mm&derivation=1&explain=4;0,0'); assert.deepEqual([z.derivation, z.explain], [true, '4;0,0']); }
  assert.equal(storage({ group: 'p4mm', explain: '4;0,0' }).explain, null);
  // step (integer selection): 25 stays, 26 becomes the start value, on both routes
  assert.deepEqual([storage({ step: 25 }).step, storage({ step: 26 }).step], [25, 0]);
  const ls = (n: string) => { const z = startState(); applyHash(z, `#m=group&step=${n}`); return z.step; };
  assert.deepEqual([ls('25'), ls('26')], [25, 0]);
  // lattice in the rectangular system: only b/a is free, γ stays 90°, also with γ in storage and link
  const r = storage({ group: 'pm', lattice: { rectangular: { ba: 9, gamma: 45 } } }).lattice.rectangular;
  assert.deepEqual([r.ba, r.gamma], [2, 90]);
  const rl = startState(); applyHash(rl, '#m=group&g=pm&ba=9&gamma=45');
  assert.deepEqual([rl.lattice.rectangular.ba, rl.lattice.rectangular.gamma], [2, 90]);
  // State and link from versions with “break symmetry” or `warum`: the storage of v1 no longer applies (shared guide
  // §8); the fields brechen, frei, warum and the link keys brechen=1 and warum=1 have no effect
  assert.deepEqual(JSON.parse(JSON.stringify(fromStorage({ v: 1, z: { group: 'p4mm', step: 3 } }))), JSON.parse(JSON.stringify(startState())));
  const alt1 = fromStorage({ v: 5, z: { group: 'p6mm', breakUp: true, free: { ba: 1.8, gamma: 70 }, why: true } });
  assert.deepEqual([alt1.group, alt1.derivation, 'breakUp' in alt1, 'free' in alt1, 'why' in alt1], ['p6mm', false, false, false, false]);
  const alt2 = startState(); applyHash(alt2, '#m=group&g=p6mm&breakUp=1&why=1');
  assert.deepEqual([alt2.group, alt2.derivation, 'breakUp' in alt2, 'why' in alt2], ['p6mm', false, false, false]);
  // `warum=1` does not become `derivation`; there is no element without “derivation of the elements” (start value)
  const alt3 = startState(); applyHash(alt3, '#m=group&g=p4mm&why=1&explain=4;0,0');
  assert.deepEqual([alt3.derivation, alt3.explain], [false, null]);
  // zoom, object, structure and motif size: on both routes the nearest valid value
  const zs = storage({ zoomB: 9, objectSize: 0.1, structure: { ba: 5, gamma: 10, basis: [{ motif: 'atom', p: [0, 0], size: 7 }] } });
  assert.deepEqual([zs.zoomB, zs.objectSize, zs.structure.ba, zs.structure.gamma, zs.structure.basis[0].size], [3, 0.5, 2, 60, 1]);
  const zl2 = startState(); applyHash(zl2, '#m=structure&p=square&basis=atom,0,0,0,0,7&ba=5&gamma=10&zoomB=9');
  assert.deepEqual([zl2.zoomB, zl2.structure.ba, zl2.structure.gamma, zl2.structure.basis[0].size], [3, 2, 60, 1]);
  // rotation angles of the motifs wrap around: 0° to below 360°, on both routes and stable (review #99)
  const ws = storage({ structure: { ba: 1, gamma: 90, basis: [800, -1000, -45, 360].map((angle) => ({ motif: 'flag', p: [0, 0], angle: angle })) } });
  assert.deepEqual(ws.structure.basis.map((e) => e.angle), [80, 80, 315, 0]);
  const wl = startState(); applyHash(wl, '#m=structure&p=square&basis=flag,0,0,0,800;flag,0,0,0,-1000;flag,0,0,0,-45;flag,0,0,0,360');
  assert.deepEqual(wl.structure.basis.map((e) => e.angle), [80, 80, 315, 0]);
  assert.equal(hashOf(reloadPage(ws, hashOf(ws))), hashOf(ws));
  // design: invalid → empty start design (not reinterpreted); lattice that does not fit the system → start lattice; the
  // limit cuts off at the end; lattice with the precision of the link; the same in storage and link
  const es = (en: Record<string, unknown>) => storage({ mode: 'design', design: en }).design;
  const el = (h: string) => { const z = startState(); applyHash(z, `#m=design&${h}`); return z.design; };
  const atom = { motif: 'atom', color: 0, angle: 0 };
  const empty = designStart();
  for (const [en, h] of ([
    [{ group: 'p7', ba: 1, gamma: 90, basis: [{ ...atom, p: [0.1, 0.2] }] }, 'g=p7&ba=1&gamma=90&basis=atom,0,1/10,1/5,0'],
    [{ ba: 1, gamma: 90, basis: [{ ...atom, p: [0.1, 0.2] }] }, 'ba=1&gamma=90&basis=atom,0,1/10,1/5,0'],
  ] as [Record<string, unknown>, string][])) assert.deepEqual([es(en), el(h)], [empty, empty], h);
  // p6 with a square lattice, p4mm with b/a = 1.3: start lattice of the system, representatives stay
  for (const [sg, ba, gamma] of ([['p6', 1, 90], ['p4mm', 1.3, 90]] as [string, number, number][])) {
    const a = es({ group: sg, ba, gamma, basis: [{ ...atom, p: [0.1, 0.2] }] });
    const b = el(`g=${sg}&ba=${ba}&gamma=${gamma}&basis=atom,0,1/10,1/5,0`);
    const start = designStart(sg);
    assert.deepEqual([a.ba, a.gamma, a.basis.length, b.ba, b.gamma, b.basis.length], [start.ba, start.gamma, 1, start.ba, start.gamma, 1], sg);
  }
  // p4mm: 7 representatives × 8 > 48 → 6 on both routes; b/a = 1.0004 is within the precision of the link → exactly 1
  const seven = Array.from({ length: 7 }, (_, i) => ({ ...atom, p: [(i + 1) / 20, 0.3] }));
  const ks = es({ group: 'p4mm', ba: 1.0004, gamma: 90, basis: seven });
  const sm_ = el(`g=p4mm&ba=1.0004&gamma=90&basis=${seven.map((e) => `atom,0,${e.p[0]},0.3,0`).join(';')}`);
  assert.deepEqual([ks.group, ks.basis.length, ks.ba, sm_.group, sm_.basis.length, sm_.ba], ['p4mm', 6, 1, 'p4mm', 6, 1]);
  // lattice in the rectangular system: only b/a is free; displays el and ae
  const re = el('g=pm&ba=1.5&el=0&au=1');
  assert.deepEqual([re.ba, re.gamma, re.elements, re.au], [1.5, 90, false, true]);
  assert.deepEqual([el('g=pm&ba=1.5&gamma=45').ba, el('g=pm&ba=1.5&gamma=45').gamma], [designStart('pm').ba, 90], 'γ ≠ 90° does not fit the system');
  // a state of v2 (before the design mode) and of v3 (with magnifier, #162) no longer applies
  assert.deepEqual(JSON.parse(JSON.stringify(fromStorage({ v: 2, z: { mode: 'design', group: 'p4mm', step: 3 } }))), JSON.parse(JSON.stringify(startState())));
  assert.deepEqual(JSON.parse(JSON.stringify(fromStorage({ v: 3, z: { group: 'p4mm', loupe: true } }))), JSON.parse(JSON.stringify(startState())));
  // zoom and viewport of panel A (#162): zoom to its range, viewport per mode a point or null
  const zz = storage({ zoomA: 20, viewport: { group: [0.2, 0.3], structure: 'x', design: [1, 'a'], foreign: [1, 1] } });
  assert.deepEqual([zz.zoomA, zz.viewport], [8, { group: [0.2, 0.3], structure: null, design: null }]);
  assert.deepEqual([storage({ zoomA: 0.2 }).zoomA, storage({ zoomA: 'x' }).zoomA, storage({ viewport: 5 }).viewport], [1, 1, { group: null, structure: null, design: null }]);
  // a link sets the zoom, the centre stays the stored one (reloading keeps the viewport)
  const zl = storage({ viewport: { group: [0.2, 0.3], structure: [0.5, 0.5], design: null } });
  applyHash(zl, '#m=group&g=p4&zoomA=3');
  assert.deepEqual([zl.zoomA, zl.viewport], [3, { group: [0.2, 0.3], structure: [0.5, 0.5], design: null }]);
  assert.ok(!/ausschnitt|mitte/.test(hashOf({ ...zl, viewport: { group: [0.2, 0.3], structure: null, design: null } })), 'centre not in the link');
  // without ba or γ: 1 and 90° on both routes
  const without = storage({ mode: 'structure', structure: { basis: [] } }).structure;
  const withoutL = startState(); applyHash(withoutL, '#m=structure&p=square&basis=');
  assert.deepEqual([without.ba, without.gamma, withoutL.structure.ba, withoutL.structure.gamma], [1, 90, 1, 90]);
  const zl3 = startState(); applyHash(zl3, '#m=group&g=p4&zoomB=9&os=0.1');
  assert.deepEqual([zl3.zoomB, zl3.objectSize], [3, 0.5]);
  // object within ±10⁶
  assert.deepEqual(storage({ point: [2e6, 0] }).point, startState().point);
  // strokes of the design: points within ±10⁶, colour 0 … 3 (otherwise 0), at least 2 points, at most STROKE_LIMIT
  // points (1200, drawing.ts)
  const strokeEn = (strokes: unknown) => storage({ mode: 'design', design: { group: 'p4', ba: 1, gamma: 90, basis: [], strokes: strokes } }).design.strokes;
  assert.deepEqual(strokeEn([{ points: [[0, 0], [1e300, 0]], color: 1 }, { points: [[0, 0], [1, 1]], color: 2 }, { points: [[0, 0]], color: 1 }, { points: [[0, 0], [1, 1]], color: 7 }, 'x']),
    [{ points: [[0, 0], [1, 1]], color: 2 }, { points: [[0, 0], [1, 1]], color: 0 }]);
  assert.deepEqual(strokeEn('x'), []); assert.deepEqual(strokeEn(undefined), []);
  const many = strokeEn(Array.from({ length: 30 }, () => ({ points: Array.from({ length: 100 }, (_, i) => [i / 100, 0]), color: 1 })));
  assert.ok(many.reduce((n, s) => n + s.points.length, 0) <= 1200 && many.length > 0, `${many.length} strokes`);
  // a link brings no strokes (only the storage does), and those of the previous design stay when a design link is
  // opened
  const alt = startState(); alt.design.strokes = [{ points: [[0, 0], [1, 1]], color: 1 }];
  applyHash(alt, '#m=design&g=p4');
  assert.equal(alt.design.strokes.length, 1);
  assert.ok(!/striche/.test(hashOf(alt)));
  // applyHash also checks what it takes over from the previous state (lattice)
  const oldG = (({ ...startState(), lattice: { oblique: { ba: 'x', gamma: 1 } } } as unknown) as AppState);
  applyHash(oldG, '#m=group&g=p4');
  assert.equal(oldG.lattice.oblique.ba, 1.25);
  // aeParts: duplicates removed, ascending
  assert.deepEqual(storage({ group: 'p2mm', aeParts: [1, 0, 0, 1, 99] }).aeParts, [0, 1]);
  // foreign keys and __proto__ are not taken over
  const z = fromStorage(JSON.parse('{"v":5,"z":{"__proto__":{"boese":1},"foreign":2,"group":"p4"}}'));
  assert.equal(z.group, 'p4');
  assert.ok(!('foreign' in z) && !('boese' in z) && Object.getPrototypeOf(z) === Object.prototype);
});

test('slider of the motif size: logarithmic from 0.02 to 1, return trip stable', () => {
  const [lo, hi] = STRUCTURE_RANGE.size;
  assert.equal(sizeFromSlider(0), lo);
  assert.equal(sizeFromSlider(SIZE_STEPS), hi);
  let previous = 0;
  for (let i = 0; i <= SIZE_STEPS; i++) {
    const g = sizeFromSlider(i);
    assert.ok(g >= previous && g >= lo && g <= hi, `position ${i}: ${g}`);
    assert.equal(sliderFromSize(g), i, `return trip ${i}`); // the size in the state puts the slider back to the same place
    previous = g;
  }
  // the typical range of the atoms (0.05 to 0.2) takes more than a third of the slider (linear: 15 %)
  assert.ok((sliderFromSize(0.2) - sliderFromSize(0.05)) / SIZE_STEPS > 0.35);
  assert.equal(sliderFromSize(0.045) > 0 && sliderFromSize(0.045) < sliderFromSize(0.1), true);
});

test('round trip: the shown unit is in the link and in the storage, invalid becomes the free app', () => {
  const z = startState();
  assert.equal(z.unit, 0);
  assert.ok(!/[#&]e=/.test(hashOf(z)));
  for (const mode of (['group', 'structure', 'design'] as const)) {
    const e = { ...startState(), mode: mode, unit: 7 };
    assert.match(hashOf(e), /&u=7&|&u=7$/);
    assert.equal(reloadPage(startState(), hashOf(e)).unit, 7);
    assert.equal(reloadPage(e).unit, 7);
  }
  // a link without e opens the free app, even if a unit was open last
  assert.equal(reloadPage({ ...startState(), unit: 7 }, '#m=group&g=p4').unit, 0);
  for (const hash of ['#m=group&u=0', '#m=group&u=19', '#m=group&u=2.5', '#m=group&u=x']) assert.equal(reloadPage(startState(), hash).unit, 0, hash);
  for (const unit of [-1, 19, 1.5, '3', null]) assert.equal(fromStorage({ ...storageState(z), z: { ...z, unit } }).unit, 0);
});

test('structure figures of the notes: the rewritten address shows the same group', () => {
  for (const file of ['notes.html', 'notes.de.html']) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    const links = [...text.matchAll(/data-app="(#m=structure[^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    assert.ok(links.length >= 20, `${file}: too few figures (${links.length})`);
    for (const link of links) {
      const z = startState(); applyHash(z, link);
      const again = startState(); applyHash(again, hashOf(z));
      assert.equal(structureSymmetry(again.structure)?.symbol, structureSymmetry(z.structure)?.symbol, `${file}: ${link}`);
    }
    // Fig. 3.3b: two atoms with b = √3 a form a hexagonal lattice
    const fig = links.find((l) => l.includes('ba=1.73') && l.includes(';atom')) as string;
    const z = startState(); applyHash(z, fig);
    assert.equal(structureSymmetry(z.structure)?.symbol, 'p6mm', `${file}: ${fig}`);
  }
});

test('round trip: the start page of “Learn” is in the link and in the storage, a unit goes before it', () => {
  const z = { ...startState(), learn: true };
  assert.match(hashOf(z), /&learn=1(&|$)/);
  assert.equal(reloadPage(startState(), hashOf(z)).learn, true);
  assert.equal(reloadPage(z).learn, true);
  // a link without it opens “Explore”, even if the start page was open last
  assert.equal(reloadPage(z, '#m=group&g=p4').learn, false);
  const u = reloadPage(startState(), '#m=group&u=3&learn=1');
  assert.deepEqual([u.unit, u.learn], [3, false]);
  for (const learn of ['1', 1, null]) assert.equal(fromStorage({ ...storageState(z), z: { ...z, learn } }).learn, false);
});

test('round trip: the unit opened last stays in the storage, also when a link is opened', () => {
  const z = { ...startState(), lastUnit: 11 };
  assert.equal(reloadPage(z).lastUnit, 11);
  assert.equal(reloadPage(z, '#m=group&g=p4').lastUnit, 11);
  assert.doesNotMatch(hashOf(z), /11/);
  for (const lastUnit of [-1, 19, 1.5, '3', null]) assert.equal(fromStorage({ ...storageState(z), z: { ...z, lastUnit } }).lastUnit, 0);
});
