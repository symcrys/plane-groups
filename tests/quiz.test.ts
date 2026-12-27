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
import { imageContent, decompose, colorsOff, isSketch } from '../src/quiz-image.ts';
import { CHAPTERS, STORAGE } from '../src/quiz-chapters.ts';
import {
  candidates, count_, drag, spots, check, rng, GEN_SHARE, GEN_TOTAL,
} from 'crystallography-shared/js/quiz-core.ts';
import { PLANE_GROUPS, SYSTEMS } from '../src/plane-groups.ts';
import { group, elements, pos } from '../src/symmetry.ts';
import { startState, applyHash } from '../src/state.ts';
import { PRESETS } from '../src/presets.ts';
import { structureSymmetry } from '../src/structure.ts';
import { moodleXML } from '../tools/moodle-export.ts';
import { there } from './helpers.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { Question, Generator, Chapter, Level } from 'crystallography-shared/js/quiz-core.ts';
import type { Line } from '../src/symmetry.ts';
import type { Determination } from '../src/determination.ts';
import type { Preset } from '../src/presets.ts';
/**
 * Angaben für die Nachrechnung, wie sie in src/quiz-bank.ts stehen (Frage.pruefung lässt den Aufbau offen; die
 * Typangabe prüft tsc nicht, dass sie passt, das tut der Test selbst).
 */
export type Recheck = { art: 'multiplicity' | 'degreesOfFreedom', group: string, point: Vec2 } | { art: 'structure' | 'price' }
  | { art: 'area', a: number, b: number, gamma: number, value_: string }
  | { art: 'distance', a: number, gamma: number, p1: Vec2, p2: Vec2, value_: string };

const notes = readFileSync(new URL('../notes.de.html', import.meta.url), 'utf8');
const K = '#336699';
const F = colorsOff(new Proxy({}, { get: () => K }));
const text = (h: string) => h.replace(/<span class="ov">(?:<i>)?([^<]*)(?:<\/i>)?<\/span>/g, '‾$1').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** Abschnitt des Skripts zu einem Anker: Kapitel (Nummer) und ob er (oder ein umgebender) eine Vertiefung ist. */
function section(anchor: string) {
  const i = notes.indexOf(`<section id="${anchor}"`);
  if (i < 0) return null;
  const nos = [...notes.slice(0, i + 400).matchAll(/<h2[^>]*><span class="no">(\d+)<\/span>/g)];
  const chapter = Number(nos[nos.length - 1][1]);
  const stack = [];
  for (const m of notes.slice(0, i + 1).matchAll(/<(\/?)section\b([^>]*)>/g)) {
    if (m[1]) stack.pop(); else stack.push(m[2].includes('data-level="advanced"'));
  }
  const advanced = stack.some(Boolean) || notes.slice(i, i + 200).includes('data-level="advanced"');
  return { chapter: chapter, advanced: advanced };
}

/** Lernziele und Zusammenfassung eines Kapitels als Text; getrennt nach Grundstoff und Vertiefung. */
function goals(no_: number) {
  const k = (CHAPTERS.find((x) => x.no === no_) as Chapter);
  const a = notes.indexOf(`<section id="${k.anchor}"`);
  // bis zum nächsten Kapitel im Skript
  const h2 = notes.indexOf('<h2><span class="no">', notes.indexOf('<h2>', a) + 4);
  const b = h2 > 0 ? h2 : notes.indexOf('</article>');
  // ganzes Kapitel als Vertiefung (data-level am Kapitel): alle Lernziele gehören zur Vertiefung
  const whole = isAdvancedChapter(k);
  const reason: string[] = [];
  const vert: string[] = [];
  for (const m of notes.slice(a, b).matchAll(/<div class="box (?:goals|together)">([\s\S]*?)<\/div>/g)) {
    const [g, v = ''] = m[1].split('<h5>Zur Vertiefung</h5>');
    (whole ? vert : reason).push(...[...g.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => text(x[1])));
    vert.push(...[...v.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => text(x[1])));
  }
  return { reason: reason, vert };
}
/** Kapitel, das als Ganzes eine Vertiefung ist (Kap. 9). */
const isAdvancedChapter = (k: Chapter) => notes.slice(notes.indexOf(`<section id="${k.anchor}"`), notes.indexOf(`<section id="${k.anchor}"`) + 120).includes('data-level="advanced"');

const TYPES = ['simple', 'multiple', 'image-text', 'text-image', 'image-image'];
const allGenerated = () => GENERATORS.flatMap((g) => g.levels.flatMap((s) => g.params(s).map((p) => ({ ...g.make(p, s), id: `${g.id}:${p}`, chapter: g.chapter, level: s }))));

/**
 * Gemeinsame Prüfungen für handgeschriebene und erzeugte Fragen.
 * @param q Frage (erzeugte ohne Status); freiwillige Felder wie lernziel prüft der Test selbst
 */
function checkQuestion(q: Omit<Question, 'status'>) {
  assert.ok(TYPES.includes(q.type), q.id);
  for (const f of (['question', 'learningGoal', 'explanation', 'notes', 'source'] as const)) {
    const v = q[f];
    assert.ok(typeof v === 'string' && v.length > 2, `${q.id}: ${f}`);
  }
  assert.ok(q.answers.length >= 3 && q.answers.length <= 6, `${q.id}: ${q.answers.length} Antworten`);
  assert.equal(q.type.startsWith('image-'), !!q.image, `${q.id}: Bild genau bei „bild-text“ und „bild-bild“`);
  assert.ok(q.correct.length >= 1 && q.correct.every((i: number) => Number.isInteger(i) && i >= 0 && i < q.answers.length), q.id);
  if (q.type === 'multiple') assert.ok(q.correct.length < q.answers.length, `${q.id}: nicht alle richtig`);
  else assert.equal(q.correct.length, 1, `${q.id}: genau eine richtige Antwort`);
  const keys = q.answers.map((a) => (typeof a === 'string' ? text(a) : a.app));
  assert.equal(new Set(keys).size, keys.length, `${q.id}: doppelte Antwort`);
  const notes_ = q.notes_;
  assert.ok(notes_, `${q.id}: Hinweise fehlen`);
  assert.equal(notes_.length, q.answers.length, q.id);
  notes_.forEach((h, i) => {
    if (q.correct.includes(i)) assert.equal(h, null, `${q.id}: Hinweis bei richtiger Antwort ${i}`);
    else assert.ok(typeof h === 'string' && h.length > 10, `${q.id}: Hinweis zu Antwort ${i} fehlt`);
  });
  // Lernziel wörtlich im Kapitel; Stufe 3 genau bei Lernzielen der Vertiefung
  const z = goals(q.chapter);
  const lz = text(there(q.learningGoal)); // oben geprüft
  assert.ok(z.reason.includes(lz) || z.vert.includes(lz), `${q.id}: Lernziel „${lz}“ nicht in Kap. ${q.chapter}`);
  assert.equal(z.vert.includes(lz), q.level === 3, `${q.id}: Stufe ${q.level} passt nicht zum Lernziel`);
  // Anker im Kapitel; Stufe 1 und 2 nicht auf einen Vertiefungsabschnitt
  const a = section(there(q.notes)); // oben geprüft
  assert.ok(a, `${q.id}: Anker #${q.notes} fehlt`);
  assert.equal(a.chapter, q.chapter, `${q.id}: #${q.notes} liegt in Kap. ${a.chapter}`);
  if (q.level < 3) assert.ok(!a.advanced, `${q.id}: Stufe ${q.level} verweist auf eine Vertiefung`);
  // Bilder und App-Links: gültige Adressen, Bilder aus dem Code der App
  for (const h of [q.image, q.app]) {
    if (!h) continue;
    const { hash, sketch, k } = decompose(h);
    if (sketch !== undefined) { assert.ok(h === q.image && isSketch(sketch), `${q.id}: keine Skizze ${h}`); continue; }
    assert.ok(applyHash(startState(), hash), `${q.id}: kein gültiger Link ${h}`);
    if (k !== null) assert.ok(h === q.image && k >= 1 && k <= 3, `${q.id}: Symbolgrösse ${h}`);
  }
  if (q.app) assert.ok(q.app.startsWith('#m='), `${q.id}: „In der App öffnen“ braucht eine Link-Adresse`);
  if (q.image) assert.match((imageContent(q.image, F) as string), /<(polygon|line|circle|path)/, `${q.id}: ${q.image}`);
}

test('Fragen: Pflichtfelder, eindeutige IDs, Antworten, Hinweise, Lernziel, Anker, Bilder', () => {
  const ids = new Set();
  for (const q of BANK) {
    assert.ok(!ids.has(q.id), `doppelte ID ${q.id}`);
    ids.add(q.id);
    assert.ok([1, 2, 3].includes(q.level), q.id);
    assert.ok(CHAPTERS.some((k) => k.no === q.chapter), q.id);
    assert.ok(['design', 'reviewed'].includes(q.status), q.id);
    checkQuestion(q);
  }
  // ID wie im Stereo-Quiz: Kürzel des Kapitels, Stufe, laufende Nummer (zweistellig). Lücken sind erlaubt,
  // damit eine ID stabil bleibt, wenn eine andere Frage die Stufe wechselt oder wegfällt.
  const abbrev = new Map();
  for (const q of BANK) {
    const m = /^([a-z]{2})-([123])-(\d{2})$/.exec(q.id);
    assert.ok(m, `ID ${q.id} nicht im Schema Kürzel-Stufe-Nummer`);
    assert.equal(Number(m[2]), q.level, `${q.id}: Stufe in der ID passt nicht zu stufe ${q.level}`);
    if (!abbrev.has(m[1])) abbrev.set(m[1], q.chapter);
    assert.equal(abbrev.get(m[1]), q.chapter, `${q.id}: Kürzel ${m[1]} gehört zu Kapitel ${abbrev.get(m[1])}`);
  }
  assert.equal(new Set(abbrev.values()).size, abbrev.size, 'ein Kürzel je Kapitel');
  // jedes Kapitel hat handgeschriebene Fragen der Stufen 1 und 2
  for (const k of CHAPTERS.filter((x) => !isAdvancedChapter(x))) for (const s of [1, 2]) assert.ok(BANK.some((q) => q.chapter === k.no && q.level === s), `Kap. ${k.no}, Stufe ${s}`);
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
    assert.equal(text(DIAGRAM.make(g).answers[0]), g);
  }
  // Punktgruppe und System: Regel des Skripts = Daten der ITA
  for (const d of PLANE_GROUPS) {
    assert.equal(pointGroupFromSymbol(d.symbol), d.pointGroup, d.symbol);
    assert.equal(systemFromPointGroup(d.pointGroup), d.system, d.symbol);
    assert.equal(text(POINT_GROUP.make(`${d.symbol}:pg`).answers[0]), d.pointGroup);
    assert.equal(POINT_GROUP.make(`${d.symbol}:sys`).answers[0], SYSTEMS[d.system].name);
  }
  // Lage: Der Punkt im Bild liegt auf genau dieser Wyckoff-Lage; Zähligkeit und Lagesymmetrie wie in den Daten
  for (const p of POSITION.levels.flatMap((s) => POSITION.params(s))) {
    const [symbol, b] = p.split(':');
    const q = POSITION.make(p);
    assert.equal(q.checkRun?.letter, b, p);
    const z = startState(); applyHash(z, decompose((q.image as string)).hash);
    const l = pos(group(symbol), z.point);
    const w = (group(symbol).wyckoff.find((x) => x.b === b) as import('../src/plane-groups.ts').Wyckoff);
    assert.equal(l.letter, b, p);
    assert.equal(l.multiplicity, w.n, p);
    assert.match(text(q.answers[0]), new RegExp(`^Zähligkeit ${w.n}, Lagesymmetrie ${w.sym.replace(/\./g, '') || '1'}$`), p);
    // kein Ablenker nennt dieselbe Zähligkeit und Lagesymmetrie
    for (const a of q.answers.slice(1)) assert.notEqual(text(a), text(q.answers[0]), p);
    assert.ok(posPoint(symbol, b).p.every(Number.isFinite));
  }
  // Struktur: Die App bestimmt für jede Vorgabe die erwartete Gruppe
  for (const gen of [STRUCTURE, BOND, TILING]) {
    for (const vid of gen.params(2)) {
      const v = (PRESETS.find((x) => x.id === vid) as Preset);
      assert.equal((structureSymmetry({ ba: v.lattice.ba, gamma: v.lattice.gamma, basis: v.basis }) as Determination).symbol, v.expected, vid);
      assert.equal(text((gen.make(vid, gen.levels[0]).answers[0] as string)), v.expected, vid);
    }
  }
});

/** Trifft die Beschreibung t (wie in MERKMALE) auf die Ebenengruppe symbol zu? Liefert die verletzten Aussagen. */
function violated(t: string, symbol: string) {
  const e = elements(group(symbol));
  const error: number[] = [];
  let k = 0;
  const pr = (ok: boolean) => { k++; if (!ok) error.push(k); };
  const n = Math.max(1, ...e.rotationPoints.map((x) => x.n));
  const mirror = e.lines.filter((l) => l.art === 'mirror');
  const glide = e.lines.filter((l) => l.art === 'glide');
  const onto = (p: Vec2) => mirror.some((l) => Math.abs((p[0] - l.point[0]) * l.direction[1] - (p[1] - l.point[1]) * l.direction[0]) < 1e-6);
  // Drehpunkte
  if (/keine Drehpunkte/.test(t)) pr(e.rotationPoints.length === 0);
  for (const m of t.matchAll(/(\d)-zählige/g)) pr(e.rotationPoints.some((x) => x.n === Number(m[1])));
  if (/(\d)-zählig/.test(t)) pr(new RegExp(`${n}-(zählig|,| und)`).test(t));
  // Spiegel- und Gleitspiegellinien
  if (/keine Spiegel|keine Spiegellinie|aber keine Spiegellinie/.test(t)) pr(mirror.length === 0);
  else if (/Spiegellinie/.test(t)) pr(mirror.length > 0);
  if (/keine Spiegel- oder Gleitspiegellinien|keine Gleitspiegellinien/.test(t)) pr(glide.length === 0);
  else if (/Gleitspiegellinie/.test(t)) pr(glide.length > 0);
  // Lage der Drehpunkte zu den Spiegellinien
  const highest = e.rotationPoints.filter((x) => x.n === n && n > 1);
  if (/auf keiner Spiegellinie/.test(t)) pr(highest.every((x) => !onto(x.point)));
  if (/alle auf Spiegellinien|auf Schnittpunkten von Spiegellinien|auf ihren Schnittpunkten/.test(t)) pr(highest.every((x) => onto(x.point)));
  // Richtungen der Spiegellinien
  const directions = (ls: Line[]) => new Set(ls.map((l) => { const [x, y] = l.direction; const w = Math.round(((Math.atan2(y, x) * 180 / Math.PI) + 360) % 180); return w % 180; })).size;
  if (/parallele Spiegellinien|Spiegellinien in nur einer Richtung/.test(t)) pr(directions(mirror) === 1);
  if (/Spiegellinien in zwei senkrechten Richtungen/.test(t)) pr(directions(mirror) === 2);
  if (/Spiegellinien in sechs Richtungen/.test(t)) pr(directions(mirror) === 6);
  if (/parallele Gleitspiegellinien|Gleitspiegellinien in zwei senkrechten Richtungen/.test(t)) pr(directions(glide) === (/zwei/.test(t) ? 2 : 1));
  if (/nur ein Teil (davon )?auf Spiegellinien|auf und neben den Spiegellinien/.test(t)) {
    const two = /auf und neben/.test(t) ? e.rotationPoints : highest;
    pr(two.some((x) => onto(x.point)) && two.some((x) => !onto(x.point)));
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
    for (const s of gen.levels) for (const p of gen.params(s)) {
      const q = gen.make(p, s);
      const g = text((q.answers[0] as string));
      for (const a of (q.answers.slice(1) as string[])) assert.notDeepEqual(violated(FEATURES[text(a)], g), [], `${gen.id}:${p}: ${text(a)} passt auf ${g}`);
    }
  }
});

test('Ablauf: Stufe, Kapitel, Anzahl und Höchstanteil der Generatoren', () => {
  const kands = candidates(BANK, GENERATORS, { design: true });
  const n = count_(kands);
  // Vertiefungskapitel haben nur Fragen der Stufe 3
  for (const k of CHAPTERS.filter((x) => !isAdvancedChapter(x))) assert.ok(n[k.no][1] >= 4, `Kap. ${k.no}: ${n[k.no][1]} Fragen der Stufe 1`);
  for (let seed = 1; seed <= 20; seed++) {
    const r = rng(seed);
    const z = drag(kands, { level: 1, n: 10, edge: r });
    assert.equal(z.length, 10);
    assert.equal(new Set(z.map((k) => k.key)).size, 10, 'keine Frage doppelt');
    assert.ok(z.every((k) => k.level === 1));
    for (const g of GENERATORS) assert.ok(z.filter((k) => k.gen === g).length <= Math.round(10 * GEN_SHARE), g.id);
    for (const [ch, st, m] of ([[null, 2, 10], [[5], 1, 10], [[6], 2, 20], [[7], 3, 10]] as [number[] | null, Level, number][])) {
      const zz = drag(kands, { level: st, chapter: ch, n: m, edge: r });
      const g = zz.filter((k) => k.gen).length;
      assert.ok(g <= Math.floor(m * GEN_TOTAL) && g <= zz.length * GEN_TOTAL, `Kap. ${ch}, Stufe ${st}: ${g} von ${zz.length}`);
    }
  }
  // ohne Freigabe erscheint nichts
  assert.equal(candidates(BANK.map((q) => ({ ...q, status: 'design' })), GENERATORS.map((g) => ({ ...g, status: 'design' })), {}).length, 0);
});

test('Ablauf: gemischte Antworten behalten die richtige Lösung; Auswertung', () => {
  const kands = candidates(BANK, GENERATORS, { design: true });
  for (const [s, k] of kands.entries()) {
    const q0 = k.question || (k.gen as Generator).make((k.param as string), k.level);
    const q = spots(k, rng(s + 1));
    const correct0 = q0.correct.map((i) => JSON.stringify(q0.answers[i])).sort();
    assert.deepEqual(q.correct.map((i) => JSON.stringify(q.answers[i])).sort(), correct0, k.key);
    assert.ok(check(q, q.correct));
    if (q.correct.length > 1) assert.ok(!check(q, q.correct.slice(1)), `${k.key}: unvollständig`);
  }
});

test('Moodle-Export: Kategorien, eingebettete Bilder, Bruchteile, nur geprüfte Fragen', () => {
  const genCountChecked = GENERATORS.filter((g) => g.status === 'reviewed').reduce((n, g) => n + g.levels.reduce((m, st) => m + g.params(st).length, 0), 0);
  assert.equal(moodleXML().count, BANK.filter((q) => q.status === 'reviewed').length + genCountChecked);
  const { xml, count: count } = moodleXML({ design: true });
  const genCount = GENERATORS.reduce((n, g) => n + g.levels.reduce((m, st) => m + g.params(st).length, 0), 0);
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
  const n = count_(candidates(BANK, GENERATORS, { design: true }));
  CHAPTERS.forEach((ch, i) => {
    const a = notes.indexOf(`<section id="${ch.anchor}"`);
    const b = i + 1 < CHAPTERS.length ? notes.indexOf(`<section id="${CHAPTERS[i + 1].anchor}"`) : notes.indexOf('</article>');
    const ls = [...notes.slice(a, b).matchAll(/<p class="quizlink">([\s\S]*?)<\/p>/g)].map((m) => m[1]);
    assert.equal(ls.length, 1, `Kap. ${ch.no}: ${ls.length} Links`);
    const target_ = [...ls[0].matchAll(/href="quiz\.html\?ch=(\d+)&amp;level=(\d)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
    for (const [k, st] of target_) {
      assert.equal(k, ch.no);
      assert.ok(n[ch.no]?.[(st as Level)] > 0, `Kap. ${ch.no}, Stufe ${st}: keine Fragen`);
    }
    for (const st of ([1, 2, 3] as Level[])) if (n[ch.no]?.[st]) assert.ok(target_.some(([, s0]) => s0 === st), `Kap. ${ch.no}: Link Stufe ${st} fehlt`);
    assert.ok(!/<a (?![^>]*target="_blank")/.test(ls[0]), `Kap. ${ch.no}: neuer Tab`);
  });
});

test('Kapitel des Quiz: Anker im Skript, kurze Namen, fester Speicher', () => {
  for (const k of CHAPTERS) {
    assert.ok(notes.includes(`<section id="${k.anchor}"`), k.anchor);
    assert.ok(k.short.length > 3 && k.short.length <= 25, k.short);
    const h2 = (notes.slice(notes.indexOf(`<section id="${k.anchor}"`)).match(/<h2><span class="no">(\d+)<\/span>([^<]*)<\/h2>/) as RegExpMatchArray);
    assert.equal(Number(h2[1]), k.no);
    assert.equal(h2[2], k.title);
  }
  assert.equal(STORAGE, 'plane-groups-quiz');
});

test('Fragen: Abbildungsverweise aufs Skript existieren und liegen im Kapitel der Frage', () => {
  const fig = new Set([...notes.matchAll(/<b>Abb\. (\d+\.\d+)([a-z]?)<\/b>/g)].flatMap((m) => [m[1], m[1] + m[2]]));
  const error: string[] = [];
  for (const q of BANK) {
    for (const t of ([q.question, q.explanation, q.source, ...(q.notes_ as (string | null)[])].filter(Boolean) as string[])) {
      if (/Hoffmann|Borchardt|ITA/.test(t) && !/Skript/.test(t)) continue;
      for (const m of t.matchAll(/(?:Skript[^;]*?)?Abb\. (\d+)\.(\d+)([a-z]?)/g)) {
        const before_ = t.slice(Math.max(0, (m.index as number) - 40), m.index);
        if (/Hoffmann|Borchardt|ITA/.test(before_)) continue;
        const no_ = `${m[1]}.${m[2]}${m[3]}`;
        if (!fig.has(no_) && !fig.has(`${m[1]}.${m[2]}`)) { error.push(`${q.id}: Abb. ${no_}`); continue; }
        // im Kapitel der Frage, ausser die Angabe nennt ausdrücklich ein anderes („Abschn. 3.2, Abb. 3.2c“)
        const ch = Number(m[1]);
        if (ch !== q.chapter && !new RegExp(`(Abschn\\.|Kap(?:itel|\\.)) ${ch}\\b`).test(t)) error.push(`${q.id} (Kap. ${q.chapter}): Abb. ${no_} aus Kap. ${ch}`);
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
  const correctText = (q: Question) => text((q.answers[q.correct[0]] as string));
  const num_ = (s: string) => s.replace('.', ',');
  let n = 0;
  for (const q of BANK.filter((x) => x.checkRun)) {
    const p = (q.checkRun as Recheck);
    n += 1;
    if (p.art === 'multiplicity' || p.art === 'degreesOfFreedom') {
      const l = pos(group(p.group), p.point);
      assert.equal(correctText(q), String(p.art === 'multiplicity' ? l.multiplicity : l.degreesOfFreedom), q.id);
      // die falschen Zahlen sind andere
      q.answers.forEach((a, i) => { if (!q.correct.includes(i)) assert.notEqual(text((a as string)), correctText(q), q.id); });
    } else if (p.art === 'structure') {
      const z = startState();
      assert.ok(applyHash(z, (q.app as string)), q.id);
      const sym = (structureSymmetry(z.structure) as Determination).symbol;
      q.answers.forEach((a, i) => assert.equal(text((a as string)).split(/[ ,]/)[0] === sym, q.correct.includes(i), `${q.id}: ${text((a as string))} (App: ${sym})`));
    } else if (p.art === 'area') {
      const f = p.a * p.b * Math.sin((p.gamma * Math.PI) / 180);
      assert.equal(num_(f.toFixed(1)), p.value_, q.id);
      assert.ok(correctText(q).includes(p.value_), q.id);
    } else if (p.art === 'distance') {
      const [dx, dy] = [p.p2[0] - p.p1[0], p.p2[1] - p.p1[1]];
      const d = p.a * Math.sqrt(dx * dx + dy * dy + 2 * dx * dy * Math.cos((p.gamma * Math.PI) / 180));
      assert.equal(num_(d.toFixed(2)), p.value_, q.id);
      assert.ok(correctText(q).includes(p.value_), q.id);
    } else if (p.art === 'price') {
      q.answers.forEach((a, i) => assert.equal(Math.abs(price(text((a as string))) - 2) > 1e-9, q.correct.includes(i), `${q.id}: ${text((a as string))}`));
    } else assert.fail(`${q.id}: unbekannte Prüfung ${q.checkRun?.art}`);
  }
  assert.ok(n >= 10);
});

test('Seite: Links aus dem Quiz ins Skript und in die App öffnen einen neuen Tab', () => {
  const js = readFileSync(new URL('../packages/shared/js/quiz-page.ts', import.meta.url), 'utf8');
  const links = [...js.matchAll(/<a href="\$\{(?:skript|app)\}[^>]*>/g)].map((m) => m[0]);
  assert.ok(links.length >= 2);
  for (const a of links) assert.match(a, /target="_blank" rel="noopener"/, a);
});

test('Seite: Schalter „Auch ungeprüfte Fragen zeigen“, ?entwurf schaltet ein; ohne Schalter nur geprüfte Fragen', () => {
  const html = readFileSync(new URL('../quiz.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../packages/shared/js/quiz-page.ts', import.meta.url), 'utf8');
  assert.match(html, /<input type="checkbox" id="design-switch">/);
  assert.ok(html.indexOf('id="design-switch"') > html.indexOf('</form>'));
  assert.match(js, /let showDrafts = START\.has\('draft'\);/);
  // je eine geprüfte und eine ungeprüfte Frage dazu, damit der Test nicht vom Stand der Bank abhängt
  const bank: Question[] = [...BANK, { ...BANK[0], id: 'test-reviewed', status: 'reviewed' }, { ...BANK[0], id: 'test-design', status: 'design' }];
  const without = candidates(bank, GENERATORS, {}), with_ = candidates(bank, GENERATORS, { design: true });
  assert.ok(without.every((k) => (k.question ? k.question.status : (k.gen as Generator).status) === 'reviewed'));
  assert.ok(with_.length > without.length);
});

test('Fragen: Die richtige Antwort verrät sich nicht durch ihre Länge', () => {
  // Wie im Stereo-Quiz: Ist die richtige Antwort deutlich länger und ausführlicher als die falschen,
  // erkennt man sie ohne Wissen. Geprüft für Fragen mit einer richtigen Textantwort ab 30 Zeichen.
  const error = [];
  for (const q of BANK.filter((x) => x.correct.length === 1 && !['text-image', 'image-image'].includes(x.type))) {
    const L = q.answers.map((a) => text((a as string)).length);
    const r = L[q.correct[0]];
    const f = L.filter((_, i) => i !== q.correct[0]);
    const means = f.reduce((s, x) => s + x, 0) / f.length;
    if (r >= 30 && r > 1.3 * means) error.push(`${q.id}: ${r} Zeichen, falsche im Mittel ${Math.round(means)}`);
  }
  assert.deepEqual(error, []);
});

test('Fragen: auch auf Englisch verrät die Länge die richtige Antwort nicht', () => {
  // eigener Prozess ohne die Vorgabe aus tests/german.ts: die Texte stehen mit dem Laden fest
  const code = `const { BANK } = await import('./src/quiz-bank.ts');
    const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
    const fehler = BANK.filter((q) => q.correct.length === 1 && !['text-image', 'image-image'].includes(q.type)).flatMap((q) => {
      const L = q.answers.map((a) => text(a).length), r = L[q.correct[0]], f = L.filter((_, i) => i !== q.correct[0]);
      const mittel = f.reduce((s, x) => s + x, 0) / f.length;
      return r >= 30 && r > 1.3 * mittel ? [q.id] : [];
    });
    console.log(JSON.stringify({ first: BANK[0].question, error: fehler }));`;
  const from_ = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }));
  assert.match(from_.first, /^How /, 'englische Texte geladen');
  assert.deepEqual(from_.error, []);
});

test('Fragentexte: keine Block-Elemente (sie dürfen nicht in einem Absatz stehen, Prüfliste und Moodle setzen <p>)', () => {
  const block = /<(table|tbody|tr|td|div|p|ul|ol|li|h\d|figure)[\s>]/i;
  const check_ = (q: Question | import('crystallography-shared/js/quiz-core.ts').QuestionContent & { id: string }) => {
    for (const t of ([q.question, q.explanation, ...(q.notes_ || []), ...q.answers.map((a) => (typeof a === 'string' ? a : ''))].filter(Boolean) as string[])) {
      assert.ok(!block.test(t), `${q.id}: Block-Element in „${t.slice(0, 60)}…“`);
    }
  };
  BANK.forEach(check_);
  allGenerated().forEach(check_);
});
