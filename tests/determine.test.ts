// Flussdiagramm zur Bestimmung (src/determine.ts, Skript Kap. 8): Jede der 17 Ebenengruppen beantwortet die
// Leitfragen mit ihren eigenen Symmetrieelementen (berechnet von src/symmetry.ts aus den Operationen der ITA)
// und kommt so genau bei sich selbst an; jede Gruppe ist genau ein Blatt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLOWCHART, KEY_QUESTIONS } from '../src/determine.ts';
import { group, elements, art } from '../src/symmetry.ts';
import { PLANE_GROUPS } from '../src/plane-groups.ts';
import { latticePeriod } from './helpers.ts';

import type { Node } from '../src/determine.ts';

/** Punkt p auf der Linie durch q mit Richtung r (Bruchkoordinaten). */
const onLine = (p: number[], l: { point: number[], direction: number[] }) => Math.abs((p[0] - l.point[0]) * l.direction[1] - (p[1] - l.point[1]) * l.direction[0]) < 1e-6;

/** Antworten einer Gruppe auf die Leitfragen, aus ihren Symmetrieelementen in einer Zelle. */
function answers(symbol: string) {
  const e = elements(group(symbol));
  const mirror = e.lines.filter((l) => l.art === 'mirror');
  return {
    n: String(Math.max(1, ...e.rotationPoints.map((d) => d.n))),
    m: mirror.length > 0,
    // Gleitspiegellinien, die auf einer Spiegellinie liegen, führt elemente() als Spiegellinie
    g: e.lines.some((l) => l.art === 'glide'),
    notOn: e.rotationPoints.some((d) => !mirror.some((l) => onLine(d.point, l))),
    on: e.rotationPoints.some((d) => mirror.some((l) => onLine(d.point, l))),
  };
}

/** Blätter des Diagramms. */
const leaves = (k: Node): string[] => (typeof k === 'string' ? [k] : 'branches' in k ? Object.values(k.branches).flatMap(leaves) : [...leaves(k.yes), ...leaves(k.no)]);

test('Flussdiagramm: jede der 17 Ebenengruppen genau einmal', () => {
  const b = leaves(FLOWCHART);
  assert.equal(b.length, 17);
  assert.deepEqual([...b].sort(), PLANE_GROUPS.map((d) => d.symbol).sort());
});

test('Flussdiagramm: jede Gruppe kommt mit ihren eigenen Elementen bei sich an', () => {
  for (const d of PLANE_GROUPS) {
    const a = answers(d.symbol);
    let k: Node = FLOWCHART;
    const way = [];
    while (typeof k !== 'string') {
      if ('branches' in k) { way.push(`n=${a.n}`); k = k.branches[(a.n as '1')]; } else { way.push(`${k.question}=${a[k.question]}`); k = a[k.question] ? k.yes : k.no; }
    }
    assert.equal(k, d.symbol, `${d.symbol}: ${way.join(', ')}`);
  }
});

test('Flussdiagramm: höchste Zähligkeit wie im Symbol; jede Frage hat Text', () => {
  // unabhängig: die Ziffer nach p oder c im Symbol (p1, pm, pg, cm: 1)
  for (const d of PLANE_GROUPS) assert.equal(answers(d.symbol).n, /^[pc](\d)/.exec(d.symbol)?.[1] ?? '1', d.symbol);
  for (const f of Object.values(KEY_QUESTIONS)) assert.ok(f.lang.endsWith('?') && f.short.endsWith('?'));
});

test('Keine Gleitspiegellinie liegt auf einer Spiegellinie (Skript Abschn. 8.2), aus den Operationen selbst', () => {
  // unabhängig von elemente(), das Spiegelung und Gleitung auf derselben Linie zu einer Spiegellinie zusammenfasst
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol);
    const lines: Map<string, { mirror: boolean, glide: boolean }> = new Map();
    for (const op of g.all) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const a = art({ R: op.R, t: [op.t[0] + i, op.t[1] + j] });
      if (a.art !== 'mirror' && a.art !== 'glide') continue;
      // Richtung mit festem Vorzeichen, Linie durch ihren Abstand n·p
      const r: import('crystallography-shared/js/types.ts').Vec2 = a.direction[0] < -1e-9 || (Math.abs(a.direction[0]) < 1e-9 && a.direction[1] < 0) ? [-a.direction[0], -a.direction[1]] : a.direction;
      const c = -r[1] * a.point[0] + r[0] * a.point[1];
      const mu = (Math.abs(r[0]) > Math.abs(r[1]) ? a.glide[0] / a.direction[0] : a.glide[1] / a.direction[1]) / latticePeriod(g, r);
      const glides = Math.abs(mu - Math.round(mu)) > 1e-6;
      const k = `${r.map((x) => x.toFixed(6))}|${c.toFixed(6)}`;
      const e = lines.get(k) ?? { mirror: false, glide: false };
      if (glides) e.glide = true; else e.mirror = true;
      lines.set(k, e);
    }
    const both = [...lines].filter(([, e]) => e.mirror && e.glide).map(([k]) => k);
    assert.deepEqual(both, [], d.symbol);
    assert.ok([...lines.values()].some((e) => e.mirror || e.glide) === (answers(d.symbol).m || answers(d.symbol).g), d.symbol);
  }
});

// Generator „leitfragen“ (Quiz Kap. 8): Die Sätze der Frage beschreiben die Antworten auf die Leitfragen; mit
// ihnen führt das Diagramm genau zur richtigen Antwort. Jeder Hinweis nennt eine Antwort, die der Ablenker mit
// seinen eigenen Elementen gibt und die der Beschreibung widerspricht. Die Sätze werden hier unabhängig gelesen.
test('Quiz-Generator „leitfragen“: Beschreibung führt zur richtigen Gruppe, Hinweise widersprechen ihr', async () => {
  const { KEY_QUESTIONS_GEN } = await import('../src/quiz-gen.ts');
  const SENTENCES: [RegExp, string, string | boolean][] = [
    [/^Es gibt keinen Drehpunkt\.$/i, 'n', '1'],
    [/^Es gibt keine Spiegellinie\.$/i, 'm', false], [/^Es gibt Spiegellinien\.$/i, 'm', true],
    [/^Es gibt keine Gleitspiegellinie\.$/i, 'g', false], [/^Es gibt Gleitspiegellinien\.$/i, 'g', true],
    [/^Mindestens ein Drehpunkt liegt auf keiner Spiegellinie\.$/i, 'notOn', true], [/^Alle Drehpunkte liegen auf Spiegellinien\.$/i, 'notOn', false],
    [/^Mindestens ein Drehpunkt liegt auf einer Spiegellinie\.$/i, 'on', true], [/^Kein Drehpunkt liegt auf einer Spiegellinie\.$/i, 'on', false],
  ];
  const read = (sentence: string): [string, string | boolean] => {
    const z = /^Der Drehpunkt höchster Zähligkeit ist (\d)-zählig\.$/i.exec(sentence);
    if (z) return ['n', z[1]];
    const t = SENTENCES.find(([re]) => re.test(sentence));
    assert.ok(t, sentence);
    return [t[1], t[2]];
  };
  const withoutTags = (s: string) => s.replace(/<[^>]+>/g, '');
  for (const d of PLANE_GROUPS) {
    const q = KEY_QUESTIONS_GEN.make(d.symbol);
    const part = (/ergibt sich: (.*) Welche Ebenengruppe/.exec(q.question) as RegExpExecArray)[1];
    const descr: Record<string, string | boolean> = Object.fromEntries(part.split(/(?<=\.) /).map(read));
    let k: Node = FLOWCHART;
    while (typeof k !== 'string') k = 'branches' in k ? k.branches[(descr.n as '1')] : (assert.ok(k.question in descr, `${d.symbol}: ${k.question}`), descr[k.question] ? k.yes : k.no);
    assert.equal(withoutTags((q.answers[0] as string)), d.symbol);
    assert.equal(new Set(q.answers.map((a) => withoutTags((a as string)))).size, 4, d.symbol);
    q.answers.slice(1).forEach((a, i) => {
      const x = withoutTags((a as string));
      const [f, w] = read(((q.notes_ as string[])[i + 1] as string).replace(/^.*gilt dagegen: /, '').replace(/^./, (c) => c.toUpperCase()));
      assert.equal(answers(x)[(f as 'n')], w, `${d.symbol}/${x}: Hinweis stimmt nicht für ${x}`);
      assert.notEqual(descr[f], w, `${d.symbol}/${x}: Hinweis widerspricht der Beschreibung nicht`);
    });
  }
});

// Aussagen der handgeschriebenen Quizfragen zu Kap. 8 (src/quiz-bank.ts, bs-…), aus den Elementen der Gruppen
test('Quiz Kap. 8: Aussagen der Fragen bs-… stimmen mit den Elementen', () => {
  /** Weg durch das Diagramm mit gegebenen Antworten. */
  const sheet = (a: Record<string, string | boolean>) => {
    let k: Node = FLOWCHART;
    while (typeof k !== 'string') k = 'branches' in k ? k.branches[(a.n as '1')] : (a[k.question] ? k.yes : k.no);
    return k;
  };
  // bs-2-03: c2mm (Läuferverband) mit übersehenen Drehpunkten führt zu cm
  assert.equal(sheet({ ...answers('c2mm'), n: '1' }), 'cm');
  // bs-2-02: c2mm und p2mg beantworten alle Leitfragen gleich ausser „Drehpunkt auf m?“
  const [c, p] = [answers('c2mm'), answers('p2mg')];
  assert.deepEqual(Object.keys(c).filter((f) => c[(f as 'n')] !== p[(f as 'n')]), ['on']);
  // bs-1-02, bs-1-03: „Drehpunkt nicht auf m?“ trennt p3m1/p31m und p4mm/p4gm
  assert.equal(answers('p31m').notOn, true); assert.equal(answers('p3m1').notOn, false);
  assert.equal(answers('p4gm').notOn, true); assert.equal(answers('p4mm').notOn, false);
  // bs-1-03: in p4gm liegt der 4-zählige Drehpunkt auf keiner Spiegellinie, die 2-zähligen liegen auf Spiegellinien
  {
    const e = elements(group('p4gm'));
    const sp = e.lines.filter((l) => l.art === 'mirror');
    for (const d of e.rotationPoints) assert.equal(sp.some((l) => onLine(d.point, l)), d.n === 2, `p4gm ${d.n}@${d.point}`);
  }
  // bs-2-05: p4mm hat diagonale Gleitspiegellinien und 2-zählige Drehpunkte in den Kantenmitten; jede Spiegellinie geht durch einen 4-zähligen Drehpunkt
  {
    const e = elements(group('p4mm'));
    assert.ok(e.lines.some((l) => l.art === 'glide' && Math.abs(Math.abs(l.direction[0]) - Math.abs(l.direction[1])) < 1e-9 && l.direction[0] !== 0));
    assert.equal(e.rotationPoints.find((d) => Math.hypot(d.point[0], d.point[1] - 0.5) < 1e-9)?.n, 2);
    for (const l of e.lines.filter((x) => x.art === 'mirror')) assert.ok(e.rotationPoints.some((d) => d.n === 4 && onLine(d.point, l)));
  }
  // bs-2-04: p2mg mit Ursprung auf einem 2-zähligen Drehpunkt, Spiegellinien bei x = ¼, ¾ (parallel), Gleitspiegellinien bei y = 0, ½
  {
    const e = elements(group('p2mg'));
    assert.equal(e.rotationPoints.find((d) => d.point[0] === 0 && d.point[1] === 0)?.n, 2);
    assert.deepEqual([...new Set(e.lines.filter((l) => l.art === 'mirror').map((l) => l.point[0]))].sort(), [0.25, 0.75]);
    assert.ok(e.lines.filter((l) => l.art === 'mirror').every((l) => l.direction[0] === 0));
    assert.deepEqual([...new Set(e.lines.filter((l) => l.art === 'glide').map((l) => l.point[1]))].sort(), [0, 0.5, 1]);
  }
});

// Quiz Kap. 8 und Experimente: Jede zitierte Leitfrage („…?“) steht im Wortlaut der Daten (LEITFRAGEN).
test('Zitierte Leitfragen in Quiz und Experimenten im Wortlaut der Daten', async () => {
  const { BANK } = await import('../src/quiz-bank.ts');
  const { WALKTHROUGHS } = await import('../src/help-texts.ts');
  const lang = new Set(Object.values(KEY_QUESTIONS).map((l) => l.lang));
  const texts = [
    ...BANK.filter((q) => q.id.startsWith('bs-')).map((q) => JSON.stringify([q.question, q.answers, q.notes_, q.explanation])),
    JSON.stringify(WALKTHROUGHS),
  ];
  let n = 0;
  for (const t of texts) {
    for (const [, z] of t.matchAll(/„([^“]*\?)“/g)) { assert.ok(lang.has(z), `nicht im Wortlaut: „${z}“`); n++; }
  }
  assert.ok(n >= 6, `${n} Zitate geprüft`);
});
