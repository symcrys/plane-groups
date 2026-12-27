// „Schritt für Schritt“: Bilder der ITA-Liste, zusammenfallende Bilder, Zähligkeit, Text, Link.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/ebenengruppen.ts';
import { group, pos, pointOnPosition } from '../src/symmetrie.ts';
import { stepData, itaOperations, panelA } from '../src/zeichnung.ts';
import { stepHTML } from '../src/schritte.ts';
import { startState, hashOf, applyHash } from '../src/zustand.ts';

const F = { paper: '#fff', ink: '#000', muted: '#666', line: '#ccc', accent: '#00f', accent2: '#f60', upper: '#036', crystal: '#9cf', dir: ['#a0a', '#0a0', '#aa0'], fc3: '#0aa', fc4: '#e80' };

for (const d of PLANE_GROUPS) {
  test(`${d.symbol}: am Ende so viele Stellen wie die Zähligkeit, für jede Wyckoff-Lage`, () => {
    const g = group(d.symbol);
    assert.equal(itaOperations(g).length, g.ordering);
    for (const w of g.wyckoff) {
      const p = pointOnPosition(g, w.b, [0.12, 0.31]);
      const l = pos(g, p);
      const s = stepData(g, p, g.ordering + 1);
      assert.equal(s.different, l.zaehligkeit, `${d.symbol} ${w.b}`);
      assert.ok(s.translations);
      const html = stepHTML(g, s, l);
      assert.ok(!/undefined|NaN/.test(html), `${d.symbol} ${w.b}`);
      for (let k = 1; k <= g.ordering; k++) assert.ok(!/undefined|NaN/.test(stepHTML(g, stepData(g, p, k), l)), `${d.symbol} ${w.b} Schritt ${k}`);
    }
  });
}

test('pm: Objekt auf der Spiegellinie: Bild (2) fällt auf Bild (1)', () => {
  const g = group('pm');
  const s = stepData(g, [0, 0.3], 2);
  assert.equal(s.images[1].equal, 0);
  assert.equal(s.images[1].gitter, false);
  assert.equal(s.different, 1);
  // auf x = 1/2 nur bis auf eine Gittertranslation
  const t = stepData(g, [0.5, 0.3], 2);
  assert.equal(t.images[1].gitter, true);
  const h = stepHTML(g, s, pos(g, [0, 0.3]));
  assert.match(h, /fällt genau auf Bild \(1\)/);
  // Zahl der Stellen nur beim Zusammenfallen, mit Einzahl und dem Bezug auf die Gittertranslationen
  assert.match(h, /alle 2 Bilder an <strong>einer<\/strong> Stelle \(bis auf Gittertranslationen\)/);
  assert.match(stepHTML(g, t, pos(g, [0.5, 0.3])), /bis auf eine Gittertranslation.*Bisher liegen alle 2 Bilder an <strong>einer<\/strong> Stelle/s);
  // allgemeine Lage: keine Zahl der Stellen in den Schritten
  const a = stepData(g, [0.2, 0.3], 2);
  assert.doesNotMatch(stepHTML(g, a, pos(g, [0.2, 0.3])), /Bisher|Bilder bisher/);
});

test('Zahl der Stellen in der Mehrzahl, bis auf Gittertranslationen (c2mm, Lage c)', () => {
  const g = group('c2mm');
  const p = ([0.25, 0.25] as [number, number]);
  for (let k = 2; k <= g.ops.length * 2; k++) {
    const s = stepData(g, p, k);
    if (s.translations || s.images[s.images.length - 1].equal === null || s.different === 1) continue;
    assert.match(stepHTML(g, s, pos(g, p)), new RegExp(`Bisher <strong>${s.different}</strong> verschiedene Stellen \\(bis auf Gittertranslationen\\) aus ${s.k} Bildern`));
    return;
  }
  assert.fail('kein Schritt mit Zusammenfallen und mehreren Stellen gefunden');
});

test('c2mm: zweite Hälfte der Liste mit (½, ½)+, Nummern mit Strich', () => {
  const g = group('c2mm');
  const s = stepData(g, [0.12, 0.31], 5);
  assert.equal(s.images[4].nr, 1);
  assert.deepEqual(s.images[4].centr, [0.5, 0.5]);
  assert.match(stepHTML(g, s, pos(g, [0.12, 0.31])), /Operation \(1′\)/);
});

test('Tafel A: Bilder ausserhalb der Zelle, Weg der aktuellen Operation, Zeile markiert im Link', () => {
  const z = { ...startState(), gruppe: 'p4mm', schritt: 2 };
  const a = panelA('p4mm', z, F);
  assert.match(a.svg, /class="schritte"/);
  assert.match(a.svg, /\(2\)/);
  const empty = panelA('p4mm', startState(), F);
  assert.ok(a.view.s < empty.view.s, 'Ansicht schliesst x̄, ȳ ausserhalb der Zelle ein');
  const t = panelA('p4mm', { ...z, schritt: 9 }, F);
  assert.match(t.svg, /class="objekte"|<g class="schritte">/);
  assert.match(hashOf(z), /schritt=2/);
  const z2 = startState(); applyHash(z2, '#m=eg&g=p4mm&schritt=3');
  assert.equal(z2.schritt, 3);
  applyHash(z2, '#m=eg&g=p4mm&schritt=x');
  assert.equal(z2.schritt, 0);
});
