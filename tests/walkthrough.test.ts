// Lernexperimente der Karte „Erste Schritte“ (src/help-texts.ts, packages/shared/js/walkthrough.ts): Daten vollständig,
// jede Adresse übersteht die Prüfung der App unverändert, und die Aussagen der Beobachtungen stimmen mit der App.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkWalkthroughs } from 'crystallography-shared/js/walkthrough.ts';
import { WALKTHROUGHS, FIRST_STEPS } from '../src/help-texts.ts';
import { CHAPTERS } from '../src/quiz-chapters.ts';
import { EXPERIMENTS } from '../src/help-data.ts';
import { GUIDES, AREAS, QUESTIONS, PURPOSE, CONCEPTS, ADDENDA } from '../src/help-guide.ts';
import { startState, applyHash, hashOf } from '../src/state.ts';
import { GENERATED, FOLDNESS, FOLDNESS_PARAMS, foldnessData, posParts, placeText, pointInside, possibleInside, TIGHT } from '../src/experiments.ts';
import { variant } from 'crystallography-shared/js/walkthrough.ts';
import { PLANE_GROUPS } from '../src/plane-groups.ts';

const ANCHORS = [...readFileSync(new URL('../notes.html', import.meta.url), 'utf8').matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);

/** Adresse auf den Startzustand anwenden; gültig, wenn sie wieder genau so geschrieben wird. */
function valid(h: string) {
  const z = startState();
  if (!applyHash(z, h)) return false;
  const fresh_ = new URLSearchParams(hashOf(z).slice(1));
  // jede Angabe der Adresse muss im Zustand ankommen (die App schreibt darüber hinaus Startwerte wie x, y)
  return [...new URLSearchParams(h.slice(1))].every(([k, v]) => fresh_.get(k) === v);
}

test('Lernexperimente: Daten vollständig, Adressen gültig, Modi und Anker bekannt', () => {
  // in der Reihenfolge der Liste (help-data.ts), mit den Kapiteln: Kapitel bekannt, je Modus in ihrer Reihenfolge
  assert.equal(EXPERIMENTS.length, WALKTHROUGHS.length + GENERATED.length);
  assert.deepEqual(checkWalkthroughs(EXPERIMENTS, { hashValid: valid, modes: ['group', 'structure', 'design'], anchor: ANCHORS, chapter: CHAPTERS }), []);
  for (const m of ['group', 'structure', 'design']) {
    const no_ = EXPERIMENTS.filter((a) => a.mode === m).map((a) => CHAPTERS.findIndex((k) => k.no === a.chapter));
    assert.ok(no_.every((x, i) => x >= 0 && (i === 0 || x >= no_[i - 1])), `${m}: Kapitel ${no_}`);
  }
  // jede Handlung bleibt im Modus des Experiments: ein Wechsel des Modus beendet das laufende Experiment (ablaufKarte)
  for (const a of WALKTHROUGHS) for (const sch of a.steps) {
    const h = sch.action?.hash;
    if (h) assert.equal(new URLSearchParams(h.slice(1)).get('m') ?? 'group', a.mode, `${a.id}: ${h}`);
  }
  // Ziel (Thomas, 7.11.2026, #109): 8 bis 12 feste Experimente je Modus; in „Muster entwerfen“ etwa 6 (Thomas, 13.11.2026)
  for (const [m, min] of ([['group', 8], ['structure', 8], ['design', 5]] as [string, number][])) {
    const n = WALKTHROUGHS.filter((a) => a.mode === m).length;
    assert.ok(n >= min && n <= 12, `${m}: ${n} Experimente`);
  }
});

test('Hilfeseite (src/help-guide.ts): Adressen der Anleitungen, Bilder und Fragen gültig, Skript-Anker vorhanden', () => {
  // Schritte ohne Handlung sind auf der Hilfeseite Text, nicht Teil einer Karte; pruefeAblaeufe gilt deshalb nicht
  for (const a of GUIDES) {
    assert.ok(['group', 'structure', 'design'].includes(a.mode ?? ''), a.id);
    for (const s of a.steps) if (s.action?.hash) assert.ok(valid(s.action.hash), `${a.id}: ${s.action.hash}`);
  }
  for (const b of AREAS) if (b.urlState) assert.ok(valid(b.urlState), `${b.mode}-${b.id}: ${b.urlState}`);
  for (const f of QUESTIONS) if (f.app) assert.ok(valid(f.app), `${f.id}: ${f.app}`);
  const texts = JSON.stringify([AREAS, QUESTIONS, GUIDES, PURPOSE, CONCEPTS, ADDENDA]);
  for (const a of [...QUESTIONS.flatMap((f) => (f.notes ? [f.notes] : [])), ...[...texts.matchAll(/notes\.html#([\w-]+)/g)].map((m) => m[1])]) {
    assert.ok(ANCHORS.includes(a), `Skript-Anker ${a}`);
  }
});

test('Erste Schritte: je Modus ein Ablauf mit 3–4 Bedienschritten, der letzte öffnet die Experimente', () => {
  assert.deepEqual(checkWalkthroughs(FIRST_STEPS, { hashValid: valid, modes: ['group', 'structure', 'design'], anchor: ANCHORS, acts: ['add', 'experiments'] }), []);
  for (const m of ['group', 'structure', 'design']) {
    const a = FIRST_STEPS.filter((x) => x.mode === m);
    assert.equal(a.length, 1, m);
    assert.ok(a[0].steps.length >= 3 && a[0].steps.length <= 4, m);
    assert.ok(a[0].steps.every((s) => !s.guess), `${m}: ohne Vermutung`);
    assert.equal(a[0].steps.at(-1)?.action?.act, 'experiments', m);
  }
});

test('Lernexperimente: Beobachtungen stimmen mit der App (Zähligkeit, Operationen je Zelle, bestimmte Gruppe)', async () => {
  const { group, pos } = await import('../src/symmetry.ts');
  const { structureSymmetry } = await import('../src/structure.ts');
  const { preset } = await import('../src/presets.ts');
  const urlState = (id: string, i: number) => (WALKTHROUGHS.find((a) => a.id === id)?.steps[i].action?.hash as string);
  const appState = (h: string) => { const z = startState(); applyHash(z, h); return z; };
  // allgemeine und spezielle Lage: 4-mal auf der Spiegellinie, 1-mal auf dem Drehpunkt
  // Objekt nicht auf dem Rand der Zelle (Entscheidung Thomas, 7.11.2026): sonst sieht man mehr Bilder, als die
  // Zähligkeit sagt, weil Bilder auf Kanten und Ecken nur anteilig zur Zelle gehören
  const { applyTo } = await import('../src/symmetry.ts');
  for (const [id, i] of ([['pos', 0], ['pos', 1], ['glide-reflection', 0]] as [string, number][])) {
    const z = appState(urlState(id, i));
    for (const op of group(z.group).all) {
      const q = applyTo(op, z.point).map((c) => c - Math.floor(c + 1e-9));
      assert.ok(q.every((c) => c > 1e-6), `${z.group} (${z.point}): Bild auf dem Rand bei (${q})`);
    }
  }
  for (const [i, n] of [[0, 4], [1, 1]]) { const z = appState(urlState('pos', i)); assert.equal(pos(group(z.group), z.point).multiplicity, n); }
  // asymmetrische Einheit: ein Achtel, weil beide Gruppen 8 Operationen je (konventioneller) Zelle haben
  for (const i of [0, 1]) { const z = appState(urlState('au', i)); assert.ok(z.au); assert.equal(group(z.group).ordering, 8, z.group); }
  // Gitter und Basis: die bestimmte Gruppe
  for (const [id, i, g] of ([['centring', 0, 'pm'], ['centring', 1, 'cm'], ['rotate', 0, 'p2mg'], ['graphene', 0, 'p6mm']] as [string, number, string][])) {
    assert.equal(structureSymmetry(appState(urlState(id, i)).structure)?.symbol, g, `${id} ${i}`);
  }
  assert.equal(preset('graphene')?.basis.length, 2, 'Graphen: zwei Atome in der Basis');
  // Ausbau (#109): bestimmte Gruppen der Strukturen
  for (const [id, i, g] of ([['lower', 0, 'p4'], ['lower', 1, 'p2'], ['offset', 0, 'c2mm'], ['offset', 1, 'p2'], ['metric', 0, 'c2mm'], ['color', 0, 'p3m1'], ['color', 1, 'p6mm'], ['latticePoints', 0, 'c2mm']] as [string, number, string][])) {
    assert.equal(structureSymmetry(appState(urlState(id, i)).structure)?.symbol, g, `${id} ${i}`);
  }
  // Motive entfernen: dieselbe Zelle (primitiv, gleiche Fläche), die Hälfte der Fähnchen, asymmetrische Einheit doppelt
  {
    const [a, b] = [0, 1].map((i) => appState(urlState('lower', i)).structure);
    assert.equal(b.basis.length * 2, a.basis.length);
    assert.equal(structureSymmetry(a)?.primitive, 1);
    assert.equal(structureSymmetry(b)?.primitive, 1);
    assert.equal(group('p4').ordering, 2 * group('p2').ordering);
    // entfernt sind die um 90° und 270° gedrehten Fähnchen (Mast waagrecht), es bleiben 0° und 180°
    assert.deepEqual(b.basis.map((e) => Number(e.angle)).sort(), a.basis.map((e) => Number(e.angle)).filter((w) => w % 180 === 0).sort());
  }
  // Läuferverband: konventionelle Zelle quadratisch, Gruppe ohne 4-zählige Drehpunkte
  { const v = (preset('runners') as import('../src/presets.ts').Preset); assert.equal(v.lattice.ba, 1); assert.equal(Number(v.lattice.gamma), 90); }
  // Gitterpunkte zählen: zwei Gitterpunkte (Atome) in der konventionellen zentrierten Zelle, Zelle doppelt so gross wie primitiv
  assert.equal(appState(urlState('latticePoints', 0)).structure.basis.length, 2);
  assert.equal(structureSymmetry(appState(urlState('latticePoints', 0)).structure)?.primitive, 2);
  // Ebenengruppen: Lage und Zähligkeit der Elemente, wie die Texte sie nennen
  const { elements, orbit } = await import('../src/symmetry.ts');
  const onto = (p: number[], l: { point: number[], direction: number[] }) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => Math.abs((p[0] - l.point[0] + i) * l.direction[1] - (p[1] - l.point[1] + j) * l.direction[0]) < 1e-6));
  const mirror = (g: string) => elements(group(g)).lines.filter((l) => l.art === 'mirror');
  const rot = (g: string, p: number[]) => elements(group(g)).rotationPoints.find((d) => Math.hypot(d.point[0] - p[0], d.point[1] - p[1]) < 1e-6)?.n;
  // p6: (⅔, ⅓) 3-zählig, (½, 0) und (½, ½) 2-zählig, Ecken 6-zählig; die Adressen erklären genau diese Punkte
  assert.equal(rot('p6', [2 / 3, 1 / 3]), 3); assert.equal(rot('p6', [1 / 3, 2 / 3]), 3);
  assert.equal(rot('p6', [0.5, 0]), 2); assert.equal(rot('p6', [0.5, 0.5]), 2); assert.equal(rot('p6', [0, 0]), 6);
  assert.equal(appState(urlState('rotationPoints-p6', 0)).explain, '3;2/3,1/3');
  assert.equal(appState(urlState('rotationPoints-p6', 1)).explain, '2;1/2,0');
  // pm: Spiegellinien bei x = 0 und x = ½
  assert.deepEqual(mirror('pm').map((l) => l.point[0]).sort(), [0, 0.5, 1]);
  // pg: das Bild des Fähnchens bei (⅗, ¾), keines bei (⅗, ¼); Gleitspiegellinie bei x = ½
  {
    const z = appState(urlState('glide-reflection', 0));
    const b = orbit(group('pg'), z.point);
    assert.ok(b.some((r) => Math.hypot(r[0] - 0.6, r[1] - 0.75) < 1e-9) && !b.some((r) => Math.hypot(r[0] - 0.6, r[1] - 0.25) < 1e-9));
    assert.ok(elements(group('pg')).lines.some((l) => l.art === 'glide' && Math.abs(l.point[0] - 0.5) < 1e-9 && l.direction[0] === 0));
  }
  // Punktgruppen wie in den Daten
  const { planeGroup } = await import('../src/plane-groups.ts');
  assert.equal(planeGroup('pg').pointGroup, 'm'); assert.equal(planeGroup('p4gm').pointGroup, '4mm');
  // Herkunft der Elemente: Spiegelung bzw. Drehung um den Ursprung, gefolgt von der Translation um a
  {
    const { explanationData, metric } = await import('../src/drawing.ts');
    const { art } = await import('../src/symmetry.ts');
    for (const [id, i, b] of ([['two-mirror', 0, 'mirror'], ['rotationPoints-p6', 0, 'rot'], ['rotationPoints-p6', 1, 'rot']] as [string, number, string][])) {
      const z = appState(urlState(id, i));
      const d = (explanationData(group(z.group), (z.explain as string), z.point, 1, metric(z.lattice[planeGroup(z.group).system])) as any);
      assert.equal(art(d.B).art, b, `${id} ${i}: B`);
      assert.deepEqual(d.B.t.map((v: number) => Math.abs(v)), [0, 0], `${id} ${i}: B durch den Ursprung`);
      assert.equal(art(d.A).art, 't', `${id} ${i}: A Translation`);
      assert.deepEqual(d.A.t, [1, 0], `${id} ${i}: Translation um a`);
    }
  }
  // h-BN und Graphen: die Sechseckmitte ist 3- bzw. 6-zählig (konventionelle Zelle der App)
  for (const [i, n] of [[0, 3], [1, 6]]) {
    const r = (structureSymmetry(appState(urlState('color', i)).structure) as import('../src/determination.ts').Determination);
    const centre = elements(group(r.symbol)).rotationPoints.filter((d) => Math.max(...d.point.map((v) => Math.abs(v - Math.round(v)))) < 1e-9);
    assert.ok(centre.length > 0 && centre.every((d) => d.n === n), `farbe ${i}`);
  }
  // p31m: nur die Drehpunkte auf den Ecken auf Spiegellinien; p3m1: alle
  for (const [g, all] of ([['p31m', false], ['p3m1', true]] as [string, boolean][])) {
    const d = elements(group(g)).rotationPoints;
    assert.equal(d.every((x) => mirror(g).some((l) => onto(x.point, l))), all, g);
    if (!all) assert.deepEqual(d.filter((x) => !mirror(g).some((l) => onto(x.point, l))).map((x) => x.point.map((v) => Math.round(v * 3)).join()).sort(), ['1,2', '2,1']);
  }
});

test('Erzeugte Experimente: Zähligkeit stimmt für jede Lage mit der App, Bilder nur im Innern der Zelle', async () => {
  const { group, pos, orbit, stabilizer, pointOnPosition, elements } = await import('../src/symmetry.ts');
  const appState = (h: string) => { const z = startState(); applyHash(z, h); return z; };
  const params = FOLDNESS_PARAMS();
  assert.equal(params.length, 33);
  const questions = new Set(params.map((p) => variant(FOLDNESS, p).steps[0].question));
  assert.equal(questions.size, params.length, 'keine zwei gleichen Fragen');
  // die Regel aus den Daten (feste Koordinate 0) stimmt mit der Rechnung; ausgelassen sind sonst nur Doppelte im Wortlaut
  for (const e of PLANE_GROUPS) for (const w of group(e.symbol).wyckoff) {
    if (e.symbol === 'p1') continue;
    const g = group(e.symbol);
    const edge = [[0.21, 0.37], [0.13, 0.41], [0.29, 0.07]].map((q) => pointOnPosition(g, w.b, (q as [number, number])));
    const onBoundary = edge.every((r) => orbit(g, r).some((x) => x.some((v) => v < 1e-6)));
    assert.equal(possibleInside(w), !onBoundary, `${e.symbol}:${w.b}`);
    assert.equal(pointInside(e.symbol, w.b) !== null, !onBoundary, `${e.symbol}:${w.b} gerechnet`);
    const p = `${e.symbol}:${w.b}`;
    if (!onBoundary && !params.includes(p)) assert.ok(questions.has(variant(FOLDNESS, p).steps[0].question), `${p} fehlt`);
  }
  for (const p of params) {
    const d = foldnessData(p);
    const z = appState(d.hash);
    assert.equal(z.group, d.id, p);
    const g = group(z.group);
    const l = pos(g, z.point);
    assert.equal(l.letter, d.b, `${p}: Wyckoff-Lage an der Adresse`);
    const b = orbit(g, z.point);
    assert.equal(b.length, l.multiplicity, `${p}: Stellen in der Zelle`);
    assert.ok(b.every((r) => r.every((v) => v > 1e-6)), `${p}: Bilder im Innern`);
    const t = posParts(l.symbol);
    assert.equal(t.ordering, stabilizer(g, l.point).length, `${p}: Ordnung der Lagesymmetrie ${l.symbol}`);
    assert.equal(l.multiplicity * t.ordering, g.ordering, `${p}: Zähligkeit mal Lagesymmetrie`);
    // Spiegel- und Gleitspiegellinien unabhängig aus der Zeichnung der App: Spiegellinien durch das Objekt je
    // Richtung einmal; ein allgemeiner Punkt liegt auf keiner Gleitspiegellinie
    const el = elements(g);
    // modulo Gitter: die App zeichnet jede Linie einmal je Zelle, als Strecke mit einem Punkt darauf
    const through = (x: import('../src/symmetry.ts').Line, r: [number, number]) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => Math.abs((r[0] - x.point[0] + i) * x.direction[1] - (r[1] - x.point[1] + j) * x.direction[0]) < 1e-6));
    const directions = new Set(el.lines.filter((x) => x.art === 'mirror' && through(x, z.point)).map((x) => { const a = Math.atan2(x.direction[1], x.direction[0]); return ((a + Math.PI) % Math.PI).toFixed(4); }));
    assert.equal(directions.size, t.lines, `${p}: Spiegellinien durch das Objekt`);
    if (l.general) for (const r of b) assert.ok(!el.lines.some((x) => x.art === 'glide' && through(x, r)), `${p}: auf einer Gleitspiegellinie`);
    // gut getrennt: sonst kleineres Objekt in der Adresse
    assert.ok(d.value_ >= TIGHT || (z.objectSize === 0.5 && d.value_ >= TIGHT / 2.5), `${p}: Trennung ${d.value_}`);
    const sch = variant(FOLDNESS, p).steps[0];
    const nums = (sch.guess ?? []).map((v) => (v === 'an einer' ? 1 : Number(v.replace('an ', ''))));
    assert.equal(nums[(sch.correct as number)], l.multiplicity, p);
    assert.equal(new Set(nums).size, nums.length, `${p}: Antworten verschieden`);
    assert.ok(nums.every((x) => g.ordering % x === 0), `${p}: Antworten teilen die Zahl der Operationen`);
    assert.match(sch.question, new RegExp(placeText(l.symbol)), p);
  }
  // jede Art von Lage kommt vor
  const kinds = new Set(params.map((p) => { const t = posParts(foldnessData(p).symbol); return `${t.n}/${t.lines}`; }));
  for (const a of ['1/0', '1/1', '2/0', '2/2', '3/0', '3/3', '4/0', '4/4']) assert.ok(kinds.has(a), a);
});

// Die als richtig markierte Vermutung passt zu dem, was die App zeigt; keine andere Vermutung nennt denselben Wert
test('Lernexperimente: richtige Vermutung wie die App (Gruppe, Zähligkeit, Anteil, Punktgruppe)', async () => {
  const { structureSymmetry } = await import('../src/structure.ts');
  const { group, pos, elements } = await import('../src/symmetry.ts');
  const { planeGroup } = await import('../src/plane-groups.ts');
  const appState = (h: string) => { const z = startState(); applyHash(z, h); return z; };
  const text = (s: string) => s.replace(/<[^>]+>/g, '');
  /** Gruppe als Wort in einer Vermutung. */
  const groupIn = (g: string) => new RegExp(`(^|[ (])${g}(\\)|$| )`);
  const STRUCTURE = (z: ReturnType<typeof appState>) => groupIn((structureSymmetry(z.structure)?.symbol as string));
  /** Wert, den die App zum Schritt zeigt, als Muster für die richtige Vermutung. */
  const value_: Record<string, (z: ReturnType<typeof appState>) => RegExp> = {
    'rotationPoints-p6': (z) => new RegExp(`^${elements(group(z.group)).rotationPoints.find((d) => z.explain?.endsWith(d.point.map((v) => (v === 0 ? '0' : v === 0.5 ? '1/2' : v < 0.5 ? '1/3' : '2/3')).join(',')))?.n}$`),
    pos: (z) => new RegExp(`^an ${pos(group(z.group), z.point).multiplicity === 1 ? 'einer' : pos(group(z.group), z.point).multiplicity}$`),
    pointGroup: (z) => new RegExp(`^${planeGroup(z.group).pointGroup}$`),
    latticePoints: (z) => new RegExp(`^${structureSymmetry(z.structure)?.primitive}$`),
    centring: STRUCTURE, lower: STRUCTURE, metric: STRUCTURE,
    // h-BN: Frage nach der Sechseckmitte (3-zählig), Graphen: nach der Gruppe
    color: (z) => (structureSymmetry(z.structure)?.symbol === 'p3m1' ? /nur 3-zählig/ : STRUCTURE(z)),
  };
  let n = 0;
  for (const a of WALKTHROUGHS) {
    const f = value_[a.id];
    if (!f) continue;
    for (const s of a.steps) {
      if (!s.guess || s.correct === undefined || !s.action?.hash) continue;
      const re = f(appState(s.action.hash));
      s.guess.forEach((v, i) => assert.equal(re.test(text(v)), i === s.correct, `${a.id}: „${text(v)}“ (${re})`));
      n++;
    }
  }
  assert.ok(n >= 12, `${n} Schritte geprüft`);
});

// #108: anteilig zählen. Die Bilder im Symmetriegerüst (eine Zelle, rand 0) mit ihrem Anteil an der Zelle summiert,
// unabhängig von der Zähligkeit der App: innen 1, Kante ½, Ecke Winkel/360°
test('Lernexperiment „anteilig“: Bilder auf dem Rand, Anteile ergeben die Zähligkeit', async () => {
  const { group, pos } = await import('../src/symmetry.ts');
  const { images } = await import('../src/drawing.ts');
  const { planeGroup } = await import('../src/plane-groups.ts');
  const z = (i: number) => { const to_ = startState(); applyHash(to_, (WALKTHROUGHS.find((a) => a.id === 'proportional')?.steps[i].action?.hash as string)); return to_; };
  /** @returns Stellen im Bild, Summe der Anteile, Zähligkeit */
  const count_ = (i: number): [number, number, number] => {
    const to_ = z(i); const g = group(to_.group);
    const gamma = Number(to_.lattice[planeGroup(to_.group).system].gamma);
    const onto = (v: number) => Math.abs(v) < 1e-9 || Math.abs(v - 1) < 1e-9;
    const spots = [...new Map(images(g, to_.point, 0, 1, 0).map((b) => [b.point.map((v) => v.toFixed(6)).join(), b.point])).values()];
    const share = spots.reduce((sum, q) => {
      if (onto(q[0]) && onto(q[1])) return sum + (Math.round(q[0]) === Math.round(q[1]) ? gamma : 180 - gamma) / 360;
      return sum + (onto(q[0]) || onto(q[1]) ? 0.5 : 1);
    }, 0);
    return [spots.length, share, pos(g, to_.point).multiplicity];
  };
  // Kante in p4mm: 8 Stellen, alle auf dem Rand, je ½
  assert.deepEqual(count_(0), [8, 4, 4]);
  assert.equal(pos(group('p4mm'), z(0).point).letter, 'd');
  assert.deepEqual(count_(1), [4, 1, 1]);
  // p6mm: Raute mit 120° bei (0, 0) und (1, 1), 60° an den anderen Ecken
  assert.equal(Number(z(2).lattice.hexagonal.gamma), 120);
  assert.deepEqual(count_(2), [4, 1, 1]);
  // die Vermutungen: richtig ist die Summe der Anteile, nicht die Zahl der Stellen im Bild
  const s = (WALKTHROUGHS.find((a) => a.id === 'proportional') as import('crystallography-shared/js/walkthrough.ts').Walkthrough).steps;
  for (const i of [0, 1]) {
    const [spots, share] = count_(i);
    assert.equal(Number(s[i].guess?.[(s[i].correct as number)]), share, `Schritt ${i + 1}`);
    assert.ok(s[i].guess?.includes(String(spots)), `Schritt ${i + 1}: Zahl im Bild als Ablenker`);
  }
  assert.equal(s[2].guess, undefined, 'p6mm ohne Vermutung: die Summe ist immer 1');
});

// Muster entwerfen: Bilder je Zelle (orbits.ts), Lagen und die in „Gitter und Basis“ bestimmte Gruppe
test('Lernexperimente in „Muster entwerfen“: Bilder, Lagen und Gruppe wie die App', async () => {
  const { group, pos } = await import('../src/symmetry.ts');
  const { imagesWithOperation } = await import('../src/orbits.ts');
  const { metric } = await import('../src/drawing.ts');
  const { structureSymmetry } = await import('../src/structure.ts');
  const z = (id: string, i: number) => { const to_ = startState(); applyHash(to_, (WALKTHROUGHS.find((a) => a.id === id)?.steps[i].action?.hash as string)); return to_; };
  /** Bilder je Zelle, verschiedene Stellen, Wyckoff-Lage des Vertreters. */
  const design = (id: string, i: number) => {
    const en = z(id, i).design; const g = group(en.group); const e = en.basis[0];
    assert.equal(en.basis.length, 1, `${id} ${i}`);
    const b = imagesWithOperation(g, metric(en), e).map((x) => x.image);
    const l = pos(g, e.p, 1e-4);
    return { group: en.group, images: b.length, spots: new Set(b.map((x) => x.p.map((v) => v.toFixed(6)).join())).size, pos: `${l.multiplicity}${l.letter}`, symbol: l.symbol, points: b.map((x) => x.p) };
  };
  // ein Atom in p1 und dasselbe Muster in p2 (gleiches Gitter, ein Bild, Lage 1d); die Symmetrie des Musters,
  // unabhängig vom Entwurf in „Gitter und Basis“ bestimmt, ist p2
  const [p1, p2] = [0, 1].map((i) => design('design-lattice', i));
  assert.deepEqual([p1.group, p1.images, p2.group, p2.images, p2.pos], ['p1', 1, 'p2', 1, '1d']);
  assert.deepEqual(p1.points, p2.points);
  const [e1, e2] = [0, 1].map((i) => z('design-lattice', i).design);
  assert.deepEqual([e1.ba, Number(e1.gamma)], [e2.ba, Number(e2.gamma)]);
  const st = startState().structure;
  Object.assign(st, { ba: e1.ba, gamma: e1.gamma, basis: e1.basis });
  assert.equal(structureSymmetry(st)?.symbol, 'p2');
  const sg = (WALKTHROUGHS.find((a) => a.id === 'design-lattice') as import('crystallography-shared/js/walkthrough.ts').Walkthrough).steps[1];
  assert.match(String(sg.guess?.[(sg.correct as number)]), /2-zählige Drehpunkte/);
  // pm: Atom auf der Spiegellinie einmal (1b); pg: auf der Gleitspiegellinie zweimal (2a, Lagesymmetrie 1), beide auf x = ½
  assert.deepEqual([design('design-glideLine', 0).images, design('design-glideLine', 0).pos], [1, '1b']);
  const pg = design('design-glideLine', 1);
  assert.deepEqual([pg.group, pg.images, pg.pos, pg.symbol], ['pg', 2, '2a', '1']);
  assert.ok(pg.points.every((q) => Math.abs(q[0] - 0.5) < 1e-9));
  assert.ok(Math.abs(Math.abs(pg.points[0][1] - pg.points[1][1]) - 0.5) < 1e-9, 'um b/2 verschoben');
  // cm: 4 Fähnchen in der konventionellen Zelle (4b), alle im Innern
  const cm = design('design-centred', 0);
  assert.deepEqual([cm.group, cm.images, cm.spots, cm.pos], ['cm', 4, 4, '4b']);
  assert.equal(group('cm').data.pointGroup, 'm');
  assert.ok(cm.points.every((q) => q.every((v) => v > 1e-6)));
  // Dreieck auf der Spiegellinie: quer zwei Bilder an einer Stelle, entlang ein Bild
  assert.deepEqual([design('design-alignment', 0).images, design('design-alignment', 0).spots], [2, 1]);
  assert.deepEqual([design('design-alignment', 1).images, design('design-alignment', 1).spots], [1, 1]);
  assert.equal(design('design-alignment', 0).symbol, '.m.');
  // die als richtig markierten Vermutungen nennen diese Zahlen
  const correct = (id: string, i: number) => { const sch = (WALKTHROUGHS.find((a) => a.id === id) as import('crystallography-shared/js/walkthrough.ts').Walkthrough).steps[i]; return String(sch.guess?.[(sch.correct as number)]); };
  assert.equal(Number(correct('design-glideLine', 0)), design('design-glideLine', 0).images);
  assert.equal(Number(correct('design-glideLine', 1)), pg.images);
  assert.equal(Number(correct('design-centred', 0)), cm.images);
  assert.equal(correct('design-alignment', 0), 'zwei übereinander');
  assert.equal(correct('design-alignment', 1), 'eines');
});
