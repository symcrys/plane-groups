// Hermann-Mauguin symbols and indices with an overbar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hmParts, hmHTML, hmText, hklHTML, indices, esc, hmLabel, hklLabel } from '../js/format.ts';

test('HM symbol: bar over the number after the minus', () => {
  assert.deepEqual(hmParts('-43m'), [{ t: '4', bar: true }, { t: '3', bar: false }, { t: 'm', bar: false }]);
  assert.equal(hmHTML('m-3m'), '<span role="img" aria-label="m, 3 quer, m">m<span class="ov">3</span>m</span>');
  assert.equal(hmText('-6m2'), '6̅m2');
});

test('indices: negative ones with bar, four-digit with i = −(h + k)', () => {
  assert.equal(hklHTML([1, -1, 0]), '(<span role="img" aria-label="1, 1 quer, 0">1<span class="ov">1</span>0</span>)');
  assert.equal(hklHTML([0, 0, 1], false, ['[', ']']), '[<span role="img" aria-label="0, 0, 1">001</span>]');
  assert.deepEqual(indices([1, 0, 1], true), [1, 0, -1, 1]);
});

test('esc: text and attribute values escaped (#64)', () => {
  assert.equal(esc(`<a href="x" title='y'>&</a>`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  assert.equal(esc(42), '42');
});

test('announcement text for screen readers (#82, decisions of Thomas, 8.11.2026): digits individually, “quer”, “über”, “Punkt”', () => {
  // 222 and (110) would otherwise be read as a number, 4̄ as “minus 4”
  assert.equal(hmLabel('222'), '2, 2, 2');
  assert.equal(hmLabel('-42m'), '4 quer, 2, m');
  assert.equal(hmLabel('4/mmm'), '4 über m, m, m');
  assert.equal(hmLabel('2/m 2/m 2/m'), '2 über m, 2 über m, 2 über m');
  assert.equal(hmLabel('-1'), '1 quer');
  assert.equal(hmLabel('..m'), 'Punkt, Punkt, m');
  assert.equal(hmLabel('4m.m'), '4, m, Punkt, m');
  assert.equal(hklLabel([1, -1, 0]), '1, 1 quer, 0');
  assert.equal(hklLabel([1, 0, 1], true), '1, 0, 1 quer, 1', 'Miller-Bravais with i');
  assert.equal(hklLabel([10, -1, 0]), '10, 1 quer, 0', 'two-digit indices stay one number');
  assert.match(hmHTML('<"'), /aria-label="&lt;, &quot;">&lt;&quot;</, 'announcement text escaped');
  assert.equal(hmHTML(''), '', 'no graphic without name');
});
