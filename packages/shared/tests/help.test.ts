// Tooltips (js/help.ts, #114): Prüfhelfer für die Tests der Apps. Das Verhalten im Browser prüft
// tests/browser/help.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkTooltips, TIP_MAX } from '../js/help.ts';

const HTML = `
<a class="helpbtn" id="help-open" href="help.html">?</a>
<button id="angle-btn" type="button">Winkel</button>
<button type="button" data-fig="a">A</button>
<input type="range" id="lat">
<input type="hidden" id="hidden">
<select id='group'></select>
<button class="intro-x" id="intro-close" type="button" aria-label="Schliessen">×</button>
<textarea id="memoText"></textarea>`;

test('pruefeTooltips: jedes Bedienelement mit id hat einen Tooltip oder ist Ausnahme', () => {
  const tips = { 'angle-btn': 'Winkel zwischen zwei Flächenpolen messen.', lat: 'Breite', group: 'Gruppe wählen', memoText: 'Notiz' };
  assert.deepEqual(checkTooltips(HTML, tips, { without: ['help-open', 'intro-close'] }), []);
  // fehlend: Link, Schliessen und Textfeld; versteckte Eingaben und Elemente ohne id zählen nicht
  assert.deepEqual(checkTooltips(HTML, { 'angle-btn': 'x', lat: 'x', group: 'x' }), [
    'a#help-open: kein Tooltip', 'button#intro-close: kein Tooltip', 'textarea#memoText: kein Tooltip',
  ]);
});

test('pruefeTooltips: Ausnahmen müssen vorkommen und dürfen keinen Tooltip haben', () => {
  const tips = { 'angle-btn': 'x', lat: 'x', group: 'x', memoText: 'x', 'intro-close': 'Schliessen' };
  assert.deepEqual(checkTooltips(HTML, tips, { without: ['help-open', 'intro-close', 'png-a'] }), [
    'intro-close: Ausnahme, hat aber einen Tooltip',
    'png-a: Ausnahme, aber kein Bedienelement mit dieser id im HTML',
  ]);
});

test('pruefeTooltips: Höchstlänge ohne Auszeichnung, Entitäten als ein Zeichen', () => {
  assert.equal(TIP_MAX, 120);
  const exact = 'a'.repeat(118) + '&amp;' + '<i>b</i>'; // 120 Zeichen
  const tooLong = exact + 'c';
  const tips = { 'angle-btn': exact, lat: tooLong, group: 'x', memoText: 'x' };
  assert.deepEqual(checkTooltips(HTML, tips, { without: ['help-open', 'intro-close'] }), ['lat: Tooltip mit 121 Zeichen, länger als 120']);
  assert.deepEqual(checkTooltips(HTML, tips, { without: ['help-open', 'intro-close'], max: 200 }), []);
  assert.deepEqual(checkTooltips(HTML, tips, { without: ['help-open', 'intro-close'], longer: ['lat'] }), []);
  assert.deepEqual(checkTooltips(HTML, tips, { without: ['help-open', 'intro-close'], longer: ['lat', 'group', 'isMissing'] }), [
    'group: Ausnahme der Länge, aber nur 1 Zeichen (aus „laenger“ streichen)',
    'isMissing: Ausnahme der Länge ohne Tooltip',
  ]);
  const lang = { ...tips, lat: 'x'.repeat(161) };
  assert.deepEqual(checkTooltips(HTML, lang, { without: ['help-open', 'intro-close'], longer: ['lat'] }), ['lat: Tooltip mit 161 Zeichen, länger als 160']);
});

test('pruefeTooltips: title neben einem Tooltip, Ausnahmen dürfen eines haben', () => {
  const html = '<button id="with" type="button" title="alt">A</button><a id="help" href="h.html" title="Hilfe">?</a>';
  assert.deepEqual(checkTooltips(html, { with: 'Tooltip.' }, { without: ['help'] }), ['button#with: title und Tooltip (title entfernen)']);
});

test('pruefeTooltips: Attribute genau gelesen, Kommentare übergangen', () => {
  const html = `<!-- <button id="alt">alt</button> -->
<button data-id="foo" id="bar">B</button>
<input id=ohneAnf>
<input data-type="hidden" id="visible">
<input type=HIDDEN id="hidden">
<button id="arrow" data-x="1>2">P</button>`;
  assert.deepEqual(checkTooltips(html, { bar: 'x' }), ['input#ohneAnf: kein Tooltip', 'input#visible: kein Tooltip', 'button#arrow: kein Tooltip']);
});

test('pruefeTooltips: benannte Entitäten mit Ziffern und Zeichen mit Querstrich zählen als eines', () => {
  const html = '<button id="a">A</button>';
  // 116 + &frac12; + x̄ (x und U+0304) + &#772; (eigenständig, zählt als eines) + . = 120
  const t = 'a'.repeat(116) + '&frac12;' + 'x̄' + '&#772;' + '.';
  assert.deepEqual(checkTooltips(html, { a: t }), []);
  assert.equal(checkTooltips(html, { a: t + 'b' }).length, 1);
});
