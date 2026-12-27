// Link-Adressen: Format ist eine Schnittstelle (README), hin und zurück stabil.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startState, hashOf, applyHash, LATTICE_START, checkState, introSeen } from '../src/state.ts';
import { degrees } from '../src/drawing.ts';

import type { AppState } from '../src/state.ts';
import { PLANE_GROUPS } from '../src/plane-groups.ts';

test('Startzustand: nur Modus, Gruppe und Lage des Objekts in der Adresse', () => {
  assert.equal(hashOf(startState()), '#m=group&g=p2mg&x=0.12&y=0.31');
});

test('hin und zurück: jede Gruppe, Schalter, Gitter', () => {
  for (const d of PLANE_GROUPS) {
    const z: AppState = { ...startState(), group: d.symbol, point: [0.1234, 0.5], au: true, elements: false, cells: 2, form: 'comma', snap: false };
    if (d.system === 'oblique') z.lattice.oblique = { ba: 1.4, gamma: degrees(110) };
    if (d.system === 'rectangular') z.lattice.rectangular = { ba: 0.8, gamma: degrees(90) };
    const h = hashOf(z);
    const z2 = startState();
    assert.equal(applyHash(z2, h), true);
    assert.equal(hashOf(z2), h, d.symbol);
    assert.equal(z2.group, d.symbol);
    assert.deepEqual(z2.point, [0.1234, 0.5]);
  }
});

test('Gitter: nur die freien Parameter des Systems stehen in der Adresse', () => {
  const z = { ...startState(), group: 'p4mm' };
  z.lattice.square = { ba: 1.3, gamma: degrees(100) }; // nicht frei: wird nicht geschrieben
  assert.ok(!/ba=|gamma=/.test(hashOf(z)));
  const z2 = startState();
  applyHash(z2, '#m=group&g=p4mm&ba=1.3&gamma=100');
  assert.deepEqual(z2.lattice.square, LATTICE_START.square);
  applyHash(z2, '#m=group&g=pm&ba=1.1&gamma=100');
  assert.equal(z2.lattice.rectangular.ba, 1.1);
  assert.equal(z2.lattice.rectangular.gamma, 90);
});

test('ungültige Werte werden ignoriert, ohne Modus kein Link', () => {
  const z = startState();
  assert.equal(applyHash(z, '#g=p6'), false);
  applyHash(z, '#m=group&g=p7&x=abc&y=0.2&cells=5&form=stern&ba=9');
  assert.equal(z.group, 'p2mg');
  assert.deepEqual(z.point, [startState().point[0], 0.2]); // x ungültig: Startwert; y gültig
  assert.equal(z.cells, 1);
  assert.equal(z.form, 'flag');
  assert.equal(z.lattice.rectangular.ba, 2); // ausserhalb (Obergrenze 2): nächster gültiger Wert (Leitfaden 5.2)
});

test('spezielle Lagen bleiben beim Neuladen speziell (Brüche exakt in der Adresse; Review PR #2)', async () => {
  const { group, pos, pointOnPosition } = await import('../src/symmetry.ts');
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol);
    for (const w of g.wyckoff) {
      const z = { ...startState(), group: d.symbol, point: pointOnPosition(g, w.b, [0.3, 0.2]) };
      const z2 = startState();
      applyHash(z2, hashOf(z));
      assert.equal(pos(g, z2.point).letter, w.b, `${d.symbol} ${w.b}: ${hashOf(z)}`);
    }
  }
  const z: AppState = { ...startState(), group: 'p3', point: [1 / 3, 2 / 3] };
  assert.match(hashOf(z), /x=1\/3&y=2\/3/);
});

test('fehlende Koordinaten behalten den Startwert (Review PR #2)', () => {
  const z = startState();
  applyHash(z, '#m=group&g=p4mm');
  assert.deepEqual(z.point, startState().point);
  applyHash(z, '#m=group&g=p4mm&x=0.4');
  assert.deepEqual(z.point, [0.4, startState().point[1]]);
  applyHash(z, '#m=group&g=p4mm&x=&y=1/4');
  assert.deepEqual(z.point, [startState().point[0], 0.25]);
});

test('Beispiel aus dem Konzept: #m=group&g=p4gm&x=0.12&y=0.31', () => {
  const z = startState();
  applyHash(z, '#m=group&g=p4gm&x=0.12&y=0.31');
  assert.equal(z.group, 'p4gm');
  assert.deepEqual(z.point, [0.12, 0.31]);
});

test('Formen des Objekts: state.ts und drawing.ts stimmen überein, Link hin und zurück', async () => {
  const { SHAPES } = await import('../src/state.ts');
  const { SHAPES: F2 } = await import('../src/drawing.ts');
  const { startState, hashOf, applyHash } = await import('../src/state.ts');
  assert.deepEqual(SHAPES, F2);
  for (const form of SHAPES) {
    const z = startState(); z.form = form; z.wallpaper = true;
    const z2 = startState(); applyHash(z2, hashOf(z));
    assert.equal(z2.form, form); assert.equal(z2.wallpaper, true);
  }
});

test('Zoom des Musters und Grösse des Objekts in der Link-Adresse', () => {
  const z = startState();
  z.zoomB = 2.2; z.objectSize = 1.6;
  const h = hashOf(z);
  assert.match(h, /zoomB=2\.2/); assert.match(h, /os=1\.6/);
  const w = startState(); applyHash(w, h);
  assert.equal(w.zoomB, 2.2); assert.equal(w.objectSize, 1.6);
  const u = startState(); applyHash(u, '#m=group&g=p4&zoomB=9&os=0.1');
  assert.equal(u.zoomB, 3); assert.equal(u.objectSize, 0.5); // nächster gültiger Wert (Leitfaden 5.2)
  assert.doesNotMatch(hashOf(startState()), /zoom|og=/);  // auch im Modus „Gitter und Basis“ (Muster in Tafel B)
  const st = startState(); applyHash(st, '#m=structure&p=graphene&zoomB=1.6');
  assert.equal(st.mode, 'structure'); assert.equal(st.zoomB, 1.6);
  assert.match(hashOf(st), /^#m=structure&p=graphene&zoomB=1\.6$/);
});

test('Browserspeicher: ungültige Felder fallen auf den Startwert zurück (wie in der Link-Adresse)', () => {
  const s = startState();
  // absichtlich falsche Arten, wie sie im Speicher des Browsers stehen könnten
  const z = checkState((({ ...startState(), buildUp: '<img src=x onerror=alert(1)>', explain: '<b>', form: 'x', cells: '2', elements: 'yes', derivation: 1 } as unknown) as AppState));
  assert.equal(z.buildUp, s.buildUp);
  assert.equal(z.explain, null);
  assert.equal(z.form, s.form);
  assert.equal(z.cells, 1);
  assert.equal(z.elements, s.elements);
  assert.equal(z.derivation, false);
  // gültige Werte bleiben
  const g = checkState({ ...startState(), buildUp: 3, form: 'comma', cells: 2, elements: false });
  assert.deepEqual([g.buildUp, g.form, g.cells, g.elements], [3, 'comma', 2, false]);
  const h = checkState({ ...startState(), derivation: true, explain: 'm;1/4,0;0,1' });
  assert.deepEqual([h.derivation, h.explain], [true, 'm;1/4,0;0,1']);
});

test('Erste Schritte: gespeicherte Modi lesen', () => {
  assert.deepEqual([...introSeen(null)], []);
  assert.deepEqual([...introSeen('')], []);
  assert.deepEqual([...introSeen('1')], ['1']); // „1“ aus v1.0 ist ein unbekannter Modus, keine Umdeutung
  assert.deepEqual([...introSeen('structure')], ['structure']);
  assert.deepEqual([...introSeen('structure,group')].sort(), ['group', 'structure']);
});
