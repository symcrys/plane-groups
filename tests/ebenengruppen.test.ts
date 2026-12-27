// Die 17 Ebenengruppen: Daten nach ITA Vol. A (2006), Part 6, gegen die Rechnung in src/symmetrie.ts.
// Jede Angabe in src/ebenengruppen.ts, die sich berechnen lässt, wird hier nachgerechnet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/ebenengruppen.ts';
import {
  group, generators, completion, equalModLattice, pointGroup, describe, compose, translation,
  opText, elements, stabilizer, pos, orbit, mod1, art, pointOnPosition,
} from '../src/symmetrie.ts';
import { posSymbolSoFar } from './bisher.ts';
import { readOp } from './hilfen.ts';
import { ita2006 } from './ita2006.ts';

// Reproduzierbarer Zufall (LCG), damit Fehlschläge nachvollziehbar sind
function chance(seed = 12345) {
  let s = seed >>> 0;
  return () => { s = (1664525 * s + 1013904223) >>> 0; return s / 2 ** 32; };
}

const ALL = PLANE_GROUPS.map((d) => d.symbol);

test('17 Gruppen, Nummern 1–17, Symbole wie in ITA', () => {
  assert.deepEqual(PLANE_GROUPS.map((d) => d.nr), Array.from({ length: 17 }, (_, i) => i + 1));
  assert.deepEqual(ALL, ['p1', 'p2', 'pm', 'pg', 'cm', 'p2mm', 'p2mg', 'p2gg', 'c2mm', 'p4', 'p4mm', 'p4gm', 'p3', 'p3m1', 'p31m', 'p6', 'p6mm']);
  // Seiten in ITA: Nr. n auf S. 91 + n
  for (const d of PLANE_GROUPS) assert.equal(d.page, 91 + d.nr, d.symbol);
});

test('Kristallsysteme und Bravais-Gitter: 4 Systeme, 5 Gitter', () => {
  const num_ = (f: (d: import('../src/ebenengruppen.ts').PlaneGroup) => string) => Object.fromEntries([...new Set(PLANE_GROUPS.map(f))].map((k) => [k, PLANE_GROUPS.filter((d) => f(d) === k).length]));
  assert.deepEqual(num_((d) => d.system), { schiefwinklig: 2, rechteckig: 7, quadratisch: 3, hexagonal: 5 });
  assert.deepEqual(num_((d) => d.bravais), { mp: 2, op: 5, oc: 2, tp: 3, hp: 5 });
  for (const d of PLANE_GROUPS) assert.equal(d.symbol[0] === 'c', d.bravais === 'oc', d.symbol);
});

test('Lesen und Schreiben der Koordinatenpaare ist umkehrbar', () => {
  for (const d of PLANE_GROUPS) for (const s of ita2006(d.symbol).ops) assert.equal(opText(readOp(s)), s, `${d.symbol}: ${s}`);
});

for (const id of ALL) {
  test(`${id}: Operationen bilden eine Gruppe (modulo Gitter), Ordnung wie Zähligkeit der allgemeinen Lage`, () => {
    const g = group(id);
    const reps = g.alle;
    for (const a of reps) for (const b of reps) {
      const c = compose(a, b);
      assert.ok(reps.some((r) => equalModLattice(r, c)), `${id}: abgeschlossen`);
    }
    // keine Doppelten
    reps.forEach((a, i) => reps.forEach((b, j) => { if (i < j) assert.ok(!equalModLattice(a, b), `${id}: doppelt`); }));
    const general = g.wyckoff[0];
    assert.equal(general.sym, '1');
    assert.equal(general.n, g.ordering, `${id}: Zähligkeit der allgemeinen Lage`);
    assert.equal(general.koord.length * g.centr.length, g.ordering);
    // die Koordinaten der allgemeinen Lage sind genau die Operationen
    assert.deepEqual(general.koord, ita2006(id).ops);
  });

  test(`${id}: die Erzeugenden nach ITA erzeugen die ganze Gruppe`, () => {
    const g = group(id);
    const ops = completion(generators(g));
    assert.equal(ops.length, g.ordering);
    for (const op of g.alle) assert.ok(ops.some((o) => equalModLattice(o, op)), id);
  });

  test(`${id}: Beschreibung der Operationen wie in ITA „Symmetry operations“`, () => {
    const g = group(id);
    const ita = ita2006(id);
    assert.deepEqual(g.opsText, ita.opsText);
    assert.deepEqual(g.centrText, ita.centrText ?? null);
    assert.equal(g.centr.length, ita.zentrierung?.length ?? 1);
  });

  test(`${id}: Punktgruppe`, () => {
    assert.equal(pointGroup(group(id)).name, group(id).data.punktgruppe);
  });

  test(`${id}: Wyckoff-Lagen: Zähligkeit, Lagesymmetrie und Koordinaten wie in ITA`, () => {
    const g = group(id);
    const rnd = chance(g.data.nr);
    const letters = g.wyckoff.map((w) => w.b);
    // Buchstaben von unten nach oben ohne Lücke: a, b, c, …
    assert.deepEqual([...letters].reverse(), letters.map((_, i) => String.fromCharCode(97 + i)));
    for (const w of g.wyckoff) {
      assert.equal(w.koord.length * g.centr.length, w.n, `${id} ${w.b}: Zahl der Koordinaten`);
      for (let attempt = 0; attempt < 5; attempt++) {
        const q = [0.05 + 0.4 * rnd(), 0.05 + 0.4 * rnd()]; // freie Parameter, nicht speziell
        const points = w.koord.map((k) => { const o = readOp(k); return ([o.R[0][0] * q[0] + o.R[0][1] * q[1] + o.t[0], o.R[1][0] * q[0] + o.R[1][1] * q[1] + o.t[1]] as import('kristallographie-gemeinsam/js/typen.ts').Vec2); });
        const p = points[0];
        const stab = stabilizer(g, p);
        assert.equal(g.ordering / stab.length, w.n, `${id} ${w.b}: Zähligkeit`);
        assert.equal(posSymbolSoFar(g, stab), w.sym, `${id} ${w.b}: Lagesymmetrie`);
        // Bahn = die in ITA aufgeführten Koordinaten mit Zentrierung, modulo 1
        const ita = [];
        for (const z of g.centr) for (const r of points) ita.push([mod1(r[0] + z[0]), mod1(r[1] + z[1])]);
        const b = orbit(g, p);
        assert.equal(b.length, w.n, `${id} ${w.b}: Bahn`);
        for (const r of ita) assert.ok(b.some((s) => Math.abs(s[0] - r[0]) < 1e-9 && Math.abs(s[1] - r[1]) < 1e-9), `${id} ${w.b}: ${r} in Bahn`);
        // und die Rückrichtung: jeder Punkt der Bahn wird als diese Lage erkannt
        for (const s of b) assert.equal(pos(g, s).letter, w.b, `${id} ${w.b}: ${s}`);
      }
    }
  });

  test(`${id}: jeder Punkt der Zelle gehört zu genau einer Wyckoff-Lage mit passender Symmetrie`, () => {
    // Raster mit Schritt 1/24 trifft alle speziellen Lagen (Nenner 2, 3, 4, 6, 8, 12)
    const g = group(id);
    for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) {
      const p: import('kristallographie-gemeinsam/js/typen.ts').Vec2 = [i / 24, j / 24];
      const l = pos(g, p);
      assert.equal(l.zaehligkeit, l.wyckoff.n, `${id} (${p}): Zähligkeit`);
      assert.equal(l.symbol, l.wyckoff.sym, `${id} (${p}): Lagesymmetrie`);
    }
  });

  test(`${id}: asymmetrische Einheit: Fläche und lückenlose Zerlegung der Zelle`, () => {
    const g = group(id);
    const e = g.ae;
    let area = 0;
    for (let i = 0; i < e.length; i++) { const [a, b] = e[i]; const [c, d] = e[(i + 1) % e.length]; area += a * d - b * c; }
    assert.ok(Math.abs(Math.abs(area) / 2 - 1 / g.ordering) < 1e-12, `${id}: Fläche ${Math.abs(area) / 2}`);
    // Punkt im Polygon (konvex, Ecken der Reihe nach), mit Abstand zum Rand
    const inside_ = (p: number[], edge: number) => {
      let vz = 0;
      for (let i = 0; i < e.length; i++) {
        const [a, b] = e[i]; const [c, d] = e[(i + 1) % e.length];
        const l = Math.hypot(c - a, d - b);
        const cross = ((c - a) * (p[1] - b) - (d - b) * (p[0] - a)) / l;
        if (Math.abs(cross) < edge) return null;
        const s = Math.sign(cross);
        if (vz === 0) vz = s; else if (s !== vz) return false;
      }
      return true;
    };
    const rnd = chance(100 + g.data.nr);
    let reviewed = 0;
    for (let n = 0; n < 400; n++) {
      const p = [rnd(), rnd()];
      const images = g.alle.map((op) => { const q = op.R.map((z, k) => z[0] * p[0] + z[1] * p[1] + op.t[k]); return q.map(mod1); });
      const positions = images.map((q) => inside_(q, 1e-6));
      if (positions.includes(null)) continue;
      assert.equal(positions.filter(Boolean).length, 1, `${id}: (${p}) genau ein Bild in der asymmetrischen Einheit`);
      reviewed++;
    }
    assert.ok(reviewed > 200, `${id}: genug Stichproben (${reviewed})`);
  });
}

test('Lage: Punkte ausserhalb der Zelle und am Zellrand (Review PR #1)', () => {
  // ganzzahlig verschoben: dieselbe Lage wie in der Zelle
  const l = pos(group('p2'), [3, 0]);
  assert.equal(l.letter, 'a'); assert.equal(l.zaehligkeit, 1); assert.deepEqual(l.punkt, [0, 0]);
  assert.equal(pos(group('p4mm'), [-0.5, 2.5]).letter, 'b');
  // Bahn: Bilder knapp beiderseits des Zellrands sind derselbe Punkt
  assert.equal(orbit(group('p2'), [1e-12, 0]).length, 1);
  assert.equal(orbit(group('p2mm'), [1 - 1e-12, 0.3]).length, 2);
});

test('Lage: nahe einer speziellen Lage wird eingerastet, Angaben passen zusammen (Review PR #1)', () => {
  const p6 = pos(group('p6'), [6e-7, 0]);
  assert.equal(p6.letter, 'a'); assert.equal(p6.zaehligkeit, 1); assert.equal(p6.symbol, '6..');
  const pm = pos(group('pm'), [3e-7, 0.25]);
  assert.equal(pm.letter, 'a'); assert.equal(pm.zaehligkeit, 1); assert.equal(pm.symbol, '.m.');
  assert.deepEqual(pm.punkt, [0, 0.25]);
  // ausserhalb der Toleranz: allgemeine Lage
  assert.equal(pos(group('pm'), [1e-3, 0.25]).letter, 'c');
  // für jede spezielle Lage aller Gruppen: leicht verschobene Punkte rasten auf dieselbe Lage
  // ein, und Zähligkeit und Lagesymmetrie stimmen mit ITA überein
  const rnd = chance(7);
  for (const id of ALL) {
    const g = group(id);
    for (const w of g.wyckoff.slice(1)) {
      const q = [0.05 + 0.4 * rnd(), 0.05 + 0.4 * rnd()];
      const o = readOp(w.koord[0]);
      const p = [o.R[0][0] * q[0] + o.R[0][1] * q[1] + o.t[0], o.R[1][0] * q[0] + o.R[1][1] * q[1] + o.t[1]];
      for (const d of [[3e-7, 0], [0, -3e-7], [2e-7, 2e-7]]) {
        const l2 = pos(g, [p[0] + d[0], p[1] + d[1]]);
        assert.equal(l2.letter, w.b, `${id} ${w.b}`);
        assert.equal(l2.zaehligkeit, w.n, `${id} ${w.b}: Zähligkeit`);
        assert.equal(l2.symbol, w.sym, `${id} ${w.b}: Lagesymmetrie`);
        assert.equal(orbit(g, l2.punkt).length, w.n, `${id} ${w.b}: Bahn`);
      }
    }
  }
});

test('punktAufLage: jede Lage von jedem Ausgangspunkt aus erreichbar (Review PR #2)', () => {
  for (const id of ALL) {
    const g = group(id);
    const starts: import('kristallographie-gemeinsam/js/typen.ts').Vec2[] = [[0.12, 0.31], ...g.wyckoff.map((w) => pointOnPosition(g, w.b, [0.12, 0.31]))];
    for (const p of starts) for (const w of g.wyckoff) {
      assert.equal(pos(g, pointOnPosition(g, w.b, p)).letter, w.b, `${id}: ${w.b} von (${p})`);
    }
  }
  // Beispiel aus dem Review: p4mm von 1a aus auf 4f
  const g = group('p4mm');
  const p = pointOnPosition(g, 'f', [0, 0]);
  assert.equal(pos(g, p).letter, 'f');
  assert.ok(Math.abs(p[0] - p[1]) < 1e-12 || Math.abs(p[0] + p[1] - 1) < 1e-12);
});

test('Symmetrieelemente: Zahl der Drehpunkte und Linien je Zelle (Rand eingeschlossen)', () => {
  // Abgezählt in den Diagrammen von ITA Part 6 (Elementarzelle mit Rand); Linien, die die Zelle
  // nur in einer Ecke berühren, zählen nicht
  const num_ = (id: string) => {
    const e = elements(group(id));
    const rot: Record<number, number> = {};
    for (const d of e.drehpunkte) rot[d.n] = (rot[d.n] ?? 0) + 1;
    return { dreh: rot, spiegel: e.lines.filter((l) => l.art === 'spiegel').length, gleit: e.lines.filter((l) => l.art === 'gleit').length };
  };
  assert.deepEqual(num_('p1'), { dreh: {}, spiegel: 0, gleit: 0 });
  assert.deepEqual(num_('p2'), { dreh: { 2: 9 }, spiegel: 0, gleit: 0 });
  assert.deepEqual(num_('pm'), { dreh: {}, spiegel: 3, gleit: 0 });
  assert.deepEqual(num_('pg'), { dreh: {}, spiegel: 0, gleit: 3 });
  assert.deepEqual(num_('cm'), { dreh: {}, spiegel: 3, gleit: 2 });
  assert.deepEqual(num_('p2mm'), { dreh: { 2: 9 }, spiegel: 6, gleit: 0 });
  assert.deepEqual(num_('p2mg'), { dreh: { 2: 9 }, spiegel: 2, gleit: 3 });
  assert.deepEqual(num_('p2gg'), { dreh: { 2: 9 }, spiegel: 0, gleit: 4 });
  assert.deepEqual(num_('c2mm'), { dreh: { 2: 13 }, spiegel: 6, gleit: 4 });
  assert.deepEqual(num_('p4'), { dreh: { 2: 4, 4: 5 }, spiegel: 0, gleit: 0 });
  assert.deepEqual(num_('p4mm'), { dreh: { 2: 4, 4: 5 }, spiegel: 8, gleit: 4 });
  assert.deepEqual(num_('p4gm'), { dreh: { 2: 4, 4: 5 }, spiegel: 4, gleit: 6 });
  assert.deepEqual(num_('p3'), { dreh: { 3: 6 }, spiegel: 0, gleit: 0 });
  assert.deepEqual(num_('p6'), { dreh: { 2: 5, 3: 2, 6: 4 }, spiegel: 0, gleit: 0 });
});

test('hexagonal: Spiegellinien wechseln mit parallelen Gleitspiegellinien ab (ITA Abschn. 4.3.5.5)', () => {
  for (const id of ['p3m1', 'p31m', 'p6mm']) {
    const { lines } = elements(group(id));
    const directions = [...new Set(lines.map((l) => l.richtung.join(',')))];
    assert.equal(directions.length, id === 'p6mm' ? 6 : 3, `${id}: Richtungen`);
    for (const r of directions) {
      const family_ = lines.filter((l) => l.richtung.join(',') === r);
      const [d0, d1] = family_[0].richtung;
      const pos = (l: import('../src/symmetrie.ts').Line) => -d1 * l.punkt[0] + d0 * l.punkt[1];
      family_.sort((u, v) => pos(u) - pos(v));
      for (let i = 1; i < family_.length; i++) assert.notEqual(family_[i].art, family_[i - 1].art, `${id} [${r}]: abwechselnd`);
      // gleicher Abstand zwischen Nachbarn
      for (let i = 2; i < family_.length; i++) {
        assert.ok(Math.abs(pos(family_[i]) - pos(family_[i - 1]) - (pos(family_[1]) - pos(family_[0]))) < 1e-9, `${id} [${r}]: Abstand`);
      }
    }
  }
});

test('Symmetrieelemente: Gleitspiegellinien, die das Symbol nicht nennt', () => {
  // c2mm: Gleitspiegellinien zwischen den Spiegellinien (ITA S. 100, „b 1/4,y“ und „a x,1/4“)
  const c2mm = elements(group('c2mm')).lines.filter((l) => l.art === 'gleit');
  const places = c2mm.map((l) => (l.richtung[0] === 0 ? `x=${l.punkt[0]}` : `y=${l.punkt[1]}`)).sort();
  assert.deepEqual(places, ['x=0.25', 'x=0.75', 'y=0.25', 'y=0.75']);
  // p4mm: diagonale Gleitspiegellinien mit Gleitkomponente (a + b)/2
  const p4mm = elements(group('p4mm')).lines.filter((l) => l.art === 'gleit');
  assert.ok(p4mm.length > 0);
  for (const l of p4mm) {
    assert.equal(Math.abs(l.richtung[0]), 1); assert.equal(Math.abs(l.richtung[1]), 1);
    assert.deepEqual(l.gleit.map(Math.abs), [0.5, 0.5]);
  }
});

test('p4mm: diagonale Spiegellinie verknüpft mit der Translation a ergibt die Gleitspiegellinie durch (1/2, 0)', () => {
  const m = readOp('y,x');
  const op = compose(translation([1, 0]), m);
  assert.equal(describe(op), 'g(1/2,1/2) x+1/2,x');
  const a = (art(op) as Extract<import('../src/symmetrie.ts').Kind, { gleit: unknown }>);
  assert.deepEqual(a.gleit, [0.5, 0.5]);
});

test('c2mm: Spiegellinie verknüpft mit der Zentrierungstranslation ergibt die Gleitspiegellinie b bei x = 1/4', () => {
  const op = compose(translation([0.5, 0.5]), readOp('-x,y'));
  assert.equal(describe(op), 'b 1/4,y');
});

test('Dreiecksbeispiel: Lagen der Dreiecke in pm, cm und p2mg (Konzept §3.2)', () => {
  // Stufe 1, pm: Dreiecke bei (0, y) und (1/2, y) auf 1a und 1b, Lagesymmetrie .m.
  assert.deepEqual([pos(group('pm'), [0, 0]).letter, pos(group('pm'), [0.5, 0.5]).letter], ['a', 'b']);
  assert.equal(pos(group('pm'), [0, 0]).symbol, '.m.');
  // Stufe 2, cm: beide Dreiecke bilden die Bahn von 2a
  const cm = orbit(group('cm'), [0, 0]);
  assert.deepEqual(cm, [[0, 0], [0.5, 0.5]]);
  assert.equal(pos(group('cm'), [0, 0]).letter, 'a');
  // Stufe 3, p2mg: Ursprung auf dem Drehpunkt (1/4, 1/4) der Struktur; Dreiecke dann bei
  // (3/4, 3/4) und (1/4, 1/4) relativ zu diesem Ursprung: Lage 2c (1/4, y), Lagesymmetrie .m.
  const l = pos(group('p2mg'), [0.25, 0.25]);
  assert.equal(l.letter, 'c'); assert.equal(l.symbol, '.m.'); assert.equal(l.zaehligkeit, 2);
  const b = orbit(group('p2mg'), [0.25, 0.25]).map((p) => p.join(',')).sort();
  assert.deepEqual(b, ['0.25,0.25', '0.75,0.75']);
});

test('Namen für die Anzeige: Kristallsysteme und Bravais-Gitter aller 17 Gruppen (#55)', async () => {
  const { PLANE_GROUPS, SYSTEMS, BRAVAIS, ORIGIN } = await import('../src/ebenengruppen.ts');
  assert.deepEqual(Object.fromEntries(Object.entries(SYSTEMS).map(([k, v]) => [k, v.name])),
    { schiefwinklig: 'schiefwinklig', rechteckig: 'rechteckig', quadratisch: 'quadratisch', hexagonal: 'hexagonal' });
  assert.deepEqual({ ...BRAVAIS }, { mp: 'schiefwinklig primitiv', op: 'rechteckig primitiv', oc: 'rechteckig zentriert', tp: 'quadratisch primitiv', hp: 'hexagonal primitiv' });
  for (const d of PLANE_GROUPS) {
    assert.ok(Object.hasOwn(BRAVAIS, d.bravais), `${d.symbol}: ${d.bravais}`);
    // Name des Gitters beginnt mit dem System der Gruppe
    assert.ok(BRAVAIS[d.bravais].startsWith(SYSTEMS[d.system].name), d.symbol);
  }
  // Ursprung als Text statt als Lagesymmetrie: nur p1, p2mg und p4gm
  assert.deepEqual(PLANE_GROUPS.filter((d) => Object.hasOwn(ORIGIN, d.origin)).map((d) => [d.symbol, d.origin]),
    [['p1', 'beliebig'], ['p2mg', '21g'], ['p4gm', '41g']]);
});
