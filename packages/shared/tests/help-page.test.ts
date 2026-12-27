// Hilfeseite (#24, #114): Bilder, Aufbau und Inhalt, gemeinsame Texte, Prüfung der Daten, Start eines Experiments aus der
// Adresse.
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

test('Bilder: je Schritt mit zeige eines; Adresse = letzter Zustand davor, sonst der Modus; vorher nur im eigenen Bild', () => {
  const b = (file: string, urlState: string, showIt: string, source: string) => ({ file, urlState, showIt: [showIt], numbers: false, source: source });
  assert.deepEqual(helpImages(DATA), [
    b('firstSteps-a-1.png', '#m=a', '#picker', 'firstSteps-a, Schritt 1'),
    b('firstSteps-a-2.png', '#m=a&g=p4', '#sec-view', 'firstSteps-a, Schritt 2'),
    // nach einer Aktion: Adresse aus bild, sie gilt auch für die folgenden Schritte
    // vorher gilt nur für das Bild seines Schritts
    { ...b('firstSteps-a-4.png', '#m=a&g=p6', '#picker', 'firstSteps-a, Schritt 4'), previous: [{ click: '#tool' }, { drag: '#image', points: [[0.2, 0.2], [0.8, 0.5]] }] },
    b('firstSteps-a-5.png', '#m=a&g=p6', '#picker', 'firstSteps-a, Schritt 5'),
    b('firstSteps-b-1.png', '#m=b', '#tab-b', 'firstSteps-b, Schritt 1'),
  ]);
});

test('Inhalt: Anleitungen mit Bildern und Links, Experimente als Liste, leere Modi entfallen', () => {
  const h = helpHTML(DATA);
  assert.match(h, /<section class="help-mode" id="mode-a">/);
  assert.match(h, /id="mode-b"/);
  assert.doesNotMatch(h, /mode-c/);
  assert.match(h, /<img src="help\/firstSteps-a-1\.png" alt="Ausschnitt der App: p4 wählen, das Bedienelement ist markiert"/);
  assert.match(h, /href="index\.html#m=a&amp;g=p4">In der App zeigen/);
  // ein Schritt mit Aktion hat keinen Link (die Aktion steht nicht in der Adresse)
  assert.equal(h.match(/In der App zeigen/g)?.length, 1);
  assert.match(h, /href="index\.html\?experiment=mirror#m=a">In der App ausprobieren/);
  assert.match(h, /<b>Erzeugt<\/b> <span class="help-generated" aria-hidden="true">↻<\/span><span class="sr"> \(immer neue Aufgaben\)<\/span><br>Bei 3\?/);
  // keine Auflösung auf der Hilfeseite
  assert.doesNotMatch(h, /Wie viele\?[\s\S]*<li>2/);
  assert.equal(h.match(/<img /g)?.length, 5);
  const content = helpContent(DATA);
  assert.match(content, /href="#mode-a">Modus A<\/a><ol><li><a href="#firstSteps-a">Erste Schritte<\/a><\/li><li><a href="#experiments-a">Experimente/);
  assert.doesNotMatch(content, /mode-c/);
  assert.match(helpHTML({ ...DATA, app: 'app.html', images: 'images/' }), /src="images\/firstSteps-a-1\.png"[\s\S]*href="app\.html#m=a&amp;g=p4"/);
});

test('Experimente nach Kapiteln wie in der App (#107): ab 6 je Modus und im Schnitt 2 je Kapitel, sonst eine Liste ohne Überschrift', () => {
  const chapter = [{ no: 1, title: 'Eins', short: 'Eins', anchor: 'k1' }, { no: 2, title: 'Zwei', short: 'Zwei', anchor: 'k2' }];
  const ex = (id: string, k?: number) => ({ id, mode: 'a', ...(k === undefined ? {} : { chapter: k }), title: `T-${id}`, steps: [{ question: `F-${id}` }] });
  const six = [ex('p', 2), ex('q', 1), ex('r', 2), ex('s', 1), ex('t'), ex('u', 1)];
  const h = helpHTML({ ...DATA, experiments: six, chapter: chapter });
  const part = h.slice(h.indexOf('id="experiments-a"'));
  assert.deepEqual([...part.matchAll(/<h4>(?:<span class="sr">Kapitel <\/span>)?([^<]*)<\/h4>/g)].map((m) => m[1]), ['1 Eins', '2 Zwei', 'Weitere']);
  assert.deepEqual([...part.matchAll(/<b>T-(\w)<\/b>/g)].map((m) => m[1]), ['q', 's', 'u', 'p', 'r', 't']);
  assert.equal(part.match(/<ul class="help-list">/g)?.length, 3);
  // ein Experiment ohne Modus zählt wie in der App in jedem Modus: Modus b kommt so auf 6 und wird gegliedert
  const exB = (id: string, k: number) => ({ ...ex(id, k), mode: 'b' });
  const withoutMode = { id: 'all', chapter: 2, title: 'T-all', steps: [{ question: 'F-all' }] };
  const b = helpHTML({ ...DATA, experiments: [exB('v', 1), exB('w', 1), exB('x', 2), exB('y', 2), exB('z', 1), withoutMode], chapter: chapter });
  const partB = b.slice(b.indexOf('id="experiments-b"'), b.indexOf('id="mode-c"'));
  assert.match(b, /id="mode-c"[\s\S]*T-all/, 'auch in einem Modus ohne eigene Experimente, wie in der App');
  assert.deepEqual([...partB.matchAll(/<b>T-(\w+)<\/b>/g)].map((m) => m[1]), ['v', 'w', 'z', 'x', 'y', 'all']);
  assert.match(b, /id="experiments-a"[\s\S]*T-all[\s\S]*id="experiments-b"/, 'auch im ersten Modus');
  assert.match(helpContent({ ...DATA, experiments: [withoutMode] }), /href="#experiments-b"/);
  // ab 6, aber im Schnitt unter 2 je Gruppe (Kapitel 1, 2, „Weitere“ und ein drittes): flach, in der Reihenfolge der Daten
  const chapter3 = [...chapter, { no: 3, title: 'Drei', short: 'Drei', anchor: 'k3' }];
  const distributed = [ex('p', 1), ex('q', 2), ex('r', 3), ex('s', 3), ex('t'), ex('u')];
  const partV = helpHTML({ ...DATA, experiments: distributed, chapter: chapter3 });
  const v = partV.slice(partV.indexOf('id="experiments-a"'), partV.indexOf('id="experiments-b"'));
  assert.doesNotMatch(v, /<h4>/);
  assert.equal(v.match(/<ul class="help-list">/g)?.length, 1);
  assert.deepEqual([...v.matchAll(/<b>T-(\w)<\/b>/g)].map((m) => m[1]), ['p', 'q', 'r', 's', 't', 'u']);
  // unter der Schwelle (DATEN: zwei Experimente) wie bisher
  const flat = helpHTML({ ...DATA, chapter: chapter });
  assert.doesNotMatch(flat, /<h4>/);
  assert.equal(flat.match(/<ul class="help-list">/g)?.length, 1);
});

test('Prüfung: fehlende Elemente, Bilder, überzählige Bilder, unbekannte Modi', () => {
  const html = '<div id="picker"></div><details id="sec-view"></details><button id="tab-b"></button><button id="tool"></button><svg id="image"></svg>';
  const files = ['firstSteps-a-1.png', 'firstSteps-a-2.png', 'firstSteps-a-4.png', 'firstSteps-a-5.png', 'firstSteps-b-1.png'];
  assert.deepEqual(checkHelp(DATA, { html, files }), []);
  const empty = { id: 'empty', title: 'Leer', params: () => [], make: () => [] };
  const withoutId = { id: 'firstSteps-c', mode: 'a', title: 'C', steps: [{ question: 'C', showIt: '.tabs button' }] };
  const f = checkHelp({ ...DATA, firstStepsList: [...DATA.firstStepsList, withoutId], experiments: [{ ...DATA.experiments[0], mode: 'x' }, empty], modes: [...DATA.modes, { id: 'd', name: 'D', hash: 'm=d' }] },
    { html: html.replace('id="tab-b"', ''), files: [...files.slice(1), 'firstSteps-c-1.png', 'alt.png'] });
  assert.deepEqual(f, [
    'mirror: unbekannter Modus x',
    'Modus d: Adresse muss mit # beginnen',
    'firstSteps-a, Schritt 1: Bild firstSteps-a-1.png fehlt (node packages/shared/tools/help-images.ts)',
    'firstSteps-b, Schritt 1: Element #tab-b fehlt in der App',
    'firstSteps-c, Schritt 1: Selektor muss mit #id beginnen (.tabs button)',
    'empty: keine Parameter',
    'überzähliges Bild alt.png',
  ]);
  // ein erzeugtes Experiment ohne Parameter erscheint ohne Frage, statt make(undefined) aufzurufen
  assert.match(helpHTML({ ...DATA, experiments: [{ ...empty, mode: 'a' }] }), /<b>Leer<\/b>[^\n]*\n {2}<br><a class="to-app"/);
});

test('Alternativtext: Querstriche, Symbole und Zeichen wie in der Ansage', () => {
  const h = helpHTML({ modes: [DATA.modes[0]], experiments: [], firstStepsList: [{ id: 'q', mode: 'a', title: 'Q', steps: [
    { question: 'x', action: { text: '<span class="ov">4</span>&nbsp;&amp; <span role="img" aria-label="4 quer, 2, m"><span class="ov">4</span>2m</span> wählen', hash: '#m=a' }, showIt: '#picker' },
  ] }] });
  assert.match(h, /alt="Ausschnitt der App: 4 quer &amp; 4 quer, 2, m wählen, das Bedienelement ist markiert"/);
});

test('Experiment aus der Adresse: wechselt den Modus, schliesst die Erste Schritte, startet; entfernt den Parameter immer', () => {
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
    // in den Modus des Experiments (aus einem anderen Modus beendete der Abgleich der Karte es sonst gleich wieder)
    assert.deepEqual(run(`http://x/app/index.html?${EXPERIMENT_PARAM}=mirror&a=1#m=a`), { id: 'mirror', started: ['modus b', 'einstieg zu', 'opened', 'mirror'], fresh: '/app/index.html?a=1#m=a' });
    // ohne Modus: kein Wechsel; ohne Hash (Erste Schritte erschienen zugleich): sie werden geschlossen
    assert.deepEqual(run(`http://x/index.html?${EXPERIMENT_PARAM}=without`), { id: 'without', started: ['einstieg zu', 'opened', 'without'], fresh: '/index.html' });
    assert.deepEqual(run(`http://x/index.html?${EXPERIMENT_PARAM}=without`, false), { id: 'without', started: ['without'], fresh: '/index.html' });
    assert.deepEqual(run(`http://x/index.html?${EXPERIMENT_PARAM}=unbekannt#m=a`), { id: null, started: [], fresh: '/index.html#m=a' });
    assert.deepEqual(run('http://x/index.html#m=a'), { id: null, started: [], fresh: '' });
  } finally {
    g.location = alt.location; g.history = alt.history;
  }
});

/** Daten mit allen Teilen der Anleitung (#114). */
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

test('Aufbau: Überblick, Bedienkonzepte, je Modus Bereiche, Anleitungen und Experimente, Fragen, zuletzt Link und Geräte', () => {
  const h = helpHTML(FULL);
  const row_ = ['id="overview"', 'id="parts"', 'id="modes"', 'id="layout"', 'id="feedback"', 'id="concepts"', 'id="concept-sidebar-panel"',
    'id="concept-snap"', 'id="mode-a"', 'id="a-sidebar"', 'id="a-display"', 'id="firstSteps-a"', 'id="experiments-a"', 'id="mode-b"',
    'id="b-display"', 'id="firstSteps-b"', 'id="angle"', 'id="questions"', 'id="question-locked"', 'id="technique"', 'id="technique-link"'];
  const spots = row_.map((x) => h.indexOf(x));
  assert.ok(spots.every((x) => x >= 0), row_.filter((_, i) => spots[i] < 0).join(', '));
  assert.deepEqual([...spots].sort((x, y) => x - y), spots, 'Reihenfolge der Teile');
  // Modi mit Zweck und Link auf ihr Kapitel; Zweck auch unter der Überschrift des Modus
  assert.match(h, /<li><a href="#mode-a"><b>Modus A<\/b><\/a>: Wozu A\.<\/li>/);
  assert.match(h, /<h2>Modus A<\/h2>\n<p>Wozu A\.<\/p>/);
  // gemeinsame Texte: alle ausser den ausgelassenen, mit Ergänzung der App
  for (const t of [...OVERVIEW, ...CONCEPTS, ...TECHNOLOGY]) {
    if (t.id === 'family') assert.doesNotMatch(h, /id="family"/);
    else assert.ok(h.includes(t.title), t.id);
  }
  assert.match(h, /id="technique-export">\n<h3>Bilder exportieren<\/h3>[\s\S]*?<p>Nur Tafel A\.<\/p>\n<\/section>/);
  assert.match(h, /href="https:\/\/github\.com\/manganite\/muster\/issues\/new\/choose"/);
  // Fragen mit Link in die App und ins Skript
  assert.match(h, /<h3>Warum gesperrt\?<\/h3>\n<p>Darum\.<\/p>\n<p class="help-links"><a class="to-app" href="index\.html#m=a&amp;g=p2">In der App zeigen<\/a> · <a href="notes\.html#lattice">Im Skript nachlesen<\/a><\/p>/);
  // Inhaltsverzeichnis in derselben Gliederung
  const content = helpContent(FULL);
  assert.match(content, /^<ol><li><a href="#overview">Überblick<\/a><ol><li><a href="#parts">/);
  assert.match(content, /<a href="#mode-a">Modus A<\/a><ol><li><a href="#a-sidebar">Seitenleiste<\/a><\/li><li><a href="#a-display">Darstellung<\/a><\/li><li><a href="#firstSteps-a">/);
  assert.match(content, /<a href="#mode-b">Modus B<\/a><ol><li><a href="#b-display">Darstellung<\/a><\/li><li><a href="#firstSteps-b">Erste Schritte B<\/a><\/li><li><a href="#angle">Winkel messen/);
  assert.match(content, /<a href="#questions">Typische Fragen<\/a><\/li><li><a href="#technique">/);
  // ohne neue Daten: Überblick mit gemeinsamen Texten, Konzepte, Modi, Technik
  assert.match(helpHTML(DATA), /id="overview"[\s\S]*id="concepts"[\s\S]*id="mode-a"[\s\S]*id="technique"/);
  assert.doesNotMatch(helpHTML(DATA), /id="modes"|id="questions"|id="feedback"/);
});

test('Bereiche: Bild mit nummerierten Marken je Modus, Liste in derselben Reihenfolge, Anker <Modus>-<id>', () => {
  const images = helpImages(FULL);
  assert.deepEqual(images.filter((b) => b.numbers), [
    { file: 'layout.png', urlState: '#m=a', showIt: ['header.top', '#info'], numbers: true, viewport: 'body', source: 'layout' },
    { file: 'a-sidebar.png', urlState: '#m=a', showIt: ['#sec-lattice > summary', '#picker'], numbers: true, source: 'a-sidebar' },
    // ohne Modus: in jedem Modus, je mit eigenem Bild in dessen Zustand
    { file: 'a-display.png', urlState: '#m=a', showIt: ['#v-colors'], numbers: true, viewport: '#sec-view', source: 'a-display' },
    { file: 'b-display.png', urlState: '#m=b', showIt: ['#v-colors'], numbers: true, viewport: '#sec-view', source: 'b-display' },
    { file: 'c-display.png', urlState: '#m=c', showIt: ['#v-colors'], numbers: true, viewport: '#sec-view', source: 'c-display' },
  ]);
  // weitere Anleitungen haben Bilder wie die Erste Schritte
  assert.ok(images.some((b) => b.file === 'angle-1.png' && b.urlState === '#m=b' && !b.numbers));
  const h = helpHTML(FULL);
  assert.match(h, /<section class="help-range" id="a-sidebar">\n<h3>Seitenleiste<\/h3>\n<p>Links\.<\/p>\n<figure class="help-image"><img src="help\/a-sidebar\.png" alt="Ausschnitt der App: Seitenleiste, die Bedienelemente nummeriert wie in der Liste darunter"/);
  assert.match(h, /<ol class="help-marks">\n<li id="a-lattice"><b>Gitter<\/b>: Achsen\.<\/li>\n<li><b>Gruppen<\/b>: Wahl\.<\/li>\n<\/ol>\n<ul class="help-further">\n<li><b>Hinweis<\/b>: ohne Nummer\.<\/li>/);
  // ein Modus, der nur einen gemeinsamen Bereich hat, erscheint (wie in der App: der Bereich gilt dort)
  assert.match(h, /id="mode-c"[\s\S]*id="c-colors"/);
  // Anker in der Reihenfolge der Seite
  const anchor = helpAnchor(FULL);
  assert.ok(anchor.indexOf('a-lattice') > anchor.indexOf('a-sidebar') && anchor.indexOf('a-lattice') < anchor.indexOf('a-display'));
});

test('Prüfung der Anleitung: doppelte Anker und Bilder, gemeinsame Texte, Adressen der Fragen, Verweise aus dem ⓘ', () => {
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
    'fresh: unbekannter Modus z',
    'Frage x: Adresse muss mit # beginnen',
    'Anker concept-snap doppelt',
    'kein gemeinsamer Text unknown (ergaenzungen, ohne)',
    'export: ergänzt und ausgelassen',
    'Verweis auf #{mode}-isMissing: kein solcher Anker auf der Hilfeseite',
    'Verweis auf #isMissing: kein solcher Anker auf der Hilfeseite',
  ]);
  // Marken eines Bereichs: Element mit ID fehlt; Bild fehlt; ein Bereich eines unbekannten Modus hat kein Bild
  const g = checkHelp(FULL, { html: html.replace('<div id="info"></div>', ''), files: files.filter((d) => d !== 'a-sidebar.png') });
  assert.deepEqual(g, ['layout: Element #info fehlt in der App', 'a-sidebar: Bild a-sidebar.png fehlt (node packages/shared/tools/help-images.ts)']);
});

test('Gemeinsame Texte: eindeutige Kennungen, Titel und Text, keine Verweise auf Vorlesung oder Folien', () => {
  const all = [...OVERVIEW, ...CONCEPTS, ...TECHNOLOGY];
  assert.equal(new Set(all.map((t) => t.id)).size, all.length);
  for (const t of all) {
    assert.ok(t.title && t.text.trim().startsWith('<p>'), t.id);
    assert.doesNotMatch(t.text, /Vorlesung|Folien? \d|ß/, t.id);
  }
});

test('pruefeHilfe: vorher mit #id, mindestens zwei Punkte in [0, 1], nur mit zeige und nicht in Experimenten', () => {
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
  for (const part of ['Selektor muss mit #id beginnen (.without-id)', 'mindestens zwei Punkte', 'Element #isMissing fehlt', 'Punkte zwischen 0 und 1', 'Schritt 3: vorher ohne zeige', 'x: vorher gilt nur in Anleitungen']) {
    assert.ok(f.some((m) => m.includes(part)), `${part} fehlt in ${f.join(' | ')}`);
  }
});
