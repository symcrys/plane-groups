// Quiz: Aufbau der Fragen, Bezug zum Skript, Bilder aus der App, erzeugte Fragen, Ablauf, Moodle-Export.
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BANK } from '../src/quiz-bank.ts';
import {
  GENERATORS, DIAGRAM, POINT_GROUP, POSITION, STRUCTURE, BOND, TILING, FEATURES, groupDistractors,
  pointGroupFromSymbol, systemFromPointGroup, posPoint,
} from '../src/quiz-gen.ts';
import { imageContent, decompose, colorsOff, isSketch } from '../src/quiz-bild.ts';
import { CHAPTERS, STORAGE } from '../src/quiz-kapitel.ts';
import {
  candidates, count_, drag, spots, check, rng, GEN_SHARE, GEN_TOTAL,
} from 'kristallographie-gemeinsam/js/quiz-core.ts';
import { PLANE_GROUPS } from '../src/ebenengruppen.ts';
import { group, elements, pos } from '../src/symmetrie.ts';
import { startState, applyHash } from '../src/zustand.ts';
import { PRESETS } from '../src/vorgaben.ts';
import { structureSymmetry } from '../src/struktur.ts';
import { moodleXML } from '../tools/moodle-export.ts';
import { there } from './hilfen.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Question, Generator, Chapter, Level } from 'kristallographie-gemeinsam/js/quiz-core.ts';
import type { Line } from '../src/symmetrie.ts';
import type { Determination } from '../src/bestimmung.ts';
import type { Preset } from '../src/vorgaben.ts';
/**
 * Angaben für die Nachrechnung, wie sie in src/quiz-bank.ts stehen (Frage.pruefung lässt den Aufbau offen; die
 * Typangabe prüft tsc nicht, dass sie passt, das tut der Test selbst).
 */
export type Recheck = { art: 'zaehligkeit' | 'freiheitsgrade', gruppe: string, punkt: Vec2 } | { art: 'struktur' | 'preis' }
  | { art: 'flaeche', a: number, b: number, gamma: number, value_: string }
  | { art: 'abstand', a: number, gamma: number, p1: Vec2, p2: Vec2, value_: string };

const notes = readFileSync(new URL('../skript.de.html', import.meta.url), 'utf8');
const K = '#336699';
const F = colorsOff(new Proxy({}, { get: () => K }));
const text = (h: string) => h.replace(/<span class="ov">(?:<i>)?([^<]*)(?:<\/i>)?<\/span>/g, '‾$1').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** Abschnitt des Skripts zu einem Anker: Kapitel (Nummer) und ob er (oder ein umgebender) eine Vertiefung ist. */
function section(anchor: string) {
  const i = notes.indexOf(`<section id="${anchor}"`);
  if (i < 0) return null;
  const nos = [...notes.slice(0, i + 400).matchAll(/<h2[^>]*><span class="nr">(\d+)<\/span>/g)];
  const chapter = Number(nos[nos.length - 1][1]);
  const stack = [];
  for (const m of notes.slice(0, i + 1).matchAll(/<(\/?)section\b([^>]*)>/g)) {
    if (m[1]) stack.pop(); else stack.push(m[2].includes('data-level="vertiefung"'));
  }
  const advanced = stack.some(Boolean) || notes.slice(i, i + 200).includes('data-level="vertiefung"');
  return { kapitel: chapter, vertiefung: advanced };
}

/** Lernziele und Zusammenfassung eines Kapitels als Text; getrennt nach Grundstoff und Vertiefung. */
function goals(no_: number) {
  const k = (CHAPTERS.find((x) => x.nr === no_) as Chapter);
  const a = notes.indexOf(`<section id="${k.anchor}"`);
  // bis zum nächsten Kapitel im Skript
  const h2 = notes.indexOf('<h2><span class="nr">', notes.indexOf('<h2>', a) + 4);
  const b = h2 > 0 ? h2 : notes.indexOf('</article>');
  // ganzes Kapitel als Vertiefung (data-level am Kapitel): alle Lernziele gehören zur Vertiefung
  const whole = isAdvancedChapter(k);
  const reason: string[] = [];
  const vert: string[] = [];
  for (const m of notes.slice(a, b).matchAll(/<div class="box (?:ziele|zusammen)">([\s\S]*?)<\/div>/g)) {
    const [g, v = ''] = m[1].split('<h5>Zur Vertiefung</h5>');
    (whole ? vert : reason).push(...[...g.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => text(x[1])));
    vert.push(...[...v.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => text(x[1])));
  }
  return { grund: reason, vert };
}
/** Kapitel, das als Ganzes eine Vertiefung ist (Kap. 9). */
const isAdvancedChapter = (k: Chapter) => notes.slice(notes.indexOf(`<section id="${k.anchor}"`), notes.indexOf(`<section id="${k.anchor}"`) + 120).includes('data-level="vertiefung"');

const TYPES = ['einfach', 'mehrfach', 'bild-text', 'text-bild', 'bild-bild'];
const allGenerated = () => GENERATORS.flatMap((g) => g.stufen.flatMap((s) => g.params(s).map((p) => ({ ...g.make(p, s), id: `${g.id}:${p}`, kapitel: g.kapitel, stufe: s }))));

/**
 * Gemeinsame Prüfungen für handgeschriebene und erzeugte Fragen.
 * @param q Frage (erzeugte ohne Status); freiwillige Felder wie lernziel prüft der Test selbst
 */
function checkQuestion(q: Omit<Question, 'status'>) {
  assert.ok(TYPES.includes(q.typ), q.id);
  for (const f of (['frage', 'lernziel', 'erklaerung', 'skript', 'quelle'] as const)) {
    const v = q[f];
    assert.ok(typeof v === 'string' && v.length > 2, `${q.id}: ${f}`);
  }
  assert.ok(q.antworten.length >= 3 && q.antworten.length <= 6, `${q.id}: ${q.antworten.length} Antworten`);
  assert.equal(q.typ.startsWith('bild-'), !!q.bild, `${q.id}: Bild genau bei „bild-text“ und „bild-bild“`);
  assert.ok(q.richtig.length >= 1 && q.richtig.every((i: number) => Number.isInteger(i) && i >= 0 && i < q.antworten.length), q.id);
  if (q.typ === 'mehrfach') assert.ok(q.richtig.length < q.antworten.length, `${q.id}: nicht alle richtig`);
  else assert.equal(q.richtig.length, 1, `${q.id}: genau eine richtige Antwort`);
  const keys = q.antworten.map((a) => (typeof a === 'string' ? text(a) : a.app));
  assert.equal(new Set(keys).size, keys.length, `${q.id}: doppelte Antwort`);
  const notes_ = q.notes_;
  assert.ok(notes_, `${q.id}: Hinweise fehlen`);
  assert.equal(notes_.length, q.antworten.length, q.id);
  notes_.forEach((h, i) => {
    if (q.richtig.includes(i)) assert.equal(h, null, `${q.id}: Hinweis bei richtiger Antwort ${i}`);
    else assert.ok(typeof h === 'string' && h.length > 10, `${q.id}: Hinweis zu Antwort ${i} fehlt`);
  });
  // Lernziel wörtlich im Kapitel; Stufe 3 genau bei Lernzielen der Vertiefung
  const z = goals(q.kapitel);
  const lz = text(there(q.lernziel)); // oben geprüft
  assert.ok(z.grund.includes(lz) || z.vert.includes(lz), `${q.id}: Lernziel „${lz}“ nicht in Kap. ${q.kapitel}`);
  assert.equal(z.vert.includes(lz), q.stufe === 3, `${q.id}: Stufe ${q.stufe} passt nicht zum Lernziel`);
  // Anker im Kapitel; Stufe 1 und 2 nicht auf einen Vertiefungsabschnitt
  const a = section(there(q.skript)); // oben geprüft
  assert.ok(a, `${q.id}: Anker #${q.skript} fehlt`);
  assert.equal(a.kapitel, q.kapitel, `${q.id}: #${q.skript} liegt in Kap. ${a.kapitel}`);
  if (q.stufe < 3) assert.ok(!a.vertiefung, `${q.id}: Stufe ${q.stufe} verweist auf eine Vertiefung`);
  // Bilder und App-Links: gültige Adressen, Bilder aus dem Code der App
  for (const h of [q.bild, q.app]) {
    if (!h) continue;
    const { hash, sketch, k } = decompose(h);
    if (sketch !== undefined) { assert.ok(h === q.bild && isSketch(sketch), `${q.id}: keine Skizze ${h}`); continue; }
    assert.ok(applyHash(startState(), hash), `${q.id}: kein gültiger Link ${h}`);
    if (k !== null) assert.ok(h === q.bild && k >= 1 && k <= 3, `${q.id}: Symbolgrösse ${h}`);
  }
  if (q.app) assert.ok(q.app.startsWith('#m='), `${q.id}: „In der App öffnen“ braucht eine Link-Adresse`);
  if (q.bild) assert.match((imageContent(q.bild, F) as string), /<(polygon|line|circle|path)/, `${q.id}: ${q.bild}`);
}

test('Fragen: Pflichtfelder, eindeutige IDs, Antworten, Hinweise, Lernziel, Anker, Bilder', () => {
  const ids = new Set();
  for (const q of BANK) {
    assert.ok(!ids.has(q.id), `doppelte ID ${q.id}`);
    ids.add(q.id);
    assert.ok([1, 2, 3].includes(q.stufe), q.id);
    assert.ok(CHAPTERS.some((k) => k.nr === q.kapitel), q.id);
    assert.ok(['entwurf', 'geprüft'].includes(q.status), q.id);
    checkQuestion(q);
  }
  // ID wie im Stereo-Quiz: Kürzel des Kapitels, Stufe, laufende Nummer (zweistellig). Lücken sind erlaubt,
  // damit eine ID stabil bleibt, wenn eine andere Frage die Stufe wechselt oder wegfällt.
  const abbrev = new Map();
  for (const q of BANK) {
    const m = /^([a-z]{2})-([123])-(\d{2})$/.exec(q.id);
    assert.ok(m, `ID ${q.id} nicht im Schema Kürzel-Stufe-Nummer`);
    assert.equal(Number(m[2]), q.stufe, `${q.id}: Stufe in der ID passt nicht zu stufe ${q.stufe}`);
    if (!abbrev.has(m[1])) abbrev.set(m[1], q.kapitel);
    assert.equal(abbrev.get(m[1]), q.kapitel, `${q.id}: Kürzel ${m[1]} gehört zu Kapitel ${abbrev.get(m[1])}`);
  }
  assert.equal(new Set(abbrev.values()).size, abbrev.size, 'ein Kürzel je Kapitel');
  // jedes Kapitel hat handgeschriebene Fragen der Stufen 1 und 2
  for (const k of CHAPTERS.filter((x) => !isAdvancedChapter(x))) for (const s of [1, 2]) assert.ok(BANK.some((q) => q.kapitel === k.nr && q.stufe === s), `Kap. ${k.nr}, Stufe ${s}`);
});

test('Erzeugte Fragen: alle Parameter ergeben gültige Fragen', () => {
  const all = allGenerated();
  assert.ok(all.length > 100);
  for (const q of all) checkQuestion(q);
});

test('Erzeugte Fragen: richtige Antworten aus den Daten der App', () => {
  // Diagramm: Ablenker sind andere Gruppen
  for (const g of PLANE_GROUPS.map((d) => d.symbol)) {
    const from = groupDistractors(g);
    assert.equal(from.length, 3, g);
    assert.ok(!from.includes(g) && new Set(from).size === 3, g);
    assert.equal(text(DIAGRAM.make(g).antworten[0]), g);
  }
  // Punktgruppe und System: Regel des Skripts = Daten der ITA
  for (const d of PLANE_GROUPS) {
    assert.equal(pointGroupFromSymbol(d.symbol), d.punktgruppe, d.symbol);
    assert.equal(systemFromPointGroup(d.punktgruppe), d.system, d.symbol);
    assert.equal(text(POINT_GROUP.make(`${d.symbol}:pg`).antworten[0]), d.punktgruppe);
    assert.equal(POINT_GROUP.make(`${d.symbol}:sys`).antworten[0], d.system);
  }
  // Lage: Der Punkt im Bild liegt auf genau dieser Wyckoff-Lage; Zähligkeit und Lagesymmetrie wie in den Daten
  for (const p of POSITION.stufen.flatMap((s) => POSITION.params(s))) {
    const [symbol, b] = p.split(':');
    const q = POSITION.make(p);
    assert.equal(q.checkRun?.letter, b, p);
    const z = startState(); applyHash(z, decompose((q.bild as string)).hash);
    const l = pos(group(symbol), z.punkt);
    const w = (group(symbol).wyckoff.find((x) => x.b === b) as import('../src/ebenengruppen.ts').Wyckoff);
    assert.equal(l.letter, b, p);
    assert.equal(l.zaehligkeit, w.n, p);
    assert.match(text(q.antworten[0]), new RegExp(`^Zähligkeit ${w.n}, Lagesymmetrie ${w.sym.replace(/\./g, '') || '1'}$`), p);
    // kein Ablenker nennt dieselbe Zähligkeit und Lagesymmetrie
    for (const a of q.antworten.slice(1)) assert.notEqual(text(a), text(q.antworten[0]), p);
    assert.ok(posPoint(symbol, b).p.every(Number.isFinite));
  }
  // Struktur: Die App bestimmt für jede Vorgabe die erwartete Gruppe
  for (const gen of [STRUCTURE, BOND, TILING]) {
    for (const vid of gen.params(2)) {
      const v = (PRESETS.find((x) => x.id === vid) as Preset);
      assert.equal((structureSymmetry({ ba: v.gitter.ba, gamma: v.gitter.gamma, basis: v.basis }) as Determination).symbol, v.expected, vid);
      assert.equal(text((gen.make(vid, gen.stufen[0]).antworten[0] as string)), v.expected, vid);
    }
  }
});

/** Trifft die Beschreibung t (wie in MERKMALE) auf die Ebenengruppe symbol zu? Liefert die verletzten Aussagen. */
function violated(t: string, symbol: string) {
  const e = elements(group(symbol));
  const error: number[] = [];
  let k = 0;
  const pr = (ok: boolean) => { k++; if (!ok) error.push(k); };
  const n = Math.max(1, ...e.drehpunkte.map((x) => x.n));
  const mirror = e.lines.filter((l) => l.art === 'spiegel');
  const glide = e.lines.filter((l) => l.art === 'gleit');
  const onto = (p: Vec2) => mirror.some((l) => Math.abs((p[0] - l.punkt[0]) * l.richtung[1] - (p[1] - l.punkt[1]) * l.richtung[0]) < 1e-6);
  // Drehpunkte
  if (/keine Drehpunkte/.test(t)) pr(e.drehpunkte.length === 0);
  for (const m of t.matchAll(/(\d)-zählige/g)) pr(e.drehpunkte.some((x) => x.n === Number(m[1])));
  if (/(\d)-zählig/.test(t)) pr(new RegExp(`${n}-(zählig|,| und)`).test(t));
  // Spiegel- und Gleitspiegellinien
  if (/keine Spiegel|keine Spiegellinie|aber keine Spiegellinie/.test(t)) pr(mirror.length === 0);
  else if (/Spiegellinie/.test(t)) pr(mirror.length > 0);
  if (/keine Spiegel- oder Gleitspiegellinien|keine Gleitspiegellinien/.test(t)) pr(glide.length === 0);
  else if (/Gleitspiegellinie/.test(t)) pr(glide.length > 0);
  // Lage der Drehpunkte zu den Spiegellinien
  const highest = e.drehpunkte.filter((x) => x.n === n && n > 1);
  if (/auf keiner Spiegellinie/.test(t)) pr(highest.every((x) => !onto(x.punkt)));
  if (/alle auf Spiegellinien|auf Schnittpunkten von Spiegellinien|auf ihren Schnittpunkten/.test(t)) pr(highest.every((x) => onto(x.punkt)));
  // Richtungen der Spiegellinien
  const directions = (ls: Line[]) => new Set(ls.map((l) => { const [x, y] = l.richtung; const w = Math.round(((Math.atan2(y, x) * 180 / Math.PI) + 360) % 180); return w % 180; })).size;
  if (/parallele Spiegellinien|Spiegellinien in nur einer Richtung/.test(t)) pr(directions(mirror) === 1);
  if (/Spiegellinien in zwei senkrechten Richtungen/.test(t)) pr(directions(mirror) === 2);
  if (/Spiegellinien in sechs Richtungen/.test(t)) pr(directions(mirror) === 6);
  if (/parallele Gleitspiegellinien|Gleitspiegellinien in zwei senkrechten Richtungen/.test(t)) pr(directions(glide) === (/zwei/.test(t) ? 2 : 1));
  if (/nur ein Teil (davon )?auf Spiegellinien|auf und neben den Spiegellinien/.test(t)) {
    const two = /auf und neben/.test(t) ? e.drehpunkte : highest;
    pr(two.some((x) => onto(x.punkt)) && two.some((x) => !onto(x.punkt)));
  }
  // Zentrierung
  pr(/zentrierte Zelle/.test(t) === symbol.startsWith('c'));
  return error;
}

test('Merkmale der Ebenengruppen (Hinweise) stimmen mit den Elementen der App', () => {
  for (const d of PLANE_GROUPS) assert.deepEqual(violated(FEATURES[d.symbol], d.symbol), [], d.symbol);
});

test('Hinweise zu Ablenkern: die Merkmale des Ablenkers treffen auf die richtige Gruppe nicht zu', () => {
  for (const gen of [DIAGRAM, STRUCTURE, BOND, TILING]) {
    for (const s of gen.stufen) for (const p of gen.params(s)) {
      const q = gen.make(p, s);
      const g = text((q.antworten[0] as string));
      for (const a of (q.antworten.slice(1) as string[])) assert.notDeepEqual(violated(FEATURES[text(a)], g), [], `${gen.id}:${p}: ${text(a)} passt auf ${g}`);
    }
  }
});

test('Ablauf: Stufe, Kapitel, Anzahl und Höchstanteil der Generatoren', () => {
  const kands = candidates(BANK, GENERATORS, { entwurf: true });
  const n = count_(kands);
  // Vertiefungskapitel haben nur Fragen der Stufe 3
  for (const k of CHAPTERS.filter((x) => !isAdvancedChapter(x))) assert.ok(n[k.nr][1] >= 4, `Kap. ${k.nr}: ${n[k.nr][1]} Fragen der Stufe 1`);
  for (let seed = 1; seed <= 20; seed++) {
    const r = rng(seed);
    const z = drag(kands, { stufe: 1, n: 10, edge: r });
    assert.equal(z.length, 10);
    assert.equal(new Set(z.map((k) => k.key)).size, 10, 'keine Frage doppelt');
    assert.ok(z.every((k) => k.stufe === 1));
    for (const g of GENERATORS) assert.ok(z.filter((k) => k.gen === g).length <= Math.round(10 * GEN_SHARE), g.id);
    for (const [ch, st, m] of ([[null, 2, 10], [[5], 1, 10], [[6], 2, 20], [[7], 3, 10]] as [number[] | null, Level, number][])) {
      const zz = drag(kands, { stufe: st, kapitel: ch, n: m, edge: r });
      const g = zz.filter((k) => k.gen).length;
      assert.ok(g <= Math.floor(m * GEN_TOTAL) && g <= zz.length * GEN_TOTAL, `Kap. ${ch}, Stufe ${st}: ${g} von ${zz.length}`);
    }
  }
  // ohne Freigabe erscheint nichts
  assert.equal(candidates(BANK.map((q) => ({ ...q, status: 'entwurf' })), GENERATORS.map((g) => ({ ...g, status: 'entwurf' })), {}).length, 0);
});

test('Ablauf: gemischte Antworten behalten die richtige Lösung; Auswertung', () => {
  const kands = candidates(BANK, GENERATORS, { entwurf: true });
  for (const [s, k] of kands.entries()) {
    const q0 = k.frage || (k.gen as Generator).make((k.param as string), k.stufe);
    const q = spots(k, rng(s + 1));
    const correct0 = q0.richtig.map((i) => JSON.stringify(q0.antworten[i])).sort();
    assert.deepEqual(q.richtig.map((i) => JSON.stringify(q.antworten[i])).sort(), correct0, k.key);
    assert.ok(check(q, q.richtig));
    if (q.richtig.length > 1) assert.ok(!check(q, q.richtig.slice(1)), `${k.key}: unvollständig`);
  }
});

test('Moodle-Export: Kategorien, eingebettete Bilder, Bruchteile, nur geprüfte Fragen', () => {
  const genCountChecked = GENERATORS.filter((g) => g.status === 'geprüft').reduce((n, g) => n + g.stufen.reduce((m, st) => m + g.params(st).length, 0), 0);
  assert.equal(moodleXML().anzahl, BANK.filter((q) => q.status === 'geprüft').length + genCountChecked);
  const { xml, anzahl: count } = moodleXML({ entwurf: true });
  const genCount = GENERATORS.reduce((n, g) => n + g.stufen.reduce((m, st) => m + g.params(st).length, 0), 0);
  assert.equal(count, BANK.length + genCount);
  const qs = xml.split('<question type="multichoice">').slice(1);
  assert.equal(qs.length, count);
  for (const q of qs.slice(0, 200)) {
    const fr = [...q.matchAll(/<answer fraction="(-?[\d.]+)"/g)].map((m) => Number(m[1]));
    assert.ok(Math.abs(fr.filter((x) => x > 0).reduce((s, x) => s + x, 0) - 100) < 0.01);
    for (const m of q.matchAll(/@@PLUGINFILE@@\/([\w.]+)/g)) assert.ok(q.includes(`<file name="${m[1]}"`), `Datei ${m[1]} fehlt`);
    assert.ok(!q.includes('class="ov"'), 'Querstrich nicht umgesetzt');
  }
  assert.ok(xml.includes('$course$/top/Symmetrie in der Ebene/Kap. 5 Die 17 Ebenengruppen/Stufe 1'));
  for (const t of ['question', 'answer', 'text', 'file']) assert.equal((xml.match(new RegExp(`<${t}[ >]`, 'g')) || []).length, (xml.match(new RegExp(`</${t}>`, 'g')) || []).length, t);
});

test('Skript: „Lernziele prüfen“ am Ende jedes Kapitels führt ins Quiz mit Kapitel und Stufe', () => {
  const n = count_(candidates(BANK, GENERATORS, { entwurf: true }));
  CHAPTERS.forEach((ch, i) => {
    const a = notes.indexOf(`<section id="${ch.anchor}"`);
    const b = i + 1 < CHAPTERS.length ? notes.indexOf(`<section id="${CHAPTERS[i + 1].anchor}"`) : notes.indexOf('</article>');
    const ls = [...notes.slice(a, b).matchAll(/<p class="quizlink">([\s\S]*?)<\/p>/g)].map((m) => m[1]);
    assert.equal(ls.length, 1, `Kap. ${ch.nr}: ${ls.length} Links`);
    const target_ = [...ls[0].matchAll(/href="quiz\.html\?kap=(\d+)&amp;stufe=(\d)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
    for (const [k, st] of target_) {
      assert.equal(k, ch.nr);
      assert.ok(n[ch.nr]?.[(st as Level)] > 0, `Kap. ${ch.nr}, Stufe ${st}: keine Fragen`);
    }
    for (const st of ([1, 2, 3] as Level[])) if (n[ch.nr]?.[st]) assert.ok(target_.some(([, s0]) => s0 === st), `Kap. ${ch.nr}: Link Stufe ${st} fehlt`);
    assert.ok(!/<a (?![^>]*target="_blank")/.test(ls[0]), `Kap. ${ch.nr}: neuer Tab`);
  });
});

test('Kapitel des Quiz: Anker im Skript, kurze Namen, fester Speicher', () => {
  for (const k of CHAPTERS) {
    assert.ok(notes.includes(`<section id="${k.anchor}"`), k.anchor);
    assert.ok(k.short.length > 3 && k.short.length <= 25, k.short);
    const h2 = (notes.slice(notes.indexOf(`<section id="${k.anchor}"`)).match(/<h2><span class="nr">(\d+)<\/span>([^<]*)<\/h2>/) as RegExpMatchArray);
    assert.equal(Number(h2[1]), k.nr);
    assert.equal(h2[2], k.titel);
  }
  assert.equal(STORAGE, 'ebenen-quiz');
});

test('Fragen: Abbildungsverweise aufs Skript existieren und liegen im Kapitel der Frage', () => {
  const fig = new Set([...notes.matchAll(/<b>Abb\. (\d+\.\d+)([a-z]?)<\/b>/g)].flatMap((m) => [m[1], m[1] + m[2]]));
  const error: string[] = [];
  for (const q of BANK) {
    for (const t of ([q.frage, q.erklaerung, q.quelle, ...(q.notes_ as (string | null)[])].filter(Boolean) as string[])) {
      if (/Hoffmann|Borchardt|ITA/.test(t) && !/Skript/.test(t)) continue;
      for (const m of t.matchAll(/(?:Skript[^;]*?)?Abb\. (\d+)\.(\d+)([a-z]?)/g)) {
        const before_ = t.slice(Math.max(0, (m.index as number) - 40), m.index);
        if (/Hoffmann|Borchardt|ITA/.test(before_)) continue;
        const no_ = `${m[1]}.${m[2]}${m[3]}`;
        if (!fig.has(no_) && !fig.has(`${m[1]}.${m[2]}`)) { error.push(`${q.id}: Abb. ${no_}`); continue; }
        // im Kapitel der Frage, ausser die Angabe nennt ausdrücklich ein anderes („Abschn. 3.2, Abb. 3.2c“)
        const ch = Number(m[1]);
        if (ch !== q.kapitel && !new RegExp(`(Abschn\\.|Kap(?:itel|\\.)) ${ch}\\b`).test(t)) error.push(`${q.id} (Kap. ${q.kapitel}): Abb. ${no_} aus Kap. ${ch}`);
      }
    }
  }
  assert.deepEqual(error, []);
});

// Preis einer Signatur nach Conway (Skript Abschn. 9.2)
function price(sig: string) {
  let p = 0, afterStar = false;
  for (const c of sig) {
    if (c === '*') { p += 1; afterStar = true; } else if (c === '×') p += 1; else if (c === 'o') p += 2;
    else if (/\d/.test(c)) { const n = Number(c); p += afterStar ? (n - 1) / (2 * n) : (n - 1) / n; }
  }
  return p;
}

test('Fragen: nachgerechnete Antworten (Zähligkeit, Freiheitsgrade, Gruppe einer Struktur, Fläche, Abstand, Preis)', () => {
  const correctText = (q: Question) => text((q.antworten[q.richtig[0]] as string));
  const num_ = (s: string) => s.replace('.', ',');
  let n = 0;
  for (const q of BANK.filter((x) => x.checkRun)) {
    const p = (q.checkRun as Recheck);
    n += 1;
    if (p.art === 'zaehligkeit' || p.art === 'freiheitsgrade') {
      const l = pos(group(p.gruppe), p.punkt);
      assert.equal(correctText(q), String(p.art === 'zaehligkeit' ? l.zaehligkeit : l.freiheitsgrade), q.id);
      // die falschen Zahlen sind andere
      q.antworten.forEach((a, i) => { if (!q.richtig.includes(i)) assert.notEqual(text((a as string)), correctText(q), q.id); });
    } else if (p.art === 'struktur') {
      const z = startState();
      assert.ok(applyHash(z, (q.app as string)), q.id);
      const sym = (structureSymmetry(z.struktur) as Determination).symbol;
      q.antworten.forEach((a, i) => assert.equal(text((a as string)).split(/[ ,]/)[0] === sym, q.richtig.includes(i), `${q.id}: ${text((a as string))} (App: ${sym})`));
    } else if (p.art === 'flaeche') {
      const f = p.a * p.b * Math.sin((p.gamma * Math.PI) / 180);
      assert.equal(num_(f.toFixed(1)), p.value_, q.id);
      assert.ok(correctText(q).includes(p.value_), q.id);
    } else if (p.art === 'abstand') {
      const [dx, dy] = [p.p2[0] - p.p1[0], p.p2[1] - p.p1[1]];
      const d = p.a * Math.sqrt(dx * dx + dy * dy + 2 * dx * dy * Math.cos((p.gamma * Math.PI) / 180));
      assert.equal(num_(d.toFixed(2)), p.value_, q.id);
      assert.ok(correctText(q).includes(p.value_), q.id);
    } else if (p.art === 'preis') {
      q.antworten.forEach((a, i) => assert.equal(Math.abs(price(text((a as string))) - 2) > 1e-9, q.richtig.includes(i), `${q.id}: ${text((a as string))}`));
    } else assert.fail(`${q.id}: unbekannte Prüfung ${q.checkRun?.art}`);
  }
  assert.ok(n >= 10);
});

test('Seite: Links aus dem Quiz ins Skript und in die App öffnen einen neuen Tab', () => {
  const js = readFileSync(new URL('../pakete/gemeinsam/js/quiz-seite.ts', import.meta.url), 'utf8');
  const links = [...js.matchAll(/<a href="\$\{(?:skript|app)\}[^>]*>/g)].map((m) => m[0]);
  assert.ok(links.length >= 2);
  for (const a of links) assert.match(a, /target="_blank" rel="noopener"/, a);
});

test('Seite: Schalter „Auch ungeprüfte Fragen zeigen“, ?entwurf schaltet ein; ohne Schalter nur geprüfte Fragen', () => {
  const html = readFileSync(new URL('../quiz.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../pakete/gemeinsam/js/quiz-seite.ts', import.meta.url), 'utf8');
  assert.match(html, /<input type="checkbox" id="entwurf-schalter">/);
  assert.ok(html.indexOf('id="entwurf-schalter"') > html.indexOf('</form>'));
  assert.match(js, /let showDrafts = START\.has\('entwurf'\);/);
  // je eine geprüfte und eine ungeprüfte Frage dazu, damit der Test nicht vom Stand der Bank abhängt
  const bank: Question[] = [...BANK, { ...BANK[0], id: 'test-geprueft', status: 'geprüft' }, { ...BANK[0], id: 'test-entwurf', status: 'entwurf' }];
  const without = candidates(bank, GENERATORS, {}), with_ = candidates(bank, GENERATORS, { entwurf: true });
  assert.ok(without.every((k) => (k.frage ? k.frage.status : (k.gen as Generator).status) === 'geprüft'));
  assert.ok(with_.length > without.length);
});

test('Fragen: Die richtige Antwort verrät sich nicht durch ihre Länge', () => {
  // Wie im Stereo-Quiz: Ist die richtige Antwort deutlich länger und ausführlicher als die falschen,
  // erkennt man sie ohne Wissen. Geprüft für Fragen mit einer richtigen Textantwort ab 30 Zeichen.
  const error = [];
  for (const q of BANK.filter((x) => x.richtig.length === 1 && !['text-bild', 'bild-bild'].includes(x.typ))) {
    const L = q.antworten.map((a) => text((a as string)).length);
    const r = L[q.richtig[0]];
    const f = L.filter((_, i) => i !== q.richtig[0]);
    const means = f.reduce((s, x) => s + x, 0) / f.length;
    if (r >= 30 && r > 1.3 * means) error.push(`${q.id}: ${r} Zeichen, falsche im Mittel ${Math.round(means)}`);
  }
  assert.deepEqual(error, []);
});

test('Fragen: auch auf Englisch verrät die Länge die richtige Antwort nicht', () => {
  // eigener Prozess ohne die Vorgabe aus tests/german.ts: die Texte stehen mit dem Laden fest
  const code = `const { BANK } = await import('./src/quiz-bank.ts');
    const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
    const fehler = BANK.filter((q) => q.richtig.length === 1 && !['text-bild', 'bild-bild'].includes(q.typ)).flatMap((q) => {
      const L = q.antworten.map((a) => text(a).length), r = L[q.richtig[0]], f = L.filter((_, i) => i !== q.richtig[0]);
      const mittel = f.reduce((s, x) => s + x, 0) / f.length;
      return r >= 30 && r > 1.3 * mittel ? [q.id] : [];
    });
    console.log(JSON.stringify({ erste: BANK[0].frage, fehler }));`;
  const from_ = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }));
  assert.match(from_.erste, /^How /, 'englische Texte geladen');
  assert.deepEqual(from_.fehler, []);
});

test('Fragentexte: keine Block-Elemente (sie dürfen nicht in einem Absatz stehen, Prüfliste und Moodle setzen <p>)', () => {
  const block = /<(table|tbody|tr|td|div|p|ul|ol|li|h\d|figure)[\s>]/i;
  const check_ = (q: Question | import('kristallographie-gemeinsam/js/quiz-core.ts').QuestionContent & { id: string }) => {
    for (const t of ([q.frage, q.erklaerung, ...(q.notes_ || []), ...q.antworten.map((a) => (typeof a === 'string' ? a : ''))].filter(Boolean) as string[])) {
      assert.ok(!block.test(t), `${q.id}: Block-Element in „${t.slice(0, 60)}…“`);
    }
  };
  BANK.forEach(check_);
  allGenerated().forEach(check_);
});
