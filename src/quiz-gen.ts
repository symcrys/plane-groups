// Erzeugte Fragen: aus den Daten der App, die schon getestet sind, mit sicherer richtiger Antwort.
// Ein Generator: { id, kapitel, stufen, status, params(stufe) → Parameter, make(param, stufe) → Frage }.
// Die Frage hat denselben Aufbau wie in quiz-bank.ts (ohne id, stufe, kapitel, status; die setzt quiz-core.ts).
// Bildangaben: Link-Adresse der App (Tafel A) oder „B#…“ (Tafel B, das Muster); siehe quiz-bild.ts.

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { EBENENGRUPPEN, SYSTEME as SYSTEMNAMEN, ebenengruppe } from './ebenengruppen.ts';
import { gruppe, punktAufLage, lage, elemente, art, gleichModGitter } from './symmetrie.ts';
import { koordText } from './zustand.ts';
import { symbolHTML } from './text.ts';
import { VORGABEN, vorgabe } from './vorgaben.ts';
import { OPERATIONEN, verknuepfe, istGruppe, nichtAbgeschlossen, teilmengen, untergruppen, symbolVon } from './punktoperationen.ts';
import { FLUSSDIAGRAMM } from './bestimmen.ts';

import type { Vec2, Mat2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Generator, Stufe, Status } from 'kristallographie-gemeinsam/js/quiz-core.ts';
import type { Op } from './symmetrie.ts';
import type { System, Wyckoff } from './ebenengruppen.ts';
import type { Vorgabe } from './vorgaben.ts';
import type { PG } from './punktoperationen.ts';
import type { Knoten, Leitfrage } from './bestimmen.ts';
/**
 * Element an gegebener Lage (Kap. 4): Spiegel- oder Gleitspiegellinie x = c bzw. y = c, Drehpunkt.
 */
export type ElementLage = { art: 'm' | 'g', achse: 'x' | 'y', c: number } | { art: '2', punkt: Vec2 };

const S = symbolHTML;
const ALLE = EBENENGRUPPEN.map((d) => d.symbol);

/** Was eine Ebenengruppe im Bild zeigt (für Hinweise zu Ablenkern). Geprüft gegen die Elemente der App (Test). */
export const MERKMALE: Record<string, string> = {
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

// Ablenker: zuerst die naheliegenden (VORZUG), dann gleiche Punktgruppe, gleiches System, Nachbarsysteme
const NACHBARN: Record<System, System[]> = { schiefwinklig: ['rechteckig'], rechteckig: ['schiefwinklig', 'quadratisch'], quadratisch: ['rechteckig'], hexagonal: ['rechteckig'] };
const VORZUG: Record<string, string[]> = {
  p6: ['p6mm', 'p3', 'p31m'], p6mm: ['p6', 'p3m1', 'p31m'], p3: ['p6', 'p3m1', 'p31m'],
  p4: ['p4mm', 'p4gm', 'p2'], p4mm: ['p4gm', 'p4', 'p2mm'], p4gm: ['p4mm', 'p4', 'p2gg'],
};
/** Drei andere Ebenengruppen als Ablenker für symbol (deterministisch), ohne die in ausser. */
export function gruppenAblenker(symbol: string, n: number = 3, ausser: readonly string[] = []) {
  const d = ebenengruppe(symbol);
  const andere = EBENENGRUPPEN.filter((x) => x.symbol !== symbol && !ausser.includes(x.symbol));
  const out: string[] = [];
  const nimm = (liste: import('./ebenengruppen.ts').Ebenengruppe[]) => { for (const x of liste) if (out.length < n && !out.includes(x.symbol)) out.push(x.symbol); };
  nimm(andere.filter((x) => (VORZUG[symbol] || []).includes(x.symbol)).sort((a, b) => VORZUG[symbol].indexOf(a.symbol) - VORZUG[symbol].indexOf(b.symbol)));
  nimm(andere.filter((x) => x.punktgruppe === d.punktgruppe));
  nimm(andere.filter((x) => x.system === d.system));
  for (const s of NACHBARN[d.system]) nimm(andere.filter((x) => x.system === s));
  return out;
}

const hinweisGruppe = (falsch: string) => t(`${S(falsch)} hätte ${MERKMALE[falsch]}.`, `${S(falsch)} would have ${MERKMALE[falsch]}.`);

// ------------------------------------------------------------------ Symmetriegerüst → Ebenengruppe
// Stufe 1: die gängigen Beispiele (auch pg, p2mg, p2gg); Stufe 2: Gruppen, die man erst mit den
// Blickrichtungen sicher unterscheidet (p3m1/p31m) oder deren Gerüst unübersichtlich ist (p4gm)
const STUFE2_DIAGRAMM = ['p3m1', 'p31m', 'p4gm'];
export const DIAGRAMM = {
  id: 'diagramm', kapitel: 5, stufen: [1, 2], status: 'geprüft',
  params: (s) => ALLE.filter((g) => (s === 2) === STUFE2_DIAGRAMM.includes(g)),
  make(g) {
    const ab = gruppenAblenker(g);
    return {
      typ: 'bild-text',
      lernziel: t('die beiden Diagramme einer Ebenengruppe in den International Tables lesen', 'to read the two diagrams of a plane group in the International Tables'),
      frage: t('Das Bild zeigt die Symmetrieelemente einer Elementarzelle wie im Diagramm der International Tables. Zu welcher Ebenengruppe gehört es?', 'The picture shows the symmetry elements of one unit cell as in the diagram of the International Tables. To which plane group does it belong?'),
      bild: `#m=eg&g=${g}&obj=0&farb=0`, bildAlt: t('Symmetriegerüst einer Elementarzelle', 'Symmetry diagram of one unit cell'),
      antworten: [g, ...ab].map(S),
      richtig: [0],
      hinweise: [null, ...ab.map(hinweisGruppe)],
      erklaerung: t(`${S(g)} hat ${MERKMALE[g]}.`, `${S(g)} has ${MERKMALE[g]}.`),
      skript: 'diagramme', app: `#m=eg&g=${g}`,
      quelle: 'International Tables for Crystallography, Vol. A (2006), Part 6',
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ Ebenengruppe → Punktgruppe, Kristallsystem
const SYSTEME: System[] = ['schiefwinklig', 'rechteckig', 'quadratisch', 'hexagonal'];
const pgHTML = (p: string) => p.replace(/m/g, '<i>m</i>');
/** Punktgruppe aus dem Symbol nach der Regel des Skripts (Abschn. 5.4): Zellbuchstabe weg, g → m, Einsen weg. */
export function punktgruppeAusSymbol(symbol: string) {
  const r = symbol.slice(1).replace(/g/g, 'm');
  return r === '1' ? '1' : r.replace(/1/g, '');
}
/** Kristallsystem aus der Punktgruppe: höchste Zähligkeit, sonst Spiegellinien. */
export function systemAusPunktgruppe(pg: string) {
  if (/^[36]/.test(pg)) return 'hexagonal';
  if (pg.startsWith('4')) return 'quadratisch';
  return pg.includes('m') ? 'rechteckig' : 'schiefwinklig';
}
const SYSTEM_GRUND: Record<string, string> = {
  hexagonal: t('ein 3- oder 6-zähliger Drehpunkt verlangt <i>a</i> = <i>b</i> und γ = 120°', 'a 3- or 6-fold rotation point requires <i>a</i> = <i>b</i> and γ = 120°'),
  quadratisch: t('ein 4-zähliger Drehpunkt verlangt <i>a</i> = <i>b</i> und γ = 90°', 'a 4-fold rotation point requires <i>a</i> = <i>b</i> and γ = 90°'),
  rechteckig: t('Spiegel- oder Gleitspiegellinien ohne 3-, 4- oder 6-zählige Drehpunkte verlangen nur γ = 90°', 'mirror or glide lines without 3-, 4- or 6-fold rotation points require only γ = 90°'),
  schiefwinklig: t('ohne Spiegel- und Gleitspiegellinien und ohne 3-, 4- oder 6-zählige Drehpunkte gibt es keine Bedingung an die Metrik', 'without mirror and glide lines and without 3-, 4- or 6-fold rotation points there is no condition on the metric'),
};
const PG_TEXT: Record<string, string> = {
  1: t('keine Symmetrie ausser der Identität', 'no symmetry except the identity'), 2: t('nur einen 2-zähligen Drehpunkt', 'only one 2-fold rotation point'), m: t('nur eine Spiegellinie', 'only one mirror line'),
  '2mm': t('einen 2-zähligen Drehpunkt mit zwei Spiegellinien', 'a 2-fold rotation point with two mirror lines'), 4: t('einen 4-zähligen Drehpunkt ohne Spiegellinien', 'a 4-fold rotation point without mirror lines'),
  '4mm': t('einen 4-zähligen Drehpunkt mit vier Spiegellinien', 'a 4-fold rotation point with four mirror lines'), 3: t('einen 3-zähligen Drehpunkt ohne Spiegellinien', 'a 3-fold rotation point without mirror lines'),
  '3m': t('einen 3-zähligen Drehpunkt mit drei Spiegellinien', 'a 3-fold rotation point with three mirror lines'), 6: t('einen 6-zähligen Drehpunkt ohne Spiegellinien', 'a 6-fold rotation point without mirror lines'),
  '6mm': t('einen 6-zähligen Drehpunkt mit sechs Spiegellinien', 'a 6-fold rotation point with six mirror lines'),
};
// Ablenker je Punktgruppe: zuerst dieselbe ohne Spiegellinien bzw. mit, dann Nachbarn
const PG_ABLENKER: Record<string, string[]> = {
  1: ['2', 'm', '2mm'], 2: ['1', 'm', '2mm'], m: ['1', '2', '2mm'], '2mm': ['2', 'm', '4mm'], 4: ['2', '4mm', '6'],
  '4mm': ['4', '2mm', '6mm'], 3: ['6', '3m', '2'], '3m': ['3', '6mm', '2mm'], 6: ['3', '6mm', '4'], '6mm': ['6', '3m', '4mm'],
};
const ohneSpiegel = (p: string) => p.replace(/m/g, '') || '1';
/** Weg vom Symbol zur Punktgruppe, nur mit den Schritten, die das Symbol braucht. */
export function regelPunktgruppe(symbol: string) {
  const einsen = /1/.test(symbol.slice(1)) && symbol !== 'p1';
  const g = symbol.includes('g');
  if (!einsen && !g) return t(`Für ${S(symbol)} lässt man nur den Zellbuchstaben weg.`, `For ${S(symbol)} one drops only the cell letter.`);
  return t(`Für ${S(symbol)} lässt man den Zellbuchstaben${einsen ? ' und die 1' : ''} weg${g ? ' und liest <i>g</i> als <i>m</i>' : ''}.`, `For ${S(symbol)} one drops the cell letter${einsen ? ' and the 1' : ''}${g ? ' and reads <i>g</i> as <i>m</i>' : ''}.`);
}
/** Typischer Fehler hinter einer falschen Punktgruppe. */
function hinweisPunktgruppe(symbol: string, richtig: string, falsch: string) {
  if (falsch === ohneSpiegel(richtig)) {
    return symbol.includes('g')
      ? t('Das wäre die Punktgruppe ohne Spiegellinien. Ein <i>g</i> im Symbol zählt für die Punktgruppe wie ein <i>m</i>: Ohne ihre Verschiebung ist die Gleitspiegelung eine Spiegelung.', 'That would be the point group without mirror lines. A <i>g</i> in the symbol counts for the point group like an <i>m</i>: without its shift the glide reflection is a reflection.')
      : t('Das wäre die Punktgruppe ohne Spiegellinien. Jedes <i>m</i> im Symbol gehört auch zur Punktgruppe.', 'That would be the point group without mirror lines. Every <i>m</i> in the symbol also belongs to the point group.');
  }
  return t(`Die Punktgruppe ${pgHTML(falsch)} hat ${PG_TEXT[falsch]}. ${regelPunktgruppe(symbol)}`, `The point group ${pgHTML(falsch)} has ${PG_TEXT[falsch]}. ${regelPunktgruppe(symbol)}`);
}
export const PUNKTGRUPPE = {
  id: 'punktgruppe', kapitel: 5, stufen: [1], status: 'geprüft',
  params: () => ALLE.flatMap((g) => [`${g}:pg`, `${g}:sys`]),
  make(param) {
    const [g, art] = param.split(':');
    const d = ebenengruppe(g);
    if (art === 'sys') {
      const ab = SYSTEME.filter((x) => x !== d.system);
      return {
        typ: 'einfach',
        lernziel: t('zu einer Ebenengruppe die Punktgruppe und das Kristallsystem angeben', 'to give the point group and the crystal system of a plane group'),
        frage: t(`Zu welchem Kristallsystem gehört die Ebenengruppe ${S(g)}?`, `To which crystal system does the plane group ${S(g)} belong?`),
        antworten: [d.system, ...ab].map((x) => SYSTEMNAMEN[x].name),
        richtig: [0],
        hinweise: [null, ...ab.map((x) => t(`Im ${x}en System gilt: ${SYSTEM_GRUND[x]}. Die Punktgruppe von ${S(g)} ist aber ${pgHTML(d.punktgruppe)}; ${SYSTEM_GRUND[d.system]}.`, `In the ${SYSTEMNAMEN[x].name} system, ${SYSTEM_GRUND[x]}. But the point group of ${S(g)} is ${pgHTML(d.punktgruppe)}; ${SYSTEM_GRUND[d.system]}.`))],
        erklaerung: t(`Die Punktgruppe von ${S(g)} ist ${pgHTML(d.punktgruppe)}; ${SYSTEM_GRUND[d.system]}. Die Symmetrie erzwingt die Metrik, nicht umgekehrt.`, `The point group of ${S(g)} is ${pgHTML(d.punktgruppe)}; ${SYSTEM_GRUND[d.system]}. The symmetry forces the metric, not the other way round.`),
        skript: 'punktgruppe-system', app: `#m=eg&g=${g}`,
        quelle: t('Borchardt-Ott & Sowa (2018), Abschn. 10.2, Tab. 10.1', 'Borchardt-Ott & Sowa (2018), sec. 10.2, Table 10.1'),
      };
    }
    const r = d.punktgruppe;
    const ab = PG_ABLENKER[r];
    return {
      typ: 'einfach',
      lernziel: t('zu einer Ebenengruppe die Punktgruppe und das Kristallsystem angeben', 'to give the point group and the crystal system of a plane group'),
      frage: t(`Welche Punktgruppe hat die Ebenengruppe ${S(g)}?`, `Which point group does the plane group ${S(g)} have?`),
      antworten: [r, ...ab].map(pgHTML),
      richtig: [0],
      hinweise: [null, ...ab.map((p) => hinweisPunktgruppe(g, r, p))],
      erklaerung: `${regelPunktgruppe(g).slice(0, -1)}: ${S(g)} → ${pgHTML(r)}.`,
      skript: 'punktgruppe-system', app: `#m=eg&g=${g}`,
      quelle: t('Borchardt-Ott & Sowa (2018), Abschn. 10.2, Tab. 10.1', 'Borchardt-Ott & Sowa (2018), sec. 10.2, Table 10.1'),
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ Lage: Zähligkeit und Lagesymmetrie
// Stufe 1: primitive symmorphe Gruppen, deren Lagen Skript Kap. 6 ausführlich zeigt; Stufe 2: die übrigen (zentriert, nichtsymmorph)
const GRUND = ['p2mm', 'p4mm', 'p6mm'];
/** Punkt auf der Wyckoff-Lage b (mit festen Werten für freie Parameter) und die Lage, wie die App sie bestimmt. */
export function lagePunkt(symbol: string, b: string) {
  const g = gruppe(symbol);
  const p = punktAufLage(g, b, [0.137, 0.291]);
  return { g, p, l: lage(g, p) };
}
/** Ordnung einer Lagesymmetrie aus dem orientierten Symbol: n-zähliger Drehpunkt mit Spiegellinien hat 2n, ohne n; m allein 2. */
const ordnung = (sym: string) => {
  const s = sym.replace(/\./g, '');
  const n = Number(s.match(/^\d/)?.[0] ?? 1);
  const m = (s.match(/m/g) || []).length;
  return m ? (n === 1 ? 2 : 2 * n) : n;
};
// Lagesymmetrie als Punktgruppe (ohne die Punkte des orientierten Symbols, Skript Abschn. 6.2)
const symHTML = (sym: string) => (sym.replace(/\./g, '') || '1').replace(/m/g, '<i>m</i>');
export const LAGE = {
  id: 'lage', kapitel: 6, stufen: [1, 2], status: 'geprüft',
  params: (s) => EBENENGRUPPEN.filter((d) => (s === 1) === GRUND.includes(d.symbol))
    .flatMap((d) => {
      // je Gruppe nur eine Lage je Paar aus Zähligkeit und Lagesymmetrie (sonst gleiche Fragen)
      const gesehen = new Set();
      return gruppe(d.symbol).wyckoff.filter((w) => {
        const k = `${w.n}|${w.sym.replace(/\./g, '')}`;
        if (w.sym === '1' || gesehen.has(k)) return false;
        gesehen.add(k);
        return true;
      }).map((w) => `${d.symbol}:${w.b}`);
    }),
  make(param) {
    const [symbol, b] = param.split(':');
    const d = gruppe(symbol);
    const { p, l } = lagePunkt(symbol, b);
    const w = (d.wyckoff.find((x) => x.b === b) as Wyckoff); // b stammt aus params()
    const N = d.wyckoff[0].n;
    const text = (n: number, sym: string) => t(`Zähligkeit ${n}, Lagesymmetrie ${symHTML(sym)}`, `Multiplicity ${n}, site symmetry ${symHTML(sym)}`);
    const richtig = text(w.n, w.sym);
    const kand: [number, string, string][] = [];
    // allgemeine Lage; Zähligkeit falsch (Lagesymmetrie richtig); andere spezielle Lagen derselben Gruppe
    kand.push([N, '1', t(`So wäre es in allgemeiner Lage. Das Fähnchen liegt aber auf ${/[2-6]/.test(w.sym) ? 'einem Drehpunkt' : 'einer Spiegellinie'}; dort fallen Kopien zusammen.`, `That would be the case in the general position. But the flag lies on ${/[2-6]/.test(w.sym) ? 'a rotation point' : 'a mirror line'}; copies coincide there.`)]);
    const nFalsch = w.n * 2 < N ? w.n * 2 : w.n / 2;
    if (Number.isInteger(nFalsch) && nFalsch !== w.n) kand.push([nFalsch, w.sym, t(`Zähligkeit × Ordnung der Lagesymmetrie muss die Zähligkeit der allgemeinen Lage ergeben, hier ${N}.${symbol.startsWith('c') ? ' In der zentrierten Zelle verdoppelt die Zentrierung (0,&nbsp;0)+ (½,&nbsp;½)+ jede Lage.' : ''}`, `Multiplicity × order of the site symmetry must give the multiplicity of the general position, here ${N}.${symbol.startsWith('c') ? ' In the centred cell the centring (0,&nbsp;0)+ (½,&nbsp;½)+ doubles every position.' : ''}`)]);
    for (const x of d.wyckoff) if (x.sym !== '1' && x.b !== b) kand.push([x.n, x.sym, t(`So wäre es auf einer Lage mit der Lagesymmetrie ${symHTML(x.sym)}. Entscheidend ist, welche Drehpunkte und Spiegellinien durch den markierten Punkt gehen.`, `That would be the case on a position with the site symmetry ${symHTML(x.sym)}. What matters is which rotation points and mirror lines pass through the marked point.`)]);
    // Reserve: Lagesymmetrie 1 bei richtiger Zähligkeit; richtige Lagesymmetrie bei Zähligkeit der allgemeinen Lage
    kand.push([w.n, '1', t('Lagesymmetrie 1 hat nur die allgemeine Lage. Hier geht ein Drehpunkt oder eine Spiegellinie durch den markierten Punkt.', 'Only the general position has site symmetry 1. Here a rotation point or a mirror line passes through the marked point.')]);
    kand.push([N, w.sym, t(`Auf einer Lage mit der Lagesymmetrie ${symHTML(w.sym)} fallen Kopien zusammen; die Zähligkeit ist deshalb kleiner als die der allgemeinen Lage.`, `On a position with the site symmetry ${symHTML(w.sym)} copies coincide; the multiplicity is therefore smaller than that of the general position.`)]);
    const ab: { t: string, h: string }[] = [];
    for (const [n, sym, h] of kand) {
      const t = text(n, sym);
      if (t !== richtig && !ab.some((a) => a.t === t) && ab.length < 3) ab.push({ t, h });
    }
    return {
      typ: 'bild-text',
      lernziel: t('allgemeine und spezielle Lagen unterscheiden und für eine Lage Zähligkeit, Lagesymmetrie und Freiheitsgrade angeben', 'to distinguish general and special positions and to give multiplicity, site symmetry and degrees of freedom of a position'),
      frage: t(`Das markierte Fähnchen (gestrichelter Kreis) sitzt auf einer speziellen Lage der Ebenengruppe ${S(symbol)}. Welche Zähligkeit und welche Lagesymmetrie hat diese Lage?`, `The marked flag (dashed circle) sits on a special position of the plane group ${S(symbol)}. Which multiplicity and which site symmetry does this position have?`),
      bild: `#m=eg&g=${symbol}&x=${koordText(p[0])}&y=${koordText(p[1])}`, bildAlt: t(`Elementarzelle von ${symbol} mit einem Fähnchen auf einer speziellen Lage`, `Unit cell of ${symbol} with a flag on a special position`),
      antworten: [richtig, ...ab.map((a) => a.t)],
      richtig: [0],
      hinweise: [null, ...ab.map((a) => a.h)],
      erklaerung: t(`Das Fähnchen liegt auf der Wyckoff-Lage ${w.n}<i>${w.b}</i> mit der Lagesymmetrie ${symHTML(w.sym)}. Die allgemeine Lage hat die Zähligkeit ${N}; ${N} = ${w.n} × ${ordnung(w.sym)}.`, `The flag lies on the Wyckoff position ${w.n}<i>${w.b}</i> with the site symmetry ${symHTML(w.sym)}. The general position has the multiplicity ${N}; ${N} = ${w.n} × ${ordnung(w.sym)}.`),
      skript: 'wyckoff', app: `#m=eg&g=${symbol}&x=${koordText(p[0])}&y=${koordText(p[1])}`,
      quelle: 'International Tables for Crystallography, Vol. A (2006), Part 6',
      // für den Test: die App bestimmt an diesem Punkt genau diese Lage
      pruefung: { symbol, buchstabe: l.buchstabe }, // ohne art: die Fragenliste zeigt „ja“
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ Struktur (Vorgabe) → Ebenengruppe
/**
 * Generator: Vorgaben der genannten Gruppen (ohne die in ohne) → Ebenengruppe; Ablenker ohne die in ausser.
 */
function strukturGenerator({ id, kapitel, gruppen, ohne = [], ausser = [], frage, bindungen = false, zoom = () => 1, lernziel, skript, stufen = [2], status = 'geprüft', zusatz = {} }: { id: string, kapitel: number, gruppen: string[], ohne?: string[], ausser?: string[], frage: string, bindungen?: boolean,
  zoom?: (vid: string) => number, lernziel: string, skript: string, stufen?: Stufe[], status?: Status,
  zusatz?: Record<string, string> }): Generator {
  const vorgaben = VORGABEN.filter((v) => gruppen.includes(v.gruppe) && !ohne.includes(v.id));
  return {
    id, kapitel, stufen, status,
    params: () => vorgaben.map((v) => v.id),
    make(vid) {
      const v = (vorgaben.find((x) => x.id === vid) as Vorgabe); // vid stammt aus params()
      const g = v.erwartet;
      const ab = gruppenAblenker(g, 3, ausser);
      const zz = zoom(vid) === 1 ? '' : `&zoomB=${zoom(vid)}`; // Vergrösserung des Musters (Tafel B), auch im App-Link
      return {
        typ: 'bild-text',
        lernziel,
        frage,
        bild: `B#m=struktur&v=${vid}${bindungen ? '' : '&sbind=0'}${zz}`, bildAlt: t('Periodisches Muster mit hervorgehobener Elementarzelle', 'Periodic pattern with highlighted unit cell'),
        antworten: [g, ...ab].map(S),
        richtig: [0],
        hinweise: [null, ...ab.map(hinweisGruppe)],
        erklaerung: t(`Das Muster hat ${S(g)}: ${MERKMALE[g]}.${zusatz[vid] ? ` ${zusatz[vid]}` : ''}`, `The plane group of the pattern is ${S(g)}: ${MERKMALE[g]}.${zusatz[vid] ? ` ${zusatz[vid]}` : ''}`),
        skript, app: `#m=struktur&v=${vid}${zz}`,
        quelle: t('Symmetriebestimmung der App (Vorgaben im Modus „Gitter und Basis“)', 'Symmetry determination of the app (presets in the mode “Lattice and basis”)'),
      };
    },
  };
}
export const STRUKTUR = strukturGenerator({
  id: 'struktur', kapitel: 3,
  gruppen: ['Bravais-Gitter', 'Dreiecksbeispiel', '2D-Materialien', 'Künstliches Spin-Eis'],
  // Gleitspiegellinien kommen erst in Kap. 4, p3m1 und p31m unterscheidet erst Kap. 5
  ohne: ['dreieck2', 'dreieck3', 'asi-pinwheel'],
  ausser: ['pg', 'p2mg', 'p2gg', 'p4gm', 'p31m'],
  frage: t('Welche Ebenengruppe hat das Muster? Hervorgehoben ist eine Elementarzelle; gleiche Farbe und Form heissen gleiches Motiv.', 'Which plane group does the pattern have? One unit cell is highlighted; the same colour and shape mean the same motif.'),
  // Motive gross genug: Gitter etwas, Strukturen deutlich vergrössert; das dichte Kagome-Spin-Eis nicht
  zoom: (vid) => ((vorgabe(vid) as Vorgabe).gruppe === 'Bravais-Gitter' ? 1.25 : vid === 'asi-kagome' ? 1 : 1.6),
  lernziel: t('die Symmetrie eines Musters aus Gitter und Motiv bestimmen und begründen, warum das Motiv die Symmetrie des Gitters nur erniedrigen kann', 'to determine the symmetry of a pattern from lattice and motif and to explain why the motif can only lower the symmetry of the lattice'),
  skript: 'gitter-und-motiv',
});
export const VERBAND = strukturGenerator({
  id: 'verband', kapitel: 7,
  gruppen: ['Mauerwerk und Pflaster'],
  frage: t('Welche Ebenengruppe hat der Verband? Alle Steine sind gleich; hervorgehoben ist eine Elementarzelle.', 'Which plane group does the bond pattern have? All bricks are identical; one unit cell is highlighted.'),
  lernziel: t('an Mauerwerk und Pflaster zeigen, wie der Versatz der Reihen die Symmetrie ändert, und die Ebenengruppen der Beispiele im Bild nachvollziehen', 'to show with brickwork and paving how the offset of the rows changes the symmetry, and to follow the plane groups of the examples in the picture'),
  skript: 'mauerwerk',
  // Die konventionelle Zelle ist hier zufällig quadratisch; das verleitet zu p4…
  zusatz: { laeufer: t('Die hervorgehobene Zelle ist zufällig quadratisch; das Muster hat aber keine 4-zählige Drehung, das Gitter ist deshalb rechteckig zentriert.', 'The highlighted cell happens to be square; but the pattern has no 4-fold rotation, so the lattice is rectangular centred.') },
});

export const PARKETT = strukturGenerator({
  id: 'parkett', kapitel: 7,
  gruppen: ['Archimedische Parkettierungen'],
  bindungen: true,
  frage: t('Welche Ebenengruppe hat die Parkettierung? Hervorgehoben ist eine Elementarzelle.', 'Which plane group does the tiling have? One unit cell is highlighted.'),
  lernziel: t('Parkettierungen aus regelmässigen Vielecken beschreiben und ihre Symmetrie angeben', 'to describe tilings of regular polygons and to give their symmetry'),
  skript: 'fliesen',
  stufen: [3], // Abschnitt „Fliesen und die Alhambra“ ist Vertiefung
  status: 'geprüft',
});

// ------------------------------------------------------------------ Untergruppen der Punktgruppen (Kap. 4)
// Operationen und Verknüpfungen aus punktoperationen.ts (Test: Gruppentafel 3m = Tafel im Skript).
// Ohne 2mm und ohne die Untergruppen m: Jede Menge {1, X} mit X ∘ X = 1 ist eine Gruppe; die richtige
// Antwort wäre dort die einzige zweielementige Menge mit der Identität.
const PG_REIHE: PG[] = ['4', '3m', '4mm', '6', '6mm'];
const BILD_PG: Record<string, string> = { '3m': 'skizze:3m', '4mm': 'skizze:4mm', '6mm': 'skizze:6mm' };
export const mengeHTML = (pg: PG, s: readonly number[]) => `{${s.map((i) => OPERATIONEN[pg][i].html).join(', ')}}`;
const zusammensetzung = (pg: PG, s: readonly number[]) => { const d = s.filter((i) => OPERATIONEN[pg][i].art === 'd').length; return [d, s.length - d]; };
const symDiff = (x: readonly number[], y: readonly number[]) => x.filter((i) => !y.includes(i)).length + y.filter((i) => !x.includes(i)).length;

/**
 * Drei Teilmengen, die keine Gruppen sind, möglichst ähnlich zur Untergruppe t und untereinander
 * verschieden. Die richtige Antwort soll sich nicht durch eine äussere Eigenschaft verraten: Für
 * Grösse, Zahl der Spiegelungen und „enthält die Identität“ hat möglichst ein Ablenker denselben Wert.
 */
export function untergruppenAblenker(pg: PG, t: number[]): number[][] {
  const n = OPERATIONEN[pg].length;
  const [td, tm] = zusammensetzung(pg, t);
  const merkmale = (s: number[]) => [s.length, zusammensetzung(pg, s)[1], s.includes(0)];
  const mt = merkmale(t);
  const kand = teilmengen(n, 2, n - 1).filter((s) => !istGruppe(pg, s));
  const gewaehlt: number[][] = [];
  const kleiner = (x: number[], y: number[]) => { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false; };
  while (gewaehlt.length < 3) {
    const offen = mt.map((v, i) => !gewaehlt.some((g) => merkmale(g)[i] === v));
    let best: number[] | null = null;
    let bestKey: number[] | null = null;
    for (const s of kand) {
      if (gewaehlt.includes(s)) continue;
      const [d, m] = zusammensetzung(pg, s);
      const neu = merkmale(s).filter((v, i) => offen[i] && v === mt[i]).length;
      const vielfalt = gewaehlt.length ? Math.min(...gewaehlt.map((g) => symDiff(g, s))) : 0;
      const key = [-neu, Math.abs(s.length - t.length), s.includes(0) ? 0 : 1, Math.abs(d - td) + Math.abs(m - tm), -Math.min(vielfalt, 2), symDiff(s, t)];
      if (!bestKey || kleiner(key, bestKey)) { best = s; bestKey = key; }
    }
    gewaehlt.push((best as number[])); // es gibt genug Teilmengen, die keine Gruppe sind
  }
  return gewaehlt;
}

/** Warum die Menge keine Gruppe ist (Text mit HTML). */
export function untergruppenHinweis(pg: PG, s: number[]) {
  const o = OPERATIONEN[pg];
  if (!s.includes(0)) {
    for (const a of s) for (const b of s) if (verknuepfe(pg, a, b) === 0) return t(`Es fehlt die Identität: ${o[a].html} ∘ ${o[b].html} = 1 liegt nicht in der Menge.`, `The identity is missing: ${o[a].html} ∘ ${o[b].html} = 1 is not in the set.`);
    return t('Es fehlt die Identität 1; jede Gruppe enthält sie.', 'The identity 1 is missing; every group contains it.');
  }
  const [a, b] = (nichtAbgeschlossen(pg, s) as [number, number]); // enthält die Identität, ist aber keine Gruppe
  return t(`${o[a].html} ∘ ${o[b].html} = ${o[verknuepfe(pg, a, b)].html} liegt nicht in der Menge.`, `${o[a].html} ∘ ${o[b].html} = ${o[verknuepfe(pg, a, b)].html} is not in the set.`);
}

export const UNTERGRUPPE = {
  id: 'untergruppe', kapitel: 4, stufen: [1], status: 'geprüft',
  // je Punktgruppe eine Frage je Art von Untergruppe (z. B. nur eine der beiden Untergruppen 2mm von 4mm)
  params: () => PG_REIHE.flatMap((pg) => {
    const gesehen = new Set();
    // in 4mm und 6mm ohne die Drehgruppen 2 und 3: dieselbe Frage wie in 4 und 6
    const nurDrehungen = (s: number[]) => zusammensetzung(pg, s)[1] === 0 && s.length < zusammensetzung(pg, OPERATIONEN[pg].map((_, i) => i))[0];
    return untergruppen(pg)
      .filter((s) => symbolVon(pg, s) !== 'm' && !(pg.endsWith('mm') && nurDrehungen(s)))
      .filter((s) => !gesehen.has(symbolVon(pg, s)) && gesehen.add(symbolVon(pg, s)))
      .map((s) => `${pg}:${s.join('.')}`);
  }),
  make(param) {
    const [pgText, liste] = param.split(':');
    const pg = (pgText as PG); // aus params()
    const teil = liste.split('.').map(Number);
    const ab = untergruppenAblenker(pg, teil);
    const o = OPERATIONEN[pg];
    // ein Beispiel für die Abgeschlossenheit: zwei Operationen ausser der Identität
    const x = teil.filter((i) => i !== 0);
    const [a, b] = x.length > 1 ? [x[1], x[0]] : [x[0], x[0]];
    const bild = BILD_PG[pg];
    return {
      typ: bild ? 'bild-text' : 'einfach',
      lernziel: t('die Gruppentafel einer Punktgruppe lesen und aufstellen', 'to read and set up the multiplication table of a point group'),
      frage: t(`Welche Teilmenge der Punktgruppe ${pgHTML(pg)} ist selbst eine Gruppe (eine Untergruppe)?${bild ? ' Das Bild zeigt die Bezeichnungen der Operationen.' : ''}`, `Which subset of the point group ${pgHTML(pg)} is itself a group (a subgroup)?${bild ? ' The picture shows the labels of the operations.' : ''}`),
      ...(bild ? { bild, bildAlt: t(`Punktgruppe ${pg} mit den Bezeichnungen der Spiegellinien`, `Point group ${pg} with the labels of the mirror lines`) } : {}),
      antworten: [teil, ...ab].map((s) => mengeHTML(pg, s)),
      richtig: [0],
      hinweise: [null, ...ab.map((s) => untergruppenHinweis(pg, s))],
      erklaerung: t(`Die Menge enthält die Identität, und jede Verknüpfung zweier ihrer Operationen liegt wieder in ihr, zum Beispiel ${o[a].html} ∘ ${o[b].html} = ${o[verknuepfe(pg, a, b)].html}. Sie bildet die Punktgruppe ${pgHTML(symbolVon(pg, teil))}.`, `The set contains the identity, and every composition of two of its operations lies in it again, for example ${o[a].html} ∘ ${o[b].html} = ${o[verknuepfe(pg, a, b)].html}. It forms the point group ${pgHTML(symbolVon(pg, teil))}.`),
      skript: 'verknuepfung',
      quelle: t('Skript, Abschn. 4.4, Abb. 4.4 und 4.5', 'Notes, sec. 4.4, Figs. 4.4 and 4.5'),
      pruefung: { art: 'untergruppe', pg, menge: teil },
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ Muster → Ebenengruppe (Kap. 5)
// Nach Borchardt-Ott, Aufg. 10.1 („nach Kockel“): das Muster aus Fähnchen ohne Symmetrieelemente,
// die Elementarzelle hervorgehoben. Spiegelbildliche Fähnchen haben eine andere Farbe (wie in der App).
// Lage des Fähnchens je Gruppe: allgemeine Lage mit möglichst grossem Abstand zwischen den Kopien
// (Raster 1/40, gesucht mit bahn() aus symmetrie.ts). Wo die Kopien trotzdem eng liegen, ist das
// Fähnchen kleiner (MUSTER_GROESSE, Link „og“), damit sich die Fähnchen nicht überdecken.
const NUR_DREHUNG = ['p1', 'p2', 'p3', 'p4', 'p6'];
const DREH_ABLENKER: Record<string, string[]> = { p1: ['p2', 'p3', 'p4'], p2: ['p1', 'p4', 'p6'], p3: ['p6', 'p1', 'p2'], p4: ['p2', 'p6', 'p3'], p6: ['p3', 'p2', 'p4'] };
const MUSTER_GROESSE: Record<string, number> = { p1: 1, p2: 1, pg: 1, p2gg: 1, p3: 1, p6mm: 0.5 };
const MUSTER_ZOOM: Record<string, number> = { p6mm: 1.7 };
const MUSTER_PUNKT: Record<string, Vec2> = {
  p1: [0.1, 0.1], p2: [0.2, 0.275], pm: [0.25, 0.1], pg: [0.25, 0.1], cm: [0.25, 0.1], p2mm: [0.25, 0.2], p2mg: [0.5, 0.2],
  p2gg: [0.25, 0.125], c2mm: [0.175, 0.125], p4: [0.2, 0.3], p4mm: [0.15, 0.35], p4gm: [0.25, 0.5],
  p3: [0.35, 0.35], p3m1: [0.325, 0.325], p31m: [0.2, 0.4], p6: [0.15, 0.425], p6mm: [0.125, 0.45],
};
export const MUSTER = {
  id: 'muster', kapitel: 5, stufen: [2], status: 'geprüft',
  // ohne p1: Dort sind alle Fähnchen nur verschoben, die Antwort liegt ohne Überlegen auf der Hand
  params: () => ALLE.filter((g) => g !== 'p1'),
  make(g) {
    // Ablenker derselben Art: Gruppen ohne Spiegel- und Gleitspiegellinien haben nur eine Fähnchenfarbe,
    // die übrigen zwei; so verrät die Farbe die Antwort nicht
    const ab = NUR_DREHUNG.includes(g) ? DREH_ABLENKER[g] : gruppenAblenker(g, 3, NUR_DREHUNG);
    const [x, y] = MUSTER_PUNKT[g];
    const og = MUSTER_GROESSE[g] ?? 0.7;
    const adr = `#m=eg&g=${g}&x=${x}&y=${y}${og === 1 ? '' : `&og=${og}`}`;
    return {
      typ: 'bild-text',
      lernziel: t('die beiden Diagramme einer Ebenengruppe in den International Tables lesen', 'to read the two diagrams of a plane group in the International Tables'),
      frage: t(`Das Bild zeigt ein Muster aus Fähnchen; hervorgehoben ist eine Elementarzelle${NUR_DREHUNG.includes(g) ? '' : ', spiegelbildliche Fähnchen haben die andere Farbe'}. Welche Ebenengruppe hat das Muster?`, `The picture shows a pattern of flags; one unit cell is highlighted${NUR_DREHUNG.includes(g) ? '' : ', mirror-image flags have the other colour'}. Which plane group does the pattern have?`),
      bild: `B${adr}&zoomB=${MUSTER_ZOOM[g] ?? 1.3}`, bildAlt: t('Muster aus Fähnchen mit hervorgehobener Elementarzelle', 'Pattern of flags with highlighted unit cell'),
      antworten: [g, ...ab].map(S),
      richtig: [0],
      hinweise: [null, ...ab.map(hinweisGruppe)],
      erklaerung: t(`Das Muster hat ${S(g)}: ${MERKMALE[g]}.`, `The plane group of the pattern is ${S(g)}: ${MERKMALE[g]}.`),
      skript: 'diagramme', app: `${adr}&mel=1`,
      quelle: t('Borchardt-Ott & Sowa (2018), Aufg. 10.1; Symmetrieelemente aus den Daten der App', 'Borchardt-Ott & Sowa (2018), Exercise 10.1; symmetry elements from the data of the app'),
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ Element an gegebener Lage → Koordinaten (Kap. 4)
// Nach Borchardt-Ott, Aufg. 10.2 b, d, l: In einer rechteckigen Zelle liegt ein Symmetrieelement an
// gegebener Stelle; gesucht sind die Koordinaten des Bildpunkts von (x, y) wie in den International Tables.
const BR: Record<number, string> = { 0: '0', 0.125: '⅛', 0.25: '¼', 0.375: '⅜', 0.5: '½', 0.75: '¾', 1: '1' };
const br = (v: number) => BR[Math.round(v * 1000) / 1000] ?? String(v);
const MX: Mat2 = [[-1, 0], [0, 1]];
const MY: Mat2 = [[1, 0], [0, -1]];
const ZWEI: Mat2 = [[-1, 0], [0, -1]];
/** Elemente: Spiegellinie oder Gleitspiegellinie x = c bzw. y = c, Drehpunkt (p, q). */
export const ELEMENTE_LAGE: Record<string, ElementLage> = {
  'm-x14': { art: 'm', achse: 'x', c: 0.25 },
  'm-y14': { art: 'm', achse: 'y', c: 0.25 },
  'g-x14': { art: 'g', achse: 'x', c: 0.25 },
  'g-y14': { art: 'g', achse: 'y', c: 0.25 },
  'g-x0': { art: 'g', achse: 'x', c: 0 },
  'g-y0': { art: 'g', achse: 'y', c: 0 },
  '2-1414': { art: '2', punkt: [0.25, 0.25] },
  '2-140': { art: '2', punkt: [0.25, 0] },
  '2-014': { art: '2', punkt: [0, 0.25] },
};
/** Operation { R, t } zum Element. */
export function elementOp(e: ElementLage): Op {
  if (e.art === '2') return { R: ZWEI, t: [2 * e.punkt[0], 2 * e.punkt[1]] };
  const gl = e.art === 'g' ? 0.5 : 0;
  return e.achse === 'x' ? { R: MX, t: [2 * e.c, gl] } : { R: MY, t: [gl, 2 * e.c] };
}
/** Das Element in Worten, wie es in der Zelle liegt. */
export function elementText(e: ElementLage) {
  if (e.art === '2') return t(`ein 2-zähliger Drehpunkt bei (${br(e.punkt[0])},&nbsp;${br(e.punkt[1])})`, `a 2-fold rotation point at (${br(e.punkt[0])},&nbsp;${br(e.punkt[1])})`);
  const linie = `<i>${e.achse}</i> = ${br(e.c)}`;
  return e.art === 'm' ? t(`eine Spiegellinie bei ${linie}`, `a mirror line at ${linie}`) : t(`eine Gleitspiegellinie bei ${linie} mit der Gleitkomponente ${e.achse === 'x' ? '<i>b</i>' : '<i>a</i>'}/2`, `a glide line at ${linie} with the glide component ${e.achse === 'x' ? '<i>b</i>' : '<i>a</i>'}/2`);
}
/** Koordinaten des Bildpunkts in der Schreibweise des Skripts, etwa x̄ + ½, y. */
export function koordHTML(op: Op) {
  const zeile = (r: Vec2, t: number) => {
    const v = r[0] !== 0 ? 'x' : 'y'; const c = r[0] !== 0 ? r[0] : r[1];
    const kern = c < 0 ? ov(v) : `<i>${v}</i>`;
    return Math.abs(t) < 1e-9 ? kern : `${kern} ${t < 0 ? '−' : '+'} ${br(Math.abs(t))}`;
  };
  return `${zeile(op.R[0], op.t[0])}, ${zeile(op.R[1], op.t[1])}`;
}
const ov = (v: string) => `<i><span class="ov">${v}</span></i>`;
/** Das Element einer Operation in Worten (nur Spiegelung, Gleitspiegelung mit halber Translation und Drehung um 180°). */
export function elementWort(op: Op) {
  const a = art(op);
  if (a.art === 'dreh' && a.n === 2) return t(`die Drehung um 180° um den Punkt (${br(a.punkt[0])},&nbsp;${br(a.punkt[1])})`, `the rotation by 180° about the point (${br(a.punkt[0])},&nbsp;${br(a.punkt[1])})`);
  if (a.art !== 'spiegel' && a.art !== 'gleit') return null;
  const linie = a.richtung[0] === 0 ? `<i>x</i> = ${br(a.punkt[0])}` : `<i>y</i> = ${br(a.punkt[1])}`;
  if (a.art === 'spiegel') return t(`die Spiegelung an der Linie ${linie}`, `the reflection in the line ${linie}`);
  const w = a.richtung[0] === 0 ? a.gleit[1] : a.gleit[0];
  if (Math.abs(Math.abs(w) - 0.5) > 1e-9) return null;
  return t(`die Gleitspiegelung an der Linie ${linie} mit der Gleitkomponente ${a.richtung[0] === 0 ? '<i>b</i>' : '<i>a</i>'}/2`, `the glide reflection in the line ${linie} with the glide component ${a.richtung[0] === 0 ? '<i>b</i>' : '<i>a</i>'}/2`);
}
/** Drei falsche Bildkoordinaten: Verschiebung nur einfach statt doppelt, Gleitanteil vertauscht, andere Operation. */
export function koordAblenker(e: ElementLage): Op[] {
  const op = elementOp(e);
  const kand: Op[] = [];
  if (e.art === '2') {
    kand.push({ R: ZWEI, t: [op.t[0] / 2, op.t[1] / 2] });
    kand.push({ R: MX, t: [...op.t] }, { R: MY, t: [...op.t] });
  } else {
    const senk = e.achse === 'x' ? 0 : 1; const entlang = 1 - senk;
    const halb: Vec2 = [...op.t]; halb[senk] /= 2; kand.push({ R: op.R, t: halb });
    const tausch: Vec2 = [...op.t]; tausch[entlang] = e.art === 'g' ? 0 : 0.5; kand.push({ R: op.R, t: tausch });
    kand.push({ R: ZWEI, t: [...op.t] });
    const andere: Vec2 = [op.t[0], op.t[1]]; andere.reverse(); kand.push({ R: e.achse === 'x' ? MY : MX, t: andere });
  }
  // Reserve: alle Spiegelungen, Gleitspiegelungen und Drehungen mit Verschiebungen 0, ¼, ½
  for (const R of [op.R, MX, MY, ZWEI]) for (const t0 of [0, 0.25, 0.5]) for (const t1 of [0, 0.25, 0.5]) kand.push({ R, t: [t0, t1] });
  const out: Op[] = [];
  for (const d of kand) {
    if (out.length === 3) break;
    if (gleichModGitter(d, op) || out.some((x) => gleichModGitter(x, d)) || !elementWort(d)) continue;
    out.push(d);
  }
  return out;
}
export const KOORDINATEN = {
  id: 'koordinaten', kapitel: 4, stufen: [2], status: 'geprüft',
  params: () => Object.keys(ELEMENTE_LAGE),
  make(id) {
    const e = ELEMENTE_LAGE[id];
    const op = elementOp(e);
    const ab = koordAblenker(e);
    let regel;
    if (e.art === '2') regel = t(`Bei der Drehung um 180° um (<i>p</i>,&nbsp;<i>q</i>) wird <i>x</i> zu −<i>x</i> + 2<i>p</i> und <i>y</i> zu −<i>y</i> + 2<i>q</i>; der Drehpunkt liegt in der Mitte zwischen Punkt und Bild.`, `Under the rotation by 180° about (<i>p</i>,&nbsp;<i>q</i>), <i>x</i> becomes −<i>x</i> + 2<i>p</i> and <i>y</i> becomes −<i>y</i> + 2<i>q</i>; the rotation point lies halfway between point and image.`);
    else {
      const [v, w] = e.achse === 'x' ? ['x', 'y'] : ['y', 'x'];
      regel = t(`Bei der Spiegelung an der Linie <i>${v}</i> = <i>c</i> wird <i>${v}</i> zu −<i>${v}</i> + 2<i>c</i>; die Linie liegt in der Mitte zwischen Punkt und Bild.${e.art === 'g' ? ` Die Gleitkomponente verschiebt zusätzlich entlang der Linie: <i>${w}</i> wird zu <i>${w}</i> + ½.` : ''}`, `Under the reflection in the line <i>${v}</i> = <i>c</i>, <i>${v}</i> becomes −<i>${v}</i> + 2<i>c</i>; the line lies halfway between point and image.${e.art === 'g' ? ` The glide component additionally shifts along the line: <i>${w}</i> becomes <i>${w}</i> + ½.` : ''}`);
    }
    return {
      typ: 'einfach',
      lernziel: t('eine Symmetrieoperation in der Schreibweise der International Tables lesen, etwa <i><span class="ov">x</span></i>&nbsp;+&nbsp;½, <i>y</i>', 'to read a symmetry operation in the notation of the International Tables, for example <i><span class="ov">x</span></i>&nbsp;+&nbsp;½, <i>y</i>'),
      frage: t(`In einer rechteckigen Zelle liegt ${elementText(e)}. Welche Koordinaten hat das Bild des Punktes (<i>x</i>,&nbsp;<i>y</i>) bei ${e.art === '2' ? 'der Drehung um 180° um diesen Punkt' : e.art === 'm' ? 'der Spiegelung an dieser Linie' : 'der Gleitspiegelung an dieser Linie'}?`, `In a rectangular cell there is ${elementText(e)}. What are the coordinates of the image of the point (<i>x</i>,&nbsp;<i>y</i>) under ${e.art === '2' ? 'the rotation by 180° about this point' : e.art === 'm' ? 'the reflection in this line' : 'the glide reflection in this line'}?`),
      antworten: [op, ...ab].map(koordHTML),
      richtig: [0],
      hinweise: [null, ...ab.map((d) => t(`Das wäre ${elementWort(d)}.`, `That would be ${elementWort(d)}.`))],
      erklaerung: t(`${regel} Hier: ${koordHTML(op)}.`, `${regel} Here: ${koordHTML(op)}.`),
      skript: 'operationen',
      quelle: t('Borchardt-Ott & Sowa (2018), Aufg. 10.2; Skript Abschn. 4.2', 'Borchardt-Ott & Sowa (2018), Exercise 10.2; Notes, sec. 4.2'),
      pruefung: { art: 'koordinaten', element: id },
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ Gleitspiegellinien, die das Symbol nicht nennt (Kap. 4)
// Borchardt-Ott S. 206; Skript Abschn. 4.5. Aus den Symmetrieelementen der App.
const linienArten = (g: string) => { const l = elemente(gruppe(g)).linien; return { m: l.some((x) => x.art === 'spiegel'), g: l.some((x) => x.art === 'gleit') }; };
export const MIT_GLEIT = ALLE.filter((g) => !g.includes('g') && linienArten(g).g);
export const OHNE_GLEIT = ALLE.filter((g) => !linienArten(g).g);
const NAEHE: Record<string, string[]> = { cm: ['pm', 'p2mm', 'p1'], c2mm: ['p2mm', 'pm', 'p2'], p4mm: ['p4', 'p2mm', 'pm'], p3m1: ['p3', 'p6', 'pm'], p31m: ['p3', 'p6', 'p2mm'], p6mm: ['p6', 'p3', 'p2mm'] };
export const GLEIT_UNGENANNT = {
  id: 'gleit-ungenannt', kapitel: 4, stufen: [2], status: 'geprüft',
  params: () => MIT_GLEIT,
  make(g) {
    const ab = (NAEHE[g] || OHNE_GLEIT).filter((x) => OHNE_GLEIT.includes(x)).slice(0, 3);
    return {
      typ: 'einfach',
      lernziel: t('begründen, warum ein Muster mehr Symmetrieelemente hat, als sein Symbol nennt', 'to explain why a pattern has more symmetry elements than its symbol names'),
      frage: t('Welche dieser Ebenengruppen hat Gleitspiegellinien, obwohl ihr Symbol kein <i>g</i> enthält?', 'Which of these plane groups has glide lines although its symbol contains no <i>g</i>?'),
      antworten: [g, ...ab].map(S),
      richtig: [0],
      hinweise: [null, ...ab.map((x) => t(`${S(x)} hat ${MERKMALE[x]}.${MERKMALE[x].includes('Gleitspiegellinien') ? '' : ' Gleitspiegellinien hat sie keine.'}`, `${S(x)} has ${MERKMALE[x]}.${MERKMALE[x].includes('glide lines') ? '' : ' It has no glide lines.'}`))],
      erklaerung: t(`${S(g)} hat ${MERKMALE[g]}. Die Gleitspiegellinien laufen parallel zu Spiegellinien, jede mitten zwischen zwei benachbarten${g === 'p4mm' ? ', bei <i>p</i>4<i>mm</i> nur in den beiden Diagonalrichtungen' : ''}. Sie folgen aus Spiegelungen und Translationen schräg zu den Spiegellinien; das Symbol nennt je Blickrichtung nur die Spiegellinie.`, `${S(g)} has ${MERKMALE[g]}. The glide lines run parallel to mirror lines, each midway between two neighbouring ones${g === 'p4mm' ? ', in <i>p</i>4<i>mm</i> only in the two diagonal directions' : ''}. They follow from reflections and translations oblique to the mirror lines; for each viewing direction the symbol names only the mirror line.`),
      skript: 'mehr-elemente', app: `#m=eg&g=${g}`,
      quelle: t('Borchardt-Ott & Sowa (2018), S. 206; Symmetrieelemente aus den Daten der App', 'Borchardt-Ott & Sowa (2018), p. 206; symmetry elements from the data of the app'),
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ Kommt es auf die Reihenfolge an? (Kap. 4)
// Borchardt-Ott S. 264 ff. (abelsche Gruppen). Aus punktoperationen.ts.
const PG_ALLE: PG[] = ['2mm', '4', '6', '3m', '4mm', '6mm'];
/** Erstes Paar (A, B) mit A ∘ B ≠ B ∘ A oder null. */
export function nichtVertauschbar(pg: PG): [number, number] | null {
  const n = OPERATIONEN[pg].length;
  for (let a = 1; a < n; a++) for (let b = a + 1; b < n; b++) if (verknuepfe(pg, a, b) !== verknuepfe(pg, b, a)) return [a, b];
  return null;
}
const ABELSCH = PG_ALLE.filter((pg) => !nichtVertauschbar(pg));
const NICHT_ABELSCH = PG_ALLE.filter((pg) => nichtVertauschbar(pg));
/** @param pg nicht abelsch */
const gegenbeispiel = (pg: PG) => {
  const o = OPERATIONEN[pg]; const [a, b] = (nichtVertauschbar(pg) as [number, number]);
  return t(`${o[b].html} ∘ ${o[a].html} = ${o[verknuepfe(pg, b, a)].html}, aber ${o[a].html} ∘ ${o[b].html} = ${o[verknuepfe(pg, a, b)].html}`, `${o[b].html} ∘ ${o[a].html} = ${o[verknuepfe(pg, b, a)].html}, but ${o[a].html} ∘ ${o[b].html} = ${o[verknuepfe(pg, a, b)].html}`);
};
const grundAbelsch = (pg: string) => (pg === '2mm' ? t('jede Operation ist zu sich selbst invers, zum Beispiel <i>m</i><sub><i>a</i></sub> ∘ <i>m</i><sub><i>b</i></sub> = <i>m</i><sub><i>b</i></sub> ∘ <i>m</i><sub><i>a</i></sub> = 2', 'every operation is its own inverse, for example <i>m</i><sub><i>a</i></sub> ∘ <i>m</i><sub><i>b</i></sub> = <i>m</i><sub><i>b</i></sub> ∘ <i>m</i><sub><i>a</i></sub> = 2') : t('Drehungen um denselben Punkt sind vertauschbar', 'rotations about the same point commute'));
export const REIHENFOLGE = {
  id: 'reihenfolge', kapitel: 4, stufen: [2], status: 'geprüft',
  params: () => [...NICHT_ABELSCH.map((pg) => `ja:${pg}`), ...ABELSCH.map((pg) => `nein:${pg}`)],
  make(param) {
    const [ja, pgText] = param.split(':');
    const pg = (pgText as PG); // aus params()
    const kommt = ja === 'ja';
    const ab = kommt ? ABELSCH : NICHT_ABELSCH;
    return {
      typ: 'einfach',
      lernziel: t('die Gruppentafel einer Punktgruppe lesen und aufstellen', 'to read and set up the multiplication table of a point group'),
      frage: kommt
        ? t('In welcher dieser Punktgruppen kommt es bei manchen Paaren von Operationen auf die Reihenfolge der Verknüpfung an?', 'In which of these point groups does the order of composition matter for some pairs of operations?')
        : t('In welcher dieser Punktgruppen kommt es bei der Verknüpfung zweier Operationen nie auf die Reihenfolge an?', 'In which of these point groups does the order never matter when two operations are composed?'),
      antworten: [pg, ...ab].map(pgHTML),
      richtig: [0],
      hinweise: [null, ...ab.map((x) => (kommt ? t(`In ${pgHTML(x)} kommt es nicht darauf an: ${grundAbelsch(x)}.`, `In ${pgHTML(x)} it does not matter: ${grundAbelsch(x)}.`) : t(`In ${pgHTML(x)} kommt es darauf an: ${gegenbeispiel(x)}.`, `In ${pgHTML(x)} it does matter: ${gegenbeispiel(x)}.`)))],
      erklaerung: kommt
        ? t(`In ${pgHTML(pg)} ist ${gegenbeispiel(pg)}; die Gruppentafel ist nicht symmetrisch zur Diagonalen, die Gruppe ist nicht abelsch.`, `In ${pgHTML(pg)} we have ${gegenbeispiel(pg)}; the multiplication table is not symmetric about the diagonal, the group is not Abelian.`)
        : t(`${pgHTML(pg)} ist abelsch: ${grundAbelsch(pg)}. Die Gruppentafel ist symmetrisch zur Diagonalen.`, `${pgHTML(pg)} is Abelian: ${grundAbelsch(pg)}. The multiplication table is symmetric about the diagonal.`),
      skript: 'verknuepfung',
      quelle: t('Skript, Abschn. 4.4; Borchardt-Ott & Sowa (2018), Abschn. 11.4', 'Notes, sec. 4.4; Borchardt-Ott & Sowa (2018), sec. 11.4'),
      pruefung: { art: 'reihenfolge', pg, kommt },
    };
  },
} satisfies Generator;

// ------------------------------------------------------------------ Antworten auf die Leitfragen → Ebenengruppe (Kap. 8)
// Ein Muster ist nur durch die Antworten auf die Leitfragen beschrieben, die das Flussdiagramm (src/bestimmen.ts)
// auf dem Weg zu seiner Gruppe stellt; gesucht ist die Gruppe. Die Antworten jeder Gruppe kommen aus ihren
// Symmetrieelementen (src/symmetrie.ts), wie in tests/bestimmen.test.ts. Ablenker: die Gruppen, deren eigene
// Antworten auf diese Fragen am wenigsten abweichen, zuerst die mit gleicher höchster Zähligkeit, dann aus demselben
// Kristallsystem, dann die mit bzw. ohne Drehpunkte wie die Gruppe; der Hinweis nennt
// die erste Leitfrage, die sie anders beantworten.
/** Antworten der Ebenengruppe auf die Leitfragen. */
export function leitAntworten(symbol: string): { n: string, m: boolean, g: boolean, nichtAuf: boolean, auf: boolean } {
  const e = elemente(gruppe(symbol));
  const spiegel = e.linien.filter((l) => l.art === 'spiegel');
  const aufSpiegel = (p: Vec2) => spiegel.some((l) => Math.abs((p[0] - l.punkt[0]) * l.richtung[1] - (p[1] - l.punkt[1]) * l.richtung[0]) < 1e-6);
  return {
    n: String(Math.max(1, ...e.drehpunkte.map((d) => d.n))),
    m: spiegel.length > 0,
    g: e.linien.some((l) => l.art === 'gleit'), // eine Gleitung auf einer Spiegellinie führt elemente() als Spiegellinie
    nichtAuf: e.drehpunkte.some((d) => !aufSpiegel(d.punkt)),
    auf: e.drehpunkte.some((d) => aufSpiegel(d.punkt)),
  };
}
/** Weg einer Gruppe durch das Diagramm: die gestellten Fragen in Reihenfolge. */
export function leitWeg(symbol: string): Leitfrage[] {
  const a = leitAntworten(symbol);
  const weg: Leitfrage[] = [];
  let k: Knoten = FLUSSDIAGRAMM;
  while (typeof k !== 'string') {
    weg.push(k.frage);
    if ('zweige' in k) k = k.zweige[(a.n as '1')]; else k = a[k.frage] ? k.ja : k.nein;
  }
  return weg;
}
/** Beobachtung als Satz. */
function beobachtung(f: Leitfrage, w: string | boolean) {
  switch (f) {
    case 'n': return w === '1' ? t('Es gibt keinen Drehpunkt.', 'There is no rotation point.') : t(`Der Drehpunkt höchster Zähligkeit ist ${w}-zählig.`, `The rotation point of highest order is ${w}-fold.`);
    case 'm': return w ? t('Es gibt Spiegellinien.', 'There are mirror lines.') : t('Es gibt keine Spiegellinie.', 'There is no mirror line.');
    case 'g': return w ? t('Es gibt Gleitspiegellinien.', 'There are glide lines.') : t('Es gibt keine Gleitspiegellinie.', 'There is no glide line.');
    case 'nichtAuf': return w ? t('Mindestens ein Drehpunkt liegt auf keiner Spiegellinie.', 'At least one rotation point lies on no mirror line.') : t('Alle Drehpunkte liegen auf Spiegellinien.', 'All rotation points lie on mirror lines.');
    default: return w ? t('Mindestens ein Drehpunkt liegt auf einer Spiegellinie.', 'At least one rotation point lies on a mirror line.') : t('Kein Drehpunkt liegt auf einer Spiegellinie.', 'No rotation point lies on a mirror line.');
  }
}
export const LEITFRAGEN_GEN = {
  id: 'leitfragen', kapitel: 8, stufen: [2], status: 'geprüft',
  params: () => ALLE,
  make(g) {
    const weg = leitWeg(g);
    const a = leitAntworten(g);
    const abweichend = (x: string) => { const b = leitAntworten(x); return weg.filter((f) => b[f] !== a[f]); };
    const ab = ALLE.filter((x) => x !== g)
      .map((x) => {
        const b = leitAntworten(x);
        // Rang: gleiche höchste Zähligkeit, gleiches Kristallsystem, Drehpunkte ja/nein wie die Gruppe
        const r = (b.n === a.n ? 0 : 4) + (ebenengruppe(x).system === ebenengruppe(g).system ? 0 : 2) + ((b.n === '1') === (a.n === '1') ? 0 : 1);
        return { x, r, d: abweichend(x).length, i: ALLE.indexOf(x) };
      })
      .sort((p, q) => p.r - q.r || p.d - q.d || p.i - q.i)
      .slice(0, 3).map((p) => p.x);
    return {
      typ: 'einfach',
      lernziel: t('die Ebenengruppe eines periodischen Musters mit den Leitfragen des Flussdiagramms bestimmen', 'to determine the plane group of a periodic pattern with the guiding questions of the flow chart'),
      frage: t(`Beim Bestimmen eines periodischen Musters mit dem Flussdiagramm zur Bestimmung der Ebenengruppe (Skript, Kap. 8) ergibt sich: ${weg.map((f) => beobachtung(f, a[f])).join(' ')} Welche Ebenengruppe hat das Muster?`, `Determining the plane group of a periodic pattern with the flow chart for determining the plane group (Notes, ch. 8) gives: ${weg.map((f) => beobachtung(f, a[f])).join(' ')} Which plane group does the pattern have?`),
      antworten: [g, ...ab].map(S),
      richtig: [0],
      hinweise: [null, ...ab.map((x) => { const f = abweichend(x)[0]; return t(`In ${S(x)} gilt dagegen: ${beobachtung(f, leitAntworten(x)[f])}`, `In ${S(x)}, by contrast: ${beobachtung(f, leitAntworten(x)[f])}`); })],
      erklaerung: t(`Im Flussdiagramm führen diese ${['', '', 'zwei', 'drei', 'vier'][weg.length]} Antworten zu ${S(g)}; weitere Leitfragen stellt es auf diesem Weg nicht. ${S(g)} hat ${MERKMALE[g]}.`, `In the flow chart these ${['', '', 'two', 'three', 'four'][weg.length]} answers lead to ${S(g)}; it asks no further guiding questions on this path. ${S(g)} has ${MERKMALE[g]}.`),
      skript: 'flussdiagramm', app: `#m=eg&g=${g}`,
      quelle: t('Skript, Abschn. 8.2 und 8.3, Abb. 8.1; Symmetrieelemente aus den Daten der App', 'Notes, sec. 8.2 and 8.3, Fig. 8.1; symmetry elements from the data of the app'),
    };
  },
} satisfies Generator;

export const GENERATOREN: Generator[] = [DIAGRAMM, PUNKTGRUPPE, LAGE, STRUKTUR, VERBAND, PARKETT, UNTERGRUPPE, MUSTER, KOORDINATEN, GLEIT_UNGENANNT, REIHENFOLGE, LEITFRAGEN_GEN];
