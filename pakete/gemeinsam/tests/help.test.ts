// Tooltips (js/help.ts, #114): Prüfhelfer für die Tests der Apps. Das Verhalten im Browser prüft
// tests/browser/help.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkTooltips, TIP_MAX } from '../js/help.ts';

const HTML = `
<a class="helpbtn" id="help-open" href="hilfe.html">?</a>
<button id="angle-btn" type="button">Winkel</button>
<button type="button" data-fig="a">A</button>
<input type="range" id="lat">
<input type="hidden" id="versteckt">
<select id='gruppe'></select>
<button class="intro-x" id="intro-close" type="button" aria-label="Schliessen">×</button>
<textarea id="notiz"></textarea>`;

test('pruefeTooltips: jedes Bedienelement mit id hat einen Tooltip oder ist Ausnahme', () => {
  const tips = { 'angle-btn': 'Winkel zwischen zwei Flächenpolen messen.', lat: 'Breite', gruppe: 'Gruppe wählen', notiz: 'Notiz' };
  assert.deepEqual(checkTooltips(HTML, tips, { ohne: ['help-open', 'intro-close'] }), []);
  // fehlend: Link, Schliessen und Textfeld; versteckte Eingaben und Elemente ohne id zählen nicht
  assert.deepEqual(checkTooltips(HTML, { 'angle-btn': 'x', lat: 'x', gruppe: 'x' }), [
    'a#help-open: kein Tooltip', 'button#intro-close: kein Tooltip', 'textarea#notiz: kein Tooltip',
  ]);
});

test('pruefeTooltips: Ausnahmen müssen vorkommen und dürfen keinen Tooltip haben', () => {
  const tips = { 'angle-btn': 'x', lat: 'x', gruppe: 'x', notiz: 'x', 'intro-close': 'Schliessen' };
  assert.deepEqual(checkTooltips(HTML, tips, { ohne: ['help-open', 'intro-close', 'png-a'] }), [
    'intro-close: Ausnahme, hat aber einen Tooltip',
    'png-a: Ausnahme, aber kein Bedienelement mit dieser id im HTML',
  ]);
});

test('pruefeTooltips: Höchstlänge ohne Auszeichnung, Entitäten als ein Zeichen', () => {
  assert.equal(TIP_MAX, 120);
  const exact = 'a'.repeat(118) + '&amp;' + '<i>b</i>'; // 120 Zeichen
  const tooLong = exact + 'c';
  const tips = { 'angle-btn': exact, lat: tooLong, gruppe: 'x', notiz: 'x' };
  assert.deepEqual(checkTooltips(HTML, tips, { ohne: ['help-open', 'intro-close'] }), ['lat: Tooltip mit 121 Zeichen, länger als 120']);
  assert.deepEqual(checkTooltips(HTML, tips, { ohne: ['help-open', 'intro-close'], max: 200 }), []);
  assert.deepEqual(checkTooltips(HTML, tips, { ohne: ['help-open', 'intro-close'], longer: ['lat'] }), []);
  assert.deepEqual(checkTooltips(HTML, tips, { ohne: ['help-open', 'intro-close'], longer: ['lat', 'gruppe', 'fehlt'] }), [
    'gruppe: Ausnahme der Länge, aber nur 1 Zeichen (aus „laenger“ streichen)',
    'fehlt: Ausnahme der Länge ohne Tooltip',
  ]);
  const lang = { ...tips, lat: 'x'.repeat(161) };
  assert.deepEqual(checkTooltips(HTML, lang, { ohne: ['help-open', 'intro-close'], longer: ['lat'] }), ['lat: Tooltip mit 161 Zeichen, länger als 160']);
});

test('pruefeTooltips: title neben einem Tooltip, Ausnahmen dürfen eines haben', () => {
  const html = '<button id="mit" type="button" title="alt">A</button><a id="hilfe" href="h.html" title="Hilfe">?</a>';
  assert.deepEqual(checkTooltips(html, { mit: 'Tooltip.' }, { ohne: ['hilfe'] }), ['button#mit: title und Tooltip (title entfernen)']);
});

test('pruefeTooltips: Attribute genau gelesen, Kommentare übergangen', () => {
  const html = `<!-- <button id="alt">alt</button> -->
<button data-id="foo" id="bar">B</button>
<input id=ohneAnf>
<input data-type="hidden" id="sichtbar">
<input type=HIDDEN id="versteckt">
<button id="pfeil" data-x="1>2">P</button>`;
  assert.deepEqual(checkTooltips(html, { bar: 'x' }), ['input#ohneAnf: kein Tooltip', 'input#sichtbar: kein Tooltip', 'button#pfeil: kein Tooltip']);
});

test('pruefeTooltips: benannte Entitäten mit Ziffern und Zeichen mit Querstrich zählen als eines', () => {
  const html = '<button id="a">A</button>';
  // 116 + &frac12; + x̄ (x und U+0304) + &#772; (eigenständig, zählt als eines) + . = 120
  const t = 'a'.repeat(116) + '&frac12;' + 'x̄' + '&#772;' + '.';
  assert.deepEqual(checkTooltips(html, { a: t }), []);
  assert.equal(checkTooltips(html, { a: t + 'b' }).length, 1);
});
