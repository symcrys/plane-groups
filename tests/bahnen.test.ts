// Bahnen von Motiven, Vertreter und Umrechnung auf die konventionelle Zelle (#121; seit #136 für den Modus „Muster entwerfen“).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/ebenengruppen.ts';
import { group, pointOnPosition } from '../src/symmetrie.ts';
import { metric, cart, degrees } from '../src/zeichnung.ts';
import { LATTICE_START, STRUCTURE_RANGE } from '../src/zustand.ts';
import { PRESETS } from '../src/vorgaben.ts';
import { MOTIFS, chiral } from '../src/motive.ts';
import { structureSymmetry, isGiven, designHTML, fixedDetermination } from '../src/struktur.ts';
import { orientation, fromOrientation, motifOrbit, writeOut, representative, sameMotif, convert, representable, imagesWithOperation, imageBelow, representativeOf, notFittingPosition, visibleOp, switchGroup, overlay, adoptionFrom } from '../src/bahnen.ts';
import { basisText, readBasis } from '../src/zustand.ts';

import type { Mat2, Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';

import type { BasisEntry, Structure } from '../src/motive.ts';
import type { Determination } from '../src/bestimmung.ts';

const COLORS: import('../src/zeichnung.ts').Colors = { paper: '#fff', ink: '#000', muted: '#888', line: '#ccc', accent: '#a00', accent2: '#0a0', upper: '#00a', crystal: '#eef', dir: ['#a0a', '#0aa', '#aa0'], fc3: '#333', fc4: '#444' };
/** Symmetrie einer Struktur (die Tests erwarten immer ein Ergebnis). */
const symmetry = (s: Structure) => (structureSymmetry(s) as Determination);
/** Allgemeine Lage: die Wyckoff-Lage mit der grössten Zähligkeit. */
const general = (g: import('../src/symmetrie.ts').Group) => g.wyckoff.reduce((a, w) => (w.n > a.n ? w : a));
/** Gleiche Mengen von Motiven (jedes in der anderen Menge gefunden, gleich viele). */
const equalSets = (a: BasisEntry[], b: BasisEntry[]) => a.length === b.length && a.every((x) => b.some((y) => sameMotif(x, y, 1e-6)));

test('Orientierung: Winkel und Spiegelung hin und zurück', () => {
  for (const w of [0, 17, 90, 135, 200, 359.5]) for (const mirror of [false, true]) {
    const e = { winkel: degrees(w), ...(mirror ? { spiegel: (true as const) } : {}) };
    const z = fromOrientation(orientation(e), 'fahne');
    assert.ok(Math.abs(z.winkel - w) < 1e-9, `${w}° ${mirror}`);
    assert.equal(Boolean(z.spiegel), mirror);
    // achirales Motiv: die Spiegelung entfällt, der Winkel bleibt
    assert.equal(fromOrientation(orientation(e), 'dreieck').spiegel, undefined);
  }
  // von Hand: Drehung um 90° (im Uhrzeigersinn, y nach unten) bildet (1, 0) auf (0, 1) ab
  assert.deepEqual(orientation({ winkel: degrees(90) }).map((z) => z.map((x) => Math.round(x))), [[0, -1], [1, 0]]);
});

test('Bahn eines Fähnchens in allgemeiner Lage: so viele Bilder wie die Zähligkeit nach ITA, und die Bestimmung ergibt die Gruppe', () => {
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol);
    const lattice = LATTICE_START[d.system];
    const M = metric(lattice);
    const w = general(g);
    const e: BasisEntry = { motiv: 'fahne', farbe: 0, p: pointOnPosition(g, w.b, [0.137, 0.291]), winkel: degrees(17) };
    const orbit = motifOrbit(g, M, e);
    assert.equal(orbit.length, w.n, d.symbol);
    assert.deepEqual(orbit[0].p, e.p, `${d.symbol}: das erste Bild ist der Vertreter`);
    assert.equal(orbit.filter((b) => b.spiegel).length, ['p1', 'p2', 'p3', 'p4', 'p6'].includes(d.symbol) ? 0 : w.n / 2, `${d.symbol}: Hälfte gespiegelt, wenn die Gruppe Spiegelungen enthält`);
    const r = symmetry({ ...lattice, basis: orbit });
    assert.equal(r.symbol, d.symbol);
    assert.ok(isGiven(r), `${d.symbol}: die gegebene Zelle ist die konventionelle, Ursprung wie in ITA`);
  }
});

test('jede Wyckoff-Lage aller 17 Gruppen: ein Atom darauf hat so viele Bilder wie ihre Zähligkeit, die Gruppe bleibt', () => {
  let n = 0;
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol);
    const lattice = LATTICE_START[d.system];
    const M = metric(lattice);
    // ein Fähnchen in allgemeiner Lage hält die Gruppe fest, das Atom (Symmetrie ∞m) passt auf jede Lage
    const flag = motifOrbit(g, M, { motiv: 'fahne', farbe: 0, p: pointOnPosition(g, general(g).b, [0.137, 0.291]), winkel: degrees(17) });
    for (const w of g.wyckoff) {
      const atom = motifOrbit(g, M, { motiv: 'atom', farbe: 1, p: pointOnPosition(g, w.b, [0.21, 0.37]), winkel: degrees(0) });
      assert.equal(atom.length, w.n, `${d.symbol} ${w.b}`);
      assert.equal(symmetry({ ...lattice, basis: [...flag, ...atom] }).symbol, d.symbol, `${d.symbol} ${w.b}`);
      n++;
    }
  }
  assert.equal(n, 72, 'Wyckoff-Lagen aller 17 Ebenengruppen (ITA)');
});

test('zusammenfallende Bilder: gleiche einmal; passt die eigene Symmetrie nicht zur Lage, bleiben die verschiedenen alle', () => {
  const R = LATTICE_START.rechteckig; const MR = metric(R);
  const S = LATTICE_START.schiefwinklig; const MS = metric(S);
  // p2, Lage 1a (0, 0): Windrad 2 passt (Symmetrie 2), Fähnchen nicht
  const w2 = motifOrbit(group('p2'), MS, { motiv: 'w2', farbe: 0, p: [0, 0], winkel: degrees(40) });
  assert.equal(w2.length, 1);
  assert.equal(symmetry({ ...S, basis: w2 }).symbol, 'p2');
  const f = motifOrbit(group('p2'), MS, { motiv: 'fahne', farbe: 0, p: [0, 0], winkel: degrees(40) });
  assert.equal(f.length, 2, 'das Bild der Identität und das um 180° gedrehte: verschieden, am selben Ort');
  assert.deepEqual(f.map((b) => [b.winkel, b.spiegel]), [[40, undefined], [220, undefined]]);
  assert.equal(notFittingPosition(group('p2'), MS, { motiv: 'fahne', farbe: 0, p: [0, 0], winkel: degrees(40) }), true);
  // pm, Lage 1a (0, y) auf der Spiegellinie: gleichschenkliges Dreieck passt nur, wenn seine Spiegellinie auf der Linie liegt.
  // Die Linie verläuft in Richtung b (waagrecht); die eigene Spiegellinie des Dreiecks ist seine y-Achse, nach 90° waagrecht.
  // (Bei 0° stünde sie senkrecht; ein einzelnes Dreieck ergäbe dann pm in anderer Aufstellung, deshalb 45°.)
  const across = motifOrbit(group('pm'), MR, { motiv: 'dreieck', farbe: 0, p: [0, 0.3], winkel: degrees(90) });
  const oblique = motifOrbit(group('pm'), MR, { motiv: 'dreieck', farbe: 0, p: [0, 0.3], winkel: degrees(45) });
  assert.deepEqual([across.length, oblique.length], [1, 2], 'passend ausgerichtet ein Bild, sonst auch das Spiegelbild');
  assert.equal(symmetry({ ...R, basis: across }).symbol, 'pm');
});

test('Bilder eines gedrehten, gespiegelten Fähnchens in p4: Winkel um je 90° weiter, nie gespiegelt', () => {
  const Q = LATTICE_START.quadratisch;
  const orbit = motifOrbit(group('p4'), metric(Q), { motiv: 'fahne', farbe: 2, p: [0.1, 0.3], winkel: degrees(10), spiegel: true, groesse: 0.2 });
  assert.deepEqual(orbit.map((b) => Number(b.winkel)).sort((a, b) => a - b), [10, 100, 190, 280]);
  assert.ok(orbit.every((b) => b.spiegel && b.farbe === 2 && b.groesse === 0.2), 'Drehungen erhalten Spiegelung, Farbe und Grösse');
});

/**
 * Zahl der Bahnen der umgerechneten Vorgaben, von Hand: Dreiecksbeispiel Stufe 3 (p2mg) ein Dreieck auf einer
 * Spiegellinie (2c), Fischgrät (p2gg) ein Ziegel in allgemeiner Lage (4c), um ein Drittel versetzt (p2) ein Ziegel
 * auf einem Drehpunkt in der kleineren Zelle, Flechtverband (p4gm) zwei Ziegel je konventioneller Zelle verschiedener
 * Richtung auf den Spiegellinien (4c), eine Bahn.
 */
const ORBITS: Record<string, number> = { dreieck3: 1, fisch: 1, drittel: 1, flecht: 1 };

test('Vertreter: aus jeder Vorgabe, umgerechnet auf die konventionelle Zelle, je Bahn ein Motiv; ausgeschrieben dieselbe Struktur', () => {
  const changed = [];
  for (const v of PRESETS) {
    const st = { ba: v.gitter.ba, gamma: v.gitter.gamma, basis: v.basis };
    const r = symmetry(st);
    const u = convert(st, r);
    if (!isGiven(r)) changed.push(v.id);
    // die Metrik bleibt im Bereich der Regler, die Grösse der Motive auch
    assert.ok(u.ba >= STRUCTURE_RANGE.ba[0] && u.ba <= STRUCTURE_RANGE.ba[1] && u.gamma >= STRUCTURE_RANGE.gamma[0] && u.gamma <= STRUCTURE_RANGE.gamma[1], `${v.id}: ${u.ba}, ${u.gamma}`);
    assert.ok(u.basis.every((e) => (e.groesse as number) >= STRUCTURE_RANGE.groesse[0] && (e.groesse as number) <= STRUCTURE_RANGE.groesse[1]), v.id);
    // danach steht die Gruppe in der neuen Zelle in der Aufstellung nach ITA
    const r2 = symmetry(u);
    assert.equal(r2.symbol, v.expected, v.id);
    assert.ok(isGiven(r2), `${v.id}: Zelle ${JSON.stringify(r2.zelle)}, Ursprung ${r2.origin}`);
    // je Bahn ein Vertreter (Zahl der Bahnen von Hand: unten und im Test „Zahl der Bahnen“)
    const g = group(v.expected); const M = metric(u);
    const vt = representative(g, M, u.basis);
    assert.ok(equalSets(writeOut(g, M, vt), u.basis), `${v.id}: ausgeschrieben wie vorher`);
    if (ORBITS[v.id] !== undefined) assert.equal(vt.length, ORBITS[v.id], `${v.id}: Bahnen`);
  }
  assert.deepEqual(changed.sort(), ['dreieck3', 'drittel', 'fisch', 'flecht'], 'Vorgaben mit anderer Zelle oder anderem Ursprung');
});

test('Umrechnen von der primitiven auf die zentrierte Zelle: die Vertreter ergänzen die Bilder unter der Zentrierung', () => {
  // rechteckiges Gitter b/a = 1,35 mit Atomen in (0, 0) und (½, ½) (c2mm), beschrieben in der primitiven Zelle
  // a_p = (a + b)/2, b_p = (b − a)/2: |a_p| = |b_p|, cos γ = (1,35² − 1)/(1,35² + 1); ein Atom je Zelle (von Hand)
  const gamma = degrees((Math.acos((1.35 ** 2 - 1) / (1.35 ** 2 + 1)) * 180) / Math.PI);
  const st = { ba: 1, gamma, basis: [{ motiv: 'atom', farbe: 0, p: ([0, 0] as import('kristallographie-gemeinsam/js/typen.ts').Vec2), winkel: degrees(0) }] };
  const r = symmetry(st);
  assert.equal(r.symbol, 'c2mm');
  assert.equal(isGiven(r), false);
  const u = convert(st, r);
  assert.ok(Math.abs(u.gamma - 90) < 1e-9 && (Math.abs(u.ba - 1.35) < 1e-9 || Math.abs(u.ba - 1 / 1.35) < 1e-9), `${u.ba}, ${u.gamma}`);
  const M = metric(u);
  const full = writeOut(group('c2mm'), M, representative(group('c2mm'), M, u.basis));
  assert.equal(full.length, 2, 'zwei Atome in der zentrierten Zelle');
  const r2 = symmetry({ ...u, basis: full });
  assert.equal(r2.symbol, 'c2mm');
  assert.ok(isGiven(r2));
});

test('Umrechnen aus anderen Zellen: Gruppe danach nach ITA in der neuen Zelle, Bild nur gedreht, nicht gespiegelt', () => {
  // Struktur jeder Gruppe (Fähnchen in allgemeiner Lage) in einer anderen Zelle P beschrieben; P darf eine Überzelle sein.
  // Die neue Darstellung dreht b′ auf die Waagrechte: Winkel der Motive minus Winkel von b′ (von Hand).
  const cells: Mat2[] = [[[1, 0], [0, 1]], [[1, 1], [0, 1]], [[1, 0], [1, 1]], [[-1, 0], [0, -1]], [[1, -1], [0, 1]], [[0, 1], [-1, 0]], [[2, 0], [0, 1]], [[1, 0], [0, 2]]];
  let links = 0; let n = 0;
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol); const latticeP = LATTICE_START[d.system]; const M = metric(latticeP);
    const orbit = motifOrbit(g, M, { motiv: 'fahne', farbe: 0, p: pointOnPosition(g, general(g).b, [0.137, 0.291]), winkel: degrees(17) });
    for (const P of cells) {
      const A = cart(M, [P[0][0], P[1][0]]); const B = cart(M, [P[0][1], P[1][1]]);
      const la = Math.hypot(...A); const lb = Math.hypot(...B);
      const ba = lb / la; const gamma = (Math.acos((A[0] * B[0] + A[1] * B[1]) / (la * lb)) * 180) / Math.PI;
      if (ba < STRUCTURE_RANGE.ba[0] || ba > STRUCTURE_RANGE.ba[1] || gamma < STRUCTURE_RANGE.gamma[0] || gamma > STRUCTURE_RANGE.gamma[1]) continue;
      if (A[0] * B[1] - A[1] * B[0] >= 0) continue; // nur Zellen, die metrik() ohne Spiegelung darstellt
      const det = P[0][0] * P[1][1] - P[0][1] * P[1][0];
      const fresh_ = (q: Vec2): Vec2 => [(P[1][1] * q[0] - P[0][1] * q[1]) / det, (-P[1][0] * q[0] + P[0][0] * q[1]) / det];
      const phi = (Math.atan2(B[1], B[0]) * 180) / Math.PI;
      const basis: BasisEntry[] = [];
      for (const e of orbit) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        const x = fresh_([e.p[0] + i, e.p[1] + j]);
        if (x.every((v) => v >= -1e-9 && v < 1 - 1e-9)) basis.push({ ...e, p: x, winkel: degrees((((Number(e.winkel) - phi) % 360) + 360) % 360) });
      }
      const st = { ba, gamma: degrees(gamma), basis };
      const r = symmetry(st);
      assert.equal(r.symbol, d.symbol, `${d.symbol} in ${JSON.stringify(P)}`);
      if (r.zelle[0][0] * r.zelle[1][1] - r.zelle[0][1] * r.zelle[1][0] < 0) links++;
      const u = convert(st, r);
      const r2 = symmetry(u);
      assert.equal(r2.symbol, d.symbol);
      assert.ok(isGiven(r2), `${d.symbol} in ${JSON.stringify(P)}: danach Zelle ${JSON.stringify(r2.zelle)}, Ursprung ${r2.origin}`);
      // dasselbe Fähnchen (das erste) ist nach der Umrechnung so gespiegelt wie vorher
      assert.equal(Boolean(u.basis[0].spiegel), Boolean(basis[0].spiegel), `${d.symbol} in ${JSON.stringify(P)}: nicht gespiegelt`);
      n++;
    }
  }
  assert.ok(n >= 80, `${n} Fälle`);
  assert.ok(links > 0, 'darunter Fälle, in denen die Bestimmung eine linkshändige Zelle liefert');
});

test('Umrechnen: hexagonale Zelle a, a + b bei γ = 60° (Händigkeit hängt sonst an der Rundung)', () => {
  // p6, Fähnchen in allgemeiner Lage; dieselbe Struktur in der Zelle a, a + b (γ = 60°)
  const g = group('p6'); const M = metric(LATTICE_START.hexagonal);
  const orbit = motifOrbit(g, M, { motiv: 'fahne', farbe: 0, p: [0.137, 0.291], winkel: degrees(17) });
  for (const gamma of [60, 60.00000000000001]) {
    // neue Lagen: x = x′ + y′·(0)… von Hand: a′ = a, b′ = a + b ⇒ x = x′ + y′, y = y′ ⇒ x′ = x − y, y′ = y
    const B = cart(M, [1, 1]); const phi = (Math.atan2(B[1], B[0]) * 180) / Math.PI;
    const basis: BasisEntry[] = orbit.map((e) => ({ ...e, p: ([((e.p[0] - e.p[1]) % 1 + 1) % 1, e.p[1]] as Vec2), winkel: degrees((((Number(e.winkel) - phi) % 360) + 360) % 360) }));
    const st = { ba: 1, gamma: degrees(gamma), basis };
    const r = symmetry(st);
    assert.equal(r.symbol, 'p6');
    const u = convert(st, r);
    assert.ok(u.basis.every((e) => !e.spiegel), `γ = ${gamma}: p6 hat keine Spiegelungen, das Bild darf nicht gespiegelt werden`);
    assert.ok(isGiven(symmetry(u)), `γ = ${gamma}`);
  }
});

test('Umrechnen: rechteckige Gruppen mit vertauschten Achsen (Bestimmung liefert oft eine linkshändige Zelle)', () => {
  // Struktur in der Standardaufstellung (b/a = 1/q > 1), dann mit vertauschten Achsen beschrieben: Lagen (x, y) → (y, x),
  // b/a = q < 1. Das ist das Spiegelbild an der Diagonalen (von Hand): Motive mit K = [[0, 1], [1, 0]] umorientiert,
  // Grösse mit q skaliert (die neue Länge |a| ist die alte |b|).
  const K: Mat2 = [[0, 1], [1, 0]];
  const times: (A: Mat2, B: Mat2) => Mat2 = (A, B) => [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]], [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]];
  let links = 0;
  for (const s of ['pm', 'pg', 'cm', 'p2mm', 'p2mg', 'p2gg', 'c2mm']) {
    const g = group(s);
    for (const q of [0.5, 0.62, 0.741, 0.9]) {
      const M0 = metric({ ba: 1 / q, gamma: degrees(90) });
      const standard = motifOrbit(g, M0, { motiv: 'fahne', farbe: 0, groesse: 0.1, p: pointOnPosition(g, general(g).b, [0.137, 0.291]), winkel: degrees(17) });
      const latticeP = { ba: q, gamma: degrees(90) };
      const orbit: BasisEntry[] = standard.map((e) => ({ motiv: e.motiv, farbe: e.farbe, p: ([e.p[1], e.p[0]] as Vec2), groesse: 0.1 * q, ...fromOrientation(times(K, orientation(e)), e.motiv) }));
      const r = symmetry({ ...latticeP, basis: orbit });
      assert.equal(r.symbol, s);
      if (r.zelle[0][0] * r.zelle[1][1] - r.zelle[0][1] * r.zelle[1][0] < 0) links++;
      const u = convert({ ...latticeP, basis: orbit }, r);
      // dasselbe erste Fähnchen ist danach so gespiegelt wie vorher
      assert.equal(Boolean(u.basis[0].spiegel), Boolean(orbit[0].spiegel), `${s} ${q}`);
      assert.ok(isGiven(symmetry(u)), `${s} ${q}`);
    }
  }
  assert.ok(links > 0, 'darunter linkshändige Zellen der Bestimmung');
});

test('Vertreter nach einem Link: auf 6 Stellen gerundete Koordinaten fallen zusammen', () => {
  // Koordinaten ohne kleinen Nenner; die Link-Adresse rundet (koordText), Bilder wie x − y weichen dann um ~1e-6 ab
  for (const s of ['p3', 'p6', 'p3m1', 'p31m', 'p6mm', 'p4gm']) {
    const g = group(s); const latticeP = LATTICE_START[g.data.system]; const M = metric(latticeP);
    const orbit = motifOrbit(g, M, { motiv: 'fahne', farbe: 0, p: [0.1234567, 0.2987654], winkel: degrees(17) });
    const read_ = readBasis(basisText(orbit));
    assert.equal(representative(g, M, read_).length, 1, s);
    assert.equal(writeOut(g, M, representative(g, M, read_)).length, orbit.length, s);
  }
});

test('Toleranzen: Bahn und Bestimmung gleich (ein Windrad 2 2e-6 neben dem Drehpunkt bleibt ein Bild)', () => {
  const S = LATTICE_START.schiefwinklig;
  const f = motifOrbit(group('p2'), metric(S), { motiv: 'w2', farbe: 0, p: [2e-6, 0], winkel: degrees(10) });
  assert.equal(f.length, 1);
  assert.equal(symmetry({ ...S, basis: f }).symbol, 'p2');
});

test('Bahn: Gitter passt nicht zum System → Fehler statt falscher Orientierung', () => {
  assert.throws(() => motifOrbit(group('p4'), metric(LATTICE_START.rechteckig), { motiv: 'fahne', farbe: 0, p: [0.1, 0.2], winkel: degrees(0) }), /passt nicht/);
});

test('darstellbar: Metrik und Grösse im Bereich der Regler', () => {
  const B = { ba: STRUCTURE_RANGE.ba, gamma: STRUCTURE_RANGE.gamma, groesse: STRUCTURE_RANGE.groesse };
  const e: BasisEntry = { motiv: 'ziegel', farbe: 0, p: [0, 0], winkel: degrees(0) };
  assert.equal(representable({ ba: 1, gamma: 90, basis: [e] }, B), true);
  assert.equal(representable({ ba: 2.5, gamma: 90, basis: [e] }, B), false, 'b/a zu gross');
  assert.equal(representable({ ba: 1, gamma: 40, basis: [e] }, B), false, 'γ zu klein');
  assert.equal(representable({ ba: 1, gamma: 90, basis: [{ ...e, groesse: 1.2 }] }, B), false, 'Motiv zu gross');
  assert.equal(representable({ ba: 1, gamma: 90, basis: [{ ...e, groesse: 0.01 }] }, B), false, 'Motiv zu klein');
  // umgerechnete Vorgaben sind alle darstellbar
  for (const v of PRESETS) {
    const st = { ba: v.gitter.ba, gamma: v.gitter.gamma, basis: v.basis };
    assert.ok(representable(convert(st, symmetry(st)), B), v.id);
  }
});

test('Vertreter: Zahl der Bahnen bei bekannten Strukturen', () => {
  // Kagome in p6mm: drei Atome auf 3c, eine Bahn; h-BN in p3m1: zwei Bahnen (B und N verschieden); Graphen: 2b, eine Bahn
  for (const [id, n] of ([['kagome', 1], ['hbn', 2], ['graphen', 1], ['lieb', 2], ['dreieck2', 1], ['dreieck1', 2]] as [string, number][])) {
    const v = (PRESETS.find((x) => x.id === id) as import('../src/vorgaben.ts').Preset);
    assert.equal(representative(group(v.expected), metric(v.gitter), v.basis).length, n, id);
  }
});

test('Vertreter: fast symmetrische Lagen (innerhalb der Toleranz der Bestimmung) fallen ganz zusammen', () => {
  // p2mm, Atom fast auf der Spiegellinie x = 0 und sein Bild; dazu ein zweites Atom 5e-5 neben dem Bild eines ersten
  const R = LATTICE_START.rechteckig; const M = metric(R); const g = group('p2mm');
  const basis: BasisEntry[] = [
    { motiv: 'atom', farbe: 0, p: [0.00004, 0.3], winkel: degrees(0) },
    { motiv: 'atom', farbe: 0, p: [0.99996, 0.7], winkel: degrees(0) },
    { motiv: 'fahne', farbe: 1, p: [0.2, 0.3], winkel: degrees(10) },
    { motiv: 'fahne', farbe: 1, p: [0.80005, 0.3], winkel: degrees(170), spiegel: true },
  ];
  const vt = representative(g, M, basis);
  assert.equal(vt.length, 2, 'ein Vertreter je Bahn');
  assert.ok(vt[0].p[0] === 0 && Math.abs(vt[0].p[1] - 0.3) < 1e-12, `auf die Spiegellinie eingerastet: ${vt[0].p}`);
  assert.equal(writeOut(g, M, vt).length, 2 + 4, 'Atom auf der Spiegellinie: 2 Bilder; Fähnchen allgemein: 4');
  assert.equal(symmetry({ ...R, basis: writeOut(g, M, vt) }).symbol, 'p2mm');
});

test('Vertreter in einer kleineren Gruppe als der bestimmten: mehr Bahnen, dieselbe Struktur', () => {
  const v = (PRESETS.find((x) => x.id === 'kagome') as import('../src/vorgaben.ts').Preset);
  const M = metric(v.gitter);
  for (const [s, n] of ([['p6mm', 1], ['p6', 1], ['p3', 1], ['p2', 3], ['p1', 3]] as [string, number][])) {
    const vt = representative(group(s), M, v.basis);
    assert.equal(vt.length, n, s);
    assert.ok(equalSets(writeOut(group(s), M, vt), v.basis), s);
  }
});

test('Motive: Spiegelung nur bei chiralen Motiven im Ergebnis', () => {
  const g = group('p4mm'); const M = metric(LATTICE_START.quadratisch);
  for (const motif of Object.keys(MOTIFS)) {
    const orbit = motifOrbit(g, M, { motiv: motif, farbe: 0, p: [0.13, 0.29], winkel: degrees(5) });
    assert.equal(orbit.some((b) => b.spiegel), chiral(motif), motif);
  }
});

test('Bild und Vertreter: vertreterVon kehrt bildUnter um, für alle Operationen aller 17 Gruppen', () => {
  for (const d of PLANE_GROUPS) {
    const g = group(d.symbol); const M = metric(LATTICE_START[d.system]);
    for (const e of ([
      { motiv: 'fahne', farbe: 1, p: [0.137, 0.291], winkel: degrees(17) },
      { motiv: 'w3', farbe: 0, p: [0.4, 0.05], winkel: degrees(200), spiegel: true, groesse: 0.2 },
    ] as BasisEntry[])) {
      g.alle.forEach((op) => {
        const v = representativeOf(op, M, imageBelow(op, M, e));
        assert.ok(sameMotif(v, e, 1e-9) && Boolean(v.spiegel) === Boolean(e.spiegel), `${d.symbol}`);
      });
      // bilderMitOperation: jedes Bild ist das Bild unter seiner Operation
      for (const { bild: image, op } of imagesWithOperation(g, M, e)) assert.ok(sameMotif(image, imageBelow(g.alle[op], M, e), 1e-9), d.symbol);
    }
  }
});

test('passtNichtZurLage: eigene Symmetrie des Motivs gegen die Lagesymmetrie', () => {
  const S = metric(LATTICE_START.schiefwinklig); const R = metric(LATTICE_START.rechteckig); const Q = metric(LATTICE_START.quadratisch);
  const e: (motif: string, p: Vec2, w: number) => BasisEntry = (motif, p, w) => ({ motiv: motif, farbe: 0, p, winkel: degrees(w) });
  assert.equal(notFittingPosition(group('p2'), S, e('fahne', [0, 0], 10)), true, 'Fähnchen auf 2-zähligem Punkt');
  assert.equal(notFittingPosition(group('p2'), S, e('w2', [0, 0], 10)), false, 'Windrad 2');
  assert.equal(notFittingPosition(group('p2'), S, e('fahne', [0.2, 0.3], 10)), false, 'allgemeine Lage');
  assert.equal(notFittingPosition(group('pm'), R, e('dreieck', [0, 0.3], 90)), false, 'Spiegellinie des Dreiecks auf der Linie (von Hand, siehe oben)');
  assert.equal(notFittingPosition(group('pm'), R, e('dreieck', [0, 0.3], 45)), true, 'schräg');
  assert.equal(notFittingPosition(group('p4mm'), Q, e('quadrat', [0, 0], 30)), true, 'Quadrat gedreht auf 4mm');
  assert.equal(notFittingPosition(group('p4mm'), Q, e('quadrat', [0, 0], 0)), false, 'Quadrat in Achsenlage auf 4mm');
  assert.equal(notFittingPosition(group('p4mm'), Q, e('w4', [0.5, 0.5], 0)), true, 'Windrad 4 auf 4mm: Spiegellinien fehlen');
});

test('sichtbareOp: auf einer speziellen Lage zeigt die Auswahl das gezeichnete Bild', () => {
  const g = group('p4mm'); const M = metric(LATTICE_START.quadratisch);
  const generalPos: BasisEntry = { motiv: 'fahne', farbe: 0, p: [0.13, 0.29], winkel: degrees(30) };
  for (let op = 0; op < g.alle.length; op++) assert.equal(visibleOp(g, M, generalPos, op), op, 'allgemeine Lage: jedes Bild gezeichnet');
  // auf ½, ½ (Lage 1b, 4mm) liegen alle Bilder des Fähnchens an einem Ort, aber verschieden: alle gezeichnet
  const special: BasisEntry = { ...generalPos, p: [0.5, 0.5] };
  assert.equal(motifOrbit(g, M, special).length, 8);
  for (let op = 0; op < g.alle.length; op++) assert.equal(visibleOp(g, M, special, op), op);
  // ein Quadrat dort: alle Bilder gleich, gezeichnet ist nur das der Identität
  const square: BasisEntry = { motiv: 'quadrat', farbe: 0, p: [0.5, 0.5], winkel: degrees(0) };
  assert.equal(motifOrbit(g, M, square).length, 1);
  for (let op = 0; op < g.alle.length; op++) assert.equal(visibleOp(g, M, square, op), 0);
});

test('gruppeWechseln: Vertreter bleiben, Gitter nach dem System, Grenze nach allgemeiner Zähligkeit', () => {
  const v = (PRESETS.find((x) => x.id === 'kagome') as import('../src/vorgaben.ts').Preset);
  const en = { ba: v.gitter.ba, gamma: v.gitter.gamma, basis: v.basis.slice(0, 1) };
  const p6 = switchGroup(en, 'p6', 48);
  assert.ok(p6 && p6.basis === en.basis && p6.gruppe === 'p6' && p6.ba === 1 && p6.gamma === 120);
  assert.equal(switchGroup(en, 'p6mm', 11), null, 'ein Vertreter × 12 > 11: Grenze');
  assert.ok(switchGroup(en, 'p6mm', 12), 'genau an der Grenze');
  // rechteckig: b/a bleibt, γ = 90°; passt das Gitter nicht zum System, gilt das Startgitter des Systems
  const r = switchGroup({ ba: 1.3, gamma: degrees(90), basis: [{ motiv: 'atom', farbe: 0, p: [0.2, 0.3], winkel: degrees(0) }] }, 'pm', 48);
  assert.deepEqual(r && [r.ba, r.gamma, r.basis.length], [1.3, 90, 1]);
  const q = switchGroup({ ba: 1.3, gamma: degrees(100), basis: [] }, 'p4mm', 48);
  assert.deepEqual(q && [q.ba, q.gamma], [LATTICE_START.quadratisch.ba, LATTICE_START.quadratisch.gamma]);
});

test('Zusammenfallende Bilder: verschiedene bleiben alle, gleiche einmal (Konzept „Muster entwerfen“, Punkt 14)', () => {
  const g = group('p4mm'); const M = metric(LATTICE_START.quadratisch);
  // Fähnchen auf dem 4-zähligen Drehpunkt: die vier Drehbilder fallen auf einen Ort, sind aber verschiedene Bilder
  const f: BasisEntry = { motiv: 'fahne', farbe: 0, p: [0, 0], winkel: degrees(0) };
  assert.equal(imagesWithOperation(g, M, f).length, 8, 'alle 8 verschieden (chirales Fähnchen, 4mm hat 8 Operationen)');
  assert.equal(overlay(g, M, f), 8);
  assert.equal(notFittingPosition(g, M, f), true);
  // Quadrat auf der Lage 4mm: alle Bilder gleich, ein Bild
  const q: BasisEntry = { motiv: 'quadrat', farbe: 0, p: [0, 0], winkel: degrees(0) };
  assert.equal(imagesWithOperation(g, M, q).length, 1);
  assert.equal(overlay(g, M, q), 1);
  assert.equal(notFittingPosition(g, M, q), false);
  // Quadrat um 45° gedreht auf der Mitte (Lage 4mm): ebenfalls dasselbe Quadrat
  assert.equal(imagesWithOperation(g, M, { ...q, winkel: degrees(45) }).length, 1);
  // Windrad 4 auf dem Drehpunkt: die 4 Drehungen decken es, die 4 Spiegelungen ergeben das Spiegelbild
  const w: BasisEntry = { motiv: 'w4', farbe: 0, p: [0, 0], winkel: degrees(0) };
  assert.equal(imagesWithOperation(g, M, w).length, 2, 'Windrad und sein Spiegelbild');
  // Atom auf einer allgemeinen Lage: 8 Bilder an 8 Orten, keine Überlagerung
  const a: BasisEntry = { motiv: 'atom', farbe: 0, p: [0.1, 0.2], winkel: degrees(0) };
  assert.equal(imagesWithOperation(g, M, a).length, 8);
  assert.equal(overlay(g, M, a), 1);
  // das erste Bild ist das der Identität (Vertreter zuerst)
  assert.ok(imagesWithOperation(g, M, w)[0].op === 0 && sameMotif(imagesWithOperation(g, M, w)[0].bild, w));
});

test('uebernahmeVon: Umstellung der Zelle bzw. nur des Ursprungs, Gründe', () => {
  const from = (id: string) => {
    const v = (PRESETS.find((x) => x.id === id) as import('../src/vorgaben.ts').Preset);
    const drawn_ = { ba: v.gitter.ba, gamma: v.gitter.gamma, basis: v.basis };
    return adoptionFrom(drawn_, symmetry(drawn_), STRUCTURE_RANGE, 48);
  };
  const d = from('drittel'); const o = from('dreieck3'); const k = from('kagome');
  assert.ok('struktur' in d && d.conversion.zelle !== null, 'drittel: andere Zelle');
  assert.ok('struktur' in o && o.conversion.zelle === null && o.conversion.origin !== null, 'dreieck3: nur der Ursprung');
  assert.deepEqual('struktur' in o && o.conversion.origin, [0.25, 0.25]);
  assert.ok('struktur' in k && k.conversion.zelle === null && k.conversion.origin === null && k.struktur.gruppe === 'p6mm');
  assert.deepEqual(adoptionFrom({ ba: 1, gamma: degrees(90), basis: [] }, null, STRUCTURE_RANGE, 48), { grund: 'Die Basis ist leer.' });
  const kv = (PRESETS.find((x) => x.id === 'kagome') as import('../src/vorgaben.ts').Preset);
  const kg = { ba: kv.gitter.ba, gamma: kv.gitter.gamma, basis: kv.basis };
  assert.ok('grund' in adoptionFrom(kg, symmetry(kg), STRUCTURE_RANGE, 11), 'Grenze');
});

test('entwurfHTML: leer, Lage und Bilder je Zelle, überlagerte Bilder, Umstellung', () => {
  const R = LATTICE_START.rechteckig;
  const clear = (h: string) => h.replace(/<[^>]+>/g, '');
  // leerer Entwurf: Gruppe und Facts, Hinweis zum Hinzufügen, keine Tabelle
  const empty = designHTML({ ...R, gruppe: 'pm', basis: [], striche: [], elemente: true, ae: false, bindungen: true }, COLORS);
  assert.match(empty, /Der Entwurf ist leer/); assert.doesNotMatch(empty, /<table/);
  assert.match(clear(empty), /gewählt, nicht bestimmt/);
  // pm, Dreieck auf der Spiegellinie (0, y), um 45° gedreht: eigene Symmetrie m, aber falsch ausgerichtet → überlagert
  const en = { ...R, gruppe: 'pm', striche: [], elemente: true, ae: false, bindungen: true, basis: ([{ motiv: 'dreieck', farbe: 0, p: [0, 0.3], winkel: degrees(45) }] as BasisEntry[]) };
  const h = designHTML(en, COLORS);
  assert.match(h, /Überlagerte Bilder/);
  assert.match(h, /Wyckoff-Lage|1 <span class="wy">a<\/span>/);
  assert.match(clear(h), /2, davon 2 überlagert/);
  assert.match(clear(h), /Gruppe und Zelle bleiben fest/);
  // passendes Motiv: ein Bild auf der Lage, keine Überlagerung
  const ok = designHTML({ ...en, basis: [{ motiv: 'atom', farbe: 0, p: [0, 0.3], winkel: degrees(0) }] }, COLORS);
  assert.doesNotMatch(ok, /Überlagerte Bilder/); assert.match(clear(ok), /1 a\s*\.m\.\s*1/);
  // Umstellung: Zelle → gedreht; nur Ursprung → verschoben
  const q = { ...LATTICE_START.quadratisch, gruppe: 'p4mm', striche: [], elemente: true, ae: false, bindungen: true, basis: [] };
  assert.match(designHTML(q, COLORS, { zelle: [[1, 1], [-1, 1]], origin: null }), /gedreht/);
  const onlyU = designHTML(q, COLORS, { zelle: null, origin: [0.25, 0.25] });
  assert.match(onlyU, /nur verschoben/); assert.doesNotMatch(onlyU, /gedreht/);
  assert.doesNotMatch(designHTML(q, COLORS, null), /umgestellt/);
});

test('festeBestimmung: die gewählte Gruppe in der gegebenen Zelle, ohne Elemente der Bestimmung', () => {
  const r = fixedDetermination({ ...LATTICE_START.hexagonal, gruppe: 'p31m' });
  assert.equal(r.symbol, 'p31m'); assert.equal(r.ordering, group('p31m').ordering);
  assert.deepEqual([r.zelle, r.origin, r.primitive, r.points], [[[1, 0], [0, 1]], [0, 0], 1, []]);
});

test('passtNichtZurLage: hexagonal, Dreieck auf der Lage 3m von p3m1', () => {
  const g = group('p3m1'); const M = metric(LATTICE_START.hexagonal);
  const fits = (w: number) => !notFittingPosition(g, M, { motiv: 'dreieck3', farbe: 0, p: [0, 0], winkel: degrees(w) });
  // Die Spiegellinien der Lage 1a liegen 60° auseinander, das Dreieck hat 3m: genau eine von 0° und 30° passt (von Hand)
  assert.equal([fits(0), fits(30)].filter(Boolean).length, 1);
  assert.equal(fits(15), false);
  assert.equal(fits(0), fits(120), 'um 120° gedreht dasselbe');
});
