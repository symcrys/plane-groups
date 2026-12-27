// Guided walkthroughs (js/walkthrough.ts, #87): check of the data, branching and the HTML of a step.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkWalkthroughs, byChapter, chapterTitle, GROUP_FROM, CUT_FROM, nextItem, newProgress, stepHTML, listHTML, announcement, walkthroughCard, result, readSnapshot, writeSnapshot, variant, chooseParameter, entry, key_, lastParameter } from '../js/walkthrough.ts';
import { emptyProgress, record, progressFrom } from '../js/quiz-core.ts';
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

test('checkWalkthroughs: valid data without errors', () => {
  assert.deepEqual(checkWalkthroughs([LINEAR, TREE], { acts: ['tool'], hashValid: (h) => h.startsWith('#m=') }), []);
});

test('checkWalkthroughs: finds the typical mistakes', () => {
  const f = checkWalkthroughs([
    LINEAR, // without actions: unknown action
    { id: 'pos', title: 'twice', steps: [{ question: '?', guess: ['a'], correct: 3 }] },
    { id: 'circle', title: 'Schleife', steps: [{ id: 'a', question: '?', guess: ['x', 'y'], next: { 0: 'a', 1: 'isMissing' } }] },
    { id: 'beides', title: 'Handlung', steps: [{ question: '?', action: { text: 't', hash: '#a', act: 'b' } }] },
  ], { hashValid: () => false });
  const has = (r: RegExp) => assert.ok(f.some((x) => r.test(x)), `${r} in ${JSON.stringify(f)}`);
  has(/unknown action tool/);
  has(/invalid address #m=a&x=0/);
  has(/pos: duplicate id/);
  has(/2–3 answers expected, 1/);
  has(/correct lies outside/);
  has(/target isMissing is missing/);
  has(/circle: loop in the flow/);
  has(/exactly one of hash and act/);
});

test('nextItem: in order, at a branch according to the answer', () => {
  assert.equal(nextItem(LINEAR, 0, undefined), 1);
  assert.equal(nextItem(LINEAR, 1, undefined), -1);
  assert.equal(nextItem(TREE, 0, 0), 1);
  assert.equal(nextItem(TREE, 0, 1), 2);
  assert.equal(nextItem(TREE, 0, undefined), -1);
  assert.equal(nextItem(TREE, 2, 0), -1);
});

test('stepHTML: before the action no observation, Next disabled', () => {
  const st = newProgress(LINEAR);
  const h = stepHTML(st, { notesUrl: (a) => `notes.html#${a}` });
  assert.match(h, /Schritt 1 von 2/);
  assert.match(h, /class="linkbtn walkthrough-do" type="button" data-do="1"/);
  assert.doesNotMatch(h, /Weniger\./);
  assert.match(h, /data-nav="next" disabled/);
  assert.match(h, /data-nav="back" disabled/);
});

test('stepHTML: after the action observation, resolution, before/after and notes', () => {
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

test('stepHTML: without a change of the address no before/after; last step “Done”', () => {
  const st = newProgress(LINEAR);
  st.way.push(1); st.shown.add(1); st.previous[1] = '#x'; st.later_[1] = '#x';
  const h = stepHTML(st);
  assert.doesNotMatch(h, /data-comparison/);
  assert.match(h, /data-nav="done">Fertig/);
  assert.match(h, /data-nav="back">/);
});

test('stepHTML: branch without “of n”, answer without resolution', () => {
  const st = newProgress(TREE);
  st.selected[0] = 1; st.shown.add(0);
  const h = stepHTML(st);
  assert.match(h, /Schritt 1</);
  assert.doesNotMatch(h, /von 3/);
  assert.doesNotMatch(h, /richtig|falsch|trifft zu/);
  assert.match(h, /aria-label="Deine Antwort"/);
});

test('listHTML: walkthroughs as buttons, state marked as in the quiz, overview and delete', () => {
  assert.doesNotMatch(listHTML([LINEAR, TREE]), /walkthrough-snapshot|data-remove|✓/);
  const f = record(emptyProgress(), 'pos', true);
  let h = listHTML([LINEAR, TREE], f);
  assert.match(h, /<li class="done"><button class="linkbtn" type="button" data-walkthrough="pos">Spezielle Lage <span aria-hidden="true">✓<\/span><span class="sr"> \(zuletzt richtig\)<\/span><\/button><\/li>/);
  assert.match(h, /<li><button class="linkbtn" type="button" data-walkthrough="determine">Bestimmen<\/button>/);
  assert.match(h, /Stand: 1 ✓ \(zuletzt richtig\), 0 ○ \(durchgespielt\), 1 offen\. <button class="linkbtn" type="button" data-remove="1">Stand löschen/);
  record(f, 'pos', false);
  h = listHTML([LINEAR, TREE], f);
  assert.match(h, /<li class="played">.*Spezielle Lage <span aria-hidden="true">○<\/span><span class="sr"> \(durchgespielt\)/);
  assert.match(h, /Stand: 0 ✓ \(zuletzt richtig\), 1 ○ \(durchgespielt\), 1 offen\./);
  // entries of other modes do not count in the overview
  assert.doesNotMatch(listHTML([TREE], f), /walkthrough-snapshot/);
  assert.equal(listHTML([]), '');
});

test('result: correct if there was a resolution and every one was right the first time; only the path taken counts', () => {
  const st = newProgress(LINEAR);
  st.way.push(1); st.selected[0] = 0;
  assert.equal(result(st), true);
  st.selected[0] = 1;
  assert.equal(result(st), false);
  st.firstOne[0] = 1; st.selected[0] = 0;
  assert.equal(result(st), false, 'changing the choice after the resolution does not count');
  const b = newProgress(TREE); b.selected[0] = 1; b.way.push(2);
  assert.equal(result(b), false, 'without resolution only played through');
  const two: Walkthrough = { id: 'z', title: 'Z', steps: [
    { id: 'f', question: '?', guess: ['a', 'b'], next: { 0: 'x', 1: 'y' } },
    { id: 'x', question: 'X', guess: ['1', '2'], correct: 0 }, { id: 'y', question: 'Y', guess: ['1', '2'], correct: 1 },
  ] };
  const z = newProgress(two); z.selected[0] = 0; z.selected[1] = 1; z.firstOne[1] = 1; // branch x wrong, then back
  z.selected[0] = 1; z.way.push(2); z.selected[2] = 1; z.firstOne[2] = 1;
  assert.equal(result(z), true, 'answers outside the path do not count');
});

test('readSnapshot/writeSnapshot: round trip, locked and unusable storage', () => {
  const alt = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const m: Map<string, string> = new Map();
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } } });
    assert.deepEqual(readSnapshot('a-experiments'), emptyProgress());
    writeSnapshot('a-experiments', record(emptyProgress(), 'pos', true, 5));
    assert.deepEqual(readSnapshot('a-experiments').questions.pos, { n: 1, r: 1, lastOne: 1, t: 5 });
    for (const broken of ['x', '5', '{"v":1,"questions":[]}', '{"v":2,"questions":{}}']) { m.set('a-experiments', broken); assert.deepEqual(readSnapshot('a-experiments'), emptyProgress(), broken); }
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('locked'); } });
    assert.deepEqual(readSnapshot('a-experiments'), emptyProgress());
    assert.doesNotThrow(() => writeSnapshot('a-experiments', emptyProgress()));
  } finally {
    if (alt) Object.defineProperty(globalThis, 'localStorage', alt); else delete ((globalThis as any)).localStorage;
  }
  assert.deepEqual(progressFrom('{"v":1,"questions":[]}'), emptyProgress(), 'also in the quiz: array instead of object');
});

test('action locked until a guess is chosen (decision of Thomas, 7.11.2026)', () => {
  const st = newProgress(LINEAR);
  assert.match(stepHTML(st), /data-do="1" disabled aria-describedby="walkthrough-why">Setzen<\/button><\/p><p class="walkthrough-why" id="walkthrough-why">Zuerst eine Vermutung wählen\./);
  st.selected[0] = 0;
  assert.match(stepHTML(st), /data-do="1">Setzen</);
});

test('branch: a leaf without next ends; before the answer “Next” instead of “Done”; answers stay selectable', () => {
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

test('checkWalkthroughs: answers without target, wrong keys, not reachable, mode and anchor', () => {
  const f = checkWalkthroughs([{ id: 'v', mode: 'q', title: 'V', steps: [
    { id: 'f', question: '?', guess: ['1', '2', '3', '4', '5'], next: { 0: 'e', '1.0': 'e' }, notes: 'nothing' },
    { id: 'e', question: 'E', observation: 'e' }, { id: 'tot', question: 'T', observation: 't' },
  ] }], { modes: ['a'], anchor: ['pos'] });
  const has = (r: RegExp) => assert.ok(f.some((x) => r.test(x)), `${r} in ${JSON.stringify(f)}`);
  has(/unknown mode q/); has(/unknown answer 1\.0/); has(/answer 2 has no target/); has(/step 3: not reachable/); has(/unknown anchor nothing/);
  assert.ok(!f.some((x) => /answers expected/.test(x)), 'five answers without action are allowed');
});

test('announcement: resolution and observation as text without HTML', () => {
  const st = newProgress(LINEAR);
  st.selected[0] = 1; st.shown.add(0);
  assert.equal(announcement(st), 'Zutreffend: weniger. Deine Vermutung: gleich viele. Weniger. Weil …');
  st.selected[0] = 0;
  assert.match(announcement(st), /^Zutreffend: weniger\. Deine Vermutung trifft zu\./);
  assert.equal(announcement(newProgress(LINEAR)), '');
});

test('announcement: bar as “quer” as in the display for screen readers, entities from esc() as characters (#90, #82)', () => {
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
  // measured before #90 in stereography: “Your guess: 4.” and “(111) …” without the overbars
  assert.equal(announcement(st), 'Zutreffend: 4 quer 2m. Deine Vermutung: 4. (1 quer 1 quer 1) und (1 1 quer 0) & m 3 quer m Lage x quer +½, 1 quer, 2 quer, 3');
  // symbols from hmHTML/hklHTML with their spoken text (#82)
  st.walkthrough.steps[0].guess = [hmHTML('-42m'), hmHTML('4/mmm')];
  st.walkthrough.steps[0].observation = `Die Form ${hklHTML([1, -1, 1], false, ['{', '}'])} in ${hmHTML('m-3m')}.`;
  delete st.walkthrough.steps[0].explanation;
  assert.equal(announcement(st), 'Zutreffend: 4 quer, 2, m. Deine Vermutung: 4 über m, m, m. Die Form {1, 1 quer, 1} in m, 3 quer, m.');
  // white space: hyphen, German quotation marks, ratio
  st.walkthrough.steps[0].observation = `Die ${hmHTML('-4')}-Achse, „${hmHTML('mm2')}“, 2 : 1.`;
  assert.match(announcement(st), /Die 4 quer-Achse, „m, m, 2“, 2 : 1\.$/);
});

test('first steps (list: false): operating steps without guess, skippable, without “All experiments”', () => {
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

/** Generated experiment (#92): number of poles per group. */
const GEN: Generated = {
  id: 'poleCount', mode: 'a', title: 'Wie viele Pole?',
  params: () => ['2', '4', '6'],
  make: (p) => [{ question: `Gruppe ${p}?`, guess: [p, String(2 * Number(p))], correct: 0, action: { text: 'Zeigen', hash: `#g=${p}` }, observation: `${p} Pole.` }],
};

test('generated walkthroughs: check of every variant, typical mistakes', () => {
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
  has(/^poleCount:2, step 1: 2–3 answers expected/); has(/^poleCount:4, step 1: invalid address #4/);
  has(/empty: no parameters/); has(/twice: duplicate parameters/); has(/without: generated needs params and make/); has(/a:b: id contains a colon/); has(/nurmake: make without params/);
});

test('chooseParameter: never played before last wrong before last right, not the same task as just now', () => {
  const f = emptyProgress();
  assert.equal(chooseParameter(GEN, f, () => 0), '2');
  assert.equal(chooseParameter(GEN, f, () => 0.99), '6');
  assert.equal(chooseParameter(GEN, f, () => 0, '2'), '4');
  record(f, 'poleCount:2', true); record(f, 'poleCount:4', false);
  assert.equal(chooseParameter(GEN, f, () => 0), '6', 'never played first');
  record(f, 'poleCount:6', true);
  assert.equal(chooseParameter(GEN, f, () => 0.5), '4', 'then last wrong');
  assert.equal(chooseParameter(GEN, f, () => 0, '4'), '2', 'without the one just posed');
  assert.equal(chooseParameter({ ...GEN, params: () => ['2'] }, f, () => 0, '2'), '2', 'only one parameter: the same');
});

test('generated walkthroughs: keys id:parameter, list with ↻ and the state last played, “New task” at the end', () => {
  const v = variant(GEN, '4');
  assert.equal(key_(v), 'poleCount:4'); assert.equal(key_(LINEAR), 'pos');
  assert.equal(v.steps[0].question, 'Gruppe 4?');
  const f = emptyProgress();
  assert.equal(entry(GEN, f), undefined);
  record(f, 'poleCount:2', true, 1); record(f, 'poleCount:4', false, 2);
  assert.equal(entry(GEN, f)?.lastOne, 0, 'the one last played counts');
  assert.equal(entry({ ...GEN, id: 'pol' }, f), undefined, 'only keys with exactly this id');
  assert.equal(lastParameter(GEN, f), '4');
  assert.equal(entry({ ...GEN, params: () => ['2'] }, f)?.lastOne, 1, 'removed parameters do not count');
  assert.doesNotMatch(stepHTML(Object.assign(newProgress(v), { selected: { 0: 0 }, shown: new Set([0]) }), { list: false }), /data-nav="fresh"/, 'not in the first steps');
  const h = listHTML([GEN], f);
  assert.match(h, /Wie viele Pole\? <span class="walkthrough-fresh" aria-hidden="true">↻<\/span><span class="sr"> \(immer neue Aufgaben\)<\/span> <span aria-hidden="true">○/);
  const st = newProgress(v);
  assert.match(stepHTML(st), /data-nav="fresh" disabled>Neue Aufgabe/, 'locked until the action, like “Done”');
  st.selected[0] = 0; st.shown.add(0);
  assert.match(stepHTML(st), /data-nav="fresh">Neue Aufgabe<\/button><button class="linkbtn" type="button" data-nav="done">Fertig/);
  assert.doesNotMatch(stepHTML(Object.assign(newProgress(LINEAR), { way: [0, 1], shown: new Set([0, 1]) })), /data-nav="fresh"/, 'fixed walkthroughs without');
});

test('walkthroughCard: live region emptied on a change of mode, pending announcement dropped (#90)', async () => {
  // small imitation of the DOM: only what walkthroughCard needs for clicks and the announcement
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
      /** @param _h frame of content and live region (already present here) */
      set innerHTML(_h: string) { /* nothing */ },
      firstElementChild: content, lastElementChild: live,
      addEventListener: (_t: string, f: any) => { click = f; },
    };
    const k = walkthroughCard((el as any), [LINEAR, { ...LINEAR, id: 'b-pos', mode: 'b' }], { applyTo: () => {}, urlState: () => '#' });
    const press = (d: Record<string, string>) => click({ target: new HTMLButtonElement(d) });
    k.mode('a'); k.startIt('pos');
    press({ answer: '1' }); press({ do: '1' }); paint();
    assert.match(live.textContent, /^Zutreffend: weniger\./);
    k.mode('b');
    assert.equal(live.textContent, '', 'text of the previous mode emptied');
    // pending announcement: a change of mode before the next frame discards it
    k.mode('a'); k.startIt('pos'); press({ answer: '0' }); press({ do: '1' });
    k.mode('b'); paint();
    assert.equal(live.textContent, '');
  } finally {
    for (const n of ['HTMLElement', 'HTMLButtonElement', 'requestAnimationFrame', 'cancelAnimationFrame']) delete g[n];
  }
});

// Grouping by chapters (#107): from 6 experiments per mode on, order of the chapters, within them of the data
const CH: Chapter[] = [{ no: 1, title: 'Erstes', short: 'Eins', anchor: 'k1' }, { no: 2, title: 'Zweites', short: 'Zwei', anchor: 'k2' }, { no: 3, title: 'Drittes', short: 'Drei', anchor: 'k3' }];
/** Experiment with one step. */
const ex = (id: string, chapter?: number, mode: string = 'a'): Walkthrough => ({ id, mode: mode, ...(chapter === undefined ? {} : { chapter: chapter }), title: `T-${id}`, steps: [{ question: id, observation: 'b' }] });

test('byChapter: threshold 6, order of the chapters, without chapter last', () => {
  assert.equal(GROUP_FROM, 6);
  const five = ['a', 'b', 'c', 'd', 'e'].map((id) => ex(id, 2));
  assert.deepEqual(byChapter(five, CH), [{ chapter: null, entryList: five }], 'below 6: one group without chapter');
  const six = [ex('a', 3), ex('b', 1), ex('c'), ex('d', 3), ex('e', 1), ex('f', 9)];
  assert.deepEqual(byChapter(six, []), [{ chapter: null, entryList: six }], 'without chapters: flat');
  assert.deepEqual(byChapter(six), [{ chapter: null, entryList: six }]);
  const g = byChapter(six, CH);
  // chapter 2 has no entries and is dropped; unknown chapter 9 and a missing one go to “More”
  assert.deepEqual(g.map((x) => [x.chapter?.no ?? null, x.entryList.map((e) => e.id)]), [[1, ['b', 'e']], [3, ['a', 'd']], [null, ['c', 'f']]]);
  assert.equal(chapterTitle(CH[1]), '<span class="sr">Kapitel </span>2 Zwei');
  assert.equal(chapterTitle(null), 'Weitere');
});

test('byChapter: divided only if on average at least 2 entries come to a group (Thomas, 15.11.2026)', () => {
  assert.equal(CUT_FROM, 2);
  const K5 = [1, 2, 3, 4, 5].map((no_) => ({ no: no_, title: `K${no_}`, short: `K${no_}`, anchor: `k${no_}` }));
  // 7 entries in 4 chapters: 1.75 on average, so flat in the order of the data
  const seven = [ex('a', 1), ex('b', 1), ex('c', 2), ex('d', 3), ex('e', 4), ex('f', 4), ex('g', 4)];
  assert.deepEqual(byChapter(seven, K5), [{ chapter: null, entryList: seven }]);
  // 8 entries in 4 chapters: exactly 2, so grouped, also with a chapter of one entry
  const eight = [...seven, ex('h', 2)];
  assert.deepEqual(byChapter(eight, K5).map((x) => [x.chapter?.no, x.entryList.length]), [[1, 2], [2, 2], [3, 1], [4, 3]]);
  // “More” counts as a group: 6 entries in 2 chapters and “More” (2 on average) grouped, with 3 chapters in addition
  // not
  const six = [ex('a', 1), ex('b', 1), ex('c', 2), ex('d', 2), ex('e'), ex('f')];
  assert.equal(byChapter(six, K5).length, 3);
  const distributed = [ex('a', 1), ex('b', 2), ex('c', 3), ex('d', 4), ex('e'), ex('f')];
  assert.deepEqual(byChapter(distributed, K5), [{ chapter: null, entryList: distributed }]);
});

test('listHTML: from 6 entries a title per chapter, lists labelled with it, numbered through', () => {
  const six = [ex('a', 3), ex('b', 1), ex('c', 1), ex('d', 3), ex('e', 1), ex('f', 3)];
  const h = listHTML(six, emptyProgress(), CH);
  const title = [...h.matchAll(/<p class="walkthrough-chapter" id="([^"]+)"><span class="sr">Kapitel <\/span>([^<]*)<\/p>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(title, [['walkthrough-ch-1', '1 Eins'], ['walkthrough-ch-3', '3 Drei']]);
  assert.deepEqual([...h.matchAll(/data-walkthrough="([^"]+)"/g)].map((m) => m[1]), ['b', 'c', 'e', 'a', 'd', 'f']);
  assert.match(h, /<ol class="walkthrough-list" aria-labelledby="walkthrough-ch-1">/, 'first list without start');
  assert.match(h, /<ol class="walkthrough-list" start="4" aria-labelledby="walkthrough-ch-3">/);
  assert.doesNotMatch(h, /<h\d/, 'no headings in the side bar');
  // entries without a known chapter come last under “More”, numbers continue
  const w = listHTML([...six, ex('g'), ex('h', 9)], emptyProgress(), CH);
  assert.match(w, /<p class="walkthrough-chapter" id="walkthrough-ch-further">Weitere<\/p><ol class="walkthrough-list" start="7" aria-labelledby="walkthrough-ch-further"><li><button class="linkbtn" type="button" data-walkthrough="g">/);
  // a generated experiment is in its chapter
  const gen: Generated = { id: 'gen', mode: 'a', chapter: 1, title: 'Erzeugt', params: () => ['x'], make: () => [{ question: 'x', observation: 'b' }] };
  const withGen = listHTML([...six, gen], emptyProgress(), CH);
  assert.deepEqual([...withGen.matchAll(/data-walkthrough="([^"]+)"/g)].map((m) => m[1]), ['b', 'c', 'e', 'gen', 'a', 'd', 'f']);
  // below the threshold or without chapters: flat as before
  assert.doesNotMatch(listHTML(six.slice(0, 5), emptyProgress(), CH), /walkthrough-chapter|start=|aria-labelledby/);
  assert.doesNotMatch(listHTML(six), /walkthrough-chapter|start=|aria-labelledby/);
  // wide indent only with two-digit numbers (#123), in a grouped list for all partial lists
  assert.doesNotMatch(listHTML([...six, gen, ex('g', 1), ex('h', 3)], emptyProgress(), CH), /twoDigit/, '9 entries');
  const ten = listHTML([...six, gen, ex('g', 1), ex('h', 3), ex('i', 3)], emptyProgress(), CH);
  assert.equal(ten.match(/<ol class="walkthrough-list twoDigit"/g)?.length, 2, 'both partial lists wide');
  assert.doesNotMatch(ten, /<ol class="walkthrough-list"[ >]/);
  assert.match(listHTML(Array.from({ length: 10 }, (_, i) => ex(`f${i}`))), /^(?:(?!<ol).)*<ol class="walkthrough-list twoDigit">/s, 'flat');
  // from 6, but on average below 2 per chapter: flat (6 entries in 4 groups)
  const distributed = [ex('a', 1), ex('b', 2), ex('c', 3), ex('d', 3), ex('e'), ex('f')];
  assert.doesNotMatch(listHTML(distributed, emptyProgress(), CH), /walkthrough-chapter|start=|aria-labelledby/);
  // progress across the whole mode
  const f = emptyProgress();
  record(f, 'b', true); record(f, 'f', false);
  assert.match(listHTML(six, f, CH), /Stand: 1 ✓ \(zuletzt richtig\), 1 ○ \(durchgespielt\), 4 offen/);
});

test('checkWalkthroughs: data per mode in the order of the chapters (review of PR #146)', () => {
  // entries without a known chapter do not count; an experiment without a mode counts in every mode
  assert.deepEqual(checkWalkthroughs([ex('a1', 1), ex('a2'), ex('a3', 2), ex('a4', 9), ex('a5', 2)], { chapter: CH }), ['a4: unknown chapter 9']);
  assert.deepEqual(checkWalkthroughs([ex('a1', 2), ex('a2', 1), ex('b1', 3, 'b'), ex('b2', 1, 'b')], { chapter: CH }), [
    'Mode a: a2 comes after a1, not in chapter order',
    'Mode b: b2 comes after b1, not in chapter order',
  ]);
  assert.deepEqual(checkWalkthroughs([ex('a1', 2), ex('all', 1, undefined)], { chapter: CH, modes: ['a', 'b'] }), ['Mode a: all comes after a1, not in chapter order']);
  assert.deepEqual(checkWalkthroughs([ex('a1', 2), ex('a2', 1)]), [], 'without chapter no check');
});

test('checkWalkthroughs: chapter known, present from 6 per mode', () => {
  const no_ = CH; // as in the app: CHAPTERS directly; mode a: 6 entries (one of them without a mode, it counts in every
                  // mode), mode b: 2
  const data = [ex('a1', 1), ex('a2', 2), ex('a3', 2), ex('a4'), ex('a5', 3), ex('all', 3, undefined), ex('b1', undefined, 'b'), ex('b2', 7, 'b')];
  assert.deepEqual(checkWalkthroughs(data, { chapter: no_ }), [
    'b2: unknown chapter 7',
    'a4: chapter is missing (required from 6 experiments per mode)',
  ]);
  // b1 is only missing once mode b reaches the threshold
  assert.deepEqual(checkWalkthroughs(data.filter((a) => a.id !== 'a4'), { chapter: no_ }), ['b2: unknown chapter 7']);
  // without the option no check of the chapters
  assert.deepEqual(checkWalkthroughs(data), []);
  // modes passed: a mode in which there are only experiments without a mode counts too
  const withoutMode = ['x1', 'x2', 'x3', 'x4', 'x5', 'x6'].map((id) => ex(id, undefined, undefined));
  assert.equal(checkWalkthroughs(withoutMode, { chapter: no_ }).length, 6);
  assert.equal(checkWalkthroughs(withoutMode, { chapter: no_, modes: ['a', 'b'] }).length, 6, 'reported only once per experiment');
});

test('walkthroughCard: passes chapter on to the list, counted per mode', (t) => {
  const g: Record<string, any> = globalThis;
  g.HTMLElement = class {};
  t.after(() => { delete g.HTMLElement; });
  const content = { innerHTML: '', querySelector: () => null };
  const el = {
    set innerHTML(_h: string) { /* frame */ },
    firstElementChild: content, lastElementChild: { textContent: '' },
    addEventListener: () => {},
  };
  // mode a: 5 of its own and one without a mode (counts in every mode) = 6; mode b: 1 of its own and the one without a
  // mode
  const data = [ex('a1', 1), ex('a2', 2), ex('a3', 2), ex('a4', 3), ex('a5', 1), ex('all', 3, undefined), ex('b1', 1, 'b')];
  const k = walkthroughCard((el as any), data, { applyTo: () => {}, urlState: () => '#', chapter: CH });
  k.mode('a');
  assert.deepEqual([...content.innerHTML.matchAll(/id="walkthrough-ch-(\w+)"/g)].map((m) => m[1]), ['1', '2', '3']);
  k.mode('b');
  assert.doesNotMatch(content.innerHTML, /walkthrough-chapter/, 'below the threshold flat');
  // without chapters flat
  walkthroughCard((el as any), data, { applyTo: () => {}, urlState: () => '#' }).mode('a');
  assert.doesNotMatch(content.innerHTML, /walkthrough-chapter/);
});
