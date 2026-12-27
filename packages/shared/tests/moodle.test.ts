// Moodle-Export (tools/moodle.ts): Maskierung in Text und Attributen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { questionXML, xmlEsc, attrEsc } from '../tools/moodle.ts';

test('Maskierung: Text ohne, Attribute mit doppelten Anführungszeichen', () => {
  assert.equal(xmlEsc('a < b & "c"'), 'a &lt; b &amp; "c"');
  assert.equal(attrEsc('a < b & "c"'), 'a &lt; b &amp; &quot;c&quot;');
});

test('Alternativtexte von Bildern bleiben gültige Attribute, auch mit Anführungszeichen', () => {
  const chapter = [{ no: 1, title: 'Kapitel' }];
  const imageSVG = () => '<svg xmlns="http://www.w3.org/2000/svg"/>';
  const q: Parameters<typeof questionXML>[0] = {
    id: 'x-1-01', chapter: 1, type: 'image-image', question: 'Welches?', image: '#a', imageAlt: 'Bild "A"',
    answers: [{ app: '#b', alt: 'Antwort "B"' }, { app: '#c', alt: 'C' }], correct: [0], explanation: 'because', source: 'Q',
  };
  const xml = questionXML(q, { chapter: chapter, imageSVG });
  assert.match(xml, /alt="Bild &quot;A&quot;"/);
  assert.match(xml, /alt="Antwort &quot;B&quot;"/);
  assert.doesNotMatch(xml, /alt="[^"]*"[^ >]/);
});
