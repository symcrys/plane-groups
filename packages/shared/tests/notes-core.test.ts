// Notes: section numbers and references (js/notes-core.ts, #85), without a browser. The linking in the browser is
// checked by tests/browser/notes.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sectionLinks, notesOutline, checkSectionLinks } from '../js/notes-core.ts';

const numbers = (t: string) => sectionLinks(t).map((x) => x.number_);
const texts = (t: string) => sectionLinks(t).map((x) => t.slice(x.start, x.end));

test('section references: forms of a reference', () => {
  assert.deepEqual(texts('wie in Abschnitt 4.2 gezeigt'), ['Abschnitt 4.2']);
  assert.deepEqual(texts('(Abschn. 4.2)'), ['Abschn. 4.2']);
  assert.deepEqual(texts('Abschnitt 1.2.'), ['Abschnitt 1.2'], 'the full stop at the end of the sentence does not belong to it');
  assert.deepEqual(texts('Abschnitte 3.3–3.4'), ['Abschnitte 3.3', '3.4']);
  assert.deepEqual(texts('Abschnitte 2.5 und 3.4, Kapitel 5'), ['Abschnitte 2.5', '3.4']);
  assert.deepEqual(texts('Abschnitte 2.5, 3.1 und 10.12'), ['Abschnitte 2.5', '3.1', '10.12']);
  assert.deepEqual(sectionLinks('Abschnitt 4.2 und Abschnitte 1.1–1.2').map((x) => x.single), [true, false, false]);
  assert.deepEqual(texts('des Abschnitts 3.1 und in den Abschnitten 3.1 und 3.2'), ['Abschnitts 3.1', 'Abschnitten 3.1', '3.2']);
});

test('section references: no references to other works', () => {
  assert.deepEqual(numbers('Borchardt-Ott & Sowa, Abschn. 7.1, Abb. 7.12'), [], 'citation form with comma');
  assert.deepEqual(numbers('Hoffmann (2016),\n        Abschn. 4.2'), [], 'comma before a line break with indentation');
  assert.deepEqual(numbers('umgekehrt (Abschn. 7.2, S. 104, Fussnote 6)'), [], 'page number');
  assert.deepEqual(numbers('Schraubenachse (Abschn. 2.2.7)'), [], 'three levels');
  assert.deepEqual(numbers('Abschnitt 4'), [], 'chapter without section');
  assert.deepEqual(numbers('Abb. 4.2 und Kap. 3.1'), []);
});

const HTML = `<!doctype html><html><body>
<nav class="toc"><ol><li><a href="#k1"><span class="no">1</span>Eins</a><ol><li><a href="#a">A</a></li></ol></li></ol></nav>
<main><article>
<section id="buildUp"><h2>So ist das Skript aufgebaut</h2><p>Abschnitt 9.9 hier nicht, weil ohne Nummer?</p></section>
<section id="k1"><h2><span class="no">1</span>Eins</h2>
  <p>Einleitung, siehe Abschnitt 1.2 und <a href="https://x/notes.html#y">Skript, Abschnitt 7.7</a>.</p>
  <section id="a"><h3>Erster &amp; bester</h3><p>Text<br>mehr <img src="x.png" alt=""></p></section>
  <div class="box advanced"><h4>Vertiefung</h4><p>Kein Abschnitt.</p></div>
  <section id="b" data-level="advanced" data-id="x"><h3>Zweiter</h3><p>Vgl. Abschn.&nbsp;1.1 und Abschnitt 1.3.</p>
    <figure><svg viewBox="0 0 10 10"><text x="1" y="1">Abschnitt 1.1</text><path d="M0 0" /></svg></figure></section>
  <div class="sources"><ul><li>Hoffmann (2016), Abschn. 4.2</li><li>Kleber Abschnitt 5.5</li></ul></div>
</section>
<section id="k2"><h2><span class="no">2</span>Zwei</h2>
  <section id="c"><h3>Dritter</h3><p>Hoffmann zeigt das anders (Abschnitt 2.1). Doppelt: Abschnitt 1.1 „Erster &amp; bester“.</p></section>
  <section class=x><h3>Ohne id</h3><p>Wie in Abschnitt <b>1.1</b>.</p></section>
</section>
</article></main></body></html>`;

test('notesOutline: numbers per chapter, advanced sections count', () => {
  const { numbers: n, text } = notesOutline(HTML);
  assert.deepEqual([...n].map(([k, v]) => `${k} ${v.id} ${v.title}`), ['1.1 a Erster & bester', '1.2 b Zweiter', '2.1 c Dritter', '2.2  Ohne id']);
  assert.ok(!text.includes('7.7') && !text.includes('4.2') && !text.includes('5.5'), 'links and sources are excluded');
  assert.equal(text.match(/Abschnitt 1\.1/g)?.length, 1, 'text in SVG is excluded (only the reference in section 2.1 counts)');
});

test('checkSectionLinks: missing section and reference in the sentence of a work', () => {
  const { findings, links_ } = checkSectionLinks(HTML);
  assert.equal(links_, 6);
  assert.deepEqual(findings.map((b) => b.replace(/:.*/, '')), [
    'Section 2.2 “Ohne id” has no id; references to it do not become a link',
    'Reference to section 1.1 across an element boundary (write word and number in the same text)',
    'Section 9.9 does not exist',
    'Section 1.3 does not exist',
    'Section 2.1 in the sentence of a cited work (citation form “work, sec. x.y”?)',
    'Section 1.1',
  ]);
  assert.match(findings[5], /title is already in the text/);
  assert.ok(findings.every((b) => !b.includes('\u0000') && !b.includes('\u0001')), 'no control characters in the findings');
});
