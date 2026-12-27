// Geführte Abläufe (js/walkthrough.ts, #87): Prüfung der Daten, Verzweigung und das HTML eines Schritts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkWalkthroughs, byChapter, chapterTitle, GROUP_FROM, CUT_FROM, nextItem, newProgress, stepHTML, listHTML, announcement, walkthroughCard, result, readSnapshot, writeSnapshot, variant, chooseParameter, entry, key_, lastly } from '../js/walkthrough.ts';
import { emptyProgress, noteDown, progressFrom } from '../js/quiz-core.ts';
import { hmHTML, hklHTML } from '../js/format.ts';

import type { Walkthrough, Generated } from '../js/walkthrough.ts';
import type { Chapter } from '../js/quiz-core.ts';

const LINEAR: Walkthrough = {
  id: 'pos', mode: 'a', title: 'Spezielle Lage',
  steps: [
    { question: 'Was geschieht?', guess: ['weniger', 'gleich viele'], correct: 0, action: { text: 'Setzen', hash: '#m=a&x=0' }, observation: 'Weniger.', explanation: 'Weil …', notes: 'pos' },
    { question: 'Und jetzt?', action: { text: 'Werkzeug', act: 'tool' }, observation: 'So.' },
  ],
};
const TREE: Walkthrough = {
  id: 'determine', title: 'Bestimmen',
  steps: [
    { id: 'm', question: 'Spiegellinie?', guess: ['Ja', 'Nein'], next: { 0: 'g', 1: 'end' } },
    { id: 'g', question: 'Gleitspiegellinie?', guess: ['Ja', 'Nein'], next: { 0: 'end', 1: 'end' } },
    { id: 'end', question: 'Ergebnis', observation: 'Fertig.' },
  ],
};

test('pruefeAblaeufe: gültige Daten ohne Fehler', () => {
  assert.deepEqual(checkWalkthroughs([LINEAR, TREE], { acts: ['tool'], hashValid: (h) => h.startsWith('#m=') }), []);
});

test('pruefeAblaeufe: findet die typischen Fehler', () => {
  const f = checkWalkthroughs([
    LINEAR, // ohne aktionen: unbekannte Aktion
    { id: 'pos', title: 'twice', steps: [{ question: '?', guess: ['a'], correct: 3 }] },
    { id: 'circle', title: 'Schleife', steps: [{ id: 'a', question: '?', guess: ['x', 'y'], next: { 0: 'a', 1: 'isMissing' } }] },
    { id: 'beides', title: 'Handlung', steps: [{ question: '?', action: { text: 't', hash: '#a', act: 'b' } }] },
  ], { hashValid: () => false });
  const has = (r: RegExp) => assert.ok(f.some((x) => r.test(x)), `${r} in ${JSON.stringify(f)}`);
  has(/unbekannte Aktion tool/);
  has(/ungültige Adresse #m=a&x=0/);
  has(/pos: id doppelt/);
  has(/2–3 Antworten erwartet, 1/);
  has(/richtig ausserhalb/);
  has(/Ziel isMissing fehlt/);
  has(/circle: Schleife/);
  has(/genau eines von hash und aktion/);
});

test('naechster: der Reihe nach, bei Verzweigung nach der Antwort', () => {
  assert.equal(nextItem(LINEAR, 0, undefined), 1);
  assert.equal(nextItem(LINEAR, 1, undefined), -1);
  assert.equal(nextItem(TREE, 0, 0), 1);
  assert.equal(nextItem(TREE, 0, 1), 2);
  assert.equal(nextItem(TREE, 0, undefined), -1);
  assert.equal(nextItem(TREE, 2, 0), -1);
});

test('schrittHTML: vor der Handlung keine Beobachtung, Weiter gesperrt', () => {
  const st = newProgress(LINEAR);
  const h = stepHTML(st, { notesUrl: (a) => `notes.html#${a}` });
  assert.match(h, /Schritt 1 von 2/);
  assert.match(h, /class="linkbtn walkthrough-do" type="button" data-do="1"/);
  assert.doesNotMatch(h, /Weniger\./);
  assert.match(h, /data-nav="next" disabled/);
  assert.match(h, /data-nav="back" disabled/);
});

test('schrittHTML: nach der Handlung Beobachtung, Auflösung, Vorher/Nachher und Skript', () => {
  const st = newProgress(LINEAR);
  st.selected[0] = 1; st.shown.add(0); st.previous[0] = '#alt'; st.later_[0] = '#m=a&x=0';
  const h = stepHTML(st, { notesUrl: (a) => `notes.html#${a}` });
  assert.match(h, /Weniger\./);
  assert.match(h, /data-answer="0" aria-pressed="false" class="correct" aria-disabled="true">weniger <span class="walkthrough-mark">✓ trifft zu<\/span>/);
  assert.match(h, /data-answer="1" aria-pressed="true" class="wrong" aria-disabled="true">gleich viele <span class="walkthrough-yours">\(deine Vermutung\)<\/span>/);
  assert.match(h, /data-comparison="1">Vorher zeigen/);
  assert.match(h, /<a href="notes\.html#pos">Im Skript nachlesen<\/a>/);
  assert.doesNotMatch(h, /data-do/);
  assert.match(h, /data-nav="next">Weiter/);
});

test('schrittHTML: ohne Änderung der Adresse kein Vorher/Nachher; letzter Schritt „Fertig“', () => {
  const st = newProgress(LINEAR);
  st.way.push(1); st.shown.add(1); st.previous[1] = '#x'; st.later_[1] = '#x';
  const h = stepHTML(st);
  assert.doesNotMatch(h, /data-comparison/);
  assert.match(h, /data-nav="done">Fertig/);
  assert.match(h, /data-nav="back">/);
});

test('schrittHTML: Verzweigung ohne „von n“, Antwort ohne Auflösung', () => {
  const st = newProgress(TREE);
  st.selected[0] = 1; st.shown.add(0);
  const h = stepHTML(st);
  assert.match(h, /Schritt 1</);
  assert.doesNotMatch(h, /von 3/);
  assert.doesNotMatch(h, /richtig|falsch|trifft zu/);
  assert.match(h, /aria-label="Deine Antwort"/);
});

test('listeHTML: Abläufe als Knöpfe, Stand wie im Quiz markiert, Übersicht und Löschen', () => {
  assert.doesNotMatch(listHTML([LINEAR, TREE]), /walkthrough-snapshot|data-remove|✓/);
  const f = noteDown(emptyProgress(), 'pos', true);
  let h = listHTML([LINEAR, TREE], f);
  assert.match(h, /<li class="done"><button class="linkbtn" type="button" data-walkthrough="pos">Spezielle Lage <span aria-hidden="true">✓<\/span><span class="sr"> \(zuletzt richtig\)<\/span><\/button><\/li>/);
  assert.match(h, /<li><button class="linkbtn" type="button" data-walkthrough="determine">Bestimmen<\/button>/);
  assert.match(h, /Stand: 1 ✓ \(zuletzt richtig\), 0 ○ \(durchgespielt\), 1 offen\. <button class="linkbtn" type="button" data-remove="1">Stand löschen/);
  noteDown(f, 'pos', false);
  h = listHTML([LINEAR, TREE], f);
  assert.match(h, /<li class="played">.*Spezielle Lage <span aria-hidden="true">○<\/span><span class="sr"> \(durchgespielt\)/);
  assert.match(h, /Stand: 0 ✓ \(zuletzt richtig\), 1 ○ \(durchgespielt\), 1 offen\./);
  // Einträge anderer Modi zählen in der Übersicht nicht mit
  assert.doesNotMatch(listHTML([TREE], f), /walkthrough-snapshot/);
  assert.equal(listHTML([]), '');
});

test('ergebnis: richtig, wenn es eine Auflösung gab und jede beim ersten Mal zutraf; nur der gegangene Weg zählt', () => {
  const st = newProgress(LINEAR);
  st.way.push(1); st.selected[0] = 0;
  assert.equal(result(st), true);
  st.selected[0] = 1;
  assert.equal(result(st), false);
  st.firstOne[0] = 1; st.selected[0] = 0;
  assert.equal(result(st), false, 'nach der Auflösung umgewählt zählt nicht');
  const b = newProgress(TREE); b.selected[0] = 1; b.way.push(2);
  assert.equal(result(b), false, 'ohne Auflösung nur durchgespielt');
  const two: Walkthrough = { id: 'z', title: 'Z', steps: [
    { id: 'f', question: '?', guess: ['a', 'b'], next: { 0: 'x', 1: 'y' } },
    { id: 'x', question: 'X', guess: ['1', '2'], correct: 0 }, { id: 'y', question: 'Y', guess: ['1', '2'], correct: 1 },
  ] };
  const z = newProgress(two); z.selected[0] = 0; z.selected[1] = 1; z.firstOne[1] = 1; // Zweig x falsch, dann zurück
  z.selected[0] = 1; z.way.push(2); z.selected[2] = 1; z.firstOne[2] = 1;
  assert.equal(result(z), true, 'Antworten ausserhalb des Wegs zählen nicht');
});

test('standLesen/standSchreiben: Rundlauf, gesperrter und unbrauchbarer Speicher', () => {
  const alt = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const m: Map<string, string> = new Map();
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } } });
    assert.deepEqual(readSnapshot('a-experiments'), emptyProgress());
    writeSnapshot('a-experiments', noteDown(emptyProgress(), 'pos', true, 5));
    assert.deepEqual(readSnapshot('a-experiments').questions.pos, { n: 1, r: 1, lastOne: 1, t: 5 });
    for (const broken of ['x', '5', '{"v":1,"questions":[]}', '{"v":2,"questions":{}}']) { m.set('a-experiments', broken); assert.deepEqual(readSnapshot('a-experiments'), emptyProgress(), broken); }
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('locked'); } });
    assert.deepEqual(readSnapshot('a-experiments'), emptyProgress());
    assert.doesNotThrow(() => writeSnapshot('a-experiments', emptyProgress()));
  } finally {
    if (alt) Object.defineProperty(globalThis, 'localStorage', alt); else delete ((globalThis as any)).localStorage;
  }
  assert.deepEqual(progressFrom('{"v":1,"questions":[]}'), emptyProgress(), 'auch im Quiz: Array statt Objekt');
});

test('Handlung gesperrt, bis eine Vermutung gewählt ist (Entscheidung Thomas, 7.11.2026)', () => {
  const st = newProgress(LINEAR);
  assert.match(stepHTML(st), /data-do="1" disabled aria-describedby="walkthrough-why">Setzen<\/button><\/p><p class="walkthrough-why" id="walkthrough-why">Zuerst eine Vermutung wählen\./);
  st.selected[0] = 0;
  assert.match(stepHTML(st), /data-do="1">Setzen</);
});

test('Verzweigung: Blatt ohne weiter endet; vor der Antwort „Weiter“ statt „Fertig“; Antworten bleiben wählbar', () => {
  const two: Walkthrough = { id: 'z', title: 'Z', steps: [
    { id: 'f', question: '?', guess: ['a', 'b'], next: { 0: 'x', 1: 'y' } },
    { id: 'x', question: 'X', observation: 'x' }, { id: 'y', question: 'Y', observation: 'y' },
  ] };
  assert.equal(nextItem(two, 1, undefined), -1);
  assert.deepEqual(checkWalkthroughs([two]), []);
  const st = newProgress(two);
  assert.match(stepHTML(st), /data-nav="next" disabled>Weiter/);
  st.selected[0] = 1; st.shown.add(0);
  const h = stepHTML(st);
  assert.doesNotMatch(h, /aria-disabled/);
  assert.match(h, /data-nav="next">Weiter/);
  st.way.push(2);
  assert.match(stepHTML(st), /data-nav="done">Fertig/);
});

test('pruefeAblaeufe: Antworten ohne Ziel, falsche Schlüssel, nicht erreichbar, Modus und Anker', () => {
  const f = checkWalkthroughs([{ id: 'v', mode: 'q', title: 'V', steps: [
    { id: 'f', question: '?', guess: ['1', '2', '3', '4', '5'], next: { 0: 'e', '1.0': 'e' }, notes: 'nothing' },
    { id: 'e', question: 'E', observation: 'e' }, { id: 'tot', question: 'T', observation: 't' },
  ] }], { modes: ['a'], anchor: ['pos'] });
  const has = (r: RegExp) => assert.ok(f.some((x) => r.test(x)), `${r} in ${JSON.stringify(f)}`);
  has(/unbekannter Modus q/); has(/unbekannte Antwort 1\.0/); has(/Antwort 2 ohne Ziel/); has(/Schritt 3: nicht erreichbar/); has(/unbekannter Anker nothing/);
  assert.ok(!f.some((x) => /Antworten erwartet/.test(x)), 'fünf Antworten ohne Handlung sind erlaubt');
});

test('ansage: Auflösung und Beobachtung als Text ohne HTML', () => {
  const st = newProgress(LINEAR);
  st.selected[0] = 1; st.shown.add(0);
  assert.equal(announcement(st), 'Zutreffend: weniger. Deine Vermutung: gleich viele. Weniger. Weil …');
  st.selected[0] = 0;
  assert.match(announcement(st), /^Zutreffend: weniger\. Deine Vermutung trifft zu\./);
  assert.equal(announcement(newProgress(LINEAR)), '');
});

test('ansage: Querstrich als „quer“ wie in der Darstellung für Screenreader, Entitäten aus esc() als Zeichen (#90, #82)', () => {
  const a: Walkthrough = {
    id: 'q', title: 'Querstrich',
    steps: [{
      question: 'Welche Gruppe?', guess: ['<span class="ov">4</span>2<i>m</i>', '4'], correct: 0,
      action: { text: 'Zeigen', hash: '#g=-42m' },
      observation: '(<span class="ov">1</span><span class="ov">1</span>1) und (1<span class="ov">1</span>0) &amp; m<span class="ov">3</span>m',
      explanation: 'Lage <span class="ov"><i>x</i></span>+½, <span id="a" class=\'x ov\'>1</span>, <SPAN CLASS="ov">2</SPAN>, <span class="ovs">3</span>',
    }],
  };
  const st = newProgress(a);
  st.selected[0] = 1; st.shown.add(0);
  // vor #90 in stereography gemessen: „Deine Vermutung: 4.“ und „(111) …“ ohne die Querstriche
  assert.equal(announcement(st), 'Zutreffend: 4 quer 2m. Deine Vermutung: 4. (1 quer 1 quer 1) und (1 1 quer 0) & m 3 quer m Lage x quer +½, 1 quer, 2 quer, 3');
  // Symbole aus hmHTML/hklHTML mit ihrem Ansagetext (#82)
  st.walkthrough.steps[0].guess = [hmHTML('-42m'), hmHTML('4/mmm')];
  st.walkthrough.steps[0].observation = `Die Form ${hklHTML([1, -1, 1], false, ['{', '}'])} in ${hmHTML('m-3m')}.`;
  delete st.walkthrough.steps[0].explanation;
  assert.equal(announcement(st), 'Zutreffend: 4 quer, 2, m. Deine Vermutung: 4 über m, m, m. Die Form {1, 1 quer, 1} in m, 3 quer, m.');
  // Leerraum: Bindestrich, deutsche Anführungszeichen, Verhältnis
  st.walkthrough.steps[0].observation = `Die ${hmHTML('-4')}-Achse, „${hmHTML('mm2')}“, 2 : 1.`;
  assert.match(announcement(st), /Die 4 quer-Achse, „m, m, 2“, 2 : 1\.$/);
});

test('Erste Schritte (liste: false): Bedienschritte ohne Vermutung, überspringbar, ohne „Alle Experimente“', () => {
  const firstSteps: Walkthrough = { id: 'firstSteps', title: 'Erste Schritte', steps: [
    { question: '<b>Gruppe wählen.</b> …', action: { text: 'p4mm wählen', hash: '#g=p4mm' } },
    { question: '<b>Darstellung.</b> …', action: { text: 'öffnen', act: 'display' } },
  ] };
  assert.deepEqual(checkWalkthroughs([firstSteps], { acts: ['display'] }), []);
  const h = stepHTML(newProgress(firstSteps), { list: false });
  assert.doesNotMatch(h, /Alle Experimente/);
  assert.match(h, /data-do="1">p4mm wählen/);
  assert.match(h, /data-nav="next">Weiter/);
});

/** Erzeugtes Experiment (#92): Zahl der Pole je Gruppe. */
const GEN: Generated = {
  id: 'poleCount', mode: 'a', title: 'Wie viele Pole?',
  params: () => ['2', '4', '6'],
  make: (p) => [{ question: `Gruppe ${p}?`, guess: [p, String(2 * Number(p))], correct: 0, action: { text: 'Zeigen', hash: `#g=${p}` }, observation: `${p} Pole.` }],
};

test('Erzeugte Abläufe: Prüfung jeder Variante, typische Fehler', () => {
  assert.deepEqual(checkWalkthroughs([GEN, LINEAR], { acts: ['tool'], hashValid: (h) => h.startsWith('#') }), []);
  const f = checkWalkthroughs([
    { ...GEN, make: (p) => [{ question: '?', guess: ['a'], correct: 0, action: { text: 't', hash: `#${p}` }, observation: 'b' }] },
    { id: 'empty', title: 'L', params: () => [], make: () => [] },
    { id: 'twice', title: 'D', params: () => ['x', 'x'], make: () => [{ question: 'X', observation: 'x' }] },
    ({ id: 'without', title: 'O', params: () => ['x'] } as any),
    ({ id: 'nurmake', title: 'M', make: () => [] } as any),
    { id: 'a:b', title: 'Doppelpunkt', steps: [{ question: 'X', observation: 'x' }] },
  ], { hashValid: (h) => h !== '#4' });
  const has = (r: RegExp) => assert.ok(f.some((x) => r.test(x)), `${r} in ${JSON.stringify(f)}`);
  has(/^poleCount:2, Schritt 1: 2–3 Antworten erwartet/); has(/^poleCount:4, Schritt 1: ungültige Adresse #4/);
  has(/empty: keine Parameter/); has(/twice: Parameter doppelt/); has(/without: erzeugt braucht params und make/); has(/a:b: id mit Doppelpunkt/); has(/nurmake: make ohne params/);
});

test('waehleParameter: nie gespielt vor zuletzt falsch vor zuletzt richtig, nicht dieselbe Aufgabe wie eben', () => {
  const f = emptyProgress();
  assert.equal(chooseParameter(GEN, f, () => 0), '2');
  assert.equal(chooseParameter(GEN, f, () => 0.99), '6');
  assert.equal(chooseParameter(GEN, f, () => 0, '2'), '4');
  noteDown(f, 'poleCount:2', true); noteDown(f, 'poleCount:4', false);
  assert.equal(chooseParameter(GEN, f, () => 0), '6', 'nie gespielt zuerst');
  noteDown(f, 'poleCount:6', true);
  assert.equal(chooseParameter(GEN, f, () => 0.5), '4', 'dann zuletzt falsch');
  assert.equal(chooseParameter(GEN, f, () => 0, '4'), '2', 'ohne die eben gestellte');
  assert.equal(chooseParameter({ ...GEN, params: () => ['2'] }, f, () => 0, '2'), '2', 'nur ein Parameter: dieselbe');
});

test('Erzeugte Abläufe: Schlüssel id:parameter, Liste mit ↻ und dem zuletzt gespielten Stand, „Neue Aufgabe“ am Ende', () => {
  const v = variant(GEN, '4');
  assert.equal(key_(v), 'poleCount:4'); assert.equal(key_(LINEAR), 'pos');
  assert.equal(v.steps[0].question, 'Gruppe 4?');
  const f = emptyProgress();
  assert.equal(entry(GEN, f), undefined);
  noteDown(f, 'poleCount:2', true, 1); noteDown(f, 'poleCount:4', false, 2);
  assert.equal(entry(GEN, f)?.lastOne, 0, 'der zuletzt gespielte zählt');
  assert.equal(entry({ ...GEN, id: 'pol' }, f), undefined, 'nur Schlüssel mit genau dieser id');
  assert.equal(lastly(GEN, f), '4');
  assert.equal(entry({ ...GEN, params: () => ['2'] }, f)?.lastOne, 1, 'entfernte Parameter zählen nicht');
  assert.doesNotMatch(stepHTML(Object.assign(newProgress(v), { selected: { 0: 0 }, shown: new Set([0]) }), { list: false }), /data-nav="fresh"/, 'nicht in den Erste Schritten');
  const h = listHTML([GEN], f);
  assert.match(h, /Wie viele Pole\? <span class="walkthrough-fresh" aria-hidden="true">↻<\/span><span class="sr"> \(immer neue Aufgaben\)<\/span> <span aria-hidden="true">○/);
  const st = newProgress(v);
  assert.match(stepHTML(st), /data-nav="fresh" disabled>Neue Aufgabe/, 'gesperrt bis zur Handlung, wie „Fertig“');
  st.selected[0] = 0; st.shown.add(0);
  assert.match(stepHTML(st), /data-nav="fresh">Neue Aufgabe<\/button><button class="linkbtn" type="button" data-nav="done">Fertig/);
  assert.doesNotMatch(stepHTML(Object.assign(newProgress(LINEAR), { way: [0, 1], shown: new Set([0, 1]) })), /data-nav="fresh"/, 'feste Abläufe ohne');
});

test('ablaufKarte: Live-Region beim Wechsel des Modus geleert, ausstehende Ansage entfällt (#90)', async () => {
  // kleine Nachbildung des DOM: nur, was ablaufKarte für Klicks und die Ansage braucht
  const g: Record<string, any> = globalThis;
  class HTMLElement {}
  class HTMLButtonElement extends HTMLElement {
    dataset: Record<string, string>;
    disabled: boolean;
    constructor(dataset: Record<string, string>) { super(); this.dataset = dataset; this.disabled = false; }
    getAttribute() { return null; }
    closest() { return this; }
  }
  const frame: Map<number, () => void> = new Map();
  let no_ = 0;
  Object.assign(g, {
    HTMLElement, HTMLButtonElement,
    requestAnimationFrame: (f: () => void) => { frame.set(++no_, f); return no_; },
    cancelAnimationFrame: (n: number) => { frame.delete(n); },
  });
  const paint = () => { const f = [...frame.values()]; frame.clear(); f.forEach((x) => x()); };
  try {
    const content = { innerHTML: '', querySelector: () => null };
    const live = { textContent: '' };
    let click: (e: { target: any }) => void = () => {};
    const el = {
      /** @param _h Gerüst aus Inhalt und Live-Region (hier schon vorhanden) */
      set innerHTML(_h: string) { /* nichts */ },
      firstElementChild: content, lastElementChild: live,
      addEventListener: (_t: string, f: any) => { click = f; },
    };
    const k = walkthroughCard((el as any), [LINEAR, { ...LINEAR, id: 'b-pos', mode: 'b' }], { applyTo: () => {}, urlState: () => '#' });
    const press = (d: Record<string, string>) => click({ target: new HTMLButtonElement(d) });
    k.mode('a'); k.startIt('pos');
    press({ answer: '1' }); press({ do: '1' }); paint();
    assert.match(live.textContent, /^Zutreffend: weniger\./);
    k.mode('b');
    assert.equal(live.textContent, '', 'Text des vorigen Modus geleert');
    // ausstehende Ansage: ein Moduswechsel vor dem nächsten Bild verwirft sie
    k.mode('a'); k.startIt('pos'); press({ answer: '0' }); press({ do: '1' });
    k.mode('b'); paint();
    assert.equal(live.textContent, '');
  } finally {
    for (const n of ['HTMLElement', 'HTMLButtonElement', 'requestAnimationFrame', 'cancelAnimationFrame']) delete g[n];
  }
});

// Gliederung nach Kapiteln (#107): ab 6 Experimenten je Modus, Reihenfolge der Kapitel, darin der Daten
const CH: Chapter[] = [{ no: 1, title: 'Erstes', short: 'Eins', anchor: 'k1' }, { no: 2, title: 'Zweites', short: 'Zwei', anchor: 'k2' }, { no: 3, title: 'Drittes', short: 'Drei', anchor: 'k3' }];
/** Experiment mit einem Schritt. */
const ex = (id: string, chapter?: number, mode: string = 'a'): Walkthrough => ({ id, mode: mode, ...(chapter === undefined ? {} : { chapter: chapter }), title: `T-${id}`, steps: [{ question: id, observation: 'b' }] });

test('nachKapitel: Schwelle 6, Reihenfolge der Kapitel, ohne Kapitel zuletzt', () => {
  assert.equal(GROUP_FROM, 6);
  const five = ['a', 'b', 'c', 'd', 'e'].map((id) => ex(id, 2));
  assert.deepEqual(byChapter(five, CH), [{ chapter: null, entryList: five }], 'unter 6: eine Gruppe ohne Kapitel');
  const six = [ex('a', 3), ex('b', 1), ex('c'), ex('d', 3), ex('e', 1), ex('f', 9)];
  assert.deepEqual(byChapter(six, []), [{ chapter: null, entryList: six }], 'ohne Kapitel: flach');
  assert.deepEqual(byChapter(six), [{ chapter: null, entryList: six }]);
  const g = byChapter(six, CH);
  // Kapitel 2 hat keine Einträge und entfällt; unbekanntes Kapitel 9 und fehlendes zu „Weitere“
  assert.deepEqual(g.map((x) => [x.chapter?.no ?? null, x.entryList.map((e) => e.id)]), [[1, ['b', 'e']], [3, ['a', 'd']], [null, ['c', 'f']]]);
  assert.equal(chapterTitle(CH[1]), '<span class="sr">Kapitel </span>2 Zwei');
  assert.equal(chapterTitle(null), 'Weitere');
});

test('nachKapitel: nur gegliedert, wenn im Schnitt mindestens 2 Einträge auf eine Gruppe kommen (Thomas, 15.11.2026)', () => {
  assert.equal(CUT_FROM, 2);
  const K5 = [1, 2, 3, 4, 5].map((no_) => ({ no: no_, title: `K${no_}`, short: `K${no_}`, anchor: `k${no_}` }));
  // 7 Einträge in 4 Kapiteln: 1,75 im Schnitt, also flach in der Reihenfolge der Daten
  const seven = [ex('a', 1), ex('b', 1), ex('c', 2), ex('d', 3), ex('e', 4), ex('f', 4), ex('g', 4)];
  assert.deepEqual(byChapter(seven, K5), [{ chapter: null, entryList: seven }]);
  // 8 Einträge in 4 Kapiteln: genau 2, also gegliedert, auch mit einem Kapitel zu einem Eintrag
  const eight = [...seven, ex('h', 2)];
  assert.deepEqual(byChapter(eight, K5).map((x) => [x.chapter?.no, x.entryList.length]), [[1, 2], [2, 2], [3, 1], [4, 3]]);
  // „Weitere“ zählt als Gruppe: 6 Einträge in 2 Kapiteln und „Weitere“ (2 im Schnitt) gegliedert, mit 3 Kapiteln dazu nicht
  const six = [ex('a', 1), ex('b', 1), ex('c', 2), ex('d', 2), ex('e'), ex('f')];
  assert.equal(byChapter(six, K5).length, 3);
  const distributed = [ex('a', 1), ex('b', 2), ex('c', 3), ex('d', 4), ex('e'), ex('f')];
  assert.deepEqual(byChapter(distributed, K5), [{ chapter: null, entryList: distributed }]);
});

test('listeHTML: ab 6 Einträgen Titel je Kapitel, Listen damit beschriftet, durchgehend nummeriert', () => {
  const six = [ex('a', 3), ex('b', 1), ex('c', 1), ex('d', 3), ex('e', 1), ex('f', 3)];
  const h = listHTML(six, emptyProgress(), CH);
  const title = [...h.matchAll(/<p class="walkthrough-chapter" id="([^"]+)"><span class="sr">Kapitel <\/span>([^<]*)<\/p>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(title, [['walkthrough-ch-1', '1 Eins'], ['walkthrough-ch-3', '3 Drei']]);
  assert.deepEqual([...h.matchAll(/data-walkthrough="([^"]+)"/g)].map((m) => m[1]), ['b', 'c', 'e', 'a', 'd', 'f']);
  assert.match(h, /<ol class="walkthrough-list" aria-labelledby="walkthrough-ch-1">/, 'erste Liste ohne start');
  assert.match(h, /<ol class="walkthrough-list" start="4" aria-labelledby="walkthrough-ch-3">/);
  assert.doesNotMatch(h, /<h\d/, 'keine Überschriften in der Seitenleiste');
  // Einträge ohne bekanntes Kapitel zuletzt unter „Weitere“, Nummern laufen weiter
  const w = listHTML([...six, ex('g'), ex('h', 9)], emptyProgress(), CH);
  assert.match(w, /<p class="walkthrough-chapter" id="walkthrough-ch-further">Weitere<\/p><ol class="walkthrough-list" start="7" aria-labelledby="walkthrough-ch-further"><li><button class="linkbtn" type="button" data-walkthrough="g">/);
  // ein erzeugtes Experiment steht in seinem Kapitel
  const gen: Generated = { id: 'gen', mode: 'a', chapter: 1, title: 'Erzeugt', params: () => ['x'], make: () => [{ question: 'x', observation: 'b' }] };
  const withGen = listHTML([...six, gen], emptyProgress(), CH);
  assert.deepEqual([...withGen.matchAll(/data-walkthrough="([^"]+)"/g)].map((m) => m[1]), ['b', 'c', 'e', 'gen', 'a', 'd', 'f']);
  // unter der Schwelle oder ohne Kapitel: flach wie bisher
  assert.doesNotMatch(listHTML(six.slice(0, 5), emptyProgress(), CH), /walkthrough-chapter|start=|aria-labelledby/);
  assert.doesNotMatch(listHTML(six), /walkthrough-chapter|start=|aria-labelledby/);
  // breiter Einzug nur bei zweistelligen Nummern (#123), in einer gegliederten Liste für alle Teillisten
  assert.doesNotMatch(listHTML([...six, gen, ex('g', 1), ex('h', 3)], emptyProgress(), CH), /twoDigit/, '9 Einträge');
  const ten = listHTML([...six, gen, ex('g', 1), ex('h', 3), ex('i', 3)], emptyProgress(), CH);
  assert.equal(ten.match(/<ol class="walkthrough-list twoDigit"/g)?.length, 2, 'beide Teillisten breit');
  assert.doesNotMatch(ten, /<ol class="walkthrough-list"[ >]/);
  assert.match(listHTML(Array.from({ length: 10 }, (_, i) => ex(`f${i}`))), /^(?:(?!<ol).)*<ol class="walkthrough-list twoDigit">/s, 'flat');
  // ab 6, aber im Schnitt unter 2 je Kapitel: flach (6 Einträge in 4 Gruppen)
  const distributed = [ex('a', 1), ex('b', 2), ex('c', 3), ex('d', 3), ex('e'), ex('f')];
  assert.doesNotMatch(listHTML(distributed, emptyProgress(), CH), /walkthrough-chapter|start=|aria-labelledby/);
  // Stand über den ganzen Modus
  const f = emptyProgress();
  noteDown(f, 'b', true); noteDown(f, 'f', false);
  assert.match(listHTML(six, f, CH), /Stand: 1 ✓ \(zuletzt richtig\), 1 ○ \(durchgespielt\), 4 offen/);
});

test('pruefeAblaeufe: Daten je Modus in der Reihenfolge der Kapitel (Review des PR #146)', () => {
  // Einträge ohne bekanntes Kapitel zählen nicht; ein Experiment ohne Modus zählt in jedem Modus mit
  assert.deepEqual(checkWalkthroughs([ex('a1', 1), ex('a2'), ex('a3', 2), ex('a4', 9), ex('a5', 2)], { chapter: CH }), ['a4: unbekanntes Kapitel 9']);
  assert.deepEqual(checkWalkthroughs([ex('a1', 2), ex('a2', 1), ex('b1', 3, 'b'), ex('b2', 1, 'b')], { chapter: CH }), [
    'Modus a: a2 steht nach a1, nicht in der Reihenfolge der Kapitel',
    'Modus b: b2 steht nach b1, nicht in der Reihenfolge der Kapitel',
  ]);
  assert.deepEqual(checkWalkthroughs([ex('a1', 2), ex('all', 1, undefined)], { chapter: CH, modes: ['a', 'b'] }), ['Modus a: all steht nach a1, nicht in der Reihenfolge der Kapitel']);
  assert.deepEqual(checkWalkthroughs([ex('a1', 2), ex('a2', 1)]), [], 'ohne kapitel keine Prüfung');
});

test('pruefeAblaeufe: Kapitel bekannt, ab 6 je Modus vorhanden', () => {
  const no_ = CH; // wie in der App: KAPITEL direkt
  // Modus a: 6 Einträge (davon einer ohne Modus, er zählt in jedem Modus), Modus b: 2
  const data = [ex('a1', 1), ex('a2', 2), ex('a3', 2), ex('a4'), ex('a5', 3), ex('all', 3, undefined), ex('b1', undefined, 'b'), ex('b2', 7, 'b')];
  assert.deepEqual(checkWalkthroughs(data, { chapter: no_ }), [
    'b2: unbekanntes Kapitel 7',
    'a4: Kapitel fehlt (ab 6 Experimenten je Modus Pflicht)',
  ]);
  // b1 fehlt erst, wenn Modus b die Schwelle erreicht
  assert.deepEqual(checkWalkthroughs(data.filter((a) => a.id !== 'a4'), { chapter: no_ }), ['b2: unbekanntes Kapitel 7']);
  // ohne die Option keine Prüfung der Kapitel
  assert.deepEqual(checkWalkthroughs(data), []);
  // modi übergeben: auch ein Modus, in dem nur Experimente ohne Modus stehen, zählt
  const withoutMode = ['x1', 'x2', 'x3', 'x4', 'x5', 'x6'].map((id) => ex(id, undefined, undefined));
  assert.equal(checkWalkthroughs(withoutMode, { chapter: no_ }).length, 6);
  assert.equal(checkWalkthroughs(withoutMode, { chapter: no_, modes: ['a', 'b'] }).length, 6, 'je Experiment nur einmal gemeldet');
});

test('ablaufKarte: gibt kapitel an die Liste weiter, gezählt wird je Modus', (t) => {
  const g: Record<string, any> = globalThis;
  g.HTMLElement = class {};
  t.after(() => { delete g.HTMLElement; });
  const content = { innerHTML: '', querySelector: () => null };
  const el = {
    set innerHTML(_h: string) { /* Gerüst */ },
    firstElementChild: content, lastElementChild: { textContent: '' },
    addEventListener: () => {},
  };
  // Modus a: 5 eigene und eines ohne Modus (zählt in jedem Modus) = 6; Modus b: 1 eigenes und das ohne Modus
  const data = [ex('a1', 1), ex('a2', 2), ex('a3', 2), ex('a4', 3), ex('a5', 1), ex('all', 3, undefined), ex('b1', 1, 'b')];
  const k = walkthroughCard((el as any), data, { applyTo: () => {}, urlState: () => '#', chapter: CH });
  k.mode('a');
  assert.deepEqual([...content.innerHTML.matchAll(/id="walkthrough-ch-(\w+)"/g)].map((m) => m[1]), ['1', '2', '3']);
  k.mode('b');
  assert.doesNotMatch(content.innerHTML, /walkthrough-chapter/, 'unter der Schwelle flach');
  // ohne kapitel flach
  walkthroughCard((el as any), data, { applyTo: () => {}, urlState: () => '#' }).mode('a');
  assert.doesNotMatch(content.innerHTML, /walkthrough-chapter/);
});
