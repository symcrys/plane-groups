// Punktgruppen mit benannten Operationen (Skript Abschn. 4.4) und die erzeugten Fragen zu Untergruppen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OPERATIONS, composeWith, groupTable, isGroup, subgroups } from '../src/punktoperationen.ts';
import { SUBGROUP } from '../src/quiz-gen.ts';
import { startState } from '../src/zustand.ts';
import { metric, cart } from '../src/zeichnung.ts';
import { group, elements } from '../src/symmetrie.ts';
import { there } from './hilfen.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { PG, PointOperation } from '../src/punktoperationen.ts';
import type { System } from '../src/ebenengruppen.ts';
import type { Generator } from 'kristallographie-gemeinsam/js/quiz-core.ts';

const mod180 = (x: number) => ((x % 180) + 180) % 180;

const notes = readFileSync(new URL('../skript.de.html', import.meta.url), 'utf8');
const name = (h: string) => h.replace(/<sub>(?:<i>)?(\w)(?:<\/i>)?<\/sub>/g, '$1').replace(/<[^>]+>/g, '')
  .replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080)).trim();
const index = (pg: PG, n: string) => { const i = OPERATIONS[pg].findIndex((o) => o.name === n); assert.ok(i >= 0, `${pg}: ${n}`); return i; };

test('Gruppentafel 3m wie im Skript', () => {
  const tab = notes.slice(notes.indexOf('<table class="tab tafel">'), notes.indexOf('</table>', notes.indexOf('<table class="tab tafel">')));
  const rows = [...tab.matchAll(/<tr><th>(.*?)<\/th>(.*?)<\/tr>/g)].filter((m) => !m[1].includes('∘'))
    .map((m) => [name(m[1]), ...[...m[2].matchAll(/<td>(.*?)<\/td>/g)].map((x) => name(x[1]))]);
  assert.equal(rows.length, 6);
  const t = groupTable('3m');
  for (const [a, ...rest] of rows) assert.deepEqual(t[index('3m', a)], rest, a);
  // Spalten in derselben Reihenfolge wie die Operationen
  const header_ = [...tab.matchAll(/<th>(.*?)<\/th>/g)].slice(1, 7).map((m) => name(m[1]));
  assert.deepEqual(header_, OPERATIONS['3m'].map((o) => o.name));
});

test('Punktgruppen: Ordnung, Gruppenaxiome, Beispiele im Skript', () => {
  const ordering: Record<string, number> = { 4: 4, '2mm': 4, '3m': 6, '4mm': 8, 6: 6, '6mm': 12 };
  for (const [pg, ops] of (Object.entries(OPERATIONS) as [PG, PointOperation[]][])) {
    assert.equal(ops.length, ordering[pg], pg);
    assert.equal(new Set(ops.map((o) => o.name)).size, ops.length, pg);
    const n = ops.length; const I = [...Array(n).keys()];
    for (const a of I) {
      assert.equal(composeWith(pg, 0, a), a); assert.equal(composeWith(pg, a, 0), a);
      assert.ok(I.some((b) => composeWith(pg, a, b) === 0), `${pg}: Inverses zu ${ops[a].name}`);
      for (const b of I) for (const c of I) assert.equal(composeWith(pg, composeWith(pg, a, b), c), composeWith(pg, a, composeWith(pg, b, c)));
    }
  }
  // Skript: m2 ∘ m1 = −3 in 3m (Abb. 4.4); in 4mm ma+b ∘ ma = +4, {1, 2, ma, mb} Untergruppe, {1, 2, ma, ma+b} nicht
  assert.equal(OPERATIONS['3m'][composeWith('3m', index('3m', 'm2'), index('3m', 'm1'))].name, '−3');
  assert.equal(OPERATIONS['4mm'][composeWith('4mm', index('4mm', 'ma+b'), index('4mm', 'ma'))].name, '+4');
  assert.equal(OPERATIONS['4mm'][composeWith('4mm', index('4mm', 'ma'), index('4mm', 'ma+b'))].name, '−4');
  assert.ok(isGroup('4mm', ['1', '2', 'ma', 'mb'].map((x) => index('4mm', x))));
  assert.ok(!isGroup('4mm', ['1', '2', 'ma', 'ma+b'].map((x) => index('4mm', x))));
  assert.ok(notes.includes('<i>m</i><sub><i>a</i>+<i>b</i></sub> ∘ <i>m</i><sub><i>a</i></sub> = +4'));
  assert.ok(notes.includes('spiegelt <i>m</i><sub><i>a</i></sub> an der Linie senkrecht zu <i>a</i>'));
  // Untergruppen von 6mm: 2, 3, 6, sechs m, drei 2mm, zwei 3m
  assert.equal(subgroups('6mm').length, 14);
});

test('Erzeugte Fragen zu Untergruppen: Antworten und Hinweise nachgerechnet', () => {
  const ps = (SUBGROUP as Generator).params(1);
  assert.ok(ps.length >= 8);
  for (const p of ps) {
    const q = SUBGROUP.make(p);
    const pg = q.checkRun.pg;
    const set_ = (h: string) => name(h).replace(/[{}]/g, '').split(', ').map((x) => index(pg, x));
    const sets = q.antworten.map(set_);
    sets.forEach((s, i) => assert.equal(isGroup(pg, s), q.richtig.includes(i), `${p}: ${q.antworten[i]}`));
    assert.deepEqual(sets[0], q.checkRun.set_, p);
    // jede Aussage „A ∘ B = C“ stimmt; in Hinweisen liegt C nicht in der Menge
    const check_ = (t: string, s: number[] | null) => {
      const m = there(name(t).match(/(\S+) ∘ (\S+) = ([^\s.,]+)/));
      assert.ok(m, `${p}: ${t}`);
      const c = composeWith(pg, index(pg, m[1]), index(pg, m[2]));
      assert.equal(OPERATIONS[pg][c].name, m[3], `${p}: ${t}`);
      if (s) assert.ok(s.includes(index(pg, m[1])) && s.includes(index(pg, m[2])) && !s.includes(c), `${p}: ${t}`);
    };
    q.notes_.forEach((h, i) => { if (h) check_(h, sets[i]); });
    check_(q.erklaerung, null);
    // keine äussere Eigenschaft verrät die richtige Antwort
    const memo = (s: number[]) => [s.length, s.filter((i) => OPERATIONS[pg][i].art === 'm').length, s.includes(0)];
    const mr = memo(sets[0]);
    mr.forEach((v, k) => assert.ok(sets.slice(1).some((s) => memo(s)[k] === v), `${p}: Merkmal ${k}`));
  }
});

test('Spiegelungen: Index = Richtung senkrecht zur Linie, mit den Achsen der App; in 6mm ⊥ bzw. ∥ zur Achse', () => {
  const st = startState();
  const direction = (sys: System, v: Vec2) => { const c = cart(metric(st.gitter[sys]), v); return [c[0], -c[1]]; }; // y im Bild nach oben
  const axes: Record<string, Record<string, Vec2>> = {
    rechteckig: { a: [1, 0], b: [0, 1] },
    quadratisch: { a: [1, 0], b: [0, 1], 'a+b': [1, 1], 'a−b': [1, -1] },
    hexagonal: { a1: [1, 0], a2: [0, 1], a3: [-1, -1] },
  };
  const sys: Record<string, System> = { '2mm': 'rechteckig', '4mm': 'quadratisch', '6mm': 'hexagonal' };
  for (const pg of (['2mm', '4mm', '6mm'] as PG[])) {
    const ms = OPERATIONS[pg].filter((o) => o.art === 'm');
    for (const o of ms) {
      const n = direction(sys[pg], axes[sys[pg]][(o.index as string)]);
      const l = [Math.cos((o.w * Math.PI) / 180), Math.sin((o.w * Math.PI) / 180)];
      const dot = (n[0] * l[0] + n[1] * l[1]) / Math.hypot(...n);
      // ohne Zeichen oder mit ⊥: Linie senkrecht zur Richtung im Index; mit ∥: Linie entlang dieser Richtung
      if (o.char === '∥') assert.ok(Math.abs(Math.abs(dot) - 1) < 1e-9, `${pg} ${o.name}`);
      else assert.ok(Math.abs(dot) < 1e-9, `${pg} ${o.name}`);
    }
    // jede Spiegelung mit ∥ steht senkrecht auf der mit ⊥ zur selben Achse
    for (const o of ms.filter((x) => x.char === '∥')) {
      const p = there(ms.find((x) => x.char === '⊥' && x.index === o.index));
      assert.equal(mod180(o.w - p.w), 90, `${pg} ${o.name}`);
    }
  }
  // p3m1 hat die Spiegelungen m_ai⊥, p31m die Spiegelungen m_ai∥ (Skript Abschn. 4.4)
  const angle = (g: string) => elements(group(g)).lines.filter((l) => l.art === 'spiegel')
    .map((l) => { const d = direction('hexagonal', l.richtung); return Math.round(mod180((Math.atan2(d[1], d[0]) * 180) / Math.PI)); });
  const expected_ = (z: string) => OPERATIONS['6mm'].filter((o) => o.art === 'm' && o.char === z).map((o) => o.w).sort((x, y) => x - y);
  assert.deepEqual([...new Set(angle('p3m1'))].sort((x, y) => x - y), expected_('⊥'));
  assert.deepEqual([...new Set(angle('p31m'))].sort((x, y) => x - y), expected_('∥'));
});
