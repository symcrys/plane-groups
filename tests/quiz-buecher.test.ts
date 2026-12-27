// Erzeugte Fragen nach Anregungen aus Borchardt-Ott und Hoffmann: Antworten mit dem Code der App nachgerechnet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COORDINATES, ELEMENT_POSITIONS, elementOp, UNNAMED_GLIDES, SEQUENCE, PATTERN, rulePointGroup } from '../src/quiz-gen.ts';
import { group, elements, art, equalModLattice, applyTo } from '../src/symmetrie.ts';
import { OPERATIONS, composeWith, groupTable } from '../src/punktoperationen.ts';
import { PLANE_GROUPS } from '../src/ebenengruppen.ts';
import { startState, applyHash } from '../src/zustand.ts';
import { readOp } from './hilfen.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Generator } from 'kristallographie-gemeinsam/js/quiz-core.ts';
import type { PG } from '../src/punktoperationen.ts';

const text = (h: string) => h.replace(/<span class="ov">(\w)<\/span>/g, '-$1').replace(/<sub>(?:<i>)?(\w)(?:<\/i>)?<\/sub>/g, '$1')
  .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080));
const FRACTION: Record<string, string> = { '¼': '1/4', '½': '1/2', '¾': '3/4', '⅛': '1/8', '⅜': '3/8' };
/** „-x + ½, y“ → Operation */
const asOp = (h: string) => readOp(text(h).replace(/ /g, '').replace(/−/g, '-').replace(/[¼½¾⅛⅜]/g, (c) => FRACTION[c]));

test('Element an Lage → Koordinaten: richtige Antwort ist die Operation des Elements, Ablenker sind andere', () => {
  for (const id of (COORDINATES as Generator).params(2)) {
    const e = ELEMENT_POSITIONS[id];
    const op = elementOp(e);
    const a = art(op);
    if (e.art === '2') {
      assert.equal(a.art, 'dreh'); assert.equal(a.n, 2);
      assert.deepEqual(applyTo(op, e.punkt), e.punkt, id); // Drehpunkt bleibt
    } else {
      assert.equal(a.art, e.art === 'm' ? 'spiegel' : 'gleit', id);
      const k = e.axis === 'x' ? 0 : 1;
      // Punkte der Linie: Spiegelung lässt sie fest, Gleitspiegelung verschiebt sie um ½ entlang der Linie
      const p: Vec2 = k === 0 ? [e.c, 0.3] : [0.3, e.c];
      const q = applyTo(op, p);
      assert.ok(Math.abs(q[k] - p[k]) < 1e-12, id);
      assert.ok(Math.abs(Math.abs(q[1 - k] - p[1 - k]) - (e.art === 'g' ? 0.5 : 0)) < 1e-12, id);
    }
    const q = COORDINATES.make(id);
    const ops = q.antworten.map(asOp);
    assert.ok(equalModLattice(ops[0], op), `${id}: ${q.antworten[0]}`);
    for (let i = 1; i < 4; i++) {
      assert.ok(!equalModLattice(ops[i], op), `${id}: Ablenker ${q.antworten[i]}`);
      for (let j = 1; j < i; j++) assert.ok(!equalModLattice(ops[i], ops[j]), `${id}: doppelt`);
      // der Hinweis nennt das Element, das zu den Koordinaten des Ablenkers gehört
      const d = art(ops[i]);
      const h = text((q.notes_[i] as string));
      if (d.art === 'dreh') assert.match(h, /Drehung um 180°/, id);
      else assert.match(h, d.art === 'spiegel' ? /Spiegelung an/ : /Gleitspiegelung an/, id);
    }
  }
});

test('Gleitspiegellinien, die das Symbol nicht nennt: aus den Elementen der App', () => {
  const lines = (g: string) => elements(group(g)).lines;
  const ps = (UNNAMED_GLIDES as Generator).params(2);
  assert.deepEqual([...ps].sort(), ['c2mm', 'cm', 'p31m', 'p3m1', 'p4mm', 'p6mm']);
  for (const g of ps) {
    const q = UNNAMED_GLIDES.make(g);
    const [correct, ...from] = q.antworten.map(text);
    assert.equal(correct, g);
    assert.ok(!g.includes('g') && lines(g).some((l) => l.art === 'gleit'), g);
    for (const x of from) assert.ok(!lines(x).some((l) => l.art === 'gleit'), `${g}: ${x} hat Gleitspiegellinien`);
  }
});

test('Gleitspiegellinien: Erklärung (parallel zu Spiegellinien, mitten zwischen zwei benachbarten) und Hinweise stimmen (#33)', () => {
  const ps = (UNNAMED_GLIDES as Generator).params(2);
  for (const g of ps) {
    const l = elements(group(g)).lines;
    for (const gl of l.filter((x) => x.art === 'gleit')) {
      // k · p ist längs der Linie konstant (k · richtung = 0); Gittertranslationen ändern es um ganze Zahlen
      const r = gl.richtung; const k = [r[1], -r[0]];
      /** @param p Lage der Linie quer zu ihr, modulo Gittertranslation */
      const c = (p: Vec2) => (((k[0] * p[0] + k[1] * p[1]) % 1) + 1) % 1;
      const parallel = (q: Vec2) => q[0] * r[1] - q[1] * r[0] === 0;
      const mirror = [...new Set(l.filter((x) => x.art === 'spiegel' && parallel(x.richtung)).map((x) => +c(x.punkt).toFixed(6)))].sort((u, v) => u - v);
      assert.ok(mirror.length > 0, `${g}: keine Spiegellinie parallel zur Gleitspiegellinie`);
      const cg = c(gl.punkt);
      // nächste Spiegellinien unterhalb und oberhalb (zyklisch) haben von der Gleitspiegellinie gleichen Abstand
      const below_ = Math.max(...mirror.map((m) => (m <= cg + 1e-9 ? m : m - 1)));
      const top_ = Math.min(...mirror.map((m) => (m >= cg - 1e-9 ? m : m + 1)));
      assert.ok(Math.abs((cg - below_) - (top_ - cg)) < 1e-9 && top_ - below_ > 1e-9, `${g}: Gleitspiegellinie nicht mitten zwischen Spiegellinien`);
      if (g === 'p4mm') assert.ok(Math.abs(gl.richtung[0]) === Math.abs(gl.richtung[1]), 'p4mm: Gleitspiegellinie nicht diagonal');
    }
    // Hinweise sagen, dass der Ablenker keine Gleitspiegellinien hat
    for (const h of UNNAMED_GLIDES.make(g).notes_.slice(1)) assert.match(text((h as string)), /keine (Spiegel- oder )?Gleitspiegellinien|Gleitspiegellinien hat sie keine/, g);
  }
});

test('Punktgruppe aus dem Symbol: die genannten Schritte ergeben die Punktgruppe (#33)', () => {
  for (const d of PLANE_GROUPS) {
    const r = text(rulePointGroup(d.symbol));
    let s = d.symbol.slice(1);
    if (r.includes('die 1')) s = s.replace(/1/g, '');
    if (r.includes('liest g als m')) s = s.replace(/g/g, 'm');
    assert.equal(s || '1', d.punktgruppe, d.symbol);
    assert.equal(r.includes('die 1'), d.symbol !== 'p1' && d.symbol.slice(1).includes('1'), d.symbol);
    assert.equal(r.includes('liest g als m'), d.symbol.includes('g'), d.symbol);
  }
});

test('Reihenfolge der Verknüpfung: abelsch genau dann, wenn die Gruppentafel symmetrisch ist', () => {
  const abelian = (pg: PG) => { const t = groupTable(pg); return t.every((z, i) => z.every((v, j) => v === t[j][i])); };
  const idx = (pg: PG, n: string) => OPERATIONS[pg].findIndex((o) => o.name === n);
  for (const p of (SEQUENCE as Generator).params(2)) {
    const q = SEQUENCE.make(p);
    const pgs = (q.antworten.map((a) => text(a)) as PG[]);
    assert.equal(abelian(pgs[0]), !q.checkRun.comes, p);
    for (const x of pgs.slice(1)) assert.equal(abelian(x), q.checkRun.comes, `${p}: ${x}`);
    // jede Aussage „A ∘ B = C“ in Erklärung und Hinweisen stimmt
    const check_ = (t: string, pg: PG) => {
      // auch Ketten „A ∘ B = B ∘ A = C“
      for (const m of text(t).matchAll(/(\S+) ∘ (\S+)(?: = (\S+) ∘ (\S+))? = ([^\s,.;]+)/g)) {
        const c = (x: string, y: string) => OPERATIONS[pg][composeWith(pg, idx(pg, x), idx(pg, y))].name;
        assert.equal(c(m[1], m[2]), m[5], `${p}: ${m[0]}`);
        if (m[3]) assert.equal(c(m[3], m[4]), m[5], `${p}: ${m[0]}`);
      }
    };
    check_(q.erklaerung, pgs[0]);
    q.notes_.forEach((h, i) => { if (h) check_(h, pgs[i]); });
  }
});

test('Muster → Ebenengruppe: 16 Gruppen (ohne p1), Bild ist das Muster (Tafel B) ohne Symmetrieelemente', () => {
  assert.equal((PATTERN as Generator).params(2).length, PLANE_GROUPS.length - 1); // ohne p1
  for (const g of (PATTERN as Generator).params(2)) {
    const q = PATTERN.make(g);
    assert.ok(q.bild.startsWith('B#') && !/[&#]mel=1/.test(q.bild), g);
    assert.equal(text(q.antworten[0]), g);
    // Lage und Grösse des Fähnchens kommen in der App an (ausserhalb des Bereichs fiele og still weg)
    const z = startState(); applyHash(z, q.bild.slice(1));
    const og = Number(new URLSearchParams(q.bild.split('#')[1]).get('og') ?? 1);
    assert.equal(z.objectSize, og, g);
    assert.equal(z.gruppe, g);
  }
});
