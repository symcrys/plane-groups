// Modus „Gitter und Basis“: Vorgaben, Motive, Kenndaten und Link-Adresse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, preset } from '../src/presets.ts';
import { MOTIFS, MOTIF_ROWS, motifCart, chiral } from '../src/motifs.ts';
import { ORNAMENTS, ornamentCentre, ORNAMENT_UNIT } from '../src/drawing.ts';
import { motifSVG, motifSymbol, structureSymmetry, basisPositions, structureHTML, structurePanelA, structurePanelB, inConventional, fromConventional, bondsBasis } from '../src/structure.ts';
import { startState, hashOf, applyHash, structureStart, designStart, likePreset, basisText, readBasis, checkStructure, checkDesign, latticeForGroup, orbitWeight } from '../src/state.ts';
import { writtenOut } from '../src/orbits.ts';
import { metric, cart, view, fractionOf } from '../src/drawing.ts';
import { determine } from '../src/determination.ts';
import { degrees } from '../src/drawing.ts';

import type { Vec2, Cartesian } from 'crystallography-shared/js/types.ts';
import type { Determination } from '../src/determination.ts';
import type { BasisEntry, Structure } from '../src/motifs.ts';
import type { Preset } from '../src/presets.ts';
import type { StructureState, DesignState } from '../src/state.ts';

/** Symmetrie einer Struktur; die Tests erwarten immer ein Ergebnis. */
const symmetry = (s: Structure) => (structureSymmetry(s) as Determination);

const COLORS: import('../src/drawing.ts').Colors = { paper: '#fff', ink: '#000', muted: '#888', line: '#ccc', accent: '#a00', accent2: '#0a0', upper: '#00a', crystal: '#eef', dir: ['#a0a', '#0aa', '#aa0'], fc3: '#333', fc4: '#444' };
const st = (id: string) => { const v = (preset(id) as Preset); return { ba: v.lattice.ba, gamma: v.lattice.gamma, basis: v.basis }; };

test('jede Vorgabe ergibt die erwartete Ebenengruppe', () => {
  assert.ok(PRESETS.length >= 20);
  assert.equal(new Set(PRESETS.map((v) => v.id)).size, PRESETS.length, 'Kennungen eindeutig');
  for (const v of PRESETS) assert.equal(structureSymmetry(st(v.id))?.symbol, v.expected, v.id);
});

test('Dreiecksbeispiel: pm → cm → p2mg', () => {
  assert.deepEqual(['triangle1', 'triangle2', 'triangle3'].map((id) => symmetry(st(id)).symbol), ['pm', 'cm', 'p2mg']);
});

// Ordnung der Punktgruppe eines Motivs aus seinen Punkten: Drehungen um Vielfache von 30° bzw.
// 45° und Spiegelungen an Geraden unter Vielfachen von 15° bzw. 22,5°, die die Punkte (mit Art)
// auf sich abbilden.
function ordering(motif: string) {
  const pts = motifCart({ motif: motif, angle: degrees(0) }).map((q) => ({ c: q.c, art: q.art }));
  const fits = (f: (c: Vec2) => number[]) => pts.every((p) => { const c = f(p.c); return pts.some((q) => q.art === p.art && Math.hypot(q.c[0] - c[0], q.c[1] - c[1]) < 1e-9); });
  const angle = [...new Set([...Array.from({ length: 12 }, (_, k) => 30 * k), ...Array.from({ length: 8 }, (_, k) => 45 * k)])];
  let n = 0;
  for (const w of angle) {
    const r = (w * Math.PI) / 180; const c = Math.cos(r); const s = Math.sin(r);
    if (fits(([x, y]) => [c * x - s * y, s * x + c * y])) n += 1; // Drehung um w
    const c2 = Math.cos(r); const s2 = Math.sin(r); // Spiegelung an der Geraden unter w/2
    if (fits(([x, y]) => [c2 * x + s2 * y, s2 * x - c2 * y])) n += 1;
  }
  return n;
}
test('Motive haben genau die angegebene eigene Symmetrie', () => {
  const ORDER: Record<string, number> = { 1: 1, 2: 2, m: 2, '2mm': 4, 3: 3, '3m': 6, 4: 4, '4mm': 8, 6: 6, '6mm': 12 };
  for (const [k, d] of Object.entries(MOTIFS)) {
    if (k === 'atom') continue;
    assert.equal(ordering(k), ORDER[d.symmetry], `${k} (${d.symmetry})`);
  }
});

// Nachbarn je Atom im Abstand des kleinsten Atomabstands (Toleranz 1e-6) und der nächste Abstand
function neighbours(id: string) {
  const s = st(id); const M = metric(s);
  const pos: Vec2[] = [];
  for (const e of s.basis) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) pos.push(cart(M, [e.p[0] + i, e.p[1] + j]));
  const nums: number[] = []; let dmin = Infinity; let second_ = Infinity;
  for (const e of s.basis) {
    const c = cart(M, e.p);
    const d = pos.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1])).filter((x) => x > 1e-9).sort((a, b) => a - b);
    dmin = Math.min(dmin, d[0]);
    nums.push(d.filter((x) => Math.abs(x - d[0]) < 1e-6).length);
    second_ = Math.min(second_, (d.find((x) => x > d[0] + 1e-6) as number));
  }
  return { nums, dmin, second_ };
}
test('Archimedische Parkettierungen: alle Kanten gleich lang, richtige Koordinationszahl', () => {
  for (const [id, z] of ([['a488', 3], ['a3464', 4], ['a33434', 5], ['a33336', 5]] as [string, number][])) {
    const n = neighbours(id);
    assert.ok(n.nums.every((x) => x === z), `${id}: ${n.nums}`);
    assert.ok(n.second_ > n.dmin * 1.05, `${id}: nächster Abstand deutlich grösser`);
  }
  // Graphen: 3 Nachbarn, Kagome: 4
  assert.ok(neighbours('graphene').nums.every((x) => x === 3));
  assert.ok(neighbours('kagome').nums.every((x) => x === 4));
});

test('Wyckoff-Lagen der Basis', () => {
  const positions = (id: string) => { const s = st(id); return basisPositions(s, structureSymmetry(s)).map((l) => `${l.multiplicity}${l.letter} ${l.symbol}`); };
  assert.deepEqual(positions('graphene'), ['2b 3m.', '2b 3m.']);
  assert.deepEqual(positions('kagome'), ['3c 2mm', '3c 2mm', '3c 2mm']);
  assert.deepEqual(positions('lieb'), ['1a 4mm', '2c 2mm.', '2c 2mm.']);
  assert.deepEqual(positions('a33336'), Array(6).fill('6d 1'));
});

test('Ursprung nach ITA: bleibt, wenn erlaubt, sonst der nächste erlaubte Punkt', () => {
  const near = (u: readonly number[], v: readonly number[]) => u.every((x, i) => Math.abs(x - v[i]) < 1e-9);
  // h-BN, p3m1: Sechseckmitte und beide Atome sind 3m; der gegebene Ursprung (Sechseckmitte) bleibt
  assert.ok(near(symmetry(st('hbn')).origin, [0, 0]));
  assert.ok(near(symmetry(st('mos2')).origin, [0, 0]));
  // Molekül aus zwei Atomen: p2mm, Ursprung in der Molekülmitte (Skript Abb. 3.7)
  const atom = (p: Vec2): BasisEntry => ({ motif: 'atom', color: 0, p, angle: degrees(0) });
  const r = symmetry({ ba: 1.35, gamma: degrees(90), basis: [atom([0, 0]), atom([0.3, 0])] });
  assert.equal(r.symbol, 'p2mm');
  assert.ok(near(r.origin, [0.15, 0]), String(r.origin));
  // p2mg (Dreiecksbeispiel): der gegebene Ursprung liegt auf keinem 2-zähligen Drehpunkt
  assert.ok(near(symmetry(st('triangle3')).origin, [0.25, 0.25]));
  const e = (motif: string, p: Vec2, angle: number = 0): BasisEntry => ({ motif: motif, color: 0, p, angle: degrees(angle) });
  const u = (ba: number, gamma: number, basis: BasisEntry[]) => symmetry({ ba, gamma: degrees(gamma), basis }).origin;
  // Ursprung auf m: entlang der Linie bleibt er beim gegebenen, quer dazu die nächste Linie
  assert.ok(near(u(1.35, 90, [e('triangle', [0.3, 0.2], 90)]), [0.8, 0]));
  assert.ok(near(u(1.35, 90, [e('triangle', [0.3, 0.2], 0)]), [0, 0.2]));
  // schiefe Zelle: Abstand zum nächsten Gitterbild, nicht je Koordinate
  assert.ok(near(u(2, 150, [e('w2', [0, 0.255])]), [0.5, 0.755]));
  assert.ok(near(u(0.5, 150, [e('w2', [0.15, 0.005])]), [0.15, 0.505]));
  // Gleichstand: kleinere Koordinaten zuerst
  assert.ok(near(u(1, 90, [e('w2', [0.25, 0])]), [0.25, 0]));
  assert.ok(near(u(1, 90, [e('w2', [0.75, 0])]), [0.25, 0]));
  // knapp unter 1 (innerhalb der Toleranz der Erkennung) wird 0
  assert.ok(near(u(1, 80, [e('w2', [0.1, 0.3]), e('w2', [0.89998, 0.7])]), [0, 0]));
  // gerundet nur, wenn die Operationen mit dem gerundeten Ursprung noch stimmen (Review PR #12)
  const r2 = symmetry({ ba: 1.35, gamma: degrees(90), basis: [e('w2', [0.99992, 0])] });
  assert.equal(r2.symbol, 'p2');
  assert.ok(r2.origin[0] === 0 || Math.abs(r2.origin[0] - 0.99992) < 1e-9, String(r2.origin));
});

test('Ursprung nach ITA: nächster Ursprung auch in stark gescherter gegebener Zelle (Review PR #12)', () => {
  // a = (1, 0), b = (5,31; 0,1): nächstes Gitterbild von (0,4; 0,49) liegt bei Versatz (−3, 0)
  const r = (determine({ a: ([1, 0] as Cartesian<Vec2>), b: ([5.31, 0.1] as Cartesian<Vec2>), points: [{ p: [0.4, 0.49], art: 'x' }] }) as Determination);
  assert.equal(r.symbol, 'p2');
  assert.ok(Math.abs(r.origin[0] - 0.4) < 1e-9 && Math.abs(r.origin[1] - 0.49) < 1e-9, String(r.origin));
});

test('konventionelle Zelle: Umrechnung hin und zurück; zentrierte Eingabe in primitiver Zelle', () => {
  const r = symmetry(st('triangle3'));
  for (const p of ([[0.1, 0.2], [0.7, 0.4]] as Vec2[])) {
    const x = inConventional(r, p); const q = fromConventional(r, x);
    assert.ok([0, 1].every((i) => Math.abs(((q[i] - p[i]) % 1 + 1.5) % 1 - 0.5) < 1e-9));
  }
  // rechteckig zentriertes Gitter (A, B), gegeben in der primitiven Zelle (A, (A + B)/2): c2mm mit doppelter Zelle
  const M = metric({ ba: 1.35, gamma: degrees(90) });
  const b = [(M.a[0] + M.b[0]) / 2, (M.a[1] + M.b[1]) / 2];
  const L = Math.hypot(...b) / Math.hypot(...M.a); // b/a der primitiven Zelle
  const cos = (M.a[0] * b[0] + M.a[1] * b[1]) / (Math.hypot(...M.a) * Math.hypot(...b));
  const gamma = (Math.acos(cos) * 180) / Math.PI;
  const r2 = symmetry({ ba: L, gamma: degrees(gamma), basis: [{ motif: 'atom', color: 0, p: [0, 0], angle: degrees(0) }] });
  assert.equal(r2.symbol, 'c2mm');
  assert.equal(Math.abs(r2.cell[0][0] * r2.cell[1][1] - r2.cell[0][1] * r2.cell[1][0]), 2);
});

test('Tafeln und Kenndaten entstehen für alle Vorgaben', () => {
  for (const v of PRESETS) {
    const s = { ...st(v.id), elements: true, cell: true, au: true, bonds: true };
    const a = structurePanelA(s, { elements: true, cell: true, au: true, bonds: true }, COLORS, 0);
    assert.ok(a.svg.startsWith('<rect') && !a.svg.includes('NaN'), v.id);
    assert.ok(!structurePanelB(s, COLORS, a.result).svg.includes('NaN'), v.id);
    const h = structureHTML(s, a.result, null, COLORS);
    assert.ok(h.includes(`data-to-group="${v.expected}"`), v.id);
    assert.equal((h.match(/<tr>/g) ?? []).length, s.basis.length + 1, `${v.id}: eine Zeile je Motiv`);
  }
  assert.match(structureHTML(st('triangle2'), symmetry(st('triangle2')), 'pm', COLORS), /Geändert/);
  assert.match(structureHTML({ ...st('triangle1'), basis: [] }, null, null, COLORS), /Basis ist leer/);
  // Übergang in „Muster entwerfen“ bei der bestimmten Gruppe, in der Zeile mit „im Modus „Ebenengruppen“ ansehen“ (#162)
  const withNext = structureHTML(st('triangle2'), symmetry(st('triangle2')), null, COLORS, { button: '<button id="s-next">W</button>', note_: '<p id="s-next-hint">H</p>' });
  assert.match(withNext, /data-to-group="[^"]+" data-tip="[^"]+">im Modus „Ebenengruppen“ ansehen<\/button> · <button id="s-next">W<\/button><\/span>/);
  assert.ok(withNext.indexOf('s-next-hint') > withNext.indexOf('</div>'), 'Hinweis unter dem Kopf der Kenndaten');
});

test('Link-Adresse: Vorgabe kurz, veränderte Struktur ausgeschrieben, hin und zurück', () => {
  const z = startState();
  z.mode = 'structure';
  z.structure = structureStart('kagome');
  assert.equal(hashOf(z), '#m=structure&p=kagome');
  z.structure.basis[1].p = [0.25, 0.5];
  z.structure.basis.push({ motif: 'w3', color: 2, p: [0.3, 0.123456789], angle: degrees(15), size: 0.2 });
  z.structure.gamma = degrees(110);
  z.structure.au = true;
  const h = hashOf(z);
  assert.match(h, /basis=atom,0,1\/2,0,0;atom,0,1\/4,1\/2,0;atom,0,1\/2,1\/2,0;w3,2,3\/10,0\.123457,15,0\.2/);
  const z2 = startState();
  assert.equal(applyHash(z2, h), true);
  assert.equal(z2.mode, 'structure');
  assert.equal(z2.structure.gamma, 110);
  assert.equal(z2.structure.au, true);
  assert.equal(z2.structure.basis.length, 4);
  assert.equal(hashOf(z2), h);
  // Herkunft bleibt erhalten: „Zurücksetzen“ (strukturStart(vorgabe)) führt zur Vorgabe, nicht zum Start
  assert.match(h, /^#m=structure&p=kagome&ba=/);
  assert.equal(z2.structure.preset, 'kagome');
  assert.equal(likePreset(structureStart(z2.structure.preset)), true);
  assert.deepEqual(structureStart(z2.structure.preset).basis, structureStart('kagome').basis);
  // ohne p: die Vorgabe des Starts
  const alt = startState();
  applyHash(alt, h.replace('p=kagome&', ''));
  assert.equal(alt.structure.preset, 'triangle1');
  assert.equal(alt.structure.basis.length, 4);
  // Vorgabe mit Schalter
  const z3 = startState();
  applyHash(z3, '#m=structure&p=graphene&sbonds=0&sel=0');
  assert.equal(z3.structure.preset, 'graphene');
  assert.equal(likePreset(z3.structure), true);
  assert.deepEqual([z3.structure.bonds, z3.structure.elements], [false, false]);
  // unbekannte Vorgabe: Start
  const z4 = startState();
  applyHash(z4, '#m=structure&p=noSuch');
  assert.equal(z4.structure.preset, 'triangle1');
  // Ein Link im Modus „Ebenengruppen“ lässt die Struktur stehen
  const z5 = startState();
  z5.structure = structureStart('lieb');
  applyHash(z5, '#m=group&g=p4');
  assert.equal(z5.structure.preset, 'lieb');
});

test('Basis als Text: ungültige Einträge fallen weg', () => {
  const b = readBasis('atom,0,0,0,0;noSuch,0,0,0,0;atom,7,0,0,0;atom,1,x,0,0;flag,3,1/3,2/3,-45,1.5;flag,3,1/3,2/3,-45,0.1');
  assert.equal(b.length, 3);
  assert.equal(b[1].size, 1, 'Grösse ausserhalb des Bereichs: nächster gültiger Wert (Leitfaden 5.2)');
  assert.equal(b[2].size, 0.1);
  assert.equal(basisText([{ motif: 'atom', color: 0, p: [1 / 3, 2 / 3], angle: degrees(0), size: 0.045 }]), 'atom,0,1/3,2/3,0');
});

test('Spiegelbild: genau die chiralen Motive ändern sich, wenn man sie an der eigenen y-Achse spiegelt', () => {
  for (const [k, d] of Object.entries(MOTIFS)) {
    // unabhängig vom Code: x → −x bildet die Punkte (mit Art) auf sich ab?
    const symmetric = d.points.every(([x, y, a]) => d.points.some(([u, v, b]) => a === b && Math.abs(u + x) < 1e-12 && Math.abs(v - y) < 1e-12));
    assert.equal(chiral(k), !symmetric, k);
  }
  assert.deepEqual(Object.keys(MOTIFS).filter(chiral), ['flag', 'leaf', 'drop', 'tendril', 'w2', 'w3', 'w4', 'w6']);
  // gespiegelt vor der Drehung: die Fahne zeigt nach −x, gedreht um 90° (im Uhrzeigersinn, y nach unten) nach −y
  const tip = (e: Partial<BasisEntry>) => motifCart({ motif: 'flag', size: 1, ...e }).find((q) => q.art === 'f2')?.c;
  const near = (c: Vec2 | undefined, z: Vec2) => assert.ok(c && Math.hypot(c[0] - z[0], c[1] - z[1]) < 1e-12, `${c} ≠ ${z}`);
  near(tip({}), [0.85, -1.6]);
  near(tip({ mirror: true }), [-0.85, -1.6]);
  near(tip({ mirror: true, angle: degrees(90) }), [1.6, -0.85]);
});

test('Dreiecke: das gleichschenklige ist deutlich schmaler als das gleichseitige (in der Auswahl unterscheidbar)', () => {
  // Winkel an der Spitze aus den Punkten, unabhängig vom Code: gleichseitig 60°, gleichschenklig höchstens 40°
  const tipAngle = (k: string) => {
    const [[x0, y0], [x1, y1], [x2, y2]] = MOTIFS[k].points;
    const u = [x1 - x0, y1 - y0]; const v = [x2 - x0, y2 - y0];
    return (Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(u[0], u[1]) / Math.hypot(v[0], v[1])) * 180) / Math.PI;
  };
  assert.ok(Math.abs(tipAngle('triangle3') - 60) < 1e-9);
  assert.ok(tipAngle('triangle') <= 40, `Spitze ${tipAngle('triangle').toFixed(1)}°`);
});

test('Spiegelbild: Fähnchen und sein Bild unter (−x, y) ergeben pm, ein Windrad und sein Bild unter (−x, y + ½) pg', () => {
  // pm (ITA): Spiegelung −x, y; a zeigt im Bild nach unten, b nach rechts, also kartesisch diag(1, −1) = Drehung 180° nach x → −x.
  // Bild eines Fähnchens mit Winkel w: gespiegelt, Winkel 180° − w (von Hand, nicht mit dem Code gerechnet).
  const s: (mirror: boolean) => Structure = (mirror) => ({ ba: 1.35, gamma: degrees(90), basis: [
    { motif: 'flag', color: 0, p: [0.2, 0.3], angle: degrees(30) },
    { motif: 'flag', color: 0, p: [0.8, 0.3], angle: degrees(150), ...(mirror ? { mirror: (true as const) } : {}) },
  ] });
  assert.equal(symmetry(s(true)).symbol, 'pm');
  assert.notEqual(symmetry(s(false)).symbol, 'pm', 'ohne Spiegelung kein Spiegelbild');
  // pg (ITA): Gleitspiegelung −x, y + ½; dasselbe Bild wie oben, um ½ in b verschoben; mit einem Windrad 3 (Polygon)
  const g: Structure = { ba: 1.35, gamma: degrees(90), basis: [
    { motif: 'w3', color: 0, p: [0.2, 0.3], angle: degrees(10) },
    { motif: 'w3', color: 0, p: [0.8, 0.8], angle: degrees(170), mirror: true },
  ] };
  assert.equal(symmetry(g).symbol, 'pg');
});

test('Spiegelbild im Link: letztes Feld „m“, ohne „m“ nicht gespiegelt', () => {
  const b = readBasis('flag,0,1/4,0,30,m;flag,1,1/4,1/2,30,0.2,m;flag,2,0,0,30;triangle,0,0,0,0,m;w3,0,0,0,0,0.2;atom,0,0,0,m');
  assert.deepEqual(b.map((e) => [e.motif, e.mirror ?? false, e.size ?? null]),
    [['flag', true, null], ['flag', true, 0.2], ['flag', false, null], ['triangle', false, null], ['w3', false, 0.2], ['atom', false, null]],
    'm am Ende: gespiegelt, bei achiralen Motiven ohne Wirkung; „m“ an der Stelle des Winkels ist kein Spiegelbild');
  assert.equal(basisText(b), 'flag,0,1/4,0,30,m;flag,1,1/4,1/2,30,0.2,m;flag,2,0,0,30;triangle,0,0,0,0;w3,0,0,0,0,0.2;atom,0,0,0,0');
  assert.equal(basisText([{ motif: 'square', color: 0, p: [0, 0], angle: degrees(0), mirror: true }]), 'square,0,0,0,0', 'achiral: kein m');
});

test('Spiegelbild im Speicher und gegenüber der Vorgabe', () => {
  const s = (checkStructure({ ba: 1, gamma: 90, basis: [
    { motif: 'flag', p: [0, 0], mirror: true }, { motif: 'flag', p: [0, 0], mirror: 'yes' }, { motif: 'flag', p: [0, 0], mirror: false }, { motif: 'atom', p: [0, 0], mirror: true },
  ] }) as StructureState);
  assert.deepEqual(s.basis.map((e) => e.mirror), [true, undefined, undefined, undefined], 'nur true und nur bei chiralen Motiven');
  assert.ok(!('mirror' in s.basis[1]), 'kein Feld spiegel: false');
  const z = structureStart('triangle1');
  assert.equal(likePreset(z), true);
  z.basis[0].mirror = true;
  assert.equal(likePreset(z), false, 'spiegel zählt beim Vergleich mit der Vorgabe');
});

test('Muster entwerfen im Link: Gruppe, Gitter, Vertreter, Anzeigen', () => {
  const z = startState();
  assert.equal(applyHash(z, '#m=design&g=p4mm&basis=flag,0,1/10,1/5,0&el=0&au=1'), true);
  assert.equal(z.mode, 'design');
  assert.deepEqual([z.design.group, z.design.basis.length, z.design.elements, z.design.au], ['p4mm', 1, false, true]);
  assert.equal(writtenOut(z.design).basis.length, 8, 'ausgeschrieben: allgemeine Lage in p4mm');
  assert.equal(structureSymmetry(writtenOut(z.design))?.symbol, 'p4mm');
  assert.equal(hashOf(z), '#m=design&g=p4mm&basis=flag,0,1/10,1/5,0&el=0&au=1');
  // Startwerte stehen nicht im Link; der leere Entwurf auch nicht
  const empty = startState(); empty.mode = 'design';
  assert.equal(hashOf(empty), '#m=design&g=p4mm');
  // das Gitter steht im Link nur, wo das System es freigibt und es vom Startgitter abweicht
  const r = startState(); applyHash(r, '#m=design&g=cm&ba=1.6&gamma=90');
  assert.deepEqual([r.design.ba, r.design.gamma], [1.6, 90]);
  assert.equal(hashOf(r), '#m=design&g=cm&ba=1.6');
  // die Struktur aus „Gitter und Basis“ bleibt beim Öffnen des Links erhalten (wie das Gezeichnete)
  const s = startState(); s.structure = structureStart('graphene');
  applyHash(s, '#m=design&g=p6');
  assert.equal(s.structure.preset, 'graphene');
});

test('Muster entwerfen im Link: ungültig → leerer Startentwurf (nicht umgedeutet)', () => {
  const empty = designStart();
  for (const h of [
    '#m=design', // ohne Gruppe
    '#m=design&g=p7&ba=1&gamma=90&basis=flag,0,1/10,1/5,0', // unbekanntes Symbol
    '#m=design&g=%3Cb%3E&basis=flag,0,1/10,1/5,0',
  ]) {
    const z = startState(); applyHash(z, h);
    assert.deepEqual(z.design, empty, h);
  }
  // Gitter, das nicht zum System passt: Startgitter des Systems, Vertreter bleiben
  for (const h of ['#m=design&g=p4mm&ba=1.3&gamma=90&basis=flag,0,1/10,1/5,0', '#m=design&g=p4mm&ba=1&gamma=95&basis=flag,0,1/10,1/5,0']) {
    const z = startState(); applyHash(z, h);
    assert.deepEqual([z.design.ba, z.design.gamma, z.design.basis.length], [1, 90, 1], h);
  }
});

test('Gitter passt in der Genauigkeit des Links, dann exakt (gitterZurGruppe)', () => {
  assert.deepEqual(latticeForGroup(1.0004, 90.004, 'p4mm'), { ba: 1, gamma: 90 });
  assert.equal(latticeForGroup(1.0006, 90, 'p4mm'), null);
  assert.equal(latticeForGroup(1, 90.006, 'p4mm'), null);
  assert.deepEqual(latticeForGroup(1.37, 89.996, 'cm'), { ba: 1.37, gamma: 90 });
  assert.deepEqual(latticeForGroup(0.9997, 119.996, 'p3m1'), { ba: 1, gamma: 120 });
  assert.equal(latticeForGroup(1, 60, 'p6'), null, 'hexagonal nur mit γ = 120°');
  assert.deepEqual(latticeForGroup(1.25, 105, 'p2'), { ba: 1.25, gamma: 105 }, 'schiefwinklig: jedes Gitter');
});

test('Muster entwerfen: Grenze nach allgemeiner Zähligkeit, im Link und im Speicher', () => {
  const six = Array.from({ length: 6 }, (_, k) => `atom,0,${k + 1}/20,1/7,0`).join(';');
  const z = startState(); applyHash(z, `#m=design&g=p6mm&basis=${six}`);
  assert.equal(z.design.basis.length, 4, 'p6mm: 4 · 12 = 48');
  assert.equal(z.design.basis[3].p[0], 4 / 20, 'überzählige am Ende fallen weg');
  const s = (checkDesign({ group: 'c2mm', ba: 1.35, gamma: 90, basis: Array.from({ length: 9 }, (_, k) => ({ motif: 'atom', p: [k / 20, 0.1] })) }) as DesignState);
  assert.equal(s.basis.length, 6, 'c2mm: 6 · 8 = 48');
  assert.equal(orbitWeight('p6mm'), 12); assert.equal(orbitWeight('p1'), 1);
});

test('Muster entwerfen im Speicher: Gruppe, Gitter, Vertreter prüfen', () => {
  const basis = [{ motif: 'flag', p: [0.1, 0.2], mirror: true }];
  const ok = (checkDesign({ group: 'p6', ba: 1.0002, gamma: 120.001, basis }) as DesignState);
  assert.deepEqual([ok.group, ok.ba, ok.gamma, ok.basis.length, ok.elements, ok.au], ['p6', 1, 120, 1, true, false]);
  for (const en of [null, 'x', {}, { group: 'p7', basis }, { group: 5, basis }, { group: 'p6' }, { group: 'p6', basis: 'x' }]) assert.equal(checkDesign(en), null, JSON.stringify(en));
  // Gitter passt nicht zum System: Startgitter, Anzeigen und Vertreter bleiben
  for (const [sg, ba, gamma] of ([['p6', 1.2, 120], ['p6', 1, 90], ['p4mm', 1.2, 90]] as [string, number, number][])) {
    const e = (checkDesign({ group: sg, ba, gamma, basis, au: true }) as DesignState);
    assert.deepEqual([e.ba, e.gamma, e.basis.length, e.au], [designStart(sg).ba, designStart(sg).gamma, 1, true], `${sg} ${ba} ${gamma}`);
  }
  // Anzeigen: nur false schaltet die Elemente aus, nur true die asymmetrische Einheit ein
  const a = (checkDesign({ group: 'p2', basis: [], elements: 0, au: 'yes' }) as DesignState);
  assert.deepEqual([a.elements, a.au], [true, false]);
});

test('Struktur aus dem Speicher prüfen', () => {
  assert.equal(checkStructure(null), null);
  assert.deepEqual([checkStructure({ ba: 'x', basis: [] })?.ba, checkStructure({ ba: 'x', basis: [] })?.gamma], [1, 90], 'keine Zahl oder fehlend: 1 bzw. 90° wie im Link');
  assert.equal(checkStructure({ ba: 5, gamma: 90, basis: [] })?.ba, 2, 'ausserhalb: nächster gültiger Wert');
  const s = (checkStructure({ preset: 'x', ba: 1, gamma: 90, basis: [{ motif: 'atom', p: [0.1, 0.2] }, { motif: 'atom', p: [NaN, 0] }, { motif: 'böse', p: [0, 0] }], au: 'yes' }) as StructureState);
  assert.equal(s.basis.length, 1);
  assert.equal(s.preset, 'triangle1');
  assert.deepEqual([s.elements, s.cell, s.au, s.bonds], [true, true, false, true]);
});

test('Bindungen: nächste Nachbarn je Zelle, auch bei kleiner Vergrösserung schnell', () => {
  // je Zelle: Quadrat 4/2, Hexagonal 6/2, Graphen 2 · 3/2, Kagome 3 · 4/2 Bindungen
  for (const [id, n] of ([['square', 2], ['hexagonal', 3], ['graphene', 3], ['kagome', 6]] as [string, number][])) {
    const s = st(id);
    assert.equal(bondsBasis(s, metric(s)).length, n, id);
  }
  // spitzwinkliges, gestauchtes Gitter bei Vergrösserung 0,5: früher ein Paarvergleich aller Atome im Bild
  const s = { ...st('a33336'), ba: 0.5, gamma: degrees(150), bonds: true };
  const t = performance.now();
  const { svg } = structurePanelB(s, COLORS, structureSymmetry(s), 0.5);
  assert.ok(performance.now() - t < 2000);
  assert.match(svg, /<path d="M[^"]+L/);
});

test('Insel: abgerundetes Stäbchen mit Enden bei ±1 und Seiten bei ±0,32 (in Einheiten der Grösse)', () => {
  const M = metric({ ba: 1, gamma: degrees(90) });
  const s = 100;
  const A: import('../src/drawing.ts').View = { s, size: 520, toImage: (p) => { const c = cart(M, p); return [s * c[0], s * c[1]]; }, fromImage: (q) => q };
  const g = MOTIFS.island.size;
  for (const [angle, ex, ey] of ([[0, 1, 0.32], [90, 0.32, 1]] as [number, number, number][])) {
    const svg = motifSVG({ motif: 'island', p: [0, 0], angle: degrees(angle) }, [0, 0], A, M, '#000', '#fff');
    const pts = (svg.match(/points="([^"]+)"/) as RegExpMatchArray)[1].split(' ').map((t) => t.split(',').map(Number));
    assert.equal(new Set(pts.map((q) => q.join())).size, pts.length, 'keine doppelten Punkte');
    assert.equal(pts.length, 30);
    const max = (i: number) => Math.max(...pts.map((q) => Math.abs(q[i]))) / (s * g);
    assert.ok(Math.abs(max(0) - ex) < 0.01 && Math.abs(max(1) - ey) < 0.01, `Ausdehnung bei ${angle}°: ${max(0)}, ${max(1)}`);
  }
});

// „Darstellung“ und Zoom in „Gitter und Basis“ (Konzept „Muster entwerfen“, Schritt 3)

/** Anzahl der Teile eines SVG-Textes. */
const count = (svg: string, re: RegExp) => (svg.match(re) ?? []).length;

test('Füllen: Tafel A und B zeigen die asymmetrische Einheit der bestimmten Gruppe mit allen Bildern', () => {
  for (const v of PRESETS) {
    const s = st(v.id);
    const r = symmetry(s);
    const an = { elements: false, cell: true, au: false, bonds: false };
    const without = structurePanelA(s, an, COLORS);
    const with_ = structurePanelA(s, { ...an, fill: true }, COLORS);
    assert.ok(!with_.svg.includes('NaN'), v.id);
    // ein Urbild (kräftig) im Bild; zusammen mindestens so viele Bilder, wie die Gruppe Operationen je Zelle hat
    assert.equal(count(with_.svg, /fill-opacity="0\.45"/g) - count(without.svg, /fill-opacity="0\.45"/g), 1, `${v.id}: ein Urbild`);
    assert.ok(count(with_.svg, /fill-opacity="0\.16"/g) >= r.ordering - 1, `${v.id}: ${r.ordering} Bilder je konventioneller Zelle`);
    const b = structurePanelB(s, COLORS, r, 1, { fill: true });
    assert.ok(!b.svg.includes('NaN'), v.id);
    assert.ok(count(b.svg, /fill-opacity="0\.16"/g) >= r.ordering - 1, `${v.id}: Tafel B`);
  }
});

test('Füllen: gleiche Händigkeit und Spiegelbild in zwei Farben, in der Tapete in einer', () => {
  const s = st('graphene'); // p6mm: mit Spiegelbildern
  const r = symmetry(s);
  const colored = structurePanelB(s, COLORS, r, 1, { fill: true }).svg;
  assert.ok(colored.includes(`fill="${COLORS.upper}" fill-opacity="0.16"`) && colored.includes(`fill="${COLORS.accent2}" fill-opacity="0.16"`));
  const wallpaper = structurePanelB(s, COLORS, r, 1, { fill: true, monochrome: true }).svg;
  assert.ok(wallpaper.includes(`fill="${COLORS.upper}" fill-opacity="0.16"`));
  assert.ok(!wallpaper.includes(`fill="${COLORS.accent2}" fill-opacity="0.16"`), 'ohne eigene Farbe für Spiegelbilder');
});

test('Füllen: die Bilder liegen in der konventionellen Zelle, auch wenn sie von der gegebenen abweicht', () => {
  // zentrierte Zelle: die konventionelle Zelle hat doppelte Fläche; das Urbild liegt in deren Ursprungszelle
  const s = st('centred');
  const r = symmetry(s);
  assert.notEqual(r.primitive, 1);
  const with_ = structurePanelA(s, { elements: false, cell: true, au: false, bonds: false, fill: true }, COLORS);
  assert.ok(count(with_.svg, /fill-opacity="0\.16"/g) >= r.ordering - 1);
});

test('Zoom: zoom-fache Vergrösserung um die Mitte, die Mitte bleibt in der Bildmitte (#162)', () => {
  const s = st('graphene');
  const an = { elements: true, cell: true, au: true, bonds: true };
  const normal = structurePanelA(s, an, COLORS);
  const centre = ([0.5, 0.5] as Vec2);
  for (const factor of [2, 3.5]) {
    const large = structurePanelA(s, { ...an, zoom: { factor, centre } }, COLORS);
    assert.ok(Math.abs(large.view.s / normal.view.s - factor) < 1e-9, `Massstab ${factor}-mal grösser`);
    const q = large.view.toImage(centre);
    assert.ok(Math.abs(q[0] - 260) < 1 && Math.abs(q[1] - 260) < 1, `Mitte bei ${q}`);
    assert.ok(!large.svg.includes('NaN'));
  }
  // Zoom 1: die ganze Ansicht
  assert.ok(Math.abs(structurePanelA(s, { ...an, zoom: { factor: 1, centre } }, COLORS).view.s - normal.view.s) < 1e-9);
  // ein eingefrorener Ausschnitt (beim Ziehen) gilt unverändert
  const large = structurePanelA(s, { ...an, zoom: { factor: 2, centre } }, COLORS);
  const fixed = structurePanelA(s, { ...an, zoom: { factor: 2, centre: [0.1, 0.1] } }, COLORS, null, large.view);
  assert.equal(fixed.view, large.view);
});

test('Zoom: auch am Rand und in einer nicht reduzierten Zelle bleibt der Ausschnitt im Bild', () => {
  for (const id of ['centred', 'oblique', 'square']) {
    const s = st(id);
    const n = structurePanelA(s, { elements: true, cell: true }, COLORS);
    // die vier Ecken der ganzen Ansicht in Bildpunkten liegen auch mit Zoom ausserhalb oder auf dem Rand des Bildes
    for (const centre of ([[0, 0], [0.99, 0.01], [0.5, 0.5], [1, 1], [9, -9]] as Vec2[])) {
      const l = structurePanelA(s, { elements: true, cell: true, zoom: { factor: 2, centre } }, COLORS);
      assert.ok(Math.abs(l.view.s / n.view.s - 2) < 1e-9, `${id} ${centre}`);
      const lo = l.view.toImage(n.view.fromImage([0, 0])); const hi = l.view.toImage(n.view.fromImage([520, 520]));
      for (const k of [0, 1]) assert.ok(Math.min(lo[k], hi[k]) <= 1e-6 && Math.max(lo[k], hi[k]) >= 520 - 1e-6, `${id} ${centre}: ${lo} ${hi}`);
      assert.ok(!l.svg.includes('NaN'));
    }
  }
});

test('Tafel B: Symmetrieelemente in den Farben der Blickrichtung nur auf Wunsch', () => {
  const s = st('square'); // p4mm
  const r = symmetry(s);
  const colorful = structurePanelB(s, COLORS, r, 1, { elements: true, directionColors: true }).svg;
  const grey = structurePanelB(s, COLORS, r, 1, { elements: true }).svg;
  assert.ok(COLORS.dir.some((c) => colorful.includes(c)));
  assert.ok(!COLORS.dir.some((c) => grey.includes(c)));
});

test('Link: „Darstellung“, Zoom und Einrasten gelten in allen Modi, mit denselben Schlüsseln', () => {
  const z = startState();
  applyHash(z, '#m=structure&p=graphene&col=0&pe=1&wall=1&fill=1&zoomA=3&snap=0&zoomB=2');
  assert.deepEqual([z.colors, z.patternElements, z.wallpaper, z.aeFill, z.zoomA, z.snap, z.zoomB], [false, true, true, true, 3, false, 2]);
  const h = hashOf(z);
  for (const k of ['col=0', 'pe=1', 'wall=1', 'fill=1', 'zoomA=3', 'snap=0', 'zoomB=2']) assert.ok(h.includes(k), `${k} in ${h}`);
  // die alten Schlüssel lupe und zoom gelten nicht mehr (#162)
  const alt = startState(); applyHash(alt, '#m=structure&p=graphene&loupe=1&zoom=2');
  assert.deepEqual([alt.zoomA, alt.zoomB], [1, 1]);
  // Schalter nur von „Ebenengruppen“ stehen nicht im Link des anderen Modus; Einrasten ist seit #130 gemeinsam
  z.elements = false; z.object = false; z.au = true; z.orbit = true;
  assert.ok(!/[&#](el|obj|au|orbit)=/.test(hashOf(z)), hashOf(z));
  // Startwerte bleiben aus dem Link
  const z0 = startState(); z0.mode = 'structure';
  assert.equal(hashOf(z0), `#m=structure&p=${z0.structure.preset}`);
  // derselbe Link kommt unverändert wieder heraus
  const z2 = startState(); applyHash(z2, h);
  assert.equal(hashOf(z2), h);
});

test('Ornamente als Motive (#104): jedes allein hat keine eigene Symmetrie, auch gespiegelt und gedreht', () => {
  for (const k of ['leaf', 'drop', 'tendril']) {
    const d = MOTIFS[k];
    assert.equal(d.symmetry, '1'); assert.ok(chiral(k));
    assert.equal(new Set(d.points.map((p) => p[2])).size, d.points.length, `${k}: jede Art einmal`);
    // mindestens drei Punkte, nicht alle auf einer Geraden (sonst wäre die Spiegelung an dieser Geraden eine Symmetrie)
    const [p0, p1] = d.points;
    assert.ok(d.points.slice(2).some((q) => Math.abs((p1[0] - p0[0]) * (q[1] - p0[1]) - (p1[1] - p0[1]) * (q[0] - p0[0])) > 1e-6), `${k}: nicht kollinear`);
    for (const e of ([{ motif: k, p: [0.3, 0.2] }, { motif: k, p: [0.3, 0.2], angle: degrees(37), mirror: true }, { motif: k, p: [0.5, 0.5], angle: degrees(90) }] as BasisEntry[])) {
      for (const latticeP of [{ ba: 1, gamma: degrees(90) }, { ba: 1.4, gamma: degrees(105) }]) {
        const r = symmetry({ ...latticeP, basis: [e] });
        assert.equal(r.symbol, 'p1', `${k} ${JSON.stringify(e)}`);
      }
    }
  }
});

test('Ornamente als Motive: Zeichnung folgt Lage, Drehung, Spiegelung und Grösse', () => {
  const M = metric({ ba: 1, gamma: degrees(90) });
  const A = view(M, [0, 0, 1, 1], 520, 0);
  const svg = (e: Partial<BasisEntry>) => motifSVG({ motif: 'leaf', color: 0, p: [0.5, 0.5], ...e }, [0.5, 0.5], A, M, '#00a', '#fff');
  const nums = (s: string): number[] => [...s.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  const s0 = svg({});
  assert.ok(!/NaN|undefined/.test(s0)); assert.match(s0, /<path /);
  assert.notEqual(svg({ angle: degrees(90) }), s0);
  assert.notEqual(svg({ mirror: true }), s0);
  // doppelte Grösse: doppelt so weit von der Mitte (Pfadpunkte relativ zum Mittelpunkt (260, 260) des Bildes)
  const from = (s: string) => Math.max(...nums(s.match(/ d="([^"]+)"/)?.[1] ?? '').map((v) => Math.abs(v - 260)));
  assert.ok(from(svg({ size: 0.2 })) > 1.5 * from(svg({ size: 0.1 })));
});

test('Motivauswahl: jedes Motiv in genau einer Zeile, die Zeile nennt seine Eigensymmetrie; Symbole zeichnen ohne Fehler', () => {
  const all = MOTIF_ROWS.flatMap((z) => z.motifs);
  assert.deepEqual([...all].sort(), Object.keys(MOTIFS).sort(), 'jedes Motiv einmal');
  const RULE: Record<string, (s: string) => boolean> = {
    Atom: (s) => s === '∞m',
    'Ohne Eigensymmetrie': (s) => s === '1',
    'Nur Drehsymmetrie': (s) => s !== '1' && !s.includes('m'),
    'Mit Spiegelsymmetrie': (s) => s.includes('m') && s !== '∞m',
  };
  assert.deepEqual(MOTIF_ROWS.map((z) => z.name), Object.keys(RULE));
  for (const z of MOTIF_ROWS) for (const k of z.motifs) assert.ok(RULE[z.name](MOTIFS[k].symmetry), `${k} (${MOTIFS[k].symmetry}) in „${z.name}“`);
  for (const k of all) {
    const s = motifSymbol(k, 'var(--mf)', 'var(--paper)');
    assert.match(s, /^<svg class="motifSym" /); assert.ok(!/NaN|undefined/.test(s), k);
    assert.ok(/fill="var\(--mf\)"|stroke="var\(--mf\)"/.test(s), `${k}: Farbe der Atomsorte`);
    // ganz im Feld: alle Punkte der Umrisse, Pfade (mit Kontrollpunkten) und Linien (beim Fähnchen lag die Fahne vorher oberhalb, nur die Stange war zu sehen)
    const nums = [...s.matchAll(/ (?:d|points|x1|y1|x2|y2|cx|cy)="([^"]*)"/g)].flatMap((m) => (m[1].match(/-?[\d.]+/g) ?? []).map(Number));
    assert.ok(nums.length >= 2, `${k}: Koordinaten gefunden`);
    for (const z of nums) assert.ok(z >= 0 && z <= 30, `${k}: ${z} im Feld 0 … 30`);
  }
});

test('Ornamente als Motive: kennzeichnende Punkte liegen auf den Pfaden, und die Zeichnung beginnt dort, wo motivKart den ersten Punkt hat', () => {
  /** Abstand eines Punktes zu einem dicht abgetasteten Pfad (nur Bézier-Abschnitte M, L, Q, C) */
  const distance = (ornament: string, q: Vec2) => {
    let best = Infinity;
    for (const [commands] of ORNAMENTS[ornament]) {
      let cur: Vec2 = [0, 0];
      for (const [c, ...ps] of commands) {
        if (c === 'Z') continue;
        const ctrl = c === 'M' || c === 'L' ? [cur, ps[0]] : [cur, ...ps];
        for (let i = 0; i <= 400; i++) {
          const t = i / 400; const n = ctrl.length - 1;
          // Bernstein-Polynome, Grad n (Linie, Q oder C)
          const bin = (k: number) => (n === 1 ? 1 : n === 2 ? [1, 2, 1][k] : [1, 3, 3, 1][k]);
          const x = ctrl.reduce((s, p, k) => s + bin(k) * (1 - t) ** (n - k) * t ** k * p[0], 0);
          const y = ctrl.reduce((s, p, k) => s + bin(k) * (1 - t) ** (n - k) * t ** k * p[1], 0);
          best = Math.min(best, Math.hypot(x - q[0], y - q[1]));
        }
        cur = ps[ps.length - 1];
      }
    }
    return best;
  };
  for (const k of ['leaf', 'drop', 'tendril']) {
    const [mx, my] = ornamentCentre(k);
    for (const [u, v] of MOTIFS[k].points) {
      assert.ok(distance(k, [u * ORNAMENT_UNIT + mx, v * ORNAMENT_UNIT + my]) < 0.05, `${k}: Punkt (${u.toFixed(2)}, ${v.toFixed(2)}) liegt nicht auf dem Pfad`);
    }
  }
  // Zeichnung und Punkte gleich orientiert: der Anfang des ersten Pfades ist der erste Punkt (alle drei Ornamente)
  for (const latticeP of [{ ba: 1, gamma: degrees(90) }, { ba: 1.3, gamma: degrees(110) }]) {
    const M = metric(latticeP); const A = view(M, [0, 0, 1, 1], 520, 0);
    for (const k of ['leaf', 'drop', 'tendril']) {
      for (const o of ([{}, { angle: degrees(37), mirror: true }, { angle: degrees(200), size: 0.17 }] as Partial<BasisEntry>[])) {
        const e = { motif: k, color: 0, p: ([0.5, 0.5] as Vec2), ...o };
        const m = motifSVG(e, e.p, A, M, '#00a', '#fff').match(/ d="M([-\d.]+),([-\d.]+)/);
        const f = fractionOf(M, motifCart(e)[0].c); const expected_ = A.toImage([e.p[0] + f[0], e.p[1] + f[1]]);
        assert.ok(m && Math.hypot(Number(m[1]) - expected_[0], Number(m[2]) - expected_[1]) < 0.05, `${k} ${JSON.stringify(o)}`);
      }
    }
  }
});

test('Ziegel mit Fuge: gleich breite Fugen, Vorgaben sehen aus wie vorher; ohne Fuge lückenlos', () => {
  // frühere Form: Punkte (±1, ±0,9/1,9) · 0,95 u (Grösse 0,95 u); jetzt Grösse u mit Fuge
  for (const id of ['rows', 'runners', 'third', 'fish', 'weave']) {
    const v = (preset(id) as Preset);
    assert.ok(v, id);
    for (const e of v.basis) {
      assert.equal(e.joint, true, `${id}: mit Fuge`);
      const u = (e.size as number);
      const alt = [[1, 0.9 / 1.9], [-1, 0.9 / 1.9], [-1, -0.9 / 1.9], [1, -0.9 / 1.9]].map(([x, y]) => [0.95 * u * x, 0.95 * u * y]);
      const fresh_ = motifCart({ ...e, angle: degrees(0) }).filter((q) => q.art === 'e').map((q) => q.c); // die Ecken
      assert.equal(fresh_.length, 4);
      fresh_.forEach((c, i) => { assert.ok(Math.hypot(c[0] - alt[i][0], c[1] - alt[i][1]) < 1e-12, `${id}: Punkt ${i}`); });
      // Fuge 0,1 u in beiden Richtungen: Länge 2u − 0,1 u, Breite u − 0,1 u
      assert.ok(Math.abs(Math.abs(fresh_[0][0] - fresh_[1][0]) - 1.9 * u) < 1e-12 && Math.abs(Math.abs(fresh_[0][1] - fresh_[3][1]) - 0.9 * u) < 1e-12, `${id}: Mass`);
    }
  }
  // ohne Fuge füllt der Ziegel (Grösse = halbe Länge) sein Raster von 2 : 1 lückenlos
  const k = motifCart({ motif: 'brick', angle: degrees(0), size: 0.5 }).filter((q) => q.art === 'e').map((q) => q.c);
  assert.deepEqual([Math.abs(k[0][0] - k[1][0]), Math.abs(k[0][1] - k[3][1])], [1, 0.5]);
  // Läuferverband mit Grösse 0,5 ohne Fuge: weiterhin c2mm
  const runners = (preset('runners') as Preset);
  const without = { ...runners, basis: runners.basis.map((e) => ({ motif: e.motif, color: e.color, p: e.p, angle: e.angle, size: 0.5 })) };
  assert.equal((structureSymmetry({ ...runners.lattice, basis: without.basis }) as Determination).symbol, 'c2mm');
  // Link: „f“ nach „m“, nur beim Ziegel; Rücklauf
  const text = basisText([{ motif: 'brick', color: 0, p: [0.5, 0], angle: degrees(0), size: 0.5, joint: true }, { motif: 'flag', color: 0, p: [0, 0], angle: degrees(0), mirror: true, joint: true }]);
  assert.equal(text, 'brick,0,1/2,0,0,0.5,f;flag,0,0,0,0,m');
  assert.deepEqual(readBasis(text).map((e) => [e.motif, Boolean(e.joint), Boolean(e.mirror)]), [['brick', true, false], ['flag', false, true]]);
  assert.equal(readBasis('atom,0,0,0,0,f')[0].joint, undefined, 'nur der Ziegel hat eine Fuge');
});
