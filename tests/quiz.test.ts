// Quiz: structure of the questions, relation to the notes, images from the app, generated questions, procedure, Moodle
// export.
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
  candidates, count_, draw, pose, check, rng, GEN_SHARE, GEN_TOTAL,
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
 * Data for the recalculation as they stand in src/quiz-bank.ts (Question.check leaves the structure open; tsc does not
 * check that the type statement fits, the test itself does).
 */
export type Recheck = { kind: 'multiplicity' | 'degreesOfFreedom', group: string, point: Vec2 } | { kind: 'structure' | 'price' }
  | { kind: 'area', a: number, b: number, gamma: number, value_: string }
  | { kind: 'distance', a: number, gamma: number, p1: Vec2, p2: Vec2, value_: string };

const notes = readFileSync(new URL('../notes.de.html', import.meta.url), 'utf8');
const K = '#336699';
const F = colorsOff(new Proxy({}, { get: () => K }));
const text = (h: string) => h.replace(/<span class="ov">(?:<i>)?([^<]*)(?:<\/i>)?<\/span>/g, '‾$1').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** Section of the notes for an anchor: chapter (number) and whether it (or a surrounding one) is advanced. */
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

/** Learning goals and summary of a chapter as text; separated into basic and advanced material. */
function goals(no_: number) {
  const k = (CHAPTERS.find((x) => x.no === no_) as Chapter);
  const a = notes.indexOf(`<section id="${k.anchor}"`);
  // up to the next chapter in the notes
  const h2 = notes.indexOf('<h2><span class="no">', notes.indexOf('<h2>', a) + 4);
  const b = h2 > 0 ? h2 : notes.indexOf('</article>');
  // whole chapter as advanced (data-level on the chapter): all learning goals belong to the advanced material
  const whole = isAdvancedChapter(k);
  const basic: string[] = [];
  const advancedGoals: string[] = [];
  for (const m of notes.slice(a, b).matchAll(/<div class="box (?:goals|together)">([\s\S]*?)<\/div>/g)) {
    const [g, v = ''] = m[1].split('<h5>Zur Vertiefung</h5>');
    (whole ? advancedGoals : basic).push(...[...g.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => text(x[1])));
    advancedGoals.push(...[...v.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => text(x[1])));
  }
  return { basic, advanced: advancedGoals };
}
/** Chapters that are advanced as a whole (ch. 9). */
const isAdvancedChapter = (k: Chapter) => notes.slice(notes.indexOf(`<section id="${k.anchor}"`), notes.indexOf(`<section id="${k.anchor}"`) + 120).includes('data-level="advanced"');

const TYPES = ['simple', 'multiple', 'image-text', 'text-image', 'image-image'];
const allGenerated = () => GENERATORS.flatMap((g) => g.levels.flatMap((s) => g.params(s).map((p) => ({ ...g.make(p, s), id: `${g.id}:${p}`, chapter: g.chapter, level: s }))));

/**
 * Shared checks for handwritten and generated questions.
 * @param q question (generated ones without status); optional fields such as learningGoal are checked by the test
 * itself
 */
function checkQuestion(q: Omit<Question, 'status'>) {
  assert.ok(TYPES.includes(q.type), q.id);
  for (const f of (['question', 'learningGoal', 'explanation', 'notes', 'source'] as const)) {
    const v = q[f];
    assert.ok(typeof v === 'string' && v.length > 2, `${q.id}: ${f}`);
  }
  assert.ok(q.answers.length >= 3 && q.answers.length <= 6, `${q.id}: ${q.answers.length} answers`);
  assert.equal(q.type.startsWith('image-'), !!q.image, `${q.id}: image exactly with “image-text” and “image-image”`);
  assert.ok(q.correct.length >= 1 && q.correct.every((i: number) => Number.isInteger(i) && i >= 0 && i < q.answers.length), q.id);
  if (q.type === 'multiple') assert.ok(q.correct.length < q.answers.length, `${q.id}: not all right`);
  else assert.equal(q.correct.length, 1, `${q.id}: exactly one right answer`);
  const keys = q.answers.map((a) => (typeof a === 'string' ? text(a) : a.app));
  assert.equal(new Set(keys).size, keys.length, `${q.id}: duplicate answer`);
  const answerNotes = q.answerNotes;
  assert.ok(answerNotes, `${q.id}: hints missing`);
  assert.equal(answerNotes.length, q.answers.length, q.id);
  answerNotes.forEach((h, i) => {
    if (q.correct.includes(i)) assert.equal(h, null, `${q.id}: hint at the right answer ${i}`);
    else assert.ok(typeof h === 'string' && h.length > 10, `${q.id}: hint for answer ${i} is missing`);
  });
  // learning goal literally in the chapter; level 3 exactly for learning goals of the advanced material
  const z = goals(q.chapter);
  const goal = text(there(q.learningGoal)); // checked above
  assert.ok(z.basic.includes(goal) || z.advanced.includes(goal), `${q.id}: learning goal “${goal}” not in ch. ${q.chapter}`);
  assert.equal(z.advanced.includes(goal), q.level === 3, `${q.id}: level ${q.level} does not fit the learning goal`);
  // anchor in the chapter; levels 1 and 2 not on an advanced section
  const a = section(there(q.notes)); // checked above
  assert.ok(a, `${q.id}: anchor #${q.notes} is missing`);
  assert.equal(a.chapter, q.chapter, `${q.id}: #${q.notes} is in ch. ${a.chapter}`);
  if (q.level < 3) assert.ok(!a.advanced, `${q.id}: level ${q.level} refers to an advanced section`);
  // images and app links: valid addresses, images from the code of the app
  for (const h of [q.image, q.app]) {
    if (!h) continue;
    const { hash, sketch, k } = decompose(h);
    if (sketch !== undefined) { assert.ok(h === q.image && isSketch(sketch), `${q.id}: no sketch ${h}`); continue; }
    assert.ok(applyHash(startState(), hash), `${q.id}: no valid link ${h}`);
    if (k !== null) assert.ok(h === q.image && k >= 1 && k <= 3, `${q.id}: symbol size ${h}`);
  }
  if (q.app) assert.ok(q.app.startsWith('#m='), `${q.id}: “Open in the app” needs a link address`);
  if (q.image) assert.match((imageContent(q.image, F) as string), /<(polygon|line|circle|path)/, `${q.id}: ${q.image}`);
}

test('questions: required fields, unique IDs, answers, hints, learning goal, anchors, images', () => {
  const ids = new Set();
  for (const q of BANK) {
    assert.ok(!ids.has(q.id), `duplicate ID ${q.id}`);
    ids.add(q.id);
    assert.ok([1, 2, 3].includes(q.level), q.id);
    assert.ok(CHAPTERS.some((k) => k.no === q.chapter), q.id);
    assert.ok(['draft', 'reviewed'].includes(q.status), q.id);
    checkQuestion(q);
  }
  // ID as in the stereo quiz: abbreviation of the chapter, level, running number (two digits). Gaps are allowed, so
  // that an ID stays stable if another question changes its level or is dropped.
  const abbrev = new Map();
  for (const q of BANK) {
    const m = /^([a-z]{2})-([123])-(\d{2})$/.exec(q.id);
    assert.ok(m, `ID ${q.id} not in the scheme abbreviation-level-number`);
    assert.equal(Number(m[2]), q.level, `${q.id}: level in the ID does not fit level ${q.level}`);
    if (!abbrev.has(m[1])) abbrev.set(m[1], q.chapter);
    assert.equal(abbrev.get(m[1]), q.chapter, `${q.id}: abbreviation ${m[1]} belongs to chapter ${abbrev.get(m[1])}`);
  }
  assert.equal(new Set(abbrev.values()).size, abbrev.size, 'one abbreviation per chapter');
  // every chapter has handwritten questions of levels 1 and 2
  for (const k of CHAPTERS.filter((x) => !isAdvancedChapter(x))) for (const s of [1, 2]) assert.ok(BANK.some((q) => q.chapter === k.no && q.level === s), `ch. ${k.no}, level ${s}`);
});

test('generated questions: all parameters give valid questions', () => {
  const all = allGenerated();
  assert.ok(all.length > 100);
  for (const q of all) checkQuestion(q);
});

test('generated questions: right answers from the data of the app', () => {
  // diagram: distractors are other groups
  for (const g of PLANE_GROUPS.map((d) => d.symbol)) {
    const from = groupDistractors(g);
    assert.equal(from.length, 3, g);
    assert.ok(!from.includes(g) && new Set(from).size === 3, g);
    assert.equal(text(DIAGRAM.make(g).answers[0]), g);
  }
  // point group and system: rule of the notes = data of ITA
  for (const d of PLANE_GROUPS) {
    assert.equal(pointGroupFromSymbol(d.symbol), d.pointGroup, d.symbol);
    assert.equal(systemFromPointGroup(d.pointGroup), d.system, d.symbol);
    assert.equal(text(POINT_GROUP.make(`${d.symbol}:pg`).answers[0]), d.pointGroup);
    assert.equal(POINT_GROUP.make(`${d.symbol}:sys`).answers[0], SYSTEMS[d.system].name);
  }
  // position: the point in the image lies on exactly this Wyckoff position; multiplicity and site symmetry as in the
  // data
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
    // no distractor names the same multiplicity and site symmetry
    for (const a of q.answers.slice(1)) assert.notEqual(text(a), text(q.answers[0]), p);
    assert.ok(posPoint(symbol, b).p.every(Number.isFinite));
  }
  // structure: the app determines the expected group for every preset
  for (const gen of [STRUCTURE, BOND, TILING]) {
    for (const vid of gen.params(2)) {
      const v = (PRESETS.find((x) => x.id === vid) as Preset);
      assert.equal((structureSymmetry({ ba: v.lattice.ba, gamma: v.lattice.gamma, basis: v.basis }) as Determination).symbol, v.expected, vid);
      assert.equal(text((gen.make(vid, gen.levels[0]).answers[0] as string)), v.expected, vid);
    }
  }
  // running bond: the square cell tempts to p4, the explanation says why it is not (keyed by the preset id)
  assert.match(text(BOND.make('running-bond', BOND.levels[0]).explanation as string), /zufällig quadratisch/);
});

/** Does the description t (as in FEATURES) apply to the plane group symbol? Returns the violated statements. */
function violated(t: string, symbol: string) {
  const e = elements(group(symbol));
  const error: number[] = [];
  let k = 0;
  const pr = (ok: boolean) => { k++; if (!ok) error.push(k); };
  const n = Math.max(1, ...e.rotationPoints.map((x) => x.n));
  const mirror = e.lines.filter((l) => l.kind === 'mirror');
  const glide = e.lines.filter((l) => l.kind === 'glide');
  const onto = (p: Vec2) => mirror.some((l) => Math.abs((p[0] - l.point[0]) * l.direction[1] - (p[1] - l.point[1]) * l.direction[0]) < 1e-6);
  // rotation points
  if (/keine Drehpunkte/.test(t)) pr(e.rotationPoints.length === 0);
  for (const m of t.matchAll(/(\d)-zählige/g)) pr(e.rotationPoints.some((x) => x.n === Number(m[1])));
  if (/(\d)-zählig/.test(t)) pr(new RegExp(`${n}-(zählig|,| und)`).test(t));
  // mirror and glide lines
  if (/keine Spiegel|keine Spiegellinie|aber keine Spiegellinie/.test(t)) pr(mirror.length === 0);
  else if (/Spiegellinie/.test(t)) pr(mirror.length > 0);
  if (/keine Spiegel- oder Gleitspiegellinien|keine Gleitspiegellinien/.test(t)) pr(glide.length === 0);
  else if (/Gleitspiegellinie/.test(t)) pr(glide.length > 0);
  // position of the rotation points relative to the mirror lines
  const highest = e.rotationPoints.filter((x) => x.n === n && n > 1);
  if (/auf keiner Spiegellinie/.test(t)) pr(highest.every((x) => !onto(x.point)));
  if (/alle auf Spiegellinien|auf Schnittpunkten von Spiegellinien|auf ihren Schnittpunkten/.test(t)) pr(highest.every((x) => onto(x.point)));
  // directions of the mirror lines
  const directions = (ls: Line[]) => new Set(ls.map((l) => { const [x, y] = l.direction; const w = Math.round(((Math.atan2(y, x) * 180 / Math.PI) + 360) % 180); return w % 180; })).size;
  if (/parallele Spiegellinien|Spiegellinien in nur einer Richtung/.test(t)) pr(directions(mirror) === 1);
  if (/Spiegellinien in zwei senkrechten Richtungen/.test(t)) pr(directions(mirror) === 2);
  if (/Spiegellinien in sechs Richtungen/.test(t)) pr(directions(mirror) === 6);
  if (/parallele Gleitspiegellinien|Gleitspiegellinien in zwei senkrechten Richtungen/.test(t)) pr(directions(glide) === (/zwei/.test(t) ? 2 : 1));
  if (/nur ein Teil (davon )?auf Spiegellinien|auf und neben den Spiegellinien/.test(t)) {
    const two = /auf und neben/.test(t) ? e.rotationPoints : highest;
    pr(two.some((x) => onto(x.point)) && two.some((x) => !onto(x.point)));
  }
  // centring
  pr(/zentrierte Zelle/.test(t) === symbol.startsWith('c'));
  return error;
}

test('features of the plane groups (hints) agree with the elements of the app', () => {
  for (const d of PLANE_GROUPS) assert.deepEqual(violated(FEATURES[d.symbol], d.symbol), [], d.symbol);
});

test('hints at distractors: the features of the distractor do not apply to the right group', () => {
  for (const gen of [DIAGRAM, STRUCTURE, BOND, TILING]) {
    for (const s of gen.levels) for (const p of gen.params(s)) {
      const q = gen.make(p, s);
      const g = text((q.answers[0] as string));
      for (const a of (q.answers.slice(1) as string[])) assert.notDeepEqual(violated(FEATURES[text(a)], g), [], `${gen.id}:${p}: ${text(a)} fits ${g}`);
    }
  }
});

test('procedure: level, chapter, number and maximum share of the generators', () => {
  const cands = candidates(BANK, GENERATORS, { drafts: true });
  const n = count_(cands);
  // advanced chapters only have questions of level 3
  for (const k of CHAPTERS.filter((x) => !isAdvancedChapter(x))) assert.ok(n[k.no][1] >= 4, `ch. ${k.no}: ${n[k.no][1]} questions of level 1`);
  for (let seed = 1; seed <= 20; seed++) {
    const r = rng(seed);
    const z = draw(cands, { level: 1, n: 10, rand: r });
    assert.equal(z.length, 10);
    assert.equal(new Set(z.map((k) => k.key)).size, 10, 'no question twice');
    assert.ok(z.every((k) => k.level === 1));
    for (const g of GENERATORS) assert.ok(z.filter((k) => k.gen === g).length <= Math.round(10 * GEN_SHARE), g.id);
    for (const [ch, st, m] of ([[null, 2, 10], [[5], 1, 10], [[6], 2, 20], [[7], 3, 10]] as [number[] | null, Level, number][])) {
      const zz = draw(cands, { level: st, chapter: ch, n: m, rand: r });
      const g = zz.filter((k) => k.gen).length;
      assert.ok(g <= Math.floor(m * GEN_TOTAL) && g <= zz.length * GEN_TOTAL, `ch. ${ch}, level ${st}: ${g} of ${zz.length}`);
    }
  }
  // without approval nothing appears
  assert.equal(candidates(BANK.map((q) => ({ ...q, status: 'draft' })), GENERATORS.map((g) => ({ ...g, status: 'draft' })), {}).length, 0);
});

test('procedure: shuffled answers keep the right solution; evaluation', () => {
  const cands = candidates(BANK, GENERATORS, { drafts: true });
  for (const [s, k] of cands.entries()) {
    const q0 = k.question || (k.gen as Generator).make((k.param as string), k.level);
    const q = pose(k, rng(s + 1));
    const correct0 = q0.correct.map((i) => JSON.stringify(q0.answers[i])).sort();
    assert.deepEqual(q.correct.map((i) => JSON.stringify(q.answers[i])).sort(), correct0, k.key);
    assert.ok(check(q, q.correct));
    if (q.correct.length > 1) assert.ok(!check(q, q.correct.slice(1)), `${k.key}: incomplete`);
  }
});

test('Moodle export: categories, embedded images, fractions, only reviewed questions', () => {
  const genCountChecked = GENERATORS.filter((g) => g.status === 'reviewed').reduce((n, g) => n + g.levels.reduce((m, st) => m + g.params(st).length, 0), 0);
  assert.equal(moodleXML().count, BANK.filter((q) => q.status === 'reviewed').length + genCountChecked);
  const { xml, count: count } = moodleXML({ drafts: true });
  const genCount = GENERATORS.reduce((n, g) => n + g.levels.reduce((m, st) => m + g.params(st).length, 0), 0);
  assert.equal(count, BANK.length + genCount);
  const qs = xml.split('<question type="multichoice">').slice(1);
  assert.equal(qs.length, count);
  for (const q of qs.slice(0, 200)) {
    const fr = [...q.matchAll(/<answer fraction="(-?[\d.]+)"/g)].map((m) => Number(m[1]));
    assert.ok(Math.abs(fr.filter((x) => x > 0).reduce((s, x) => s + x, 0) - 100) < 0.01);
    for (const m of q.matchAll(/@@PLUGINFILE@@\/([\w.]+)/g)) assert.ok(q.includes(`<file name="${m[1]}"`), `file ${m[1]} is missing`);
    assert.ok(!q.includes('class="ov"'), 'bar not converted');
  }
  assert.ok(xml.includes('$course$/top/Symmetrie in der Ebene/Kap. 5 Die 17 Ebenengruppen/Stufe 1'));
  for (const t of ['question', 'answer', 'text', 'file']) assert.equal((xml.match(new RegExp(`<${t}[ >]`, 'g')) || []).length, (xml.match(new RegExp(`</${t}>`, 'g')) || []).length, t);
});

test('notes: “Check learning goals” at the end of every chapter leads into the quiz with chapter and level', () => {
  const n = count_(candidates(BANK, GENERATORS, { drafts: true }));
  CHAPTERS.forEach((ch, i) => {
    const a = notes.indexOf(`<section id="${ch.anchor}"`);
    const b = i + 1 < CHAPTERS.length ? notes.indexOf(`<section id="${CHAPTERS[i + 1].anchor}"`) : notes.indexOf('</article>');
    const ls = [...notes.slice(a, b).matchAll(/<p class="quizlink">([\s\S]*?)<\/p>/g)].map((m) => m[1]);
    assert.equal(ls.length, 1, `ch. ${ch.no}: ${ls.length} links`);
    const target_ = [...ls[0].matchAll(/href="quiz\.html\?ch=(\d+)&amp;level=(\d)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
    for (const [k, st] of target_) {
      assert.equal(k, ch.no);
      assert.ok(n[ch.no]?.[(st as Level)] > 0, `ch. ${ch.no}, level ${st}: no questions`);
    }
    for (const st of ([1, 2, 3] as Level[])) if (n[ch.no]?.[st]) assert.ok(target_.some(([, s0]) => s0 === st), `ch. ${ch.no}: link level ${st} is missing`);
    assert.ok(!/<a (?![^>]*target="_blank")/.test(ls[0]), `ch. ${ch.no}: new tab`);
  });
});

test('chapters of the quiz: anchors in the notes, short names, fixed storage', () => {
  for (const k of CHAPTERS) {
    assert.ok(notes.includes(`<section id="${k.anchor}"`), k.anchor);
    assert.ok(k.short.length > 3 && k.short.length <= 25, k.short);
    const h2 = (notes.slice(notes.indexOf(`<section id="${k.anchor}"`)).match(/<h2><span class="no">(\d+)<\/span>([^<]*)<\/h2>/) as RegExpMatchArray);
    assert.equal(Number(h2[1]), k.no);
    assert.equal(h2[2], k.title);
  }
  assert.equal(STORAGE, 'plane-groups-quiz');
});

test('questions: references to figures of the notes exist and lie in the chapter of the question', () => {
  const fig = new Set([...notes.matchAll(/<b>Abb\. (\d+\.\d+)([a-z]?)<\/b>/g)].flatMap((m) => [m[1], m[1] + m[2]]));
  const error: string[] = [];
  for (const q of BANK) {
    for (const t of ([q.question, q.explanation, q.source, ...(q.answerNotes as (string | null)[])].filter(Boolean) as string[])) {
      if (/Hoffmann|Borchardt|ITA/.test(t) && !/Skript/.test(t)) continue;
      for (const m of t.matchAll(/(?:Skript[^;]*?)?Abb\. (\d+)\.(\d+)([a-z]?)/g)) {
        const before_ = t.slice(Math.max(0, (m.index as number) - 40), m.index);
        if (/Hoffmann|Borchardt|ITA/.test(before_)) continue;
        const no_ = `${m[1]}.${m[2]}${m[3]}`;
        if (!fig.has(no_) && !fig.has(`${m[1]}.${m[2]}`)) { error.push(`${q.id}: Fig. ${no_}`); continue; }
        // in the chapter of the question, unless the statement names another one explicitly (“section 3.2, Fig. 3.2c”)
        const ch = Number(m[1]);
        if (ch !== q.chapter && !new RegExp(`(Abschn\\.|Kap(?:itel|\\.)) ${ch}\\b`).test(t)) error.push(`${q.id} (ch. ${q.chapter}): Fig. ${no_} from ch. ${ch}`);
      }
    }
  }
  assert.deepEqual(error, []);
});

// cost of a signature according to Conway (notes section 9.2)
function price(sig: string) {
  let p = 0, afterStar = false;
  for (const c of sig) {
    if (c === '*') { p += 1; afterStar = true; } else if (c === '×') p += 1; else if (c === 'o') p += 2;
    else if (/\d/.test(c)) { const n = Number(c); p += afterStar ? (n - 1) / (2 * n) : (n - 1) / n; }
  }
  return p;
}

test('questions: recalculated answers (multiplicity, degrees of freedom, group of a structure, area, distance, cost)', () => {
  const correctText = (q: Question) => text((q.answers[q.correct[0]] as string));
  const num_ = (s: string) => s.replace('.', ',');
  let n = 0;
  for (const q of BANK.filter((x) => x.checkRun)) {
    const p = (q.checkRun as Recheck);
    n += 1;
    if (p.kind === 'multiplicity' || p.kind === 'degreesOfFreedom') {
      const l = pos(group(p.group), p.point);
      assert.equal(correctText(q), String(p.kind === 'multiplicity' ? l.multiplicity : l.degreesOfFreedom), q.id);
      // the wrong numbers are others
      q.answers.forEach((a, i) => { if (!q.correct.includes(i)) assert.notEqual(text((a as string)), correctText(q), q.id); });
    } else if (p.kind === 'structure') {
      const z = startState();
      assert.ok(applyHash(z, (q.app as string)), q.id);
      const sym = (structureSymmetry(z.structure) as Determination).symbol;
      q.answers.forEach((a, i) => assert.equal(text((a as string)).split(/[ ,]/)[0] === sym, q.correct.includes(i), `${q.id}: ${text((a as string))} (app: ${sym})`));
    } else if (p.kind === 'area') {
      const f = p.a * p.b * Math.sin((p.gamma * Math.PI) / 180);
      assert.equal(num_(f.toFixed(1)), p.value_, q.id);
      assert.ok(correctText(q).includes(p.value_), q.id);
    } else if (p.kind === 'distance') {
      const [dx, dy] = [p.p2[0] - p.p1[0], p.p2[1] - p.p1[1]];
      const d = p.a * Math.sqrt(dx * dx + dy * dy + 2 * dx * dy * Math.cos((p.gamma * Math.PI) / 180));
      assert.equal(num_(d.toFixed(2)), p.value_, q.id);
      assert.ok(correctText(q).includes(p.value_), q.id);
    } else if (p.kind === 'price') {
      q.answers.forEach((a, i) => assert.equal(Math.abs(price(text((a as string))) - 2) > 1e-9, q.correct.includes(i), `${q.id}: ${text((a as string))}`));
    } else assert.fail(`${q.id}: unknown check ${q.checkRun?.kind}`);
  }
  assert.ok(n >= 10);
});

test('page: links from the quiz into the notes and into the app open a new tab', () => {
  const js = readFileSync(new URL('../packages/shared/js/quiz-page.ts', import.meta.url), 'utf8');
  const links = [...js.matchAll(/<a href="\$\{(?:skript|app)\}[^>]*>/g)].map((m) => m[0]);
  assert.ok(links.length >= 2);
  for (const a of links) assert.match(a, /target="_blank" rel="noopener"/, a);
});

test('page: switch “Also show unreviewed questions”, ?draft turns it on; without the switch only reviewed questions', () => {
  const html = readFileSync(new URL('../quiz.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../packages/shared/js/quiz-page.ts', import.meta.url), 'utf8');
  assert.match(html, /<input type="checkbox" id="draft-switch">/);
  assert.ok(html.indexOf('id="draft-switch"') > html.indexOf('</form>'));
  assert.match(js, /let showDrafts = START\.has\('draft'\);/);
  // one reviewed and one unreviewed question each, so that the test does not depend on the state of the bank
  const bank: Question[] = [...BANK, { ...BANK[0], id: 'test-reviewed', status: 'reviewed' }, { ...BANK[0], id: 'test-draft', status: 'draft' }];
  const without = candidates(bank, GENERATORS, {}), with_ = candidates(bank, GENERATORS, { drafts: true });
  assert.ok(without.every((k) => (k.question ? k.question.status : (k.gen as Generator).status) === 'reviewed'));
  assert.ok(with_.length > without.length);
});

test('questions: the right answer does not give itself away by its length', () => {
  // As in the stereo quiz: if the right answer is clearly longer and more detailed than the wrong ones, one recognises
  // it without knowledge. Checked for questions with one right text answer of 30 characters or more.
  const error = [];
  for (const q of BANK.filter((x) => x.correct.length === 1 && !['text-image', 'image-image'].includes(x.type))) {
    const L = q.answers.map((a) => text((a as string)).length);
    const r = L[q.correct[0]];
    const f = L.filter((_, i) => i !== q.correct[0]);
    const means = f.reduce((s, x) => s + x, 0) / f.length;
    if (r >= 30 && r > 1.3 * means) error.push(`${q.id}: ${r} characters, wrong ones ${Math.round(means)} on average`);
  }
  assert.deepEqual(error, []);
});

test('questions: in English too the length does not give away the right answer', () => {
  // its own process without the default of tests/german.ts: the texts are fixed on loading
  const code = `const { BANK } = await import('./src/quiz-bank.ts');
    const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
    const fehler = BANK.filter((q) => q.correct.length === 1 && !['text-image', 'image-image'].includes(q.type)).flatMap((q) => {
      const L = q.answers.map((a) => text(a).length), r = L[q.correct[0]], f = L.filter((_, i) => i !== q.correct[0]);
      const mittel = f.reduce((s, x) => s + x, 0) / f.length;
      return r >= 30 && r > 1.3 * mittel ? [q.id] : [];
    });
    console.log(JSON.stringify({ first: BANK[0].question, error: fehler }));`;
  const from_ = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }));
  assert.match(from_.first, /^How /, 'English texts loaded');
  assert.deepEqual(from_.error, []);
});

test('question texts: no block elements (they must not stand in a paragraph, checklist and Moodle put <p>)', () => {
  const block = /<(table|tbody|tr|td|div|p|ul|ol|li|h\d|figure)[\s>]/i;
  const check_ = (q: Question | import('crystallography-shared/js/quiz-core.ts').QuestionContent & { id: string }) => {
    for (const t of ([q.question, q.explanation, ...(q.answerNotes || []), ...q.answers.map((a) => (typeof a === 'string' ? a : ''))].filter(Boolean) as string[])) {
      assert.ok(!block.test(t), `${q.id}: block element in “${t.slice(0, 60)}…”`);
    }
  };
  BANK.forEach(check_);
  allGenerated().forEach(check_);
});

test('every question can be rebuilt from its key: a running quiz stores no texts', () => {
  const cands = candidates(BANK, GENERATORS, { drafts: true });
  const again = candidates(BANK, GENERATORS, { drafts: true });
  cands.forEach((c, i) => assert.deepEqual(pose(c, rng(i)), pose(again[i], rng(i)), c.key));
});

test('page: “Start quiz” is locked until the script has set up the page', () => {
  const html = readFileSync(new URL('../quiz.html', import.meta.url), 'utf8');
  assert.match(html, /<button [^>]*id="go"[^>]* disabled autocomplete="off">/);
});
