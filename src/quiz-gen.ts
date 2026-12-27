// Generated questions: from the data of the app, which are tested already, with a certain correct answer. A generator:
// { id, chapter, levels, status, params(level) → parameters, make(param, level) → question }. The question has the same
// structure as in quiz-bank.ts (without id, level, chapter, status; quiz-core.ts sets them). Image specs: link address
// of the app (panel A) or “B#…” (panel B, the pattern); see quiz-image.ts.

import { t } from 'crystallography-shared/js/language.ts';
import { PLANE_GROUPS, SYSTEMS as SYSTEM_NAMES, planeGroup } from './plane-groups.ts';
import { group, pointOnPosition, pos, elements, kind, equalModLattice } from './symmetry.ts';
import { coordText } from './state.ts';
import { symbolHTML } from './text.ts';
import { PRESETS, preset } from './presets.ts';
import { OPERATIONS, composeWith, isGroup, notFinished, subsets, subgroups, symbolOf } from './point-operations.ts';
import { FLOWCHART } from './determine.ts';

import type { Vec2, Mat2 } from 'crystallography-shared/js/types.ts';
import type { Generator, Level, Status } from 'crystallography-shared/js/quiz-core.ts';
import type { Op } from './symmetry.ts';
import type { System, Wyckoff } from './plane-groups.ts';
import type { Preset } from './presets.ts';
import type { PG } from './point-operations.ts';
import type { Node, KeyQuestion } from './determine.ts';
/**
 * Element at a given position (ch. 4): mirror or glide line x = c or y = c, rotation point.
 */
export type ElementPosition = { kind: 'm' | 'g', axis: 'x' | 'y', c: number } | { kind: '2', point: Vec2 };

const S = symbolHTML;
const ALL = PLANE_GROUPS.map((d) => d.symbol);

/** What a plane group shows in the image (for hints on distractors). Checked against the elements of the app (test). */
export const FEATURES: Record<string, string> = {
  p1: t('nur Translationen, keine Drehpunkte und keine Spiegel- oder Gleitspiegellinien', 'only translations, no rotation points and no mirror or glide lines'),
  p2: t('nur 2-zählige Drehpunkte, keine Spiegel- oder Gleitspiegellinien', 'only 2-fold rotation points, no mirror or glide lines'),
  pm: t('parallele Spiegellinien, aber keine Gleitspiegellinien und keine Drehpunkte', 'parallel mirror lines, but no glide lines and no rotation points'),
  pg: t('parallele Gleitspiegellinien, aber keine Spiegellinien und keine Drehpunkte', 'parallel glide lines, but no mirror lines and no rotation points'),
  cm: t('parallele Spiegellinien mit Gleitspiegellinien dazwischen und eine zentrierte Zelle, aber keine Drehpunkte', 'parallel mirror lines with glide lines between them and a centred cell, but no rotation points'),
  p2mm: t('Spiegellinien in zwei senkrechten Richtungen; alle 2-zähligen Drehpunkte liegen auf ihren Schnittpunkten', 'mirror lines in two perpendicular directions; all 2-fold rotation points lie on their intersections'),
  p2mg: t('Spiegellinien in nur einer Richtung, Gleitspiegellinien senkrecht dazu und 2-zählige Drehpunkte, die auf keiner Spiegellinie liegen', 'mirror lines in only one direction, glide lines perpendicular to them and 2-fold rotation points that lie on no mirror line'),
  p2gg: t('Gleitspiegellinien in zwei senkrechten Richtungen und 2-zählige Drehpunkte, aber keine Spiegellinie', 'glide lines in two perpendicular directions and 2-fold rotation points, but no mirror line'),
  c2mm: t('Spiegellinien in zwei senkrechten Richtungen mit Gleitspiegellinien dazwischen, 2-zählige Drehpunkte auf und neben den Spiegellinien und eine zentrierte Zelle', 'mirror lines in two perpendicular directions with glide lines between them, 2-fold rotation points on and off the mirror lines and a centred cell'),
  p4: t('4- und 2-zählige Drehpunkte, aber keine Spiegel- oder Gleitspiegellinien', '4- and 2-fold rotation points, but no mirror or glide lines'),
  p4mm: t('4-zählige Drehpunkte auf Schnittpunkten von Spiegellinien, die entlang der Kanten und der Diagonalen laufen', '4-fold rotation points on intersections of mirror lines that run along the edges and the diagonals'),
  p4gm: t('4-zählige Drehpunkte, die auf keiner Spiegellinie liegen; die Spiegellinien laufen diagonal', '4-fold rotation points that lie on no mirror line; the mirror lines run diagonally'),
  p3: t('nur 3-zählige Drehpunkte, keine Spiegellinien', 'only 3-fold rotation points, no mirror lines'),
  p3m1: t('nur 3-zählige Drehpunkte, die alle auf Spiegellinien liegen; die Spiegellinien stehen senkrecht auf den Zellkanten und der kurzen Diagonalen', 'only 3-fold rotation points, all of which lie on mirror lines; the mirror lines are perpendicular to the cell edges and to the short diagonal'),
  p31m: t('nur 3-zählige Drehpunkte, von denen nur ein Teil auf Spiegellinien liegt; die Spiegellinien laufen entlang der Zellkanten und der kurzen Diagonalen', 'only 3-fold rotation points, only some of which lie on mirror lines; the mirror lines run along the cell edges and the short diagonal'),
  p6: t('6-, 3- und 2-zählige Drehpunkte, aber keine Spiegellinien', '6-, 3- and 2-fold rotation points, but no mirror lines'),
  p6mm: t('6-zählige Drehpunkte auf Schnittpunkten von Spiegellinien in sechs Richtungen', '6-fold rotation points on intersections of mirror lines in six directions'),
};

// Distractors: first the obvious ones (PREFERENCE), then same point group, same system, neighbouring systems
const NEIGHBOURS: Record<System, System[]> = { oblique: ['rectangular'], rectangular: ['oblique', 'square'], square: ['rectangular'], hexagonal: ['rectangular'] };
const PREFERENCE: Record<string, string[]> = {
  p6: ['p6mm', 'p3', 'p31m'], p6mm: ['p6', 'p3m1', 'p31m'], p3: ['p6', 'p3m1', 'p31m'],
  p4: ['p4mm', 'p4gm', 'p2'], p4mm: ['p4gm', 'p4', 'p2mm'], p4gm: ['p4mm', 'p4', 'p2gg'],
};
/** Three other plane groups as distractors for symbol (deterministic), without those in except. */
export function groupDistractors(symbol: string, n: number = 3, except: readonly string[] = []) {
  const d = planeGroup(symbol);
  const other = PLANE_GROUPS.filter((x) => x.symbol !== symbol && !except.includes(x.symbol));
  const out: string[] = [];
  const take = (list: import('./plane-groups.ts').PlaneGroup[]) => { for (const x of list) if (out.length < n && !out.includes(x.symbol)) out.push(x.symbol); };
  take(other.filter((x) => (PREFERENCE[symbol] || []).includes(x.symbol)).sort((a, b) => PREFERENCE[symbol].indexOf(a.symbol) - PREFERENCE[symbol].indexOf(b.symbol)));
  take(other.filter((x) => x.pointGroup === d.pointGroup));
  take(other.filter((x) => x.system === d.system));
  for (const s of NEIGHBOURS[d.system]) take(other.filter((x) => x.system === s));
  return out;
}

const noteGroup = (wrong: string) => t(`${S(wrong)} hätte ${FEATURES[wrong]}.`, `${S(wrong)} would have ${FEATURES[wrong]}.`);

// ------------------------------------------------------------------ symmetry framework → plane group
// Level 1: the common examples (also pg, p2mg, p2gg); level 2: groups that are told apart safely only with the viewing
// directions (p3m1/p31m) or whose framework is confusing (p4gm)
const LEVEL2_DIAGRAM = ['p3m1', 'p31m', 'p4gm'];
export const DIAGRAM = {
  id: 'diagram', chapter: 5, levels: [1, 2], status: 'reviewed',
  params: (s) => ALL.filter((g) => (s === 2) === LEVEL2_DIAGRAM.includes(g)),
  make(g) {
    const from = groupDistractors(g);
    return {
      type: 'image-text',
      learningGoal: t('die beiden Diagramme einer Ebenengruppe in den International Tables lesen', 'to read the two diagrams of a plane group in the International Tables'),
      question: t('Das Bild zeigt die Symmetrieelemente einer Elementarzelle wie im Diagramm der International Tables. Zu welcher Ebenengruppe gehört es?', 'The picture shows the symmetry elements of one unit cell as in the diagram of the International Tables. To which plane group does it belong?'),
      image: `#m=group&g=${g}&obj=0&col=0`, imageAlt: t('Symmetriegerüst einer Elementarzelle', 'Symmetry diagram of one unit cell'),
      answers: [g, ...from].map(S),
      correct: [0],
      answerNotes: [null, ...from.map(noteGroup)],
      explanation: t(`${S(g)} hat ${FEATURES[g]}.`, `${S(g)} has ${FEATURES[g]}.`),
      notes: 'diagrams', app: `#m=group&g=${g}`,
      source: 'International Tables for Crystallography, Vol. A (2006), Part 6',
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ plane group → point group, crystal system
const SYSTEMS: System[] = ['oblique', 'rectangular', 'square', 'hexagonal'];
const pgHTML = (p: string) => p.replace(/m/g, '<i>m</i>');
/** Point group from the symbol according to the rule of the notes (section 5.4): cell letter removed, g → m, ones
 * removed. */
export function pointGroupFromSymbol(symbol: string) {
  const r = symbol.slice(1).replace(/g/g, 'm');
  return r === '1' ? '1' : r.replace(/1/g, '');
}
/** Crystal system from the point group: highest order, otherwise mirror lines. */
export function systemFromPointGroup(pg: string) {
  if (/^[36]/.test(pg)) return 'hexagonal';
  if (pg.startsWith('4')) return 'square';
  return pg.includes('m') ? 'rectangular' : 'oblique';
}
const SYSTEM_REASON: Record<string, string> = {
  hexagonal: t('ein 3- oder 6-zähliger Drehpunkt verlangt <i>a</i> = <i>b</i> und γ = 120°', 'a 3- or 6-fold rotation point requires <i>a</i> = <i>b</i> and γ = 120°'),
  square: t('ein 4-zähliger Drehpunkt verlangt <i>a</i> = <i>b</i> und γ = 90°', 'a 4-fold rotation point requires <i>a</i> = <i>b</i> and γ = 90°'),
  rectangular: t('Spiegel- oder Gleitspiegellinien ohne 3-, 4- oder 6-zählige Drehpunkte verlangen nur γ = 90°', 'mirror or glide lines without 3-, 4- or 6-fold rotation points require only γ = 90°'),
  oblique: t('ohne Spiegel- und Gleitspiegellinien und ohne 3-, 4- oder 6-zählige Drehpunkte gibt es keine Bedingung an die Metrik', 'without mirror and glide lines and without 3-, 4- or 6-fold rotation points there is no condition on the metric'),
};
const PG_TEXT: Record<string, string> = {
  1: t('keine Symmetrie ausser der Identität', 'no symmetry except the identity'), 2: t('nur einen 2-zähligen Drehpunkt', 'only one 2-fold rotation point'), m: t('nur eine Spiegellinie', 'only one mirror line'),
  '2mm': t('einen 2-zähligen Drehpunkt mit zwei Spiegellinien', 'a 2-fold rotation point with two mirror lines'), 4: t('einen 4-zähligen Drehpunkt ohne Spiegellinien', 'a 4-fold rotation point without mirror lines'),
  '4mm': t('einen 4-zähligen Drehpunkt mit vier Spiegellinien', 'a 4-fold rotation point with four mirror lines'), 3: t('einen 3-zähligen Drehpunkt ohne Spiegellinien', 'a 3-fold rotation point without mirror lines'),
  '3m': t('einen 3-zähligen Drehpunkt mit drei Spiegellinien', 'a 3-fold rotation point with three mirror lines'), 6: t('einen 6-zähligen Drehpunkt ohne Spiegellinien', 'a 6-fold rotation point without mirror lines'),
  '6mm': t('einen 6-zähligen Drehpunkt mit sechs Spiegellinien', 'a 6-fold rotation point with six mirror lines'),
};
// Distractors per point group: first the same one without or with mirror lines, then neighbours
const PG_DISTRACTORS: Record<string, string[]> = {
  1: ['2', 'm', '2mm'], 2: ['1', 'm', '2mm'], m: ['1', '2', '2mm'], '2mm': ['2', 'm', '4mm'], 4: ['2', '4mm', '6'],
  '4mm': ['4', '2mm', '6mm'], 3: ['6', '3m', '2'], '3m': ['3', '6mm', '2mm'], 6: ['3', '6mm', '4'], '6mm': ['6', '3m', '4mm'],
};
const withoutMirror = (p: string) => p.replace(/m/g, '') || '1';
/** Way from the symbol to the point group, only with the steps that the symbol needs. */
export function rulePointGroup(symbol: string) {
  const ones = /1/.test(symbol.slice(1)) && symbol !== 'p1';
  const g = symbol.includes('g');
  if (!ones && !g) return t(`Für ${S(symbol)} lässt man nur den Zellbuchstaben weg.`, `For ${S(symbol)} one drops only the cell letter.`);
  return t(`Für ${S(symbol)} lässt man den Zellbuchstaben${ones ? ' und die 1' : ''} weg${g ? ' und liest <i>g</i> als <i>m</i>' : ''}.`, `For ${S(symbol)} one drops the cell letter${ones ? ' and the 1' : ''}${g ? ' and reads <i>g</i> as <i>m</i>' : ''}.`);
}
/** Typical mistake behind a wrong point group. */
function notePointGroup(symbol: string, correct: string, wrong: string) {
  if (wrong === withoutMirror(correct)) {
    return symbol.includes('g')
      ? t('Das wäre die Punktgruppe ohne Spiegellinien. Ein <i>g</i> im Symbol zählt für die Punktgruppe wie ein <i>m</i>: Ohne ihre Verschiebung ist die Gleitspiegelung eine Spiegelung.', 'That would be the point group without mirror lines. A <i>g</i> in the symbol counts for the point group like an <i>m</i>: without its shift the glide reflection is a reflection.')
      : t('Das wäre die Punktgruppe ohne Spiegellinien. Jedes <i>m</i> im Symbol gehört auch zur Punktgruppe.', 'That would be the point group without mirror lines. Every <i>m</i> in the symbol also belongs to the point group.');
  }
  return t(`Die Punktgruppe ${pgHTML(wrong)} hat ${PG_TEXT[wrong]}. ${rulePointGroup(symbol)}`, `The point group ${pgHTML(wrong)} has ${PG_TEXT[wrong]}. ${rulePointGroup(symbol)}`);
}
export const POINT_GROUP = {
  id: 'pointGroup', chapter: 5, levels: [1], status: 'reviewed',
  params: () => ALL.flatMap((g) => [`${g}:pg`, `${g}:sys`]),
  make(param) {
    const [g, kind] = param.split(':');
    const d = planeGroup(g);
    if (kind === 'sys') {
      const from = SYSTEMS.filter((x) => x !== d.system);
      return {
        type: 'simple',
        learningGoal: t('zu einer Ebenengruppe die Punktgruppe und das Kristallsystem angeben', 'to give the point group and the crystal system of a plane group'),
        question: t(`Zu welchem Kristallsystem gehört die Ebenengruppe ${S(g)}?`, `To which crystal system does the plane group ${S(g)} belong?`),
        answers: [d.system, ...from].map((x) => SYSTEM_NAMES[x].name),
        correct: [0],
        answerNotes: [null, ...from.map((x) => t(`Im ${SYSTEM_NAMES[x].name}en System gilt: ${SYSTEM_REASON[x]}. Die Punktgruppe von ${S(g)} ist aber ${pgHTML(d.pointGroup)}; ${SYSTEM_REASON[d.system]}.`, `In the ${SYSTEM_NAMES[x].name} system, ${SYSTEM_REASON[x]}. But the point group of ${S(g)} is ${pgHTML(d.pointGroup)}; ${SYSTEM_REASON[d.system]}.`))],
        explanation: t(`Die Punktgruppe von ${S(g)} ist ${pgHTML(d.pointGroup)}; ${SYSTEM_REASON[d.system]}. Die Symmetrie erzwingt die Metrik, nicht umgekehrt.`, `The point group of ${S(g)} is ${pgHTML(d.pointGroup)}; ${SYSTEM_REASON[d.system]}. The symmetry forces the metric, not the other way round.`),
        notes: 'pointGroup-system', app: `#m=group&g=${g}`,
        source: t('Borchardt-Ott & Sowa (2018), Abschn. 10.2, Tab. 10.1', 'Borchardt-Ott & Sowa (2018), sec. 10.2, Table 10.1'),
      };
    }
    const r = d.pointGroup;
    const from = PG_DISTRACTORS[r];
    return {
      type: 'simple',
      learningGoal: t('zu einer Ebenengruppe die Punktgruppe und das Kristallsystem angeben', 'to give the point group and the crystal system of a plane group'),
      question: t(`Welche Punktgruppe hat die Ebenengruppe ${S(g)}?`, `Which point group does the plane group ${S(g)} have?`),
      answers: [r, ...from].map(pgHTML),
      correct: [0],
      answerNotes: [null, ...from.map((p) => notePointGroup(g, r, p))],
      explanation: `${rulePointGroup(g).slice(0, -1)}: ${S(g)} → ${pgHTML(r)}.`,
      notes: 'pointGroup-system', app: `#m=group&g=${g}`,
      source: t('Borchardt-Ott & Sowa (2018), Abschn. 10.2, Tab. 10.1', 'Borchardt-Ott & Sowa (2018), sec. 10.2, Table 10.1'),
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ position: multiplicity and site symmetry
// Level 1: primitive symmorphic groups whose positions notes ch. 6 shows in detail; level 2: the others (centred,
// non-symmorphic)
const REASON = ['p2mm', 'p4mm', 'p6mm'];
/** Point on the Wyckoff position b (with fixed values for free parameters) and the position as the app determines it. */
export function posPoint(symbol: string, b: string) {
  const g = group(symbol);
  const p = pointOnPosition(g, b, [0.137, 0.291]);
  return { g, p, l: pos(g, p) };
}
/** Order of a site symmetry from the oriented symbol: n-fold rotation point with mirror lines has 2n, without n; m
 * alone 2. */
const orderOf = (sym: string) => {
  const s = sym.replace(/\./g, '');
  const n = Number(s.match(/^\d/)?.[0] ?? 1);
  const m = (s.match(/m/g) || []).length;
  return m ? (n === 1 ? 2 : 2 * n) : n;
};
// Site symmetry as point group (without the dots of the oriented symbol, notes section 6.2)
const symHTML = (sym: string) => (sym.replace(/\./g, '') || '1').replace(/m/g, '<i>m</i>');
export const POSITION = {
  id: 'pos', chapter: 6, levels: [1, 2], status: 'reviewed',
  params: (s) => PLANE_GROUPS.filter((d) => (s === 1) === REASON.includes(d.symbol))
    .flatMap((d) => {
      // per group only one position per pair of multiplicity and site symmetry (otherwise equal questions)
      const seen = new Set();
      return group(d.symbol).wyckoff.filter((w) => {
        const k = `${w.n}|${w.sym.replace(/\./g, '')}`;
        if (w.sym === '1' || seen.has(k)) return false;
        seen.add(k);
        return true;
      }).map((w) => `${d.symbol}:${w.b}`);
    }),
  make(param) {
    const [symbol, b] = param.split(':');
    const d = group(symbol);
    const { p, l } = posPoint(symbol, b);
    const w = (d.wyckoff.find((x) => x.b === b) as Wyckoff); // b comes from params()
    const N = d.wyckoff[0].n;
    const text = (n: number, sym: string) => t(`Zähligkeit ${n}, Lagesymmetrie ${symHTML(sym)}`, `Multiplicity ${n}, site symmetry ${symHTML(sym)}`);
    const correct = text(w.n, w.sym);
    const cand: [number, string, string][] = [];
    // general position; multiplicity wrong (site symmetry right); other special positions of the same group
    cand.push([N, '1', t(`So wäre es in allgemeiner Lage. Das Fähnchen liegt aber auf ${/[2-6]/.test(w.sym) ? 'einem Drehpunkt' : 'einer Spiegellinie'}; dort fallen Kopien zusammen.`, `That would be the case in the general position. But the flag lies on ${/[2-6]/.test(w.sym) ? 'a rotation point' : 'a mirror line'}; copies coincide there.`)]);
    const nWrong = w.n * 2 < N ? w.n * 2 : w.n / 2;
    if (Number.isInteger(nWrong) && nWrong !== w.n) cand.push([nWrong, w.sym, t(`Zähligkeit × Ordnung der Lagesymmetrie muss die Zähligkeit der allgemeinen Lage ergeben, hier ${N}.${symbol.startsWith('c') ? ' In der zentrierten Zelle verdoppelt die Zentrierung (0,&nbsp;0)+ (½,&nbsp;½)+ jede Lage.' : ''}`, `Multiplicity × order of the site symmetry must give the multiplicity of the general position, here ${N}.${symbol.startsWith('c') ? ' In the centred cell the centring (0,&nbsp;0)+ (½,&nbsp;½)+ doubles every position.' : ''}`)]);
    for (const x of d.wyckoff) if (x.sym !== '1' && x.b !== b) cand.push([x.n, x.sym, t(`So wäre es auf einer Lage mit der Lagesymmetrie ${symHTML(x.sym)}. Entscheidend ist, welche Drehpunkte und Spiegellinien durch den markierten Punkt gehen.`, `That would be the case on a position with the site symmetry ${symHTML(x.sym)}. What matters is which rotation points and mirror lines pass through the marked point.`)]);
    // reserve: site symmetry 1 with the right multiplicity; right site symmetry with the multiplicity of the general
    // position
    cand.push([w.n, '1', t('Lagesymmetrie 1 hat nur die allgemeine Lage. Hier geht ein Drehpunkt oder eine Spiegellinie durch den markierten Punkt.', 'Only the general position has site symmetry 1. Here a rotation point or a mirror line passes through the marked point.')]);
    cand.push([N, w.sym, t(`Auf einer Lage mit der Lagesymmetrie ${symHTML(w.sym)} fallen Kopien zusammen; die Zähligkeit ist deshalb kleiner als die der allgemeinen Lage.`, `On a position with the site symmetry ${symHTML(w.sym)} copies coincide; the multiplicity is therefore smaller than that of the general position.`)]);
    const from: { t: string, h: string }[] = [];
    for (const [n, sym, h] of cand) {
      const t = text(n, sym);
      if (t !== correct && !from.some((a) => a.t === t) && from.length < 3) from.push({ t, h });
    }
    return {
      type: 'image-text',
      learningGoal: t('allgemeine und spezielle Lagen unterscheiden und für eine Lage Zähligkeit, Lagesymmetrie und Freiheitsgrade angeben', 'to distinguish general and special positions and to give multiplicity, site symmetry and degrees of freedom of a position'),
      question: t(`Das markierte Fähnchen (gestrichelter Kreis) sitzt auf einer speziellen Lage der Ebenengruppe ${S(symbol)}. Welche Zähligkeit und welche Lagesymmetrie hat diese Lage?`, `The marked flag (dashed circle) sits on a special position of the plane group ${S(symbol)}. Which multiplicity and which site symmetry does this position have?`),
      image: `#m=group&g=${symbol}&x=${coordText(p[0])}&y=${coordText(p[1])}`, imageAlt: t(`Elementarzelle von ${symbol} mit einem Fähnchen auf einer speziellen Lage`, `Unit cell of ${symbol} with a flag on a special position`),
      answers: [correct, ...from.map((a) => a.t)],
      correct: [0],
      answerNotes: [null, ...from.map((a) => a.h)],
      explanation: t(`Das Fähnchen liegt auf der Wyckoff-Lage ${w.n}<i>${w.b}</i> mit der Lagesymmetrie ${symHTML(w.sym)}. Die allgemeine Lage hat die Zähligkeit ${N}; ${N} = ${w.n} × ${orderOf(w.sym)}.`, `The flag lies on the Wyckoff position ${w.n}<i>${w.b}</i> with the site symmetry ${symHTML(w.sym)}. The general position has the multiplicity ${N}; ${N} = ${w.n} × ${orderOf(w.sym)}.`),
      notes: 'wyckoff', app: `#m=group&g=${symbol}&x=${coordText(p[0])}&y=${coordText(p[1])}`,
      source: 'International Tables for Crystallography, Vol. A (2006), Part 6',
      // for the test: at this point the app determines exactly this position
      checkRun: { symbol, letter: l.letter }, // without kind: the question list shows “yes”
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ structure (preset) → plane group
/**
 * Generator: presets of the named groups (without those in without) → plane group; distractors without those in
 * except.
 */
function structureGenerator({ id, chapter: chapter, groups, without: without = [], except = [], question: question, bonds: bonds = false, zoom = () => 1, learningGoal: learningGoal, notes: notes, levels: levels = [2], status = 'reviewed', suffix = {} }: { id: string, chapter: number, groups: string[], without?: string[], except?: string[], question: string, bonds?: boolean,
  zoom?: (vid: string) => number, learningGoal: string, notes: string, levels?: Level[], status?: Status,
  suffix?: Record<string, string> }): Generator {
  const presets = PRESETS.filter((v) => groups.includes(v.group) && !without.includes(v.id));
  return {
    id, chapter: chapter, levels: levels, status,
    params: () => presets.map((v) => v.id),
    make(vid) {
      const v = (presets.find((x) => x.id === vid) as Preset); // vid comes from params()
      const g = v.expected;
      const from = groupDistractors(g, 3, except);
      const zz = zoom(vid) === 1 ? '' : `&zoomB=${zoom(vid)}`; // magnification of the pattern (panel B), also in the app link
      return {
        type: 'image-text',
        learningGoal: learningGoal,
        question: question,
        image: `B#m=structure&p=${vid}${bonds ? '' : '&sbonds=0'}${zz}`, imageAlt: t('Periodisches Muster mit hervorgehobener Elementarzelle', 'Periodic pattern with highlighted unit cell'),
        answers: [g, ...from].map(S),
        correct: [0],
        answerNotes: [null, ...from.map(noteGroup)],
        explanation: t(`Das Muster hat ${S(g)}: ${FEATURES[g]}.${suffix[vid] ? ` ${suffix[vid]}` : ''}`, `The plane group of the pattern is ${S(g)}: ${FEATURES[g]}.${suffix[vid] ? ` ${suffix[vid]}` : ''}`),
        notes: notes, app: `#m=structure&p=${vid}${zz}`,
        source: t('Symmetriebestimmung der App (Vorgaben im Modus „Gitter und Basis“)', 'Symmetry determination of the app (presets in the mode “Lattice and basis”)'),
      };
    },
  };
}
export const STRUCTURE = structureGenerator({
  id: 'structure', chapter: 3,
  groups: ['Bravais-Gitter', 'Dreiecksbeispiel', '2D-Materialien', 'Künstliches Spin-Eis'],
  // glide lines come only in ch. 4, p3m1 and p31m are told apart only in ch. 5
  without: ['triangle2', 'triangle3', 'asi-pinwheel'],
  except: ['pg', 'p2mg', 'p2gg', 'p4gm', 'p31m'],
  question: t('Welche Ebenengruppe hat das Muster? Hervorgehoben ist eine Elementarzelle; gleiche Farbe und Form heissen gleiches Motiv.', 'Which plane group does the pattern have? One unit cell is highlighted; the same colour and shape mean the same motif.'),
  // motifs large enough: lattices somewhat, structures clearly enlarged; the dense kagome spin ice not
  zoom: (vid) => ((preset(vid) as Preset).group === 'Bravais-Gitter' ? 1.25 : vid === 'asi-kagome' ? 1 : 1.6),
  learningGoal: t('die Symmetrie eines Musters aus Gitter und Motiv bestimmen und begründen, warum das Motiv die Symmetrie des Gitters nur erniedrigen kann', 'to determine the symmetry of a pattern from lattice and motif and to explain why the motif can only lower the symmetry of the lattice'),
  notes: 'lattice-and-motif',
});
export const BOND = structureGenerator({
  id: 'masonryBond', chapter: 7,
  groups: ['Mauerwerk und Pflaster'],
  question: t('Welche Ebenengruppe hat der Verband? Alle Steine sind gleich; hervorgehoben ist eine Elementarzelle.', 'Which plane group does the bond pattern have? All bricks are identical; one unit cell is highlighted.'),
  learningGoal: t('an Mauerwerk und Pflaster zeigen, wie der Versatz der Reihen die Symmetrie ändert, und die Ebenengruppen der Beispiele im Bild nachvollziehen', 'to show with brickwork and paving how the offset of the rows changes the symmetry, and to follow the plane groups of the examples in the picture'),
  notes: 'masonry',
  // the conventional cell happens to be square here; that tempts to p4…
  suffix: { 'running-bond': t('Die hervorgehobene Zelle ist zufällig quadratisch; das Muster hat aber keine 4-zählige Drehung, das Gitter ist deshalb rechteckig zentriert.', 'The highlighted cell happens to be square; but the pattern has no 4-fold rotation, so the lattice is rectangular centred.') },
});

export const TILING = structureGenerator({
  id: 'parquet', chapter: 7,
  groups: ['Archimedische Parkettierungen'],
  bonds: true,
  question: t('Welche Ebenengruppe hat die Parkettierung? Hervorgehoben ist eine Elementarzelle.', 'Which plane group does the tiling have? One unit cell is highlighted.'),
  learningGoal: t('Parkettierungen aus regelmässigen Vielecken beschreiben und ihre Symmetrie angeben', 'to describe tilings of regular polygons and to give their symmetry'),
  notes: 'tiles',
  levels: [3], // section “Tiles and the Alhambra” is advanced
  status: 'reviewed',
});

// ------------------------------------------------------------------ subgroups of the point groups (ch. 4)
// Operations and compositions from point-operations.ts (test: group table 3m = table in the notes). Without 2mm and
// without the subgroups m: every set {1, X} with X ∘ X = 1 is a group; the correct answer there would be the only
// two-element set with the identity.
const PG_ROW: PG[] = ['4', '3m', '4mm', '6', '6mm'];
const IMAGE_PG: Record<string, string> = { '3m': 'sketch:3m', '4mm': 'sketch:4mm', '6mm': 'sketch:6mm' };
export const setHTML = (pg: PG, s: readonly number[]) => `{${s.map((i) => OPERATIONS[pg][i].html).join(', ')}}`;
const composition_ = (pg: PG, s: readonly number[]) => { const d = s.filter((i) => OPERATIONS[pg][i].kind === 'd').length; return [d, s.length - d]; };
const symDiff = (x: readonly number[], y: readonly number[]) => x.filter((i) => !y.includes(i)).length + y.filter((i) => !x.includes(i)).length;

/**
 * Three subsets that are no groups, as similar as possible to the subgroup t and different from each other. The
 * correct answer should not give itself away by an outward property: for size, number of reflections and “contains the
 * identity” at least one distractor has the same value where possible.
 */
export function subgroupDistractors(pg: PG, t: number[]): number[][] {
  const n = OPERATIONS[pg].length;
  const [td, tm] = composition_(pg, t);
  const features = (s: number[]) => [s.length, composition_(pg, s)[1], s.includes(0)];
  const mt = features(t);
  const cand = subsets(n, 2, n - 1).filter((s) => !isGroup(pg, s));
  const selected: number[][] = [];
  const smaller = (x: number[], y: number[]) => { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false; };
  while (selected.length < 3) {
    const opened = mt.map((v, i) => !selected.some((g) => features(g)[i] === v));
    let best: number[] | null = null;
    let bestKey: number[] | null = null;
    for (const s of cand) {
      if (selected.includes(s)) continue;
      const [d, m] = composition_(pg, s);
      const fresh_ = features(s).filter((v, i) => opened[i] && v === mt[i]).length;
      const variety = selected.length ? Math.min(...selected.map((g) => symDiff(g, s))) : 0;
      const key = [-fresh_, Math.abs(s.length - t.length), s.includes(0) ? 0 : 1, Math.abs(d - td) + Math.abs(m - tm), -Math.min(variety, 2), symDiff(s, t)];
      if (!bestKey || smaller(key, bestKey)) { best = s; bestKey = key; }
    }
    selected.push((best as number[])); // there are enough subsets that are no group
  }
  return selected;
}

/** Why the set is no group (text with HTML). */
export function subgroupNote(pg: PG, s: number[]) {
  const o = OPERATIONS[pg];
  if (!s.includes(0)) {
    for (const a of s) for (const b of s) if (composeWith(pg, a, b) === 0) return t(`Es fehlt die Identität: ${o[a].html} ∘ ${o[b].html} = 1 liegt nicht in der Menge.`, `The identity is missing: ${o[a].html} ∘ ${o[b].html} = 1 is not in the set.`);
    return t('Es fehlt die Identität 1; jede Gruppe enthält sie.', 'The identity 1 is missing; every group contains it.');
  }
  const [a, b] = (notFinished(pg, s) as [number, number]); // contains the identity but is no group
  return t(`${o[a].html} ∘ ${o[b].html} = ${o[composeWith(pg, a, b)].html} liegt nicht in der Menge.`, `${o[a].html} ∘ ${o[b].html} = ${o[composeWith(pg, a, b)].html} is not in the set.`);
}

export const SUBGROUP = {
  id: 'subgroup', chapter: 4, levels: [1], status: 'reviewed',
  // per point group one question per kind of subgroup (e.g. only one of the two subgroups 2mm of 4mm)
  params: () => PG_ROW.flatMap((pg) => {
    const seen = new Set();
    // in 4mm and 6mm without the rotation groups 2 and 3: the same question as in 4 and 6
    const rotationsOnly = (s: number[]) => composition_(pg, s)[1] === 0 && s.length < composition_(pg, OPERATIONS[pg].map((_, i) => i))[0];
    return subgroups(pg)
      .filter((s) => symbolOf(pg, s) !== 'm' && !(pg.endsWith('mm') && rotationsOnly(s)))
      .filter((s) => !seen.has(symbolOf(pg, s)) && seen.add(symbolOf(pg, s)))
      .map((s) => `${pg}:${s.join('.')}`);
  }),
  make(param) {
    const [pgText, list] = param.split(':');
    const pg = (pgText as PG); // from params()
    const part = list.split('.').map(Number);
    const from = subgroupDistractors(pg, part);
    const o = OPERATIONS[pg];
    // an example of closure: two operations other than the identity
    const x = part.filter((i) => i !== 0);
    const [a, b] = x.length > 1 ? [x[1], x[0]] : [x[0], x[0]];
    const image = IMAGE_PG[pg];
    return {
      type: image ? 'image-text' : 'simple',
      learningGoal: t('die Gruppentafel einer Punktgruppe lesen und aufstellen', 'to read and set up the multiplication table of a point group'),
      question: t(`Welche Teilmenge der Punktgruppe ${pgHTML(pg)} ist selbst eine Gruppe (eine Untergruppe)?${image ? ' Das Bild zeigt die Bezeichnungen der Operationen.' : ''}`, `Which subset of the point group ${pgHTML(pg)} is itself a group (a subgroup)?${image ? ' The picture shows the labels of the operations.' : ''}`),
      ...(image ? { image: image, imageAlt: t(`Punktgruppe ${pg} mit den Bezeichnungen der Spiegellinien`, `Point group ${pg} with the labels of the mirror lines`) } : {}),
      answers: [part, ...from].map((s) => setHTML(pg, s)),
      correct: [0],
      answerNotes: [null, ...from.map((s) => subgroupNote(pg, s))],
      explanation: t(`Die Menge enthält die Identität, und jede Verknüpfung zweier ihrer Operationen liegt wieder in ihr, zum Beispiel ${o[a].html} ∘ ${o[b].html} = ${o[composeWith(pg, a, b)].html}. Sie bildet die Punktgruppe ${pgHTML(symbolOf(pg, part))}.`, `The set contains the identity, and every composition of two of its operations lies in it again, for example ${o[a].html} ∘ ${o[b].html} = ${o[composeWith(pg, a, b)].html}. It forms the point group ${pgHTML(symbolOf(pg, part))}.`),
      notes: 'composition',
      source: t('Skript, Abschn. 4.4, Abb. 4.4 und 4.5', 'Notes, sec. 4.4, Figs. 4.4 and 4.5'),
      checkRun: { kind: 'subgroup', pg, set_: part },
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ pattern → plane group (ch. 5)
// After Borchardt-Ott, exercise 10.1 (“after Kockel”): the pattern of flags without symmetry elements, the unit cell
// highlighted. Mirror image flags have another colour (as in the app). Position of the flag per group: general position
// with as large a distance between the copies as possible (grid 1/40, searched with orbit() from symmetry.ts). Where
// the copies still lie close, the flag is smaller (PATTERN_SIZE, link “os”), so that the flags do not cover each other.
const ROTATION_ONLY = ['p1', 'p2', 'p3', 'p4', 'p6'];
const ROTATION_DISTRACTORS: Record<string, string[]> = { p1: ['p2', 'p3', 'p4'], p2: ['p1', 'p4', 'p6'], p3: ['p6', 'p1', 'p2'], p4: ['p2', 'p6', 'p3'], p6: ['p3', 'p2', 'p4'] };
const PATTERN_SIZE: Record<string, number> = { p1: 1, p2: 1, pg: 1, p2gg: 1, p3: 1, p6mm: 0.5 };
const PATTERN_ZOOM: Record<string, number> = { p6mm: 1.7 };
const PATTERN_POINT: Record<string, Vec2> = {
  p1: [0.1, 0.1], p2: [0.2, 0.275], pm: [0.25, 0.1], pg: [0.25, 0.1], cm: [0.25, 0.1], p2mm: [0.25, 0.2], p2mg: [0.5, 0.2],
  p2gg: [0.25, 0.125], c2mm: [0.175, 0.125], p4: [0.2, 0.3], p4mm: [0.15, 0.35], p4gm: [0.25, 0.5],
  p3: [0.35, 0.35], p3m1: [0.325, 0.325], p31m: [0.2, 0.4], p6: [0.15, 0.425], p6mm: [0.125, 0.45],
};
export const PATTERN = {
  id: 'pattern', chapter: 5, levels: [2], status: 'reviewed',
  // without p1: there all flags are only shifted, the answer is obvious without thinking
  params: () => ALL.filter((g) => g !== 'p1'),
  make(g) {
    // distractors of the same kind: groups without mirror and glide lines have only one flag colour, the others two; so
    // the colour does not give away the answer
    const from = ROTATION_ONLY.includes(g) ? ROTATION_DISTRACTORS[g] : groupDistractors(g, 3, ROTATION_ONLY);
    const [x, y] = PATTERN_POINT[g];
    const og = PATTERN_SIZE[g] ?? 0.7;
    const addr = `#m=group&g=${g}&x=${x}&y=${y}${og === 1 ? '' : `&os=${og}`}`;
    return {
      type: 'image-text',
      learningGoal: t('die beiden Diagramme einer Ebenengruppe in den International Tables lesen', 'to read the two diagrams of a plane group in the International Tables'),
      question: t(`Das Bild zeigt ein Muster aus Fähnchen; hervorgehoben ist eine Elementarzelle${ROTATION_ONLY.includes(g) ? '' : ', spiegelbildliche Fähnchen haben die andere Farbe'}. Welche Ebenengruppe hat das Muster?`, `The picture shows a pattern of flags; one unit cell is highlighted${ROTATION_ONLY.includes(g) ? '' : ', mirror-image flags have the other colour'}. Which plane group does the pattern have?`),
      image: `B${addr}&zoomB=${PATTERN_ZOOM[g] ?? 1.3}`, imageAlt: t('Muster aus Fähnchen mit hervorgehobener Elementarzelle', 'Pattern of flags with highlighted unit cell'),
      answers: [g, ...from].map(S),
      correct: [0],
      answerNotes: [null, ...from.map(noteGroup)],
      explanation: t(`Das Muster hat ${S(g)}: ${FEATURES[g]}.`, `The plane group of the pattern is ${S(g)}: ${FEATURES[g]}.`),
      notes: 'diagrams', app: `${addr}&pe=1`,
      source: t('Borchardt-Ott & Sowa (2018), Aufg. 10.1; Symmetrieelemente aus den Daten der App', 'Borchardt-Ott & Sowa (2018), Exercise 10.1; symmetry elements from the data of the app'),
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ element at a given position → coordinates (ch. 4)
// After Borchardt-Ott, exercise 10.2 b, d, l: in a rectangular cell a symmetry element lies at a given place; sought
// are the coordinates of the image point of (x, y) as in the International Tables.
const BR: Record<number, string> = { 0: '0', 0.125: '⅛', 0.25: '¼', 0.375: '⅜', 0.5: '½', 0.75: '¾', 1: '1' };
const br = (v: number) => BR[Math.round(v * 1000) / 1000] ?? String(v);
const MX: Mat2 = [[-1, 0], [0, 1]];
const MY: Mat2 = [[1, 0], [0, -1]];
const TWO: Mat2 = [[-1, 0], [0, -1]];
/** elements: mirror line or glide line x = c or y = c, rotation point (p, q). */
export const ELEMENT_POSITIONS: Record<string, ElementPosition> = {
  'm-x14': { kind: 'm', axis: 'x', c: 0.25 },
  'm-y14': { kind: 'm', axis: 'y', c: 0.25 },
  'g-x14': { kind: 'g', axis: 'x', c: 0.25 },
  'g-y14': { kind: 'g', axis: 'y', c: 0.25 },
  'g-x0': { kind: 'g', axis: 'x', c: 0 },
  'g-y0': { kind: 'g', axis: 'y', c: 0 },
  '2-1414': { kind: '2', point: [0.25, 0.25] },
  '2-140': { kind: '2', point: [0.25, 0] },
  '2-014': { kind: '2', point: [0, 0.25] },
};
/** operation { R, t } for the element. */
export function elementOp(e: ElementPosition): Op {
  if (e.kind === '2') return { R: TWO, t: [2 * e.point[0], 2 * e.point[1]] };
  const gl = e.kind === 'g' ? 0.5 : 0;
  return e.axis === 'x' ? { R: MX, t: [2 * e.c, gl] } : { R: MY, t: [gl, 2 * e.c] };
}
/** the element in words, as it lies in the cell. */
export function elementText(e: ElementPosition) {
  if (e.kind === '2') return t(`ein 2-zähliger Drehpunkt bei (${br(e.point[0])},&nbsp;${br(e.point[1])})`, `a 2-fold rotation point at (${br(e.point[0])},&nbsp;${br(e.point[1])})`);
  const line = `<i>${e.axis}</i> = ${br(e.c)}`;
  return e.kind === 'm' ? t(`eine Spiegellinie bei ${line}`, `a mirror line at ${line}`) : t(`eine Gleitspiegellinie bei ${line} mit der Gleitkomponente ${e.axis === 'x' ? '<i>b</i>' : '<i>a</i>'}/2`, `a glide line at ${line} with the glide component ${e.axis === 'x' ? '<i>b</i>' : '<i>a</i>'}/2`);
}
/** coordinates of the image point in the notation of the notes, e.g. x̄ + ½, y. */
export function coordHTML(op: Op) {
  const line_ = (r: Vec2, t: number) => {
    const v = r[0] !== 0 ? 'x' : 'y'; const c = r[0] !== 0 ? r[0] : r[1];
    const core = c < 0 ? ov(v) : `<i>${v}</i>`;
    return Math.abs(t) < 1e-9 ? core : `${core} ${t < 0 ? '−' : '+'} ${br(Math.abs(t))}`;
  };
  return `${line_(op.R[0], op.t[0])}, ${line_(op.R[1], op.t[1])}`;
}
const ov = (v: string) => `<i><span class="ov">${v}</span></i>`;
/** the element of an operation in words (only reflection, glide reflection with half a translation and rotation by
 * 180°). */
export function elementWord(op: Op) {
  const a = kind(op);
  if (a.kind === 'rot' && a.n === 2) return t(`die Drehung um 180° um den Punkt (${br(a.point[0])},&nbsp;${br(a.point[1])})`, `the rotation by 180° about the point (${br(a.point[0])},&nbsp;${br(a.point[1])})`);
  if (a.kind !== 'mirror' && a.kind !== 'glide') return null;
  const line = a.direction[0] === 0 ? `<i>x</i> = ${br(a.point[0])}` : `<i>y</i> = ${br(a.point[1])}`;
  if (a.kind === 'mirror') return t(`die Spiegelung an der Linie ${line}`, `the reflection in the line ${line}`);
  const w = a.direction[0] === 0 ? a.glide[1] : a.glide[0];
  if (Math.abs(Math.abs(w) - 0.5) > 1e-9) return null;
  return t(`die Gleitspiegelung an der Linie ${line} mit der Gleitkomponente ${a.direction[0] === 0 ? '<i>b</i>' : '<i>a</i>'}/2`, `the glide reflection in the line ${line} with the glide component ${a.direction[0] === 0 ? '<i>b</i>' : '<i>a</i>'}/2`);
}
/** three wrong image coordinates: shift only once instead of twice, glide part swapped, other operation. */
export function coordDistractors(e: ElementPosition): Op[] {
  const op = elementOp(e);
  const cand: Op[] = [];
  if (e.kind === '2') {
    cand.push({ R: TWO, t: [op.t[0] / 2, op.t[1] / 2] });
    cand.push({ R: MX, t: [...op.t] }, { R: MY, t: [...op.t] });
  } else {
    const perp = e.axis === 'x' ? 0 : 1; const along = 1 - perp;
    const half: Vec2 = [...op.t]; half[perp] /= 2; cand.push({ R: op.R, t: half });
    const swap: Vec2 = [...op.t]; swap[along] = e.kind === 'g' ? 0 : 0.5; cand.push({ R: op.R, t: swap });
    cand.push({ R: TWO, t: [...op.t] });
    const other: Vec2 = [op.t[0], op.t[1]]; other.reverse(); cand.push({ R: e.axis === 'x' ? MY : MX, t: other });
  }
  // reserve: all reflections, glide reflections and rotations with shifts 0, ¼, ½
  for (const R of [op.R, MX, MY, TWO]) for (const t0 of [0, 0.25, 0.5]) for (const t1 of [0, 0.25, 0.5]) cand.push({ R, t: [t0, t1] });
  const out: Op[] = [];
  for (const d of cand) {
    if (out.length === 3) break;
    if (equalModLattice(d, op) || out.some((x) => equalModLattice(x, d)) || !elementWord(d)) continue;
    out.push(d);
  }
  return out;
}
export const COORDINATES = {
  id: 'coordinates', chapter: 4, levels: [2], status: 'reviewed',
  params: () => Object.keys(ELEMENT_POSITIONS),
  make(id) {
    const e = ELEMENT_POSITIONS[id];
    const op = elementOp(e);
    const from = coordDistractors(e);
    let rule;
    if (e.kind === '2') rule = t(`Bei der Drehung um 180° um (<i>p</i>,&nbsp;<i>q</i>) wird <i>x</i> zu −<i>x</i> + 2<i>p</i> und <i>y</i> zu −<i>y</i> + 2<i>q</i>; der Drehpunkt liegt in der Mitte zwischen Punkt und Bild.`, `Under the rotation by 180° about (<i>p</i>,&nbsp;<i>q</i>), <i>x</i> becomes −<i>x</i> + 2<i>p</i> and <i>y</i> becomes −<i>y</i> + 2<i>q</i>; the rotation point lies halfway between point and image.`);
    else {
      const [v, w] = e.axis === 'x' ? ['x', 'y'] : ['y', 'x'];
      rule = t(`Bei der Spiegelung an der Linie <i>${v}</i> = <i>c</i> wird <i>${v}</i> zu −<i>${v}</i> + 2<i>c</i>; die Linie liegt in der Mitte zwischen Punkt und Bild.${e.kind === 'g' ? ` Die Gleitkomponente verschiebt zusätzlich entlang der Linie: <i>${w}</i> wird zu <i>${w}</i> + ½.` : ''}`, `Under the reflection in the line <i>${v}</i> = <i>c</i>, <i>${v}</i> becomes −<i>${v}</i> + 2<i>c</i>; the line lies halfway between point and image.${e.kind === 'g' ? ` The glide component additionally shifts along the line: <i>${w}</i> becomes <i>${w}</i> + ½.` : ''}`);
    }
    return {
      type: 'simple',
      learningGoal: t('eine Symmetrieoperation in der Schreibweise der International Tables lesen, etwa <i><span class="ov">x</span></i>&nbsp;+&nbsp;½, <i>y</i>', 'to read a symmetry operation in the notation of the International Tables, for example <i><span class="ov">x</span></i>&nbsp;+&nbsp;½, <i>y</i>'),
      question: t(`In einer rechteckigen Zelle liegt ${elementText(e)}. Welche Koordinaten hat das Bild des Punktes (<i>x</i>,&nbsp;<i>y</i>) bei ${e.kind === '2' ? 'der Drehung um 180° um diesen Punkt' : e.kind === 'm' ? 'der Spiegelung an dieser Linie' : 'der Gleitspiegelung an dieser Linie'}?`, `In a rectangular cell there is ${elementText(e)}. What are the coordinates of the image of the point (<i>x</i>,&nbsp;<i>y</i>) under ${e.kind === '2' ? 'the rotation by 180° about this point' : e.kind === 'm' ? 'the reflection in this line' : 'the glide reflection in this line'}?`),
      answers: [op, ...from].map(coordHTML),
      correct: [0],
      answerNotes: [null, ...from.map((d) => t(`Das wäre ${elementWord(d)}.`, `That would be ${elementWord(d)}.`))],
      explanation: t(`${rule} Hier: ${coordHTML(op)}.`, `${rule} Here: ${coordHTML(op)}.`),
      notes: 'operations',
      source: t('Borchardt-Ott & Sowa (2018), Aufg. 10.2; Skript Abschn. 4.2', 'Borchardt-Ott & Sowa (2018), Exercise 10.2; Notes, sec. 4.2'),
      checkRun: { kind: 'coordinates', element: id },
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ glide lines that the symbol does not name (ch. 4)
// Borchardt-Ott p. 206; notes section 4.5. From the symmetry elements of the app.
const lineKinds = (g: string) => { const l = elements(group(g)).lines; return { m: l.some((x) => x.kind === 'mirror'), g: l.some((x) => x.kind === 'glide') }; };
export const WITH_GLIDES = ALL.filter((g) => !g.includes('g') && lineKinds(g).g);
export const WITHOUT_GLIDES = ALL.filter((g) => !lineKinds(g).g);
const PROXIMITY: Record<string, string[]> = { cm: ['pm', 'p2mm', 'p1'], c2mm: ['p2mm', 'pm', 'p2'], p4mm: ['p4', 'p2mm', 'pm'], p3m1: ['p3', 'p6', 'pm'], p31m: ['p3', 'p6', 'p2mm'], p6mm: ['p6', 'p3', 'p2mm'] };
export const UNNAMED_GLIDES = {
  id: 'glide-unnamed', chapter: 4, levels: [2], status: 'reviewed',
  params: () => WITH_GLIDES,
  make(g) {
    const from = (PROXIMITY[g] || WITHOUT_GLIDES).filter((x) => WITHOUT_GLIDES.includes(x)).slice(0, 3);
    return {
      type: 'simple',
      learningGoal: t('begründen, warum ein Muster mehr Symmetrieelemente hat, als sein Symbol nennt', 'to explain why a pattern has more symmetry elements than its symbol names'),
      question: t('Welche dieser Ebenengruppen hat Gleitspiegellinien, obwohl ihr Symbol kein <i>g</i> enthält?', 'Which of these plane groups has glide lines although its symbol contains no <i>g</i>?'),
      answers: [g, ...from].map(S),
      correct: [0],
      answerNotes: [null, ...from.map((x) => t(`${S(x)} hat ${FEATURES[x]}.${FEATURES[x].includes('Gleitspiegellinien') ? '' : ' Gleitspiegellinien hat sie keine.'}`, `${S(x)} has ${FEATURES[x]}.${FEATURES[x].includes('glide lines') ? '' : ' It has no glide lines.'}`))],
      explanation: t(`${S(g)} hat ${FEATURES[g]}. Die Gleitspiegellinien laufen parallel zu Spiegellinien, jede mitten zwischen zwei benachbarten${g === 'p4mm' ? ', bei <i>p</i>4<i>mm</i> nur in den beiden Diagonalrichtungen' : ''}. Sie folgen aus Spiegelungen und Translationen schräg zu den Spiegellinien; das Symbol nennt je Blickrichtung nur die Spiegellinie.`, `${S(g)} has ${FEATURES[g]}. The glide lines run parallel to mirror lines, each midway between two neighbouring ones${g === 'p4mm' ? ', in <i>p</i>4<i>mm</i> only in the two diagonal directions' : ''}. They follow from reflections and translations oblique to the mirror lines; for each viewing direction the symbol names only the mirror line.`),
      notes: 'more-elements', app: `#m=group&g=${g}`,
      source: t('Borchardt-Ott & Sowa (2018), S. 206; Symmetrieelemente aus den Daten der App', 'Borchardt-Ott & Sowa (2018), p. 206; symmetry elements from the data of the app'),
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ does the order matter? (ch. 4)
// Borchardt-Ott p. 264 ff. (abelian groups). From point-operations.ts.
const PG_ALL: PG[] = ['2mm', '4', '6', '3m', '4mm', '6mm'];
/** first pair (A, B) with A ∘ B ≠ B ∘ A, or null. */
export function notCommuting(pg: PG): [number, number] | null {
  const n = OPERATIONS[pg].length;
  for (let a = 1; a < n; a++) for (let b = a + 1; b < n; b++) if (composeWith(pg, a, b) !== composeWith(pg, b, a)) return [a, b];
  return null;
}
const ABELIAN = PG_ALL.filter((pg) => !notCommuting(pg));
const NON_ABELIAN = PG_ALL.filter((pg) => notCommuting(pg));
/** @param pg not abelian */
const counterexample = (pg: PG) => {
  const o = OPERATIONS[pg]; const [a, b] = (notCommuting(pg) as [number, number]);
  return t(`${o[b].html} ∘ ${o[a].html} = ${o[composeWith(pg, b, a)].html}, aber ${o[a].html} ∘ ${o[b].html} = ${o[composeWith(pg, a, b)].html}`, `${o[b].html} ∘ ${o[a].html} = ${o[composeWith(pg, b, a)].html}, but ${o[a].html} ∘ ${o[b].html} = ${o[composeWith(pg, a, b)].html}`);
};
const reasonAbelian = (pg: string) => (pg === '2mm' ? t('jede Operation ist zu sich selbst invers, zum Beispiel <i>m</i><sub><i>a</i></sub> ∘ <i>m</i><sub><i>b</i></sub> = <i>m</i><sub><i>b</i></sub> ∘ <i>m</i><sub><i>a</i></sub> = 2', 'every operation is its own inverse, for example <i>m</i><sub><i>a</i></sub> ∘ <i>m</i><sub><i>b</i></sub> = <i>m</i><sub><i>b</i></sub> ∘ <i>m</i><sub><i>a</i></sub> = 2') : t('Drehungen um denselben Punkt sind vertauschbar', 'rotations about the same point commute'));
export const SEQUENCE = {
  id: 'order', chapter: 4, levels: [2], status: 'reviewed',
  params: () => [...NON_ABELIAN.map((pg) => `yes:${pg}`), ...ABELIAN.map((pg) => `no:${pg}`)],
  make(param) {
    const [yes, pgText] = param.split(':');
    const pg = (pgText as PG); // from params()
    const comes = yes === 'yes';
    const from = comes ? ABELIAN : NON_ABELIAN;
    return {
      type: 'simple',
      learningGoal: t('die Gruppentafel einer Punktgruppe lesen und aufstellen', 'to read and set up the multiplication table of a point group'),
      question: comes
        ? t('In welcher dieser Punktgruppen kommt es bei manchen Paaren von Operationen auf die Reihenfolge der Verknüpfung an?', 'In which of these point groups does the order of composition matter for some pairs of operations?')
        : t('In welcher dieser Punktgruppen kommt es bei der Verknüpfung zweier Operationen nie auf die Reihenfolge an?', 'In which of these point groups does the order never matter when two operations are composed?'),
      answers: [pg, ...from].map(pgHTML),
      correct: [0],
      answerNotes: [null, ...from.map((x) => (comes ? t(`In ${pgHTML(x)} kommt es nicht darauf an: ${reasonAbelian(x)}.`, `In ${pgHTML(x)} it does not matter: ${reasonAbelian(x)}.`) : t(`In ${pgHTML(x)} kommt es darauf an: ${counterexample(x)}.`, `In ${pgHTML(x)} it does matter: ${counterexample(x)}.`)))],
      explanation: comes
        ? t(`In ${pgHTML(pg)} ist ${counterexample(pg)}; die Gruppentafel ist nicht symmetrisch zur Diagonalen, die Gruppe ist nicht abelsch.`, `In ${pgHTML(pg)} we have ${counterexample(pg)}; the multiplication table is not symmetric about the diagonal, the group is not Abelian.`)
        : t(`${pgHTML(pg)} ist abelsch: ${reasonAbelian(pg)}. Die Gruppentafel ist symmetrisch zur Diagonalen.`, `${pgHTML(pg)} is Abelian: ${reasonAbelian(pg)}. The multiplication table is symmetric about the diagonal.`),
      notes: 'composition',
      source: t('Skript, Abschn. 4.4; Borchardt-Ott & Sowa (2018), Abschn. 11.4', 'Notes, sec. 4.4; Borchardt-Ott & Sowa (2018), sec. 11.4'),
      checkRun: { kind: 'order', pg, comes },
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ answers to the key questions → plane group (ch. 8)
// A pattern is described only by the answers to the key questions that the flowchart (src/determine.ts) asks on the way
// to its group; sought is the group. The answers of each group come from its symmetry elements (src/symmetry.ts), as in
// tests/determine.test.ts. Distractors: the groups whose own answers to these questions deviate least, first those with
// the same highest order, then of the same crystal system, then those with or without rotation points like the group;
// the hint names the first key question that they answer differently.
/** answers of the plane group to the key questions. */
export function keyAnswers(symbol: string): { n: string, m: boolean, g: boolean, notOn: boolean, on: boolean } {
  const e = elements(group(symbol));
  const mirror = e.lines.filter((l) => l.kind === 'mirror');
  const onMirror = (p: Vec2) => mirror.some((l) => Math.abs((p[0] - l.point[0]) * l.direction[1] - (p[1] - l.point[1]) * l.direction[0]) < 1e-6);
  return {
    n: String(Math.max(1, ...e.rotationPoints.map((d) => d.n))),
    m: mirror.length > 0,
    g: e.lines.some((l) => l.kind === 'glide'), // elements() lists a glide on a mirror line as a mirror line
    notOn: e.rotationPoints.some((d) => !onMirror(d.point)),
    on: e.rotationPoints.some((d) => onMirror(d.point)),
  };
}
/** way of a group through the diagram: the questions asked in order. */
export function keyPath(symbol: string): KeyQuestion[] {
  const a = keyAnswers(symbol);
  const way: KeyQuestion[] = [];
  let k: Node = FLOWCHART;
  while (typeof k !== 'string') {
    way.push(k.question);
    if ('branches' in k) k = k.branches[(a.n as '1')]; else k = a[k.question] ? k.yes : k.no;
  }
  return way;
}
/** Observation as a sentence. */
function observation(f: KeyQuestion, w: string | boolean) {
  switch (f) {
    case 'n': return w === '1' ? t('Es gibt keinen Drehpunkt.', 'There is no rotation point.') : t(`Der Drehpunkt höchster Zähligkeit ist ${w}-zählig.`, `The rotation point of highest order is ${w}-fold.`);
    case 'm': return w ? t('Es gibt Spiegellinien.', 'There are mirror lines.') : t('Es gibt keine Spiegellinie.', 'There is no mirror line.');
    case 'g': return w ? t('Es gibt Gleitspiegellinien.', 'There are glide lines.') : t('Es gibt keine Gleitspiegellinie.', 'There is no glide line.');
    case 'notOn': return w ? t('Mindestens ein Drehpunkt liegt auf keiner Spiegellinie.', 'At least one rotation point lies on no mirror line.') : t('Alle Drehpunkte liegen auf Spiegellinien.', 'All rotation points lie on mirror lines.');
    default: return w ? t('Mindestens ein Drehpunkt liegt auf einer Spiegellinie.', 'At least one rotation point lies on a mirror line.') : t('Kein Drehpunkt liegt auf einer Spiegellinie.', 'No rotation point lies on a mirror line.');
  }
}
export const KEY_QUESTIONS_GEN = {
  id: 'guidingQuestions', chapter: 8, levels: [2], status: 'reviewed',
  params: () => ALL,
  make(g) {
    const way = keyPath(g);
    const a = keyAnswers(g);
    const differing = (x: string) => { const b = keyAnswers(x); return way.filter((f) => b[f] !== a[f]); };
    const from = ALL.filter((x) => x !== g)
      .map((x) => {
        const b = keyAnswers(x);
        // rank: same highest order, same crystal system, rotation points yes/no like the group
        const r = (b.n === a.n ? 0 : 4) + (planeGroup(x).system === planeGroup(g).system ? 0 : 2) + ((b.n === '1') === (a.n === '1') ? 0 : 1);
        return { x, r, d: differing(x).length, i: ALL.indexOf(x) };
      })
      .sort((p, q) => p.r - q.r || p.d - q.d || p.i - q.i)
      .slice(0, 3).map((p) => p.x);
    return {
      type: 'simple',
      learningGoal: t('die Ebenengruppe eines periodischen Musters mit den Leitfragen des Flussdiagramms bestimmen', 'to determine the plane group of a periodic pattern with the guiding questions of the flow chart'),
      question: t(`Beim Bestimmen eines periodischen Musters mit dem Flussdiagramm zur Bestimmung der Ebenengruppe (Skript, Kap. 8) ergibt sich: ${way.map((f) => observation(f, a[f])).join(' ')} Welche Ebenengruppe hat das Muster?`, `Determining the plane group of a periodic pattern with the flow chart for determining the plane group (Notes, ch. 8) gives: ${way.map((f) => observation(f, a[f])).join(' ')} Which plane group does the pattern have?`),
      answers: [g, ...from].map(S),
      correct: [0],
      answerNotes: [null, ...from.map((x) => { const f = differing(x)[0]; return t(`In ${S(x)} gilt dagegen: ${observation(f, keyAnswers(x)[f])}`, `In ${S(x)}, by contrast: ${observation(f, keyAnswers(x)[f])}`); })],
      explanation: t(`Im Flussdiagramm führen diese ${['', '', 'zwei', 'drei', 'vier'][way.length]} Antworten zu ${S(g)}; weitere Leitfragen stellt es auf diesem Weg nicht. ${S(g)} hat ${FEATURES[g]}.`, `In the flow chart these ${['', '', 'two', 'three', 'four'][way.length]} answers lead to ${S(g)}; it asks no further guiding questions on this path. ${S(g)} has ${FEATURES[g]}.`),
      notes: 'flowchart', app: `#m=group&g=${g}`,
      source: t('Skript, Abschn. 8.2 und 8.3, Abb. 8.1; Symmetrieelemente aus den Daten der App', 'Notes, sec. 8.2 and 8.3, Fig. 8.1; symmetry elements from the data of the app'),
    };
  },
} satisfies Generator;

export const GENERATORS: Generator[] = [DIAGRAM, POINT_GROUP, POSITION, STRUCTURE, BOND, TILING, SUBGROUP, PATTERN, COORDINATES, UNNAMED_GLIDES, SEQUENCE, KEY_QUESTIONS_GEN];
