// Erzeugte Experimente (crystallography-common#92): je Art viele Aufgaben aus den Daten der App, wie die Generatoren
// im Quiz. Die Aussagen rechnet die App mit denselben Funktionen wie die Darstellung; ein Test prüft sie für jeden
// Parameter (tests/ablauf.test.ts). Die festen Experimente stehen in src/hilfetexte.ts.
import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { PLANE_GROUPS } from './ebenengruppen.ts';
import { corePointOnPosition } from './kern.ts';
import { group, pos, orbit, mod1, elements } from './symmetrie.ts';
import { coordText } from './zustand.ts';
import { symbolHTML, posHTML } from './text.ts';

import type { Generated, Step } from 'kristallographie-gemeinsam/js/ablauf.ts';
import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';

/**
 * Ergebnis beim ersten Aufruf berechnen und merken (die Parameter erst bei Bedarf, nicht beim Laden).
 */
function once_<T>(f: () => T): () => T {
  let c: { v: T } | null = null;
  return () => (c ??= { v: f() }).v;
}

/** Werte für die freien Parameter einer Wyckoff-Lage: Brüche mit kleinem Nenner (die Adresse bleibt exakt). */
const VALUES = [5, 8, 10, 12].flatMap((n) => Array.from({ length: (n - 1) * (n - 1) }, (_, i) => [(1 + (i % (n - 1))) / n, (1 + Math.floor(i / (n - 1))) / n]));

/** Kartesische Koordinaten in Einheiten von a (hexagonal γ = 120°, sonst rechtwinklig mit b = a). */
const cart = (p: Vec2, hex: boolean): Vec2 => (hex ? [p[0] - p[1] / 2, p[1] * Math.sqrt(3) / 2] : [p[0], p[1]]);

/** Abstand zweier Punkte modulo Gitter. */
function distance(a: Vec2, b: Vec2, hex: boolean) {
  let best = Infinity;
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
    const [x, y] = cart([a[0] - b[0] + i, a[1] - b[1] + j], hex);
    best = Math.min(best, Math.hypot(x, y));
  }
  return best;
}

/**
 * Abstand eines Punkts von einer Linie und ihren Bildern unter dem Gitter (Punkt und Richtung in Zellkoordinaten).
 */
export function lineSpacing(r: Vec2, point: Vec2, direction: Vec2, hex: boolean) {
  const [dx, dy] = cart(direction, hex);
  let best = Infinity;
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
    const [ux, uy] = cart([r[0] - point[0] + i, r[1] - point[1] + j], hex);
    best = Math.min(best, Math.abs(ux * dy - uy * dx) / Math.hypot(dx, dy));
  }
  return best;
}

const ELEMENTS: Map<string, ReturnType<typeof elements>> = new Map();
/**
 * Wie gut die Bilder eines Punkts zu sehen sind: kleinster Abstand zweier Bilder an verschiedenen Stellen, zum
 * Rand der Zelle und zu den Drehpunkten und Spiegellinien, auf denen sie nicht liegen (gross: Fähnchen getrennt,
 * keines nahe einer Kante). Ein Punkt in allgemeiner Lage auf einer Gleitspiegellinie ist ausgeschlossen (-1): Er
 * sähe speziell aus. Gleitspiegellinien zählen sonst nicht, sie gehen ohnehin durch viele Stellen.
 */
function visibility(g: import('./symmetrie.ts').Group, p: Vec2) {
  const hex = g.data.system === 'hexagonal';
  let el = ELEMENTS.get(g.data.symbol);
  if (!el) { el = elements(g); ELEMENTS.set(g.data.symbol, el); }
  const b = orbit(g, p);
  const general = b.length === g.ordering;
  let m = Math.min(...b.flatMap((r) => [r[0], 1 - r[0], r[1], 1 - r[1]])) * 2;
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) m = Math.min(m, distance(b[i], b[j], hex));
  for (const r of b) {
    for (const d of el.drehpunkte) { const a = distance(r, d.punkt, hex); if (a > 1e-6) m = Math.min(m, 2 * a); }
    for (const l of el.lines) {
      const a = lineSpacing(r, l.punkt, l.richtung, hex);
      if (l.art === 'gleit') { if (general && a < 1e-6) return -1; continue; }
      if (a > 1e-6) m = Math.min(m, 2 * a);
    }
  }
  return m;
}

/** Unter diesem Wert zeigt die Aufgabe das Objekt halb so gross, damit sich die Fähnchen nicht decken. */
export const TIGHT = 0.3;

/**
 * Lagesymmetrie in Achse und Zahl der Spiegellinien (die Symbole sind orientiert, z. B. „.m.“, „2mm“, „4..“).
 */
export function posParts(symbol: string) {
  const s = symbol.replace(/\./g, '');
  const n = Math.max(1, ...[...s].filter((c) => /\d/.test(c)).map(Number));
  const mirror = [...s].filter((c) => c === 'm').length;
  // 4mm, 6mm: die Symbole nennen je Blickrichtung eine Sorte; durch den Punkt gehen n Spiegellinien
  const lines = !mirror ? 0 : n === 1 ? 1 : n === 2 ? 2 : n;
  return { n, lines, ordering: n * (lines ? 2 : 1) };
}

/** Ort des Objekts in Worten, nach seiner Lagesymmetrie. */
export function placeText(symbol: string) {
  const { n, lines } = posParts(symbol);
  if (n === 1) return lines ? t('auf einer Spiegellinie', 'on a mirror line') : t('in allgemeiner Lage, also auf keinem Symmetrieelement', 'at a general position, i.e. on no symmetry element');
  if (!lines) return t(`auf einem ${n}-zähligen Drehpunkt`, `on a ${n}-fold rotation point`);
  return t(`auf einem ${n}-zähligen Drehpunkt, durch den ${NUMBER[lines]} Spiegellinien gehen`, `on a ${n}-fold rotation point through which ${NUMBER[lines]} mirror lines pass`);
}

/** Zahlwörter wie im Skript („vier Spiegellinien“). */
const NUMBER = t(['keine', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs'], ['no', 'one', 'two', 'three', 'four', 'five', 'six']);

const POINTS: Map<string, { p: Vec2, value_: number } | null> = new Map();
/**
 * Punkt auf der Wyckoff-Lage b, dessen Bilder alle im Innern der Zelle liegen (nicht auf Kanten oder Ecken,
 * Entscheidung Thomas, 7.11.2026, #108), oder null, wenn die Lage keinen solchen Punkt hat (z. B. 0,0). Unter
 * den möglichen der am besten sichtbare (sichtbarkeit), mit seinem Wert.
 * @param id Ebenengruppe @param b Buchstabe
 */
export function pointInside(id: string, b: string) {
  const key = `${id}:${b}`;
  const there = POINTS.get(key);
  if (there !== undefined) return there;
  const g = group(id);
  let best: { p: Vec2, value_: number } | null = null;
  const seen = new Set();
  for (const q of VALUES) {
    const p = (corePointOnPosition(id, b, (q as Vec2)).map(mod1) as Vec2);
    const k = p.map((c) => c.toFixed(6)).join();
    if (seen.has(k)) continue;
    seen.add(k);
    if (pos(g, p).letter !== b || !orbit(g, p).every((r) => r.every((c) => c > 1e-6))) continue;
    const v = visibility(g, p);
    if (v >= 0 && (!best || v > best.value_ + 1e-9)) best = { p, value_: v };
  }
  POINTS.set(key, best);
  return best;
}

/**
 * Kann die Lage einen Punkt mit allen Bildern im Innern haben? Genau dann nicht, wenn eine Koordinate fest 0 ist
 * (z. B. „0,y“, „x,0“, „1/2,0“): Modulo Gitter bleibt der Punkt dann auf dem Rand. Aus den Daten, ohne Rechnung.
 */
export const possibleInside = (w: { koord: string[] }) => !w.koord.some((k) => k.split(',').some((c) => c.trim() === '0'));

/** Adresse und Kenndaten zu einem Parameter (Gruppe:Buchstabe). */
export function foldnessData(param: string) {
  const [id, b] = param.split(':');
  const g = group(id);
  const { p, value_ } = (pointInside(id, b) as { p: Vec2, value_: number });
  const l = pos(g, p);
  return {
    id, b, p, value_, symbol: l.symbol, zaehligkeit: l.zaehligkeit, ordering: g.ordering,
    zentriert: g.centr.length > 1, spots: orbit(g, p).length,
    hash: `#m=eg&g=${id}&x=${coordText(p[0])}&y=${coordText(p[1])}${value_ < TIGHT ? '&og=0.5' : ''}`,
  };
}

/** Frage zu Gruppe und Lagesymmetrie. */
const question = (id: string, symbol: string) => t(`In ${symbolHTML(id)} liegt das Objekt ${placeText(symbol)}. An wie vielen Stellen je Elementarzelle liegen seine Bilder?`, `In ${symbolHTML(id)} the object lies ${placeText(symbol)}. At how many sites per unit cell do its images lie?`);

/**
 * Parameter: jede Wyckoff-Lage jeder Ebenengruppe ausser p1, deren Bilder im Innern der Zelle liegen können;
 * Lagen mit gleichem Wortlaut der Frage nur einmal. Aus den Daten (schnell, die Liste braucht sie beim Zeichnen).
 */
export const FOLDNESS_PARAMS = once_((): string[] => {
  const seen = new Set();
  return PLANE_GROUPS.filter((e) => e.symbol !== 'p1').flatMap((e) => group(e.symbol).wyckoff.filter(possibleInside)
    .filter((w) => { const f = question(e.symbol, w.sym); if (seen.has(f)) return false; seen.add(f); return true; })
    .map((w) => `${e.symbol}:${w.b}`));
});

/**
 * Zwei Ablenker aus typischen Fehlern, ohne die richtige Zahl, jede höchstens einmal; nur Teiler der Zahl der
 * Operationen je Zelle (andere Zahlen sind unmöglich).
 */
function distractors(correct: number, n: number, cand: number[]) {
  const out: number[] = [];
  for (const x of cand) if (x !== correct && Number.isInteger(x) && x >= 1 && n % x === 0 && !out.includes(x) && out.length < 2) out.push(x);
  return out;
}

const an = (x: number) => (x === 1 ? t('an einer', 'at one') : t(`an ${x}`, `at ${x}`));

export const FOLDNESS: Generated = {
  id: 'zaehligkeit', modus: 'eg', kapitel: 6, titel: t('An wie vielen Stellen?', 'At how many sites?'),
  params: FOLDNESS_PARAMS,
  make(param) {
    const d = foldnessData(param);
    const k = posParts(d.symbol).ordering;
    // typische Fehler: Lage vergessen (alle Operationen), Ordnung der Lagesymmetrie, doppelt bzw. halb so viele
    const wrong = distractors(d.zaehligkeit, d.ordering, [d.ordering, k, d.zaehligkeit * 2, d.zaehligkeit / 2, 1]);
    const nums = [d.zaehligkeit, ...wrong].sort((a, b) => b - a);
    const per = d.zentriert ? t(' je Elementarzelle (mit der Zentrierung)', ' per unit cell (including the centring)') : t(' je Elementarzelle', ' per unit cell');
    const s: Step = {
      frage: question(d.id, d.symbol),
      guess: nums.map(an), richtig: nums.indexOf(d.zaehligkeit),
      action: { text: t('Objekt dorthin setzen', 'Put the object there'), hash: d.hash },
      observation: t(`${an(d.zaehligkeit).replace(/^an/, 'An')} Stelle${d.zaehligkeit === 1 ? '' : 'n'}.`, `${an(d.zaehligkeit).replace(/^at/, 'At')} site${d.zaehligkeit === 1 ? '' : 's'}.`),
      erklaerung: k === 1
        ? t(`Keine Operation ausser der Identität hält das Objekt fest; die ${d.ordering} Operationen${per} bringen es an ${d.ordering} verschiedene Stellen.`, `No operation other than the identity leaves the object in place; the ${d.ordering} operations${per} take it to ${d.ordering} different sites.`)
        : t(`Die Lagesymmetrie ${posHTML(d.symbol)} hat ${k} Operationen; sie halten das Objekt fest. Zähligkeit mal Ordnung der Lagesymmetrie ergibt die ${d.ordering} Operationen${per}: ${d.zaehligkeit} · ${k} = ${d.ordering}.`, `The site symmetry ${posHTML(d.symbol)} has ${k} operations; they leave the object in place. Multiplicity times order of the site symmetry gives the ${d.ordering} operations${per}: ${d.zaehligkeit} · ${k} = ${d.ordering}.`),
      skript: 'wyckoff',
    };
    return [s];
  },
};

/** Alle erzeugten Experimente. */
export const GENERATED = [FOLDNESS];
