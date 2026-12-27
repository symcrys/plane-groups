// „Muster entwerfen“ zeichnen: Kopien der Striche, Radieren, Pflasterung durch die asymmetrische Einheit, Zustand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/ebenengruppen.ts';
import { group } from '../src/symmetrie.ts';
import { copies, simplify, panelA, panelB, erase, metric } from '../src/zeichnung.ts';
import { startState, hashOf, applyHash, designStart, LATTICE_START } from '../src/zustand.ts';
import { structurePanelA, structurePanelB, fixedDetermination } from '../src/struktur.ts';
import { degrees } from '../src/zeichnung.ts';
import { writtenOut } from '../src/bahnen.ts';
import { there } from './hilfen.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Colors } from '../src/zeichnung.ts';
import type { AppState } from '../src/zustand.ts';

const F: Colors = { paper: '#fff', ink: '#000', muted: '#666', line: '#ccc', accent: '#00f', accent2: '#f60', upper: '#036', crystal: '#9cf', dir: ['#a0a', '#0a0', '#aa0'], fc3: '#0aa', fc4: '#e80' };

/** Punkt im Polygon (Strahlverfahren), Bruchkoordinaten. */
function inside_(p: number[], poly: number[][]) {
  let yes = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]; const [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) yes = !yes;
  }
  return yes;
}

for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: Die Bilder der asymmetrischen Einheit pflastern die Zelle lückenlos und ohne Überlappung`, () => {
    const g = group(d.symbol);
    const polys = copies(g, g.ae, 0, 1, 0).map((k) => k.points);
    // Rasterpunkte mit krummen Versätzen, damit keiner auf einer Grenze liegt
    for (let i = 0; i < 23; i++) for (let j = 0; j < 29; j++) {
      const p = [(i + 0.317) / 23, (j + 0.581) / 29];
      const n = polys.filter((q) => inside_(p, q)).length;
      assert.equal(n, 1, `${d.symbol}: (${p.map((v) => v.toFixed(3))}) in ${n} Bildern`);
    }
  });

  test(`${d.symbol}: ein kurzer Strich in der Zelle hat je Zelle so viele Kopien wie Operationen`, () => {
    const g = group(d.symbol);
    const st: Vec2[] = [[0.13, 0.29], [0.17, 0.33]];
    const inCell = copies(g, st, 0, 1).filter((k) => k.points[0].every((v) => v >= 0 && v < 1));
    assert.equal(inCell.length, g.ordering);
    assert.equal(copies(g, st, 0, 1).filter((k) => k.preimage).length, 1);
  });
}

test('Striche vereinfachen: Gerade wird zu zwei Punkten, Ecken bleiben', () => {
  const straight = Array.from({ length: 50 }, (_, i) => ([i / 100, i / 200] as Vec2));
  assert.equal(simplify(straight).length, 2);
  const corner: Vec2[] = [[0, 0], [0.1, 0], [0.2, 0], [0.2, 0.1], [0.2, 0.2]];
  assert.deepEqual(simplify(corner), [[0, 0], [0.2, 0], [0.2, 0.2]]);
});

test('Gefüllte asymmetrische Einheit in Tafel A und im Muster; Link: fuell', () => {
  const z: AppState = { ...startState(), gruppe: 'p4mm', aeFuell: true };
  assert.match(panelA('p4mm', z, F).svg, /class="zeichnung"/);
  assert.match(panelB('p4mm', z, F).svg, /class="zeichnung"/);
  assert.match(hashOf(z), /fuell=1/);
  assert.doesNotMatch(panelA('p4mm', { ...z, aeFuell: false }, F).svg, /class="zeichnung"/);
});

test('Striche im Entwurf: Kopien in Tafel A und im Muster, alle in der Farbe ihrer Atomsorte, nicht im Link', () => {
  const stroke = { points: ([[0.1, 0.2], [0.2, 0.3]] as Vec2[]), farbe: 2 };
  const en = { ...designStart('p4mm'), striche: [stroke] };
  const st = { ...en, bindungen: false, basis: [] };
  const r = fixedDetermination(en);
  const a = structurePanelA(st, { elemente: false, zelle: true, ae: false, bindungen: false, farben: false, fuell: false, zoom: null }, F, null, null, r).svg;
  const b = structurePanelB(st, F, r, 1, { zelle: true, elemente: false }).svg;
  for (const [name, svg] of [['A', a], ['B', b]]) {
    const gr = svg.match(/<g class="striche">(.*?)<\/g>/)?.[1] ?? '';
    const colors = new Set([...gr.matchAll(/stroke="([^"]+)"/g)].map((m) => m[1]));
    assert.deepEqual([...colors], [F.dir[1]], `Tafel ${name}: eine Farbe (Atomsorte 3), Spiegelbilder ohne eigene`);
    assert.ok((gr.match(/<path /g) ?? []).length >= 8, `Tafel ${name}: mindestens 8 Operationen der Gruppe`);
  }
  // andere Atomsorte, andere Farbe; ohne Striche keine Gruppe
  assert.match(structurePanelB({ ...st, striche: [{ ...stroke, farbe: 0 }] }, F, r, 1).svg, new RegExp(`<g class="striche"><path[^>]*stroke="${F.upper}"`));
  assert.doesNotMatch(structurePanelB({ ...st, striche: [] }, F, r, 1).svg, /class="striche"/);
  // „Gitter und Basis“ hat keine Striche
  assert.doesNotMatch(structurePanelB({ ...LATTICE_START.quadratisch, basis: [] }, F, null, 1).svg, /class="striche"/);
  // Link ohne Striche, Speicher mit
  const z = { ...startState(), modus: ('entwurf' as const), entwurf: en };
  assert.doesNotMatch(hashOf(z), /striche|0\.1,0\.2/);
});

test('Radieren: nur das überfahrene Stück, auch an einer Kopie, Strich zerfällt', () => {
  const M = metric({ ba: 1, gamma: degrees(90) });
  const across: Vec2[][] = [[[0.1, 0.5], [0.9, 0.5]]];
  // in der Mitte: zwei Stücke, die Lücke so breit wie der Kreis
  const r = erase(across, group('p1'), M, [0.5, 0.5], 0.05);
  assert.deepEqual(r, [[[0.1, 0.5], [0.45, 0.5]], [[0.55, 0.5], [0.9, 0.5]]]);
  // daneben: nichts
  assert.deepEqual(erase(across, group('p1'), M, [0.5, 0.8], 0.05), across);
  // an einer Gitterkopie (eine Zelle weiter) wirkt es ebenso
  assert.deepEqual(erase(across, group('p1'), M, [1.5, 0.5], 0.05), r);
  // pm: an der Spiegelkopie bei −x radiert, fehlt das Stück am Original
  const perp: Vec2[][] = [[[0.2, 0.1], [0.2, 0.9]]];
  assert.deepEqual(erase(perp, group('pm'), M, [-0.2, 0.5], 0.05), [[[0.2, 0.1], [0.2, 0.45]], [[0.2, 0.55], [0.2, 0.9]]]);
  // p4: an der um 90° gedrehten Kopie
  const g4 = group('p4');
  const copy = there(copies(g4, perp[0], 0, 1).find((k) => !k.preimage && Math.abs(k.points[0][1] - k.points[1][1]) > 0.5 === false));
  const centre: Vec2 = [(copy.points[0][0] + copy.points[1][0]) / 2, (copy.points[0][1] + copy.points[1][1]) / 2];
  assert.equal(erase(perp, g4, M, centre, 0.05).length, 2, 'p4: Kopie radiert → Original geteilt');
  // ganz überfahren: Strich weg
  assert.deepEqual(erase([[[0.5, 0.5], [0.52, 0.5]]], group('p1'), M, [0.51, 0.5], 0.05), []);
});

test('Bindungen im Entwurf: zwischen den Atomen aller Bilder, schaltbar, im Link nur bei Abweichung', () => {
  const en = { ...designStart('p4mm'), basis: [{ motiv: 'atom', farbe: 0, p: ([0.1, 0.2] as Vec2), winkel: degrees(0) }] };
  const bonds = (an: boolean) => {
    const e = { ...en, bindungen: an };
    const st = { ...writtenOut(e) };
    const r = fixedDetermination(e);
    return [structurePanelA(st, { elemente: false, zelle: true, ae: false, bindungen: an, farben: false }, F, null, null, r).svg, structurePanelB(st, F, r, 1).svg];
  };
  const lines = (svg: string) => (svg.match(new RegExp(`<path d="[^"]*" stroke="${F.muted}" stroke-width="1.6"`)) ?? []).length;
  for (const svg of bonds(true)) assert.equal(lines(svg), 1, 'ein Pfad mit den Bindungen');
  for (const svg of bonds(false)) assert.equal(lines(svg), 0);
  // Startwert: an; der Link trägt den Schalter nur, wenn er abweicht, und liest ihn zurück
  assert.equal(designStart().bindungen, true);
  const z = { ...startState(), modus: ('entwurf' as const), entwurf: en };
  assert.doesNotMatch(hashOf(z), /bind/);
  z.entwurf = { ...en, bindungen: false };
  assert.match(hashOf(z), /bind=0/);
  const z2 = startState(); applyHash(z2, hashOf(z));
  assert.equal(z2.entwurf.bindungen, false);
});
