// Help page (#24, #114): images, structure and content, shared texts, check of the data, start of an experiment from
// the address.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { helpImages, helpHTML, helpContent, helpAnchor, checkHelp, experimentFromUrl, EXPERIMENT_PARAM } from '../js/help-page.ts';
import { OVERVIEW, CONCEPTS, TECHNOLOGY } from '../js/help-shared.ts';

import type { HelpData } from '../js/help-page.ts';

const DATA: HelpData = {
  modes: [{ id: 'a', name: 'Modus A', hash: '#m=a' }, { id: 'b', name: 'Modus B', hash: '#m=b' }, { id: 'c', name: 'Leer', hash: '#m=c' }],
  firstStepsList: [
    { id: 'firstSteps-a', mode: 'a', title: 'Erste Schritte', steps: [
      { question: '<b>Gruppe wählen.</b>', action: { text: '<i>p</i>4 wählen', hash: '#m=a&g=p4' }, showIt: '#picker' },
      { question: 'Darstellung ändern.', action: { text: 'öffnen', act: 'display' }, showIt: '#sec-view' },
      { question: 'Ohne Bild.' },
      { question: 'Nach einer Aktion.', image: '#m=a&g=p6', previous: [{ click: '#tool' }, { drag: '#image', points: [[0.2, 0.2], [0.8, 0.5]] }], showIt: '#picker' },
      { question: 'Danach.', showIt: '#picker' },
    ] },
    { id: 'firstSteps-b', mode: 'b', title: 'Erste Schritte B', steps: [{ question: 'B', showIt: '#tab-b' }] },
  ],
  experiments: [
    { id: 'mirror', mode: 'a', title: 'Spiegellinien', steps: [{ question: 'Wie viele?', guess: ['2', '4'], correct: 1, action: { text: 'show', hash: '#m=a&g=p4mm' } }] },
    { id: 'mirror-n', mode: 'a', title: 'Erzeugt', params: () => ['3', '4'], make: (p) => [{ question: `Bei ${p}?`, action: { text: 'x', hash: `#g=p${p}` } }] },
  ],
};

test('images: one per step with show; address = last state before it, otherwise the mode; before only in its own image', () => {
  const b = (file: string, urlState: string, showIt: string, source: string) => ({ file, urlState, showIt: [showIt], numbers: false, source: source });
  assert.deepEqual(helpImages(DATA), [
    b('firstSteps-a-1.png', '#m=a', '#picker', 'firstSteps-a, Schritt 1'),
    b('firstSteps-a-2.png', '#m=a&g=p4', '#sec-view', 'firstSteps-a, Schritt 2'),
    // after an action: address from image, it also applies to the following steps
    // previous applies only to the image of its step
    { ...b('firstSteps-a-4.png', '#m=a&g=p6', '#picker', 'firstSteps-a, Schritt 4'), previous: [{ click: '#tool' }, { drag: '#image', points: [[0.2, 0.2], [0.8, 0.5]] }] },
    b('firstSteps-a-5.png', '#m=a&g=p6', '#picker', 'firstSteps-a, Schritt 5'),
    b('firstSteps-b-1.png', '#m=b', '#tab-b', 'firstSteps-b, Schritt 1'),
  ]);
});

test('content: guides with images and links, experiments as a list, empty modes are left out', () => {
  const h = helpHTML(DATA);
  assert.match(h, /<section class="help-mode" id="mode-a">/);
  assert.match(h, /id="mode-b"/);
  assert.doesNotMatch(h, /mode-c/);
  assert.match(h, /<img src="help\/firstSteps-a-1\.png" alt="Ausschnitt der App: p4 wählen, das Bedienelement ist markiert"/);
  assert.match(h, /href="index\.html#m=a&amp;g=p4">In der App zeigen/);
  // a step with an action has no link (the action is not in the address)
  assert.equal(h.match(/In der App zeigen/g)?.length, 1);
  assert.match(h, /href="index\.html\?experiment=mirror#m=a">In der App ausprobieren/);
  assert.match(h, /<b>Erzeugt<\/b> <span class="help-generated" aria-hidden="true">↻<\/span><span class="sr"> \(immer neue Aufgaben\)<\/span><br>Bei 3\?/);
  // no resolution on the help page
  assert.doesNotMatch(h, /Wie viele\?[\s\S]*<li>2/);
  assert.equal(h.match(/<img /g)?.length, 5);
  const content = helpContent(DATA);
  assert.match(content, /href="#mode-a">Modus A<\/a><ol><li><a href="#firstSteps-a">Erste Schritte<\/a><\/li><li><a href="#experiments-a">Experimente/);
  assert.doesNotMatch(content, /mode-c/);
  assert.match(helpHTML({ ...DATA, app: 'app.html', images: 'images/' }), /src="images\/firstSteps-a-1\.png"[\s\S]*href="app\.html#m=a&amp;g=p4"/);
});

test('experiments by chapters as in the app (#107): from 6 per mode and on average 2 per chapter, otherwise one list without heading', () => {
  const chapter = [{ no: 1, title: 'Eins', short: 'Eins', anchor: 'k1' }, { no: 2, title: 'Zwei', short: 'Zwei', anchor: 'k2' }];
  const ex = (id: string, k?: number) => ({ id, mode: 'a', ...(k === undefined ? {} : { chapter: k }), title: `T-${id}`, steps: [{ question: `F-${id}` }] });
  const six = [ex('p', 2), ex('q', 1), ex('r', 2), ex('s', 1), ex('t'), ex('u', 1)];
  const h = helpHTML({ ...DATA, experiments: six, chapter: chapter });
  const part = h.slice(h.indexOf('id="experiments-a"'));
  assert.deepEqual([...part.matchAll(/<h4>(?:<span class="sr">Kapitel <\/span>)?([^<]*)<\/h4>/g)].map((m) => m[1]), ['1 Eins', '2 Zwei', 'Weitere']);
  assert.deepEqual([...part.matchAll(/<b>T-(\w)<\/b>/g)].map((m) => m[1]), ['q', 's', 'u', 'p', 'r', 't']);
  assert.equal(part.match(/<ul class="help-list">/g)?.length, 3);
  // an experiment without a mode counts in every mode, as in the app: mode b thus reaches 6 and is grouped
  const exB = (id: string, k: number) => ({ ...ex(id, k), mode: 'b' });
  const withoutMode = { id: 'all', chapter: 2, title: 'T-all', steps: [{ question: 'F-all' }] };
  const b = helpHTML({ ...DATA, experiments: [exB('v', 1), exB('w', 1), exB('x', 2), exB('y', 2), exB('z', 1), withoutMode], chapter: chapter });
  const partB = b.slice(b.indexOf('id="experiments-b"'), b.indexOf('id="mode-c"'));
  assert.match(b, /id="mode-c"[\s\S]*T-all/, 'also in a mode without experiments of its own, as in the app');
  assert.deepEqual([...partB.matchAll(/<b>T-(\w+)<\/b>/g)].map((m) => m[1]), ['v', 'w', 'z', 'x', 'y', 'all']);
  assert.match(b, /id="experiments-a"[\s\S]*T-all[\s\S]*id="experiments-b"/, 'also in the first mode');
  assert.match(helpContent({ ...DATA, experiments: [withoutMode] }), /href="#experiments-b"/);
  // from 6, but on average below 2 per group (chapters 1, 2, “More” and a third): flat, in the order of the data
  const chapter3 = [...chapter, { no: 3, title: 'Drei', short: 'Drei', anchor: 'k3' }];
  const distributed = [ex('p', 1), ex('q', 2), ex('r', 3), ex('s', 3), ex('t'), ex('u')];
  const partV = helpHTML({ ...DATA, experiments: distributed, chapter: chapter3 });
  const v = partV.slice(partV.indexOf('id="experiments-a"'), partV.indexOf('id="experiments-b"'));
  assert.doesNotMatch(v, /<h4>/);
  assert.equal(v.match(/<ul class="help-list">/g)?.length, 1);
  assert.deepEqual([...v.matchAll(/<b>T-(\w)<\/b>/g)].map((m) => m[1]), ['p', 'q', 'r', 's', 't', 'u']);
  // below the threshold (DATA: two experiments) as before
  const flat = helpHTML({ ...DATA, chapter: chapter });
  assert.doesNotMatch(flat, /<h4>/);
  assert.equal(flat.match(/<ul class="help-list">/g)?.length, 1);
});

test('check: missing elements, images, surplus images, unknown modes', () => {
  const html = '<div id="picker"></div><details id="sec-view"></details><button id="tab-b"></button><button id="tool"></button><svg id="image"></svg>';
  const files = ['firstSteps-a-1.png', 'firstSteps-a-2.png', 'firstSteps-a-4.png', 'firstSteps-a-5.png', 'firstSteps-b-1.png'];
  assert.deepEqual(checkHelp(DATA, { html, files }), []);
  const empty = { id: 'empty', title: 'Leer', params: () => [], make: () => [] };
  const withoutId = { id: 'firstSteps-c', mode: 'a', title: 'C', steps: [{ question: 'C', showIt: '.tabs button' }] };
  const f = checkHelp({ ...DATA, firstStepsList: [...DATA.firstStepsList, withoutId], experiments: [{ ...DATA.experiments[0], mode: 'x' }, empty], modes: [...DATA.modes, { id: 'd', name: 'D', hash: 'm=d' }] },
    { html: html.replace('id="tab-b"', ''), files: [...files.slice(1), 'firstSteps-c-1.png', 'alt.png'] });
  assert.deepEqual(f, [
    'mirror: unknown mode x',
    'Mode d: address has to start with #',
    'firstSteps-a, Schritt 1: image firstSteps-a-1.png is missing (node packages/shared/tools/help-images.ts)',
    'firstSteps-b, Schritt 1: element #tab-b is missing in the app',
    'firstSteps-c, Schritt 1: selector has to start with #id (.tabs button)',
    'empty: no parameters',
    'surplus image alt.png',
  ]);
  // a generated experiment without parameters appears without a question, instead of calling make(undefined)
  assert.match(helpHTML({ ...DATA, experiments: [{ ...empty, mode: 'a' }] }), /<b>Leer<\/b>[^\n]*\n {2}<br><a class="to-app"/);
});

test('alternative text: bars, symbols and characters as in the announcement', () => {
  const h = helpHTML({ modes: [DATA.modes[0]], experiments: [], firstStepsList: [{ id: 'q', mode: 'a', title: 'Q', steps: [
    { question: 'x', action: { text: '<span class="ov">4</span>&nbsp;&amp; <span role="img" aria-label="4 quer, 2, m"><span class="ov">4</span>2m</span> wählen', hash: '#m=a' }, showIt: '#picker' },
  ] }] });
  assert.match(h, /alt="Ausschnitt der App: 4 quer &amp; 4 quer, 2, m wählen, das Bedienelement ist markiert"/);
});

test('experiment from the address: changes the mode, closes the first steps, starts; always removes the parameter', () => {
  const g = (globalThis as any);
  const alt = { location: g.location, history: g.history };
  const experiments = [{ id: 'mirror', mode: 'b' }, { id: 'without' }];
  const run = (href: string, withOptions: boolean = true) => {
    const started: string[] = [];
    let fresh_ = '';
    g.location = new URL(href);
    g.history = { state: null, replaceState: (_s: unknown, _t: string, u: string) => { fresh_ = u; } };
    const o = { selectMode: (m: string) => started.push(`modus ${m}`), closeFirstSteps: () => started.push('einstieg zu'), open_: () => started.push('opened') };
    const id = experimentFromUrl({ startIt: (i) => started.push(i) }, experiments, withOptions ? o : undefined);
    return { id, started, fresh: fresh_ };
  };
  try {
    // into the mode of the experiment (from another mode the synchronisation of the card would otherwise end it at
    // once)
    assert.deepEqual(run(`http://x/app/index.html?${EXPERIMENT_PARAM}=mirror&a=1#m=a`), { id: 'mirror', started: ['modus b', 'einstieg zu', 'opened', 'mirror'], fresh: '/app/index.html?a=1#m=a' });
    // without a mode: no switch; without a hash (first steps would appear at the same time): they are closed
    assert.deepEqual(run(`http://x/index.html?${EXPERIMENT_PARAM}=without`), { id: 'without', started: ['einstieg zu', 'opened', 'without'], fresh: '/index.html' });
    assert.deepEqual(run(`http://x/index.html?${EXPERIMENT_PARAM}=without`, false), { id: 'without', started: ['without'], fresh: '/index.html' });
    assert.deepEqual(run(`http://x/index.html?${EXPERIMENT_PARAM}=unbekannt#m=a`), { id: null, started: [], fresh: '/index.html#m=a' });
    assert.deepEqual(run('http://x/index.html#m=a'), { id: null, started: [], fresh: '' });
  } finally {
    g.location = alt.location; g.history = alt.history;
  }
});

/** Data with all parts of the instruction (#114). */
const FULL: HelpData = {
  ...DATA,
  purpose: '<p>Zweck der App.</p>',
  modes: [{ ...DATA.modes[0], purpose: 'Wozu A.' }, DATA.modes[1], DATA.modes[2]],
  overview: { id: 'layout', title: 'Aufbau', viewport: 'body', entryList: [{ showIt: 'header.top', name: 'Kopfzeile', text: 'top' }, { showIt: '#info', name: 'Kenndaten', text: 'below' }] },
  concepts: [{ id: 'snap', title: 'Einrasten', text: '<p>Rastet ein.</p>' }],
  areas: [
    { id: 'sidebar', mode: 'a', title: 'Seitenleiste', text: '<p>Links.</p>', entryList: [
      { id: 'lattice', showIt: '#sec-lattice > summary', name: 'Gitter', text: 'Achsen.' },
      { showIt: '#picker', name: 'Gruppen', text: 'Wahl.' },
      { name: 'Hinweis', text: 'ohne Nummer.' },
    ] },
    { id: 'display', title: 'Darstellung', viewport: '#sec-view', entryList: [{ id: 'colors', showIt: '#v-colors', name: 'Farben', text: 'f.' }] },
  ],
  guides: [{ id: 'angle', mode: 'b', title: 'Winkel messen', steps: [{ question: 'Werkzeug wählen.', action: { text: 'x', hash: '#m=b&w=1' }, showIt: '#angle' }] }],
  questions: [{ id: 'locked', question: 'Warum gesperrt?', answer: '<p>Darum.</p>', app: '#m=a&g=p2', notes: 'lattice' }],
  addenda: { export: '<p>Nur Tafel A.</p>' },
  without: ['family'],
  repo: 'manganite/muster',
};

test('structure: overview, operating concepts, per mode areas, guides and experiments, questions, finally link and devices', () => {
  const h = helpHTML(FULL);
  const row_ = ['id="overview"', 'id="parts"', 'id="modes"', 'id="layout"', 'id="feedback"', 'id="concepts"', 'id="concept-toolbar-drawings"',
    'id="concept-snap"', 'id="mode-a"', 'id="a-sidebar"', 'id="a-display"', 'id="firstSteps-a"', 'id="experiments-a"', 'id="mode-b"',
    'id="b-display"', 'id="firstSteps-b"', 'id="angle"', 'id="questions"', 'id="question-locked"', 'id="technique"', 'id="technique-link"'];
  const spots = row_.map((x) => h.indexOf(x));
  assert.ok(spots.every((x) => x >= 0), row_.filter((_, i) => spots[i] < 0).join(', '));
  assert.deepEqual([...spots].sort((x, y) => x - y), spots, 'order of the parts');
  // modes with purpose and link to their chapter; purpose also below the heading of the mode
  assert.match(h, /<li><a href="#mode-a"><b>Modus A<\/b><\/a>: Wozu A\.<\/li>/);
  assert.match(h, /<h2>Modus A<\/h2>\n<p>Wozu A\.<\/p>/);
  // shared texts: all except the omitted ones, with the addendum of the app
  for (const t of [...OVERVIEW, ...CONCEPTS, ...TECHNOLOGY]) {
    if (t.id === 'family') assert.doesNotMatch(h, /id="family"/);
    else assert.ok(h.includes(t.title), t.id);
  }
  assert.match(h, /id="technique-export">\n<h3>Bilder exportieren<\/h3>[\s\S]*?<p>Nur Tafel A\.<\/p>\n<\/section>/);
  assert.match(h, /href="https:\/\/github\.com\/manganite\/muster\/issues\/new\/choose"/);
  // questions with a link into the app and into the notes
  assert.match(h, /<h3>Warum gesperrt\?<\/h3>\n<p>Darum\.<\/p>\n<p class="help-links"><a class="to-app" href="index\.html#m=a&amp;g=p2">In der App zeigen<\/a> · <a href="notes\.html#lattice">Im Skript nachlesen<\/a><\/p>/);
  // table of contents with the same structure
  const content = helpContent(FULL);
  assert.match(content, /^<ol><li><a href="#overview">Überblick<\/a><ol><li><a href="#parts">/);
  assert.match(content, /<a href="#mode-a">Modus A<\/a><ol><li><a href="#a-sidebar">Seitenleiste<\/a><\/li><li><a href="#a-display">Darstellung<\/a><\/li><li><a href="#firstSteps-a">/);
  assert.match(content, /<a href="#mode-b">Modus B<\/a><ol><li><a href="#b-display">Darstellung<\/a><\/li><li><a href="#firstSteps-b">Erste Schritte B<\/a><\/li><li><a href="#angle">Winkel messen/);
  assert.match(content, /<a href="#questions">Typische Fragen<\/a><\/li><li><a href="#technique">/);
  // without new data: overview with shared texts, concepts, modes, technology
  assert.match(helpHTML(DATA), /id="overview"[\s\S]*id="concepts"[\s\S]*id="mode-a"[\s\S]*id="technique"/);
  assert.doesNotMatch(helpHTML(DATA), /id="modes"|id="questions"|id="feedback"/);
});

test('areas: image with numbered marks per mode, list in the same order, anchor <mode>-<id>', () => {
  const images = helpImages(FULL);
  assert.deepEqual(images.filter((b) => b.numbers), [
    { file: 'layout.png', urlState: '#m=a', showIt: ['header.top', '#info'], numbers: true, viewport: 'body', source: 'layout' },
    { file: 'a-sidebar.png', urlState: '#m=a', showIt: ['#sec-lattice > summary', '#picker'], numbers: true, source: 'a-sidebar' },
    // without a mode: in every mode, each with its own image in its state
    { file: 'a-display.png', urlState: '#m=a', showIt: ['#v-colors'], numbers: true, viewport: '#sec-view', source: 'a-display' },
    { file: 'b-display.png', urlState: '#m=b', showIt: ['#v-colors'], numbers: true, viewport: '#sec-view', source: 'b-display' },
    { file: 'c-display.png', urlState: '#m=c', showIt: ['#v-colors'], numbers: true, viewport: '#sec-view', source: 'c-display' },
  ]);
  // further instructions have images like the first steps
  assert.ok(images.some((b) => b.file === 'angle-1.png' && b.urlState === '#m=b' && !b.numbers));
  const h = helpHTML(FULL);
  assert.match(h, /<section class="help-range" id="a-sidebar">\n<h3>Seitenleiste<\/h3>\n<p>Links\.<\/p>\n<figure class="help-image"><img src="help\/a-sidebar\.png" alt="Ausschnitt der App: Seitenleiste, die Bedienelemente nummeriert wie in der Liste darunter"/);
  assert.match(h, /<ol class="help-marks">\n<li id="a-lattice"><b>Gitter<\/b>: Achsen\.<\/li>\n<li><b>Gruppen<\/b>: Wahl\.<\/li>\n<\/ol>\n<ul class="help-further">\n<li><b>Hinweis<\/b>: ohne Nummer\.<\/li>/);
  // a mode that only has a shared area appears (as in the app: the area applies there)
  assert.match(h, /id="mode-c"[\s\S]*id="c-colors"/);
  // anchors in the order of the page
  const anchor = helpAnchor(FULL);
  assert.ok(anchor.indexOf('a-lattice') > anchor.indexOf('a-sidebar') && anchor.indexOf('a-lattice') < anchor.indexOf('a-display'));
});

test('check of the guide: duplicate anchors and images, shared texts, addresses of the questions, references from the ⓘ', () => {
  const html = '<div id="picker"></div><details id="sec-view"><input id="v-colors"></details><button id="tab-b"></button><button id="tool"></button><svg id="image"></svg><details id="sec-lattice"></details><div id="info"></div><b id="angle"></b>';
  const files = helpImages(FULL).map((b) => b.file);
  assert.deepEqual(checkHelp(FULL, { html, files, links_: ['{mode}-lattice', '{mode}-colors', 'concept-snap', 'technique-link'] }), []);
  const f = checkHelp({
    ...FULL,
    questions: [...(FULL.questions ?? []), { id: 'x', question: 'X', answer: '', app: 'm=a' }],
    concepts: [{ id: 'snap', title: 'E', text: '' }, { id: 'snap', title: 'E2', text: '' }],
    areas: [...(FULL.areas ?? []), { id: 'fresh', mode: 'z', title: 'Neu', entryList: [{ showIt: '#isMissing', name: 'F', text: '' }] }],
    addenda: { unknown: '', export: '' }, without: ['family', 'export'],
  }, { html, files, links_: ['{mode}-isMissing', 'isMissing'] });
  assert.deepEqual(f, [
    'fresh: unknown mode z',
    'Question x: address has to start with #',
    'anchor concept-snap twice',
    'no shared text unknown (additions, replacements, without)',
    'export: changed and left out',
    'Reference to #{mode}-isMissing: no such anchor on the help page',
    'Reference to #isMissing: no such anchor on the help page',
  ]);
  // markers of an area: element with ID is missing; image is missing; an area of an unknown mode has no image
  const g = checkHelp(FULL, { html: html.replace('<div id="info"></div>', ''), files: files.filter((d) => d !== 'a-sidebar.png') });
  assert.deepEqual(g, ['layout: element #info is missing in the app', 'a-sidebar: image a-sidebar.png is missing (node packages/shared/tools/help-images.ts)']);
});

test('shared texts: unique ids, title and text, no references to lecture or slides', () => {
  const all = [...OVERVIEW, ...CONCEPTS, ...TECHNOLOGY];
  assert.equal(new Set(all.map((t) => t.id)).size, all.length);
  for (const t of all) {
    assert.ok(t.title && t.text.trim().startsWith('<p>'), t.id);
    assert.doesNotMatch(t.text, /Vorlesung|Folien? \d|ß/, t.id);
  }
});

test('checkHelp: before with #id, at least two points in [0, 1], only with show and not in experiments', () => {
  const html = '<div id="picker"></div><div id="sec-view"></div><div id="tab-b"></div><div id="image"></div>';
  const d: import('../js/help-page.ts').HelpData = {
    modes: [{ id: 'a', name: 'A', hash: '#m=a' }],
    firstStepsList: [{ id: 'e', mode: 'a', title: 'E', steps: [
      { question: '1', previous: [{ click: '.without-id' }, { drag: '#image', points: [[0.5, 0.5]] }], showIt: '#picker' },
      { question: '2', previous: [{ drag: '#isMissing', points: [[0, 0], [1.2, 0.5]] }], showIt: '#picker' },
      { question: '3', previous: [{ click: '#picker' }] },
    ] }],
    experiments: [{ id: 'x', mode: 'a', title: 'X', steps: [{ question: '?', previous: [{ click: '#picker' }] }] }],
  };
  const f = checkHelp(d, { html, files: ['e-1.png', 'e-2.png'] });
  for (const part of ['selector has to start with #id (.without-id)', 'at least two points', 'element #isMissing is missing', 'points between 0 and 1', 'step 3: before without show', 'x: before only applies in guides']) {
    assert.ok(f.some((m) => m.includes(part)), `${part} is missing in ${f.join(' | ')}`);
  }
});

test('a further part after the modes: its areas with anchors, images, links and checks', () => {
  const d: HelpData = { ...DATA, parts: [{ id: 'learn', title: 'Lernen', urlState: '#u=1', areas: [
    { id: 'unit', title: 'Einheit', entryList: [{ showIt: '#unit', name: 'Einheit', text: 'x' }] },
    { id: 'quiz', title: 'Quiz', page: 'quiz.html', open: [{ click: '#go' }], entryList: [{ showIt: '#levels', name: 'Stufe', text: 'x' }] },
  ] }] };
  assert.deepEqual(helpImages(d).filter((b) => b.file.startsWith('learn-')), [
    { file: 'learn-unit.png', urlState: '#u=1', showIt: ['#unit'], numbers: true, source: 'learn-unit' },
    // another page: no state of the part, its clicks before the elements are looked for
    { file: 'learn-quiz.png', urlState: '', showIt: ['#levels'], numbers: true, page: 'quiz.html', open: [{ click: '#go' }], source: 'learn-quiz' },
  ]);
  const h = helpHTML(d);
  assert.match(h, /<section class="help-mode" id="learn">\n<h2>Lernen<\/h2>/);
  assert.match(h, /id="learn-unit"[\s\S]*src="help\/learn-unit\.png"[\s\S]*id="learn-quiz"/);
  assert.ok(helpAnchor(d).includes('learn-quiz'));
  assert.match(helpContent(d), /href="#learn">Lernen<\/a><ol><li><a href="#learn-unit">Einheit/);
  // selectors of another page are checked against that page
  const files = helpImages(d).map((b) => b.file);
  const html = '<div id="picker"></div><div id="sec-view"></div><div id="tab-b"></div><div id="tool"></div><div id="image"></div><div id="unit"></div>';
  assert.deepEqual(checkHelp(d, { html, files, pages: { 'quiz.html': '<div id="levels"></div><button id="go"></button>' } }), []);
  const f = checkHelp(d, { html, files, pages: { 'quiz.html': '<div></div>' } });
  assert.ok(f.some((m) => m.includes('learn-quiz: element #levels')) && f.some((m) => m.includes('open: element #go')), f.join(' | '));
});

test('replaced: in place of the body of a shared text; unknown or left-out ids are errors', () => {
  const d = { ...DATA, replaced: { reset: '<p>Own text</p>' } };
  assert.match(helpHTML(d), /id="technique-reset">\n<h3>[^<]*<\/h3>\n<p>Own text<\/p>\n<\/section>/);
  const bad = checkHelp({ ...DATA, replaced: { nothing: 'x', reset: 'y' }, without: ['reset'] }, { html: '', files: [] });
  assert.ok(bad.includes('no shared text nothing (additions, replacements, without)'), bad.join('\n'));
  assert.ok(bad.includes('reset: changed and left out'), bad.join('\n'));
});
