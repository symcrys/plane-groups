// Hilfeseite (#24, #114): Bilder, Aufbau und Inhalt, gemeinsame Texte, Prüfung der Daten, Start eines Experiments aus der
// Adresse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { helpImages, helpHTML, helpContent, helpAnchor, checkHelp, experimentFromUrl, EXPERIMENT_PARAM } from '../js/hilfe-seite.ts';
import { OVERVIEW, CONCEPTS, TECHNOLOGY } from '../js/hilfe-gemeinsam.ts';

import type { HelpData } from '../js/hilfe-seite.ts';

const DATA: HelpData = {
  modi: [{ id: 'a', name: 'Modus A', hash: '#m=a' }, { id: 'b', name: 'Modus B', hash: '#m=b' }, { id: 'c', name: 'Leer', hash: '#m=c' }],
  firstStepsList: [
    { id: 'einstieg-a', modus: 'a', titel: 'Erste Schritte', schritte: [
      { frage: '<b>Gruppe wählen.</b>', action: { text: '<i>p</i>4 wählen', hash: '#m=a&g=p4' }, showIt: '#picker' },
      { frage: 'Darstellung ändern.', action: { text: 'öffnen', act: 'darstellung' }, showIt: '#sec-view' },
      { frage: 'Ohne Bild.' },
      { frage: 'Nach einer Aktion.', bild: '#m=a&g=p6', previous: [{ klick: '#werkzeug' }, { drag: '#bild', points: [[0.2, 0.2], [0.8, 0.5]] }], showIt: '#picker' },
      { frage: 'Danach.', showIt: '#picker' },
    ] },
    { id: 'einstieg-b', modus: 'b', titel: 'Erste Schritte B', schritte: [{ frage: 'B', showIt: '#tab-b' }] },
  ],
  experimente: [
    { id: 'spiegel', modus: 'a', titel: 'Spiegellinien', schritte: [{ frage: 'Wie viele?', guess: ['2', '4'], richtig: 1, action: { text: 'zeigen', hash: '#m=a&g=p4mm' } }] },
    { id: 'spiegel-n', modus: 'a', titel: 'Erzeugt', params: () => ['3', '4'], make: (p) => [{ frage: `Bei ${p}?`, action: { text: 'x', hash: `#g=p${p}` } }] },
  ],
};

test('Bilder: je Schritt mit zeige eines; Adresse = letzter Zustand davor, sonst der Modus; vorher nur im eigenen Bild', () => {
  const b = (file: string, urlState: string, showIt: string, source: string) => ({ file, urlState, showIt: [showIt], numbers: false, quelle: source });
  assert.deepEqual(helpImages(DATA), [
    b('einstieg-a-1.png', '#m=a', '#picker', 'einstieg-a, Schritt 1'),
    b('einstieg-a-2.png', '#m=a&g=p4', '#sec-view', 'einstieg-a, Schritt 2'),
    // nach einer Aktion: Adresse aus bild, sie gilt auch für die folgenden Schritte
    // vorher gilt nur für das Bild seines Schritts
    { ...b('einstieg-a-4.png', '#m=a&g=p6', '#picker', 'einstieg-a, Schritt 4'), previous: [{ klick: '#werkzeug' }, { drag: '#bild', points: [[0.2, 0.2], [0.8, 0.5]] }] },
    b('einstieg-a-5.png', '#m=a&g=p6', '#picker', 'einstieg-a, Schritt 5'),
    b('einstieg-b-1.png', '#m=b', '#tab-b', 'einstieg-b, Schritt 1'),
  ]);
});

test('Inhalt: Anleitungen mit Bildern und Links, Experimente als Liste, leere Modi entfallen', () => {
  const h = helpHTML(DATA);
  assert.match(h, /<section class="hilfe-modus" id="modus-a">/);
  assert.match(h, /id="modus-b"/);
  assert.doesNotMatch(h, /modus-c/);
  assert.match(h, /<img src="hilfe\/einstieg-a-1\.png" alt="Ausschnitt der App: p4 wählen, das Bedienelement ist markiert"/);
  assert.match(h, /href="index\.html#m=a&amp;g=p4">In der App zeigen/);
  // ein Schritt mit Aktion hat keinen Link (die Aktion steht nicht in der Adresse)
  assert.equal(h.match(/In der App zeigen/g)?.length, 1);
  assert.match(h, /href="index\.html\?experiment=spiegel#m=a">In der App ausprobieren/);
  assert.match(h, /<b>Erzeugt<\/b> <span class="hilfe-erzeugt" aria-hidden="true">↻<\/span><span class="sr"> \(immer neue Aufgaben\)<\/span><br>Bei 3\?/);
  // keine Auflösung auf der Hilfeseite
  assert.doesNotMatch(h, /Wie viele\?[\s\S]*<li>2/);
  assert.equal(h.match(/<img /g)?.length, 5);
  const content = helpContent(DATA);
  assert.match(content, /href="#modus-a">Modus A<\/a><ol><li><a href="#einstieg-a">Erste Schritte<\/a><\/li><li><a href="#experimente-a">Experimente/);
  assert.doesNotMatch(content, /modus-c/);
  assert.match(helpHTML({ ...DATA, app: 'app.html', images: 'bilder/' }), /src="bilder\/einstieg-a-1\.png"[\s\S]*href="app\.html#m=a&amp;g=p4"/);
});

test('Experimente nach Kapiteln wie in der App (#107): ab 6 je Modus und im Schnitt 2 je Kapitel, sonst eine Liste ohne Überschrift', () => {
  const chapter = [{ nr: 1, titel: 'Eins', short: 'Eins', anchor: 'k1' }, { nr: 2, titel: 'Zwei', short: 'Zwei', anchor: 'k2' }];
  const ex = (id: string, k?: number) => ({ id, modus: 'a', ...(k === undefined ? {} : { kapitel: k }), titel: `T-${id}`, schritte: [{ frage: `F-${id}` }] });
  const six = [ex('p', 2), ex('q', 1), ex('r', 2), ex('s', 1), ex('t'), ex('u', 1)];
  const h = helpHTML({ ...DATA, experimente: six, kapitel: chapter });
  const part = h.slice(h.indexOf('id="experimente-a"'));
  assert.deepEqual([...part.matchAll(/<h4>(?:<span class="sr">Kapitel <\/span>)?([^<]*)<\/h4>/g)].map((m) => m[1]), ['1 Eins', '2 Zwei', 'Weitere']);
  assert.deepEqual([...part.matchAll(/<b>T-(\w)<\/b>/g)].map((m) => m[1]), ['q', 's', 'u', 'p', 'r', 't']);
  assert.equal(part.match(/<ul class="hilfe-liste">/g)?.length, 3);
  // ein Experiment ohne Modus zählt wie in der App in jedem Modus: Modus b kommt so auf 6 und wird gegliedert
  const exB = (id: string, k: number) => ({ ...ex(id, k), modus: 'b' });
  const withoutMode = { id: 'alle', kapitel: 2, titel: 'T-alle', schritte: [{ frage: 'F-alle' }] };
  const b = helpHTML({ ...DATA, experimente: [exB('v', 1), exB('w', 1), exB('x', 2), exB('y', 2), exB('z', 1), withoutMode], kapitel: chapter });
  const partB = b.slice(b.indexOf('id="experimente-b"'), b.indexOf('id="modus-c"'));
  assert.match(b, /id="modus-c"[\s\S]*T-alle/, 'auch in einem Modus ohne eigene Experimente, wie in der App');
  assert.deepEqual([...partB.matchAll(/<b>T-(\w+)<\/b>/g)].map((m) => m[1]), ['v', 'w', 'z', 'x', 'y', 'alle']);
  assert.match(b, /id="experimente-a"[\s\S]*T-alle[\s\S]*id="experimente-b"/, 'auch im ersten Modus');
  assert.match(helpContent({ ...DATA, experimente: [withoutMode] }), /href="#experimente-b"/);
  // ab 6, aber im Schnitt unter 2 je Gruppe (Kapitel 1, 2, „Weitere“ und ein drittes): flach, in der Reihenfolge der Daten
  const chapter3 = [...chapter, { nr: 3, titel: 'Drei', short: 'Drei', anchor: 'k3' }];
  const distributed = [ex('p', 1), ex('q', 2), ex('r', 3), ex('s', 3), ex('t'), ex('u')];
  const partV = helpHTML({ ...DATA, experimente: distributed, kapitel: chapter3 });
  const v = partV.slice(partV.indexOf('id="experimente-a"'), partV.indexOf('id="experimente-b"'));
  assert.doesNotMatch(v, /<h4>/);
  assert.equal(v.match(/<ul class="hilfe-liste">/g)?.length, 1);
  assert.deepEqual([...v.matchAll(/<b>T-(\w)<\/b>/g)].map((m) => m[1]), ['p', 'q', 'r', 's', 't', 'u']);
  // unter der Schwelle (DATEN: zwei Experimente) wie bisher
  const flat = helpHTML({ ...DATA, kapitel: chapter });
  assert.doesNotMatch(flat, /<h4>/);
  assert.equal(flat.match(/<ul class="hilfe-liste">/g)?.length, 1);
});

test('Prüfung: fehlende Elemente, Bilder, überzählige Bilder, unbekannte Modi', () => {
  const html = '<div id="picker"></div><details id="sec-view"></details><button id="tab-b"></button><button id="werkzeug"></button><svg id="bild"></svg>';
  const files = ['einstieg-a-1.png', 'einstieg-a-2.png', 'einstieg-a-4.png', 'einstieg-a-5.png', 'einstieg-b-1.png'];
  assert.deepEqual(checkHelp(DATA, { html, files }), []);
  const empty = { id: 'leer', titel: 'Leer', params: () => [], make: () => [] };
  const withoutId = { id: 'einstieg-c', modus: 'a', titel: 'C', schritte: [{ frage: 'C', showIt: '.tabs button' }] };
  const f = checkHelp({ ...DATA, firstStepsList: [...DATA.firstStepsList, withoutId], experimente: [{ ...DATA.experimente[0], modus: 'x' }, empty], modi: [...DATA.modi, { id: 'd', name: 'D', hash: 'm=d' }] },
    { html: html.replace('id="tab-b"', ''), files: [...files.slice(1), 'einstieg-c-1.png', 'alt.png'] });
  assert.deepEqual(f, [
    'spiegel: unbekannter Modus x',
    'Modus d: Adresse muss mit # beginnen',
    'einstieg-a, Schritt 1: Bild einstieg-a-1.png fehlt (node pakete/gemeinsam/tools/hilfe-bilder.ts)',
    'einstieg-b, Schritt 1: Element #tab-b fehlt in der App',
    'einstieg-c, Schritt 1: Selektor muss mit #id beginnen (.tabs button)',
    'leer: keine Parameter',
    'überzähliges Bild alt.png',
  ]);
  // ein erzeugtes Experiment ohne Parameter erscheint ohne Frage, statt make(undefined) aufzurufen
  assert.match(helpHTML({ ...DATA, experimente: [{ ...empty, modus: 'a' }] }), /<b>Leer<\/b>[^\n]*\n {2}<br><a class="to-app"/);
});

test('Alternativtext: Querstriche, Symbole und Zeichen wie in der Ansage', () => {
  const h = helpHTML({ modi: [DATA.modi[0]], experimente: [], firstStepsList: [{ id: 'q', modus: 'a', titel: 'Q', schritte: [
    { frage: 'x', action: { text: '<span class="ov">4</span>&nbsp;&amp; <span role="img" aria-label="4 quer, 2, m"><span class="ov">4</span>2m</span> wählen', hash: '#m=a' }, showIt: '#picker' },
  ] }] });
  assert.match(h, /alt="Ausschnitt der App: 4 quer &amp; 4 quer, 2, m wählen, das Bedienelement ist markiert"/);
});

test('Experiment aus der Adresse: wechselt den Modus, schliesst die Erste Schritte, startet; entfernt den Parameter immer', () => {
  const g = (globalThis as any);
  const alt = { location: g.location, history: g.history };
  const experiments = [{ id: 'spiegel', modus: 'b' }, { id: 'ohne' }];
  const run = (href: string, withOptions: boolean = true) => {
    const started: string[] = [];
    let fresh_ = '';
    g.location = new URL(href);
    g.history = { state: null, replaceState: (_s: unknown, _t: string, u: string) => { fresh_ = u; } };
    const o = { selectMode: (m: string) => started.push(`modus ${m}`), closeFirstSteps: () => started.push('einstieg zu'), open_: () => started.push('offen') };
    const id = experimentFromUrl({ startIt: (i) => started.push(i) }, experiments, withOptions ? o : undefined);
    return { id, started, neu: fresh_ };
  };
  try {
    // in den Modus des Experiments (aus einem anderen Modus beendete der Abgleich der Karte es sonst gleich wieder)
    assert.deepEqual(run(`http://x/app/index.html?${EXPERIMENT_PARAM}=spiegel&a=1#m=a`), { id: 'spiegel', started: ['modus b', 'einstieg zu', 'offen', 'spiegel'], neu: '/app/index.html?a=1#m=a' });
    // ohne Modus: kein Wechsel; ohne Hash (Erste Schritte erschienen zugleich): sie werden geschlossen
    assert.deepEqual(run(`http://x/index.html?${EXPERIMENT_PARAM}=ohne`), { id: 'ohne', started: ['einstieg zu', 'offen', 'ohne'], neu: '/index.html' });
    assert.deepEqual(run(`http://x/index.html?${EXPERIMENT_PARAM}=ohne`, false), { id: 'ohne', started: ['ohne'], neu: '/index.html' });
    assert.deepEqual(run(`http://x/index.html?${EXPERIMENT_PARAM}=unbekannt#m=a`), { id: null, started: [], neu: '/index.html#m=a' });
    assert.deepEqual(run('http://x/index.html#m=a'), { id: null, started: [], neu: '' });
  } finally {
    g.location = alt.location; g.history = alt.history;
  }
});

/** Daten mit allen Teilen der Anleitung (#114). */
const FULL: HelpData = {
  ...DATA,
  purpose: '<p>Zweck der App.</p>',
  modi: [{ ...DATA.modi[0], purpose: 'Wozu A.' }, DATA.modi[1], DATA.modi[2]],
  ueberblick: { id: 'aufbau', titel: 'Aufbau', ausschnitt: 'body', entryList: [{ showIt: 'header.top', name: 'Kopfzeile', text: 'oben' }, { showIt: '#info', name: 'Kenndaten', text: 'unten' }] },
  konzepte: [{ id: 'einrasten', titel: 'Einrasten', text: '<p>Rastet ein.</p>' }],
  areas: [
    { id: 'seitenleiste', modus: 'a', titel: 'Seitenleiste', text: '<p>Links.</p>', entryList: [
      { id: 'gitter', showIt: '#sec-gitter > summary', name: 'Gitter', text: 'Achsen.' },
      { showIt: '#picker', name: 'Gruppen', text: 'Wahl.' },
      { name: 'Hinweis', text: 'ohne Nummer.' },
    ] },
    { id: 'darstellung', titel: 'Darstellung', ausschnitt: '#sec-view', entryList: [{ id: 'farben', showIt: '#v-farben', name: 'Farben', text: 'f.' }] },
  ],
  guides: [{ id: 'winkel', modus: 'b', titel: 'Winkel messen', schritte: [{ frage: 'Werkzeug wählen.', action: { text: 'x', hash: '#m=b&w=1' }, showIt: '#winkel' }] }],
  fragen: [{ id: 'gesperrt', frage: 'Warum gesperrt?', antwort: '<p>Darum.</p>', app: '#m=a&g=p2', skript: 'gitter' }],
  addenda: { export: '<p>Nur Tafel A.</p>' },
  ohne: ['familie'],
  repo: 'manganite/muster',
};

test('Aufbau: Überblick, Bedienkonzepte, je Modus Bereiche, Anleitungen und Experimente, Fragen, zuletzt Link und Geräte', () => {
  const h = helpHTML(FULL);
  const row_ = ['id="ueberblick"', 'id="teile"', 'id="modi"', 'id="aufbau"', 'id="rueckmeldung"', 'id="konzepte"', 'id="konzept-seitenleiste-tafel"',
    'id="konzept-einrasten"', 'id="modus-a"', 'id="a-seitenleiste"', 'id="a-darstellung"', 'id="einstieg-a"', 'id="experimente-a"', 'id="modus-b"',
    'id="b-darstellung"', 'id="einstieg-b"', 'id="winkel"', 'id="fragen"', 'id="frage-gesperrt"', 'id="technik"', 'id="technik-link"'];
  const spots = row_.map((x) => h.indexOf(x));
  assert.ok(spots.every((x) => x >= 0), row_.filter((_, i) => spots[i] < 0).join(', '));
  assert.deepEqual([...spots].sort((x, y) => x - y), spots, 'Reihenfolge der Teile');
  // Modi mit Zweck und Link auf ihr Kapitel; Zweck auch unter der Überschrift des Modus
  assert.match(h, /<li><a href="#modus-a"><b>Modus A<\/b><\/a>: Wozu A\.<\/li>/);
  assert.match(h, /<h2>Modus A<\/h2>\n<p>Wozu A\.<\/p>/);
  // gemeinsame Texte: alle ausser den ausgelassenen, mit Ergänzung der App
  for (const t of [...OVERVIEW, ...CONCEPTS, ...TECHNOLOGY]) {
    if (t.id === 'familie') assert.doesNotMatch(h, /id="familie"/);
    else assert.ok(h.includes(t.titel), t.id);
  }
  assert.match(h, /id="technik-export">\n<h3>Bilder exportieren<\/h3>[\s\S]*?<p>Nur Tafel A\.<\/p>\n<\/section>/);
  assert.match(h, /href="https:\/\/github\.com\/manganite\/muster\/issues\/new\/choose"/);
  // Fragen mit Link in die App und ins Skript
  assert.match(h, /<h3>Warum gesperrt\?<\/h3>\n<p>Darum\.<\/p>\n<p class="hilfe-links"><a class="to-app" href="index\.html#m=a&amp;g=p2">In der App zeigen<\/a> · <a href="skript\.html#gitter">Im Skript nachlesen<\/a><\/p>/);
  // Inhaltsverzeichnis in derselben Gliederung
  const content = helpContent(FULL);
  assert.match(content, /^<ol><li><a href="#ueberblick">Überblick<\/a><ol><li><a href="#teile">/);
  assert.match(content, /<a href="#modus-a">Modus A<\/a><ol><li><a href="#a-seitenleiste">Seitenleiste<\/a><\/li><li><a href="#a-darstellung">Darstellung<\/a><\/li><li><a href="#einstieg-a">/);
  assert.match(content, /<a href="#modus-b">Modus B<\/a><ol><li><a href="#b-darstellung">Darstellung<\/a><\/li><li><a href="#einstieg-b">Erste Schritte B<\/a><\/li><li><a href="#winkel">Winkel messen/);
  assert.match(content, /<a href="#fragen">Typische Fragen<\/a><\/li><li><a href="#technik">/);
  // ohne neue Daten: Überblick mit gemeinsamen Texten, Konzepte, Modi, Technik
  assert.match(helpHTML(DATA), /id="ueberblick"[\s\S]*id="konzepte"[\s\S]*id="modus-a"[\s\S]*id="technik"/);
  assert.doesNotMatch(helpHTML(DATA), /id="modi"|id="fragen"|id="rueckmeldung"/);
});

test('Bereiche: Bild mit nummerierten Marken je Modus, Liste in derselben Reihenfolge, Anker <Modus>-<id>', () => {
  const images = helpImages(FULL);
  assert.deepEqual(images.filter((b) => b.numbers), [
    { file: 'aufbau.png', urlState: '#m=a', showIt: ['header.top', '#info'], numbers: true, ausschnitt: 'body', quelle: 'aufbau' },
    { file: 'a-seitenleiste.png', urlState: '#m=a', showIt: ['#sec-gitter > summary', '#picker'], numbers: true, quelle: 'a-seitenleiste' },
    // ohne Modus: in jedem Modus, je mit eigenem Bild in dessen Zustand
    { file: 'a-darstellung.png', urlState: '#m=a', showIt: ['#v-farben'], numbers: true, ausschnitt: '#sec-view', quelle: 'a-darstellung' },
    { file: 'b-darstellung.png', urlState: '#m=b', showIt: ['#v-farben'], numbers: true, ausschnitt: '#sec-view', quelle: 'b-darstellung' },
    { file: 'c-darstellung.png', urlState: '#m=c', showIt: ['#v-farben'], numbers: true, ausschnitt: '#sec-view', quelle: 'c-darstellung' },
  ]);
  // weitere Anleitungen haben Bilder wie die Erste Schritte
  assert.ok(images.some((b) => b.file === 'winkel-1.png' && b.urlState === '#m=b' && !b.numbers));
  const h = helpHTML(FULL);
  assert.match(h, /<section class="hilfe-bereich" id="a-seitenleiste">\n<h3>Seitenleiste<\/h3>\n<p>Links\.<\/p>\n<figure class="hilfe-bild"><img src="hilfe\/a-seitenleiste\.png" alt="Ausschnitt der App: Seitenleiste, die Bedienelemente nummeriert wie in der Liste darunter"/);
  assert.match(h, /<ol class="hilfe-marken">\n<li id="a-gitter"><b>Gitter<\/b>: Achsen\.<\/li>\n<li><b>Gruppen<\/b>: Wahl\.<\/li>\n<\/ol>\n<ul class="hilfe-weitere">\n<li><b>Hinweis<\/b>: ohne Nummer\.<\/li>/);
  // ein Modus, der nur einen gemeinsamen Bereich hat, erscheint (wie in der App: der Bereich gilt dort)
  assert.match(h, /id="modus-c"[\s\S]*id="c-farben"/);
  // Anker in der Reihenfolge der Seite
  const anchor = helpAnchor(FULL);
  assert.ok(anchor.indexOf('a-gitter') > anchor.indexOf('a-seitenleiste') && anchor.indexOf('a-gitter') < anchor.indexOf('a-darstellung'));
});

test('Prüfung der Anleitung: doppelte Anker und Bilder, gemeinsame Texte, Adressen der Fragen, Verweise aus dem ⓘ', () => {
  const html = '<div id="picker"></div><details id="sec-view"><input id="v-farben"></details><button id="tab-b"></button><button id="werkzeug"></button><svg id="bild"></svg><details id="sec-gitter"></details><div id="info"></div><b id="winkel"></b>';
  const files = helpImages(FULL).map((b) => b.file);
  assert.deepEqual(checkHelp(FULL, { html, files, links_: ['{modus}-gitter', '{modus}-farben', 'konzept-einrasten', 'technik-link'] }), []);
  const f = checkHelp({
    ...FULL,
    fragen: [...(FULL.fragen ?? []), { id: 'x', frage: 'X', antwort: '', app: 'm=a' }],
    konzepte: [{ id: 'einrasten', titel: 'E', text: '' }, { id: 'einrasten', titel: 'E2', text: '' }],
    areas: [...(FULL.areas ?? []), { id: 'neu', modus: 'z', titel: 'Neu', entryList: [{ showIt: '#fehlt', name: 'F', text: '' }] }],
    addenda: { unknown: '', export: '' }, ohne: ['familie', 'export'],
  }, { html, files, links_: ['{modus}-fehlt', 'fehlt'] });
  assert.deepEqual(f, [
    'neu: unbekannter Modus z',
    'Frage x: Adresse muss mit # beginnen',
    'Anker konzept-einrasten doppelt',
    'kein gemeinsamer Text unknown (ergaenzungen, ohne)',
    'export: ergänzt und ausgelassen',
    'Verweis auf #{modus}-fehlt: kein solcher Anker auf der Hilfeseite',
    'Verweis auf #fehlt: kein solcher Anker auf der Hilfeseite',
  ]);
  // Marken eines Bereichs: Element mit ID fehlt; Bild fehlt; ein Bereich eines unbekannten Modus hat kein Bild
  const g = checkHelp(FULL, { html: html.replace('<div id="info"></div>', ''), files: files.filter((d) => d !== 'a-seitenleiste.png') });
  assert.deepEqual(g, ['aufbau: Element #info fehlt in der App', 'a-seitenleiste: Bild a-seitenleiste.png fehlt (node pakete/gemeinsam/tools/hilfe-bilder.ts)']);
});

test('Gemeinsame Texte: eindeutige Kennungen, Titel und Text, keine Verweise auf Vorlesung oder Folien', () => {
  const all = [...OVERVIEW, ...CONCEPTS, ...TECHNOLOGY];
  assert.equal(new Set(all.map((t) => t.id)).size, all.length);
  for (const t of all) {
    assert.ok(t.titel && t.text.trim().startsWith('<p>'), t.id);
    assert.doesNotMatch(t.text, /Vorlesung|Folien? \d|ß/, t.id);
  }
});

test('pruefeHilfe: vorher mit #id, mindestens zwei Punkte in [0, 1], nur mit zeige und nicht in Experimenten', () => {
  const html = '<div id="picker"></div><div id="sec-view"></div><div id="tab-b"></div><div id="bild"></div>';
  const d: import('../js/hilfe-seite.ts').HelpData = {
    modi: [{ id: 'a', name: 'A', hash: '#m=a' }],
    firstStepsList: [{ id: 'e', modus: 'a', titel: 'E', schritte: [
      { frage: '1', previous: [{ klick: '.ohne-id' }, { drag: '#bild', points: [[0.5, 0.5]] }], showIt: '#picker' },
      { frage: '2', previous: [{ drag: '#fehlt', points: [[0, 0], [1.2, 0.5]] }], showIt: '#picker' },
      { frage: '3', previous: [{ klick: '#picker' }] },
    ] }],
    experimente: [{ id: 'x', modus: 'a', titel: 'X', schritte: [{ frage: '?', previous: [{ klick: '#picker' }] }] }],
  };
  const f = checkHelp(d, { html, files: ['e-1.png', 'e-2.png'] });
  for (const part of ['Selektor muss mit #id beginnen (.ohne-id)', 'mindestens zwei Punkte', 'Element #fehlt fehlt', 'Punkte zwischen 0 und 1', 'Schritt 3: vorher ohne zeige', 'x: vorher gilt nur in Anleitungen']) {
    assert.ok(f.some((m) => m.includes(part)), `${part} fehlt in ${f.join(' | ')}`);
  }
});
