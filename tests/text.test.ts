// Notation as in ITA: bar only for a leading minus, fractions as characters.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aeHTML, coordHTML, opHTML, numberText, posHTML, coordText, decimal, directionHTML, directionsLegend } from '../src/text.ts';
import { group } from '../src/symmetry.ts';
import { elementsInRange } from '../src/drawing.ts';

// bar as a combining character, compared in normal form NFC (ȳ also exists precomposed)
const withoutTags = (s: string) => s.replace(/<span class="ov"><i>([xy])<\/i><\/span>/g, '$1̄').replace(/<[^>]+>/g, '').normalize('NFC');
const equal = (a: string, b: string) => assert.equal(a, b.normalize('NFC'));

test('coordinates: leading minus as a bar, otherwise arithmetic sign', () => {
  equal(withoutTags(coordHTML('-x+1/2,y')), 'x̄+½, y');
  equal(withoutTags(coordHTML('-y,x-y')), 'ȳ, x−y');
  equal(withoutTags(coordHTML('-x+y,-x')), 'x̄+y, x̄');
  equal(withoutTags(coordHTML('-2x,-x')), '2x̄, x̄');
  equal(withoutTags(coordHTML('x-y,-y')), 'x−y, ȳ');
  equal(withoutTags(coordHTML('3/4,-y')), '¾, ȳ');
  equal(withoutTags(coordHTML('2/3,1/3')), '⅔, ⅓');
});

test('conditions of the asymmetric unit: minus sign, fraction characters, variables italic', () => {
  assert.equal(aeHTML('y ≤ 1/2 - x'), '<i>y</i> ≤ ½ − <i>x</i>');
  equal(withoutTags(aeHTML('y ≤ min(1 - x, (1 + x)/2)')), 'y ≤ min(1 − x, (1 + x)/2)');
  equal(withoutTags(aeHTML('0 ≤ x ≤ 2/3')), '0 ≤ x ≤ ⅔');
});

test('operations as in ITA', () => {
  equal(withoutTags(opHTML('4+ 0,0')), '4+ 0, 0');
  equal(withoutTags(opHTML('6- 0,0')), '6− 0, 0');
  equal(withoutTags(opHTML('m 1/4,y')), 'm ¼, y');
  equal(withoutTags(opHTML('g(1/2,1/2) x,x')), 'g(½, ½) x, x');
  equal(withoutTags(opHTML('t(1/2,1/2)')), 't(½, ½)');
  equal(withoutTags(opHTML('t(1/2,-1/2)')), 't(½, −½)');
  equal(withoutTags(opHTML('t(-1,3/2)')), 't(−1, 3/2)');
  equal(withoutTags(opHTML('g(-1/2,1/2) x,-x')), 'g(−½, ½) x, x̄');
  equal(withoutTags(opHTML('m x+1/2,-x')), 'm x+½, x̄');
});

test('numbers, site symmetry', () => {
  assert.equal(numberText(0.25), '¼');
  assert.equal(numberText(0), '0');
  assert.equal(numberText(1 / 3), '⅓');
  assert.equal(numberText(0.123), '0,123');
  assert.equal(numberText(0.12), '0,12');
  assert.equal(numberText(-0.31), '−0,31');
  assert.equal(numberText(-1 / 3), '−⅓');
  assert.equal(coordText([0.12, 0.31]), '(0,12; 0,31)');
  assert.equal(coordText([0.5, -0.25]), '(½, −¼)');
  assert.equal(coordText([0.5, 0.31]), '(½; 0,31)');
  assert.equal(directionHTML([-1, 1]), '[<span class="ov">1</span>1]');
  assert.equal(directionHTML([1, 2]), '[12]');
  assert.equal(decimal(1.35, 2), '1,35');
  assert.equal(decimal(-0.001, 2), '0,00');
  assert.equal(decimal(105, 1), '105,0');
  assert.equal(decimal(30, 1, { shorten: true }), '30');
  equal(withoutTags(posHTML('2mm.')), '2mm.');
});

test('legend of the viewing directions: one entry per position with lines, none in the oblique system', () => {
  const F = { paper: '#fff', ink: '#000', muted: '#888', line: '#ccc', field: '#888', accent: '#a00', accent2: '#0a0', upper: '#00a', crystal: '#eef', dir: ['#a0a', '#0aa', '#aa0'], fc3: '#333', fc4: '#444' };
  const legend = (id: string) => { const g = group(id); return directionsLegend(g.data.system, elementsInRange(g, 1).lines, F); };
  assert.deepEqual(legend('p2'), []);
  assert.equal(legend('pm').length, 1); // a position
  assert.equal(legend('p2mm').length, 2);
  assert.ok(legend('p2mm')[0].includes(F.dir[1]) && legend('p2mm')[1].includes(F.dir[2]));
  assert.ok(legend('p4mm').every((e) => e.includes('Normale ∥')));
  const g = group('p2mm');
  assert.ok(directionsLegend(g.data.system, elementsInRange(g, 1).lines, F, ' (in <i>a</i>′, <i>b</i>′)').every((e) => e.includes('(in <i>a</i>′, <i>b</i>′)')));
});
