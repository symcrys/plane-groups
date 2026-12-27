// Tooltips (js/help.ts, #114): check helper for the tests of the apps. The behaviour in the browser is checked by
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

test('checkTooltips: every control with an id has a tooltip or is an exception', () => {
  const tips = { 'angle-btn': 'Winkel zwischen zwei Flächenpolen messen.', lat: 'Breite', group: 'Gruppe wählen', memoText: 'Notiz' };
  assert.deepEqual(checkTooltips(HTML, tips, { without: ['help-open', 'intro-close'] }), []);
  // missing: link, close button and text field; hidden inputs and elements without id do not count
  assert.deepEqual(checkTooltips(HTML, { 'angle-btn': 'x', lat: 'x', group: 'x' }), [
    'a#help-open: no tooltip', 'button#intro-close: no tooltip', 'textarea#memoText: no tooltip',
  ]);
});

test('checkTooltips: exceptions have to occur and must not have a tooltip', () => {
  const tips = { 'angle-btn': 'x', lat: 'x', group: 'x', memoText: 'x', 'intro-close': 'Schliessen' };
  assert.deepEqual(checkTooltips(HTML, tips, { without: ['help-open', 'intro-close', 'png-a'] }), [
    'intro-close: exception, but has a tooltip',
    'png-a: exception, but no control with this id in the HTML',
  ]);
});

test('checkTooltips: maximum length without markup, entities as one character', () => {
  assert.equal(TIP_MAX, 120);
  const exact = 'a'.repeat(118) + '&amp;' + '<i>b</i>'; // 120 characters
  const tooLong = exact + 'c';
  const tips = { 'angle-btn': exact, lat: tooLong, group: 'x', memoText: 'x' };
  assert.deepEqual(checkTooltips(HTML, tips, { without: ['help-open', 'intro-close'] }), ['lat: tooltip with 121 characters, longer than 120']);
  assert.deepEqual(checkTooltips(HTML, tips, { without: ['help-open', 'intro-close'], max: 200 }), []);
  assert.deepEqual(checkTooltips(HTML, tips, { without: ['help-open', 'intro-close'], longer: ['lat'] }), []);
  assert.deepEqual(checkTooltips(HTML, tips, { without: ['help-open', 'intro-close'], longer: ['lat', 'group', 'isMissing'] }), [
    'group: length exception, but only 1 characters (remove from “longer”)',
    'isMissing: length exception without tooltip',
  ]);
  const lang = { ...tips, lat: 'x'.repeat(161) };
  assert.deepEqual(checkTooltips(HTML, lang, { without: ['help-open', 'intro-close'], longer: ['lat'] }), ['lat: tooltip with 161 characters, longer than 160']);
});

test('checkTooltips: title beside a tooltip, exceptions may have one', () => {
  const html = '<button id="with" type="button" title="alt">A</button><a id="help" href="h.html" title="Hilfe">?</a>';
  assert.deepEqual(checkTooltips(html, { with: 'Tooltip.' }, { without: ['help'] }), ['button#with: title and tooltip (remove title)']);
});

test('checkTooltips: attributes read exactly, comments skipped', () => {
  const html = `<!-- <button id="alt">alt</button> -->
<button data-id="foo" id="bar">B</button>
<input id=ohneAnf>
<input data-type="hidden" id="visible">
<input type=HIDDEN id="hidden">
<button id="arrow" data-x="1>2">P</button>`;
  assert.deepEqual(checkTooltips(html, { bar: 'x' }), ['input#ohneAnf: no tooltip', 'input#visible: no tooltip', 'button#arrow: no tooltip']);
});

test('checkTooltips: named entities with digits and characters with a bar count as one', () => {
  const html = '<button id="a">A</button>';
  // 116 + &frac12; + x̄ (x and U+0304) + &#772; (on its own, counts as one) + . = 120
  const t = 'a'.repeat(116) + '&frac12;' + 'x̄' + '&#772;' + '.';
  assert.deepEqual(checkTooltips(html, { a: t }), []);
  assert.equal(checkTooltips(html, { a: t + 'b' }).length, 1);
});
