// Generated questions after suggestions from Borchardt-Ott and Hoffmann: answers recalculated with the code of the app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COORDINATES, ELEMENT_POSITIONS, elementOp, UNNAMED_GLIDES, SEQUENCE, PATTERN, rulePointGroup } from '../src/quiz-gen.ts';
import { group, elements, kind, equalModLattice, applyTo } from '../src/symmetry.ts';
import { OPERATIONS, composeWith, groupTable } from '../src/point-operations.ts';
import { PLANE_GROUPS } from '../src/plane-groups.ts';
import { startState, applyHash } from '../src/state.ts';
import { readOp } from './helpers.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { Generator } from 'crystallography-shared/js/quiz-core.ts';
import type { PG } from '../src/point-operations.ts';

const text = (h: string) => h.replace(/<span class="ov">(\w)<\/span>/g, '-$1').replace(/<sub>(?:<i>)?(\w)(?:<\/i>)?<\/sub>/g, '$1')
  .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080));
const FRACTION: Record<string, string> = { '¼': '1/4', '½': '1/2', '¾': '3/4', '⅛': '1/8', '⅜': '3/8' };
/** “-x + ½, y” → operation */
const asOp = (h: string) => readOp(text(h).replace(/ /g, '').replace(/−/g, '-').replace(/[¼½¾⅛⅜]/g, (c) => FRACTION[c]));

test('element at position → coordinates: the right answer is the operation of the element, distractors are others', () => {
  for (const id of (COORDINATES as Generator).params(2)) {
    const e = ELEMENT_POSITIONS[id];
    const op = elementOp(e);
    const a = kind(op);
    if (e.kind === '2') {
      assert.equal(a.kind, 'rot'); assert.equal(a.n, 2);
      assert.deepEqual(applyTo(op, e.point), e.point, id); // rotation point stays
    } else {
      assert.equal(a.kind, e.kind === 'm' ? 'mirror' : 'glide', id);
      const k = e.axis === 'x' ? 0 : 1;
      // points of the line: reflection keeps them fixed, glide reflection shifts them by ½ along the line
      const p: Vec2 = k === 0 ? [e.c, 0.3] : [0.3, e.c];
      const q = applyTo(op, p);
      assert.ok(Math.abs(q[k] - p[k]) < 1e-12, id);
      assert.ok(Math.abs(Math.abs(q[1 - k] - p[1 - k]) - (e.kind === 'g' ? 0.5 : 0)) < 1e-12, id);
    }
    const q = COORDINATES.make(id);
    const ops = q.answers.map(asOp);
    assert.ok(equalModLattice(ops[0], op), `${id}: ${q.answers[0]}`);
    for (let i = 1; i < 4; i++) {
      assert.ok(!equalModLattice(ops[i], op), `${id}: distractor ${q.answers[i]}`);
      for (let j = 1; j < i; j++) assert.ok(!equalModLattice(ops[i], ops[j]), `${id}: twice`);
      // the hint names the element that belongs to the coordinates of the distractor
      const d = kind(ops[i]);
      const h = text((q.answerNotes[i] as string));
      if (d.kind === 'rot') assert.match(h, /Drehung um 180°/, id);
      else assert.match(h, d.kind === 'mirror' ? /Spiegelung an/ : /Gleitspiegelung an/, id);
    }
  }
});

test('glide lines that the symbol does not name: from the elements of the app', () => {
  const lines = (g: string) => elements(group(g)).lines;
  const ps = (UNNAMED_GLIDES as Generator).params(2);
  assert.deepEqual([...ps].sort(), ['c2mm', 'cm', 'p31m', 'p3m1', 'p4mm', 'p6mm']);
  for (const g of ps) {
    const q = UNNAMED_GLIDES.make(g);
    const [correct, ...from] = q.answers.map(text);
    assert.equal(correct, g);
    assert.ok(!g.includes('g') && lines(g).some((l) => l.kind === 'glide'), g);
    for (const x of from) assert.ok(!lines(x).some((l) => l.kind === 'glide'), `${g}: ${x} has glide lines`);
  }
});

test('glide lines: explanation (parallel to mirror lines, midway between two neighbouring ones) and hints are right (#33)', () => {
  const ps = (UNNAMED_GLIDES as Generator).params(2);
  for (const g of ps) {
    const l = elements(group(g)).lines;
    for (const gl of l.filter((x) => x.kind === 'glide')) {
      // k · p is constant along the line (k · direction = 0); lattice translations change it by integers
      const r = gl.direction; const k = [r[1], -r[0]];
      /** @param p position of the line across it, modulo lattice translation */
      const c = (p: Vec2) => (((k[0] * p[0] + k[1] * p[1]) % 1) + 1) % 1;
      const parallel = (q: Vec2) => q[0] * r[1] - q[1] * r[0] === 0;
      const mirror = [...new Set(l.filter((x) => x.kind === 'mirror' && parallel(x.direction)).map((x) => +c(x.point).toFixed(6)))].sort((u, v) => u - v);
      assert.ok(mirror.length > 0, `${g}: no mirror line parallel to the glide line`);
      const cg = c(gl.point);
      // the nearest mirror lines below and above (cyclically) have the same distance from the glide line
      const below_ = Math.max(...mirror.map((m) => (m <= cg + 1e-9 ? m : m - 1)));
      const top_ = Math.min(...mirror.map((m) => (m >= cg - 1e-9 ? m : m + 1)));
      assert.ok(Math.abs((cg - below_) - (top_ - cg)) < 1e-9 && top_ - below_ > 1e-9, `${g}: glide line not midway between mirror lines`);
      if (g === 'p4mm') assert.ok(Math.abs(gl.direction[0]) === Math.abs(gl.direction[1]), 'p4mm: glide line not diagonal');
    }
    // hints say that the distractor has no glide lines
    for (const h of UNNAMED_GLIDES.make(g).answerNotes.slice(1)) assert.match(text((h as string)), /keine (Spiegel- oder )?Gleitspiegellinien|Gleitspiegellinien hat sie keine/, g);
  }
});

test('point group from the symbol: the named steps give the point group (#33)', () => {
  for (const d of PLANE_GROUPS) {
    const r = text(rulePointGroup(d.symbol));
    let s = d.symbol.slice(1);
    if (r.includes('die 1')) s = s.replace(/1/g, '');
    if (r.includes('liest g als m')) s = s.replace(/g/g, 'm');
    assert.equal(s || '1', d.pointGroup, d.symbol);
    assert.equal(r.includes('die 1'), d.symbol !== 'p1' && d.symbol.slice(1).includes('1'), d.symbol);
    assert.equal(r.includes('liest g als m'), d.symbol.includes('g'), d.symbol);
  }
});

test('order of composition: abelian exactly if the group table is symmetric', () => {
  const abelian = (pg: PG) => { const t = groupTable(pg); return t.every((z, i) => z.every((v, j) => v === t[j][i])); };
  const idx = (pg: PG, n: string) => OPERATIONS[pg].findIndex((o) => o.name === n);
  for (const p of (SEQUENCE as Generator).params(2)) {
    const q = SEQUENCE.make(p);
    const pgs = (q.answers.map((a) => text(a)) as PG[]);
    assert.equal(abelian(pgs[0]), !q.checkRun.comes, p);
    for (const x of pgs.slice(1)) assert.equal(abelian(x), q.checkRun.comes, `${p}: ${x}`);
    // every statement “A ∘ B = C” in explanation and hints is correct
    const check_ = (t: string, pg: PG) => {
      // also chains “A ∘ B = B ∘ A = C”
      for (const m of text(t).matchAll(/(\S+) ∘ (\S+)(?: = (\S+) ∘ (\S+))? = ([^\s,.;]+)/g)) {
        const c = (x: string, y: string) => OPERATIONS[pg][composeWith(pg, idx(pg, x), idx(pg, y))].name;
        assert.equal(c(m[1], m[2]), m[5], `${p}: ${m[0]}`);
        if (m[3]) assert.equal(c(m[3], m[4]), m[5], `${p}: ${m[0]}`);
      }
    };
    check_(q.explanation, pgs[0]);
    q.answerNotes.forEach((h, i) => { if (h) check_(h, pgs[i]); });
  }
});

test('pattern → plane group: 16 groups (without p1), image is the pattern (panel B) without symmetry elements', () => {
  assert.equal((PATTERN as Generator).params(2).length, PLANE_GROUPS.length - 1); // without p1
  for (const g of (PATTERN as Generator).params(2)) {
    const q = PATTERN.make(g);
    assert.ok(q.image.startsWith('B#') && !/[&#]pe=1/.test(q.image), g);
    assert.equal(text(q.answers[0]), g);
    // position and size of the flag arrive in the app (outside the range os would be silently dropped)
    const z = startState(); applyHash(z, q.image.slice(1));
    const og = Number(new URLSearchParams(q.image.split('#')[1]).get('os') ?? 1);
    assert.equal(z.objectSize, og, g);
    assert.equal(z.group, g);
  }
});
