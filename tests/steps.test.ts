// “Step by step”: images of the ITA list, coinciding images, multiplicity, text, link.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/plane-groups.ts';
import { group, pos, pointOnPosition } from '../src/symmetry.ts';
import { stepData, itaOperations, panelA } from '../src/drawing.ts';
import { stepHTML } from '../src/steps.ts';
import { startState, hashOf, applyHash } from '../src/state.ts';

const F = { paper: '#fff', ink: '#000', muted: '#666', line: '#ccc', field: '#888', accent: '#00f', accent2: '#f60', upper: '#036', crystal: '#9cf', dir: ['#a0a', '#0a0', '#aa0'], fc3: '#0aa', fc4: '#e80' };

for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: at the end as many places as the multiplicity, for every Wyckoff position`, () => {
    const g = group(d.symbol);
    assert.equal(itaOperations(g).length, g.order);
    for (const w of g.wyckoff) {
      const p = pointOnPosition(g, w.b, [0.12, 0.31]);
      const l = pos(g, p);
      const s = stepData(g, p, g.order + 1);
      assert.equal(s.different, l.multiplicity, `${d.symbol} ${w.b}`);
      assert.ok(s.translations);
      const html = stepHTML(g, s, l);
      assert.ok(!/undefined|NaN/.test(html), `${d.symbol} ${w.b}`);
      for (let k = 1; k <= g.order; k++) assert.ok(!/undefined|NaN/.test(stepHTML(g, stepData(g, p, k), l)), `${d.symbol} ${w.b} step ${k}`);
    }
  });
}

test('pm: object on the mirror line: image (2) falls on image (1)', () => {
  const g = group('pm');
  const s = stepData(g, [0, 0.3], 2);
  assert.equal(s.images[1].equal, 0);
  assert.equal(s.images[1].lattice, false);
  assert.equal(s.different, 1);
  // on x = 1/2 only up to a lattice translation
  const t = stepData(g, [0.5, 0.3], 2);
  assert.equal(t.images[1].lattice, true);
  const h = stepHTML(g, s, pos(g, [0, 0.3]));
  assert.match(h, /fällt genau auf Bild \(1\)/);
  // number of places only when images coincide, with singular and the reference to the lattice translations
  assert.match(h, /alle 2 Bilder an <strong>einer<\/strong> Stelle \(bis auf Gittertranslationen\)/);
  assert.match(stepHTML(g, t, pos(g, [0.5, 0.3])), /bis auf eine Gittertranslation.*Bisher liegen alle 2 Bilder an <strong>einer<\/strong> Stelle/s);
  // general position: no number of places in the steps
  const a = stepData(g, [0.2, 0.3], 2);
  assert.doesNotMatch(stepHTML(g, a, pos(g, [0.2, 0.3])), /Bisher|Bilder bisher/);
});

test('number of places in the plural, up to lattice translations (c2mm, position c)', () => {
  const g = group('c2mm');
  const p = ([0.25, 0.25] as [number, number]);
  for (let k = 2; k <= g.ops.length * 2; k++) {
    const s = stepData(g, p, k);
    if (s.translations || s.images[s.images.length - 1].equal === null || s.different === 1) continue;
    assert.match(stepHTML(g, s, pos(g, p)), new RegExp(`Bisher <strong>${s.different}</strong> verschiedene Stellen \\(bis auf Gittertranslationen\\) aus ${s.k} Bildern`));
    return;
  }
  assert.fail('no step with coinciding and several places found');
});

test('c2mm: second half of the list with (½, ½)+, numbers with prime', () => {
  const g = group('c2mm');
  const s = stepData(g, [0.12, 0.31], 5);
  assert.equal(s.images[4].no, 1);
  assert.deepEqual(s.images[4].centr, [0.5, 0.5]);
  assert.match(stepHTML(g, s, pos(g, [0.12, 0.31])), /Operation \(1′\)/);
});

test('panel A: images outside the cell, path of the current operation, line marked in the link', () => {
  const z = { ...startState(), group: 'p4mm', step: 2 };
  const a = panelA('p4mm', z, F);
  assert.match(a.svg, /class="step-overlay"/);
  assert.match(a.svg, /\(2\)/);
  const empty = panelA('p4mm', startState(), F);
  assert.ok(a.view.s < empty.view.s, 'view includes x̄, ȳ outside the cell');
  const t = panelA('p4mm', { ...z, step: 9 }, F);
  assert.match(t.svg, /class="objects"|<g class="step-overlay">/);
  assert.match(hashOf(z), /step=2/);
  const z2 = startState(); applyHash(z2, '#m=group&g=p4mm&step=3');
  assert.equal(z2.step, 3);
  applyHash(z2, '#m=group&g=p4mm&step=x');
  assert.equal(z2.step, 0);
});
