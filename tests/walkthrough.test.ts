// Learning experiments of the card “Getting started” (src/help-texts.ts, @symcrys/app-kit js/walkthrough): data
// complete, every address passes the check of the app unchanged, and the statements of the observations agree with the
// app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkWalkthroughs } from '@symcrys/app-kit/js/walkthrough.js';
import { WALKTHROUGHS, FIRST_STEPS } from '../src/help-texts.ts';
import { CHAPTERS } from '../src/quiz-chapters.ts';
import { EXPERIMENTS } from '../src/help-data.ts';
import { GUIDES, AREAS, QUESTIONS, PURPOSE, CONCEPTS, ADDENDA } from '../src/help-guide.ts';
import { startState, applyHash, hashOf } from '../src/state.ts';
import { group, pos } from '../src/symmetry.ts';
import { GENERATED, FOLDNESS, FOLDNESS_PARAMS, foldnessData, posParts, placeText, pointInside, possibleInside, TIGHT } from '../src/experiments.ts';
import { variant } from '@symcrys/app-kit/js/walkthrough.js';
import { PLANE_GROUPS } from '../src/plane-groups.ts';

const ANCHORS = [...readFileSync(new URL('../notes.html', import.meta.url), 'utf8').matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);

/** Apply the address to the start state; valid if it is written exactly like that again. */
function valid(h: string) {
  const z = startState();
  if (!applyHash(z, h)) return false;
  const fresh_ = new URLSearchParams(hashOf(z).slice(1));
  // every entry of the address has to arrive in the state (beyond that the app writes start values such as x, y)
  return [...new URLSearchParams(h.slice(1))].every(([k, v]) => fresh_.get(k) === v);
}

test('learning experiments: data complete, addresses valid, modes and anchors known', () => {
  // in the order of the list (help-data.ts), with the chapters: chapter known, per mode in their order
  assert.equal(EXPERIMENTS.length, WALKTHROUGHS.length + GENERATED.length);
  assert.deepEqual(checkWalkthroughs(EXPERIMENTS, { hashValid: valid, modes: ['group', 'structure', 'design'], anchor: ANCHORS, chapter: CHAPTERS }), []);
  for (const m of ['group', 'structure', 'design']) {
    const no_ = EXPERIMENTS.filter((a) => a.mode === m).map((a) => CHAPTERS.findIndex((k) => k.no === a.chapter));
    assert.ok(no_.every((x, i) => x >= 0 && (i === 0 || x >= no_[i - 1])), `${m}: chapter ${no_}`);
  }
  // every start and action stays in the mode of the experiment: a change of mode ends the running experiment
  // (walkthroughCard)
  for (const a of WALKTHROUGHS) for (const sch of a.steps) for (const h of [sch.start, sch.action?.hash]) {
    if (h) assert.equal(new URLSearchParams(h.slice(1)).get('m') ?? 'group', a.mode, `${a.id}: ${h}`);
  }
  // Aim (Thomas, 7.11.2026, #109): 8 to 12 fixed experiments per mode; in the design mode about 6 (Thomas, 13.11.2026)
  for (const [m, min] of ([['group', 8], ['structure', 8], ['design', 5]] as [string, number][])) {
    const n = WALKTHROUGHS.filter((a) => a.mode === m).length;
    assert.ok(n >= min && n <= 12, `${m}: ${n} experiments`);
  }
});

test('help page (src/help-guide.ts): addresses of the guides, images and questions valid, anchors of the notes present', () => {
  // steps without action are text on the help page, not part of a card; checkWalkthroughs therefore does not apply
  for (const a of GUIDES) {
    assert.ok(['group', 'structure', 'design'].includes(a.mode ?? ''), a.id);
    for (const s of a.steps) if (s.action?.hash) assert.ok(valid(s.action.hash), `${a.id}: ${s.action.hash}`);
  }
  for (const b of AREAS) if (b.urlState) assert.ok(valid(b.urlState), `${b.mode}-${b.id}: ${b.urlState}`);
  for (const f of QUESTIONS) if (f.app) assert.ok(valid(f.app), `${f.id}: ${f.app}`);
  const texts = JSON.stringify([AREAS, QUESTIONS, GUIDES, PURPOSE, CONCEPTS, ADDENDA]);
  for (const a of [...QUESTIONS.flatMap((f) => (f.notes ? [f.notes] : [])), ...[...texts.matchAll(/notes\.html#([\w-]+)/g)].map((m) => m[1])]) {
    assert.ok(ANCHORS.includes(a), `notes anchor ${a}`);
  }
});

test('first steps: per mode one walkthrough with 3–4 operating steps, the last one leads to “Learn”', () => {
  assert.deepEqual(checkWalkthroughs(FIRST_STEPS, { hashValid: valid, modes: ['group', 'structure', 'design'], anchor: ANCHORS, acts: ['add', 'learn'] }), []);
  for (const m of ['group', 'structure', 'design']) {
    const a = FIRST_STEPS.filter((x) => x.mode === m);
    assert.equal(a.length, 1, m);
    assert.ok(a[0].steps.length >= 3 && a[0].steps.length <= 4, m);
    assert.ok(a[0].steps.every((s) => !s.guess), `${m}: without guess`);
    assert.equal(a[0].steps.at(-1)?.action?.act, 'learn', m);
  }
});

test('learning experiments: observations agree with the app (multiplicity, operations per cell, determined group)', async () => {
  const { group, pos } = await import('../src/symmetry.ts');
  const { structureSymmetry } = await import('../src/structure.ts');
  const { preset } = await import('../src/presets.ts');
  const urlState = (id: string, i: number) => (WALKTHROUGHS.find((a) => a.id === id)?.steps[i].action?.hash as string);
  const appState = (h: string) => { const z = startState(); applyHash(z, h); return z; };
  // general and special position: 4 times on the mirror line, once on the rotation point
  // object not on the boundary of the cell (decision of Thomas, 7.11.2026): otherwise one sees more images than the
  // multiplicity says, because images on edges and corners belong to the cell only in part
  const { applyTo } = await import('../src/symmetry.ts');
  for (const [id, i] of ([['pos', 0], ['pos', 1], ['glide-reflection', 0]] as [string, number][])) {
    const z = appState(urlState(id, i));
    for (const op of group(z.group).all) {
      const q = applyTo(op, z.point).map((c) => c - Math.floor(c + 1e-9));
      assert.ok(q.every((c) => c > 1e-6), `${z.group} (${z.point}): image on the boundary at (${q})`);
    }
  }
  for (const [i, n] of [[0, 4], [1, 1]]) { const z = appState(urlState('pos', i)); assert.equal(pos(group(z.group), z.point).multiplicity, n); }
  // asymmetric unit: one eighth, because both groups have 8 operations per (conventional) cell
  for (const i of [0, 1]) { const z = appState(urlState('au', i)); assert.ok(z.au); assert.equal(group(z.group).order, 8, z.group); }
  // lattice and basis: the determined group
  for (const [id, i, g] of ([['centring', 0, 'pm'], ['centring', 1, 'cm'], ['rotate', 0, 'p2mg'], ['graphene', 0, 'p6mm']] as [string, number, string][])) {
    assert.equal(structureSymmetry(appState(urlState(id, i)).structure)?.symbol, g, `${id} ${i}`);
  }
  assert.equal(preset('graphene')?.basis.length, 2, 'graphene: two atoms in the basis');
  // extension (#109): determined groups of the structures
  for (const [id, i, g] of ([['lower', 0, 'p4'], ['lower', 1, 'p2'], ['offset', 0, 'c2mm'], ['offset', 1, 'p2'], ['metric', 0, 'c2mm'], ['color', 0, 'p3m1'], ['color', 1, 'p6mm'], ['latticePoints', 0, 'c2mm']] as [string, number, string][])) {
    assert.equal(structureSymmetry(appState(urlState(id, i)).structure)?.symbol, g, `${id} ${i}`);
  }
  // removing motifs: the same cell (primitive, same area), half of the flags, asymmetric unit doubled
  {
    const [a, b] = [0, 1].map((i) => appState(urlState('lower', i)).structure);
    assert.equal(b.basis.length * 2, a.basis.length);
    assert.equal(structureSymmetry(a)?.primitive, 1);
    assert.equal(structureSymmetry(b)?.primitive, 1);
    assert.equal(group('p4').order, 2 * group('p2').order);
    // removed are the flags rotated by 90° and 270° (pole horizontal), 0° and 180° remain
    assert.deepEqual(b.basis.map((e) => Number(e.angle)).sort(), a.basis.map((e) => Number(e.angle)).filter((w) => w % 180 === 0).sort());
  }
  // running bond: conventional cell square, group without 4-fold rotation points
  { const v = (preset('running-bond') as import('../src/presets.ts').Preset); assert.equal(v.lattice.ba, 1); assert.equal(Number(v.lattice.gamma), 90); }
  // counting lattice points: two lattice points (atoms) in the conventional centred cell, cell twice as large as
  // primitive
  assert.equal(appState(urlState('latticePoints', 0)).structure.basis.length, 2);
  assert.equal(structureSymmetry(appState(urlState('latticePoints', 0)).structure)?.primitive, 2);
  // plane groups: position and multiplicity of the elements, as the texts name them
  const { elements, orbit } = await import('../src/symmetry.ts');
  const onto = (p: number[], l: { point: number[], direction: number[] }) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => Math.abs((p[0] - l.point[0] + i) * l.direction[1] - (p[1] - l.point[1] + j) * l.direction[0]) < 1e-6));
  const mirror = (g: string) => elements(group(g)).lines.filter((l) => l.kind === 'mirror');
  const rot = (g: string, p: number[]) => elements(group(g)).rotationPoints.find((d) => Math.hypot(d.point[0] - p[0], d.point[1] - p[1]) < 1e-6)?.n;
  // p6: (⅔, ⅓) 3-fold, (½, 0) and (½, ½) 2-fold, corners 6-fold; the addresses explain exactly these points
  assert.equal(rot('p6', [2 / 3, 1 / 3]), 3); assert.equal(rot('p6', [1 / 3, 2 / 3]), 3);
  assert.equal(rot('p6', [0.5, 0]), 2); assert.equal(rot('p6', [0.5, 0.5]), 2); assert.equal(rot('p6', [0, 0]), 6);
  assert.equal(appState(urlState('rotationPoints-p6', 0)).explain, '3;2/3,1/3');
  assert.equal(appState(urlState('rotationPoints-p6', 1)).explain, '2;1/2,0');
  // pm: mirror lines at x = 0 and x = ½
  assert.deepEqual(mirror('pm').map((l) => l.point[0]).sort(), [0, 0.5, 1]);
  // pg: the image of the flag at (⅗, ¾), none at (⅗, ¼); glide line at x = ½
  {
    const z = appState(urlState('glide-reflection', 0));
    const b = orbit(group('pg'), z.point);
    assert.ok(b.some((r) => Math.hypot(r[0] - 0.6, r[1] - 0.75) < 1e-9) && !b.some((r) => Math.hypot(r[0] - 0.6, r[1] - 0.25) < 1e-9));
    assert.ok(elements(group('pg')).lines.some((l) => l.kind === 'glide' && Math.abs(l.point[0] - 0.5) < 1e-9 && l.direction[0] === 0));
  }
  // point groups as in the data
  const { planeGroup } = await import('../src/plane-groups.ts');
  assert.equal(planeGroup('pg').pointGroup, 'm'); assert.equal(planeGroup('p4gm').pointGroup, '4mm');
  // derivation of the elements: reflection or rotation about the origin, followed by the translation by a
  {
    const { explanationData, metric } = await import('../src/drawing.ts');
    const { kind } = await import('../src/symmetry.ts');
    for (const [id, i, b] of ([['two-mirror', 0, 'mirror'], ['rotationPoints-p6', 0, 'rot'], ['rotationPoints-p6', 1, 'rot']] as [string, number, string][])) {
      const z = appState(urlState(id, i));
      const d = (explanationData(group(z.group), (z.explain as string), z.point, 1, metric(z.lattice[planeGroup(z.group).system])) as any);
      assert.equal(kind(d.B).kind, b, `${id} ${i}: B`);
      assert.deepEqual(d.B.t.map((v: number) => Math.abs(v)), [0, 0], `${id} ${i}: B through the origin`);
      assert.equal(kind(d.A).kind, 't', `${id} ${i}: A translation`);
      assert.deepEqual(d.A.t, [1, 0], `${id} ${i}: translation by a`);
    }
  }
  // h-BN and graphene: the hexagon centre is 3- or 6-fold (conventional cell of the app)
  for (const [i, n] of [[0, 3], [1, 6]]) {
    const r = (structureSymmetry(appState(urlState('color', i)).structure) as import('../src/determination.ts').Determination);
    const centre = elements(group(r.symbol)).rotationPoints.filter((d) => Math.max(...d.point.map((v) => Math.abs(v - Math.round(v)))) < 1e-9);
    assert.ok(centre.length > 0 && centre.every((d) => d.n === n), `colour ${i}`);
  }
  // p31m: only the rotation points on the corners lie on mirror lines; p3m1: all
  for (const [g, all] of ([['p31m', false], ['p3m1', true]] as [string, boolean][])) {
    const d = elements(group(g)).rotationPoints;
    assert.equal(d.every((x) => mirror(g).some((l) => onto(x.point, l))), all, g);
    if (!all) assert.deepEqual(d.filter((x) => !mirror(g).some((l) => onto(x.point, l))).map((x) => x.point.map((v) => Math.round(v * 3)).join()).sort(), ['1,2', '2,1']);
  }
});

test('generated experiments: multiplicity agrees with the app for every position, images only inside the cell', async () => {
  const { group, pos, orbit, stabilizer, pointOnPosition, elements } = await import('../src/symmetry.ts');
  const appState = (h: string) => { const z = startState(); applyHash(z, h); return z; };
  const params = FOLDNESS_PARAMS();
  assert.equal(params.length, 33);
  const questions = new Set(params.map((p) => variant(FOLDNESS, p).steps[0].question));
  assert.equal(questions.size, params.length, 'no two identical questions');
  // the rule from the data (fixed coordinate 0) agrees with the calculation; otherwise only verbatim duplicates are
  // left out
  for (const e of PLANE_GROUPS) for (const w of group(e.symbol).wyckoff) {
    if (e.symbol === 'p1') continue;
    const g = group(e.symbol);
    const edge = [[0.21, 0.37], [0.13, 0.41], [0.29, 0.07]].map((q) => pointOnPosition(g, w.b, (q as [number, number])));
    const onBoundary = edge.every((r) => orbit(g, r).some((x) => x.some((v) => v < 1e-6)));
    assert.equal(possibleInside(w), !onBoundary, `${e.symbol}:${w.b}`);
    assert.equal(pointInside(e.symbol, w.b) !== null, !onBoundary, `${e.symbol}:${w.b} calculated`);
    const p = `${e.symbol}:${w.b}`;
    if (!onBoundary && !params.includes(p)) assert.ok(questions.has(variant(FOLDNESS, p).steps[0].question), `${p} is missing`);
  }
  for (const p of params) {
    const d = foldnessData(p);
    const z = appState(d.hash);
    assert.equal(z.group, d.id, p);
    const g = group(z.group);
    const l = pos(g, z.point);
    assert.equal(l.letter, d.b, `${p}: Wyckoff position at the address`);
    const b = orbit(g, z.point);
    assert.equal(b.length, l.multiplicity, `${p}: places in the cell`);
    assert.ok(b.every((r) => r.every((v) => v > 1e-6)), `${p}: images inside`);
    const t = posParts(l.symbol);
    assert.equal(t.order, stabilizer(g, l.point).length, `${p}: order of the site symmetry ${l.symbol}`);
    assert.equal(l.multiplicity * t.order, g.order, `${p}: multiplicity times site symmetry`);
    // mirror and glide lines independently from the drawing of the app: mirror lines through the object once per
    // direction; a general point lies on no glide line
    const el = elements(g);
    // modulo lattice: the app draws every line once per cell, as a segment with a point on it
    const through = (x: import('../src/symmetry.ts').Line, r: [number, number]) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => Math.abs((r[0] - x.point[0] + i) * x.direction[1] - (r[1] - x.point[1] + j) * x.direction[0]) < 1e-6));
    const directions = new Set(el.lines.filter((x) => x.kind === 'mirror' && through(x, z.point)).map((x) => { const a = Math.atan2(x.direction[1], x.direction[0]); return ((a + Math.PI) % Math.PI).toFixed(4); }));
    assert.equal(directions.size, t.lines, `${p}: mirror lines through the object`);
    if (l.general) for (const r of b) assert.ok(!el.lines.some((x) => x.kind === 'glide' && through(x, r)), `${p}: on a glide line`);
    // well separated: otherwise a smaller object in the address
    assert.ok(d.value_ >= TIGHT || (z.objectSize === 0.5 && d.value_ >= TIGHT / 2.5), `${p}: separation ${d.value_}`);
    const sch = variant(FOLDNESS, p).steps[0];
    const nums = (sch.guess ?? []).map((v) => (v === 'an einer' ? 1 : Number(v.replace('an ', ''))));
    assert.equal(nums[(sch.correct as number)], l.multiplicity, p);
    assert.equal(new Set(nums).size, nums.length, `${p}: answers different`);
    assert.ok(nums.every((x) => g.order % x === 0), `${p}: answers divide the number of operations`);
    assert.match(sch.question, new RegExp(placeText(l.symbol)), p);
  }
  // every kind of position occurs
  const kinds = new Set(params.map((p) => { const t = posParts(foldnessData(p).symbol); return `${t.n}/${t.lines}`; }));
  for (const a of ['1/0', '1/1', '2/0', '2/2', '3/0', '3/3', '4/0', '4/4']) assert.ok(kinds.has(a), a);
});

// the guess marked as right fits what the app shows; no other guess names the same value
test('learning experiments: right guess as the app (group, multiplicity, share, point group)', async () => {
  const { structureSymmetry } = await import('../src/structure.ts');
  const { group, pos, elements } = await import('../src/symmetry.ts');
  const { planeGroup } = await import('../src/plane-groups.ts');
  const appState = (h: string) => { const z = startState(); applyHash(z, h); return z; };
  const text = (s: string) => s.replace(/<[^>]+>/g, '');
  /** Group as a word in a guess. */
  const groupIn = (g: string) => new RegExp(`(^|[ (])${g}(\\)|$| )`);
  const STRUCTURE = (z: ReturnType<typeof appState>) => groupIn((structureSymmetry(z.structure)?.symbol as string));
  /** Value that the app shows for the step, as a pattern for the right guess. */
  const value_: Record<string, (z: ReturnType<typeof appState>) => RegExp> = {
    'rotationPoints-p6': (z) => new RegExp(`^${elements(group(z.group)).rotationPoints.find((d) => z.explain?.endsWith(d.point.map((v) => (v === 0 ? '0' : v === 0.5 ? '1/2' : v < 0.5 ? '1/3' : '2/3')).join(',')))?.n}$`),
    pos: (z) => new RegExp(`^an ${pos(group(z.group), z.point).multiplicity === 1 ? 'einer' : pos(group(z.group), z.point).multiplicity}$`),
    pointGroup: (z) => new RegExp(`^${planeGroup(z.group).pointGroup}$`),
    latticePoints: (z) => new RegExp(`^${structureSymmetry(z.structure)?.primitive}$`),
    centring: STRUCTURE, lower: STRUCTURE, metric: STRUCTURE,
    // h-BN: question about the hexagon centre (3-fold), graphene: about the group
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
  assert.ok(n >= 12, `${n} steps checked`);
});

// #108: counting in part. The images in the symmetry framework (one cell, margin 0) summed with their share of the
// cell, independent of the multiplicity of the app: inside 1, edge ½, corner angle/360°
test('learning experiment “counting in part”: images on the boundary, shares give the multiplicity', async () => {
  const { group, pos } = await import('../src/symmetry.ts');
  const { images } = await import('../src/drawing.ts');
  const { planeGroup } = await import('../src/plane-groups.ts');
  const z = (i: number) => { const to_ = startState(); applyHash(to_, (WALKTHROUGHS.find((a) => a.id === 'proportional')?.steps[i].action?.hash as string)); return to_; };
  /** @returns places in the image, sum of the shares, multiplicity */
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
  // edge in p4mm: 8 places, all on the boundary, ½ each
  assert.deepEqual(count_(0), [8, 4, 4]);
  assert.equal(pos(group('p4mm'), z(0).point).letter, 'd');
  assert.deepEqual(count_(1), [4, 1, 1]);
  // p6mm: rhombus with 120° at (0, 0) and (1, 1), 60° at the other corners
  assert.equal(Number(z(2).lattice.hexagonal.gamma), 120);
  assert.deepEqual(count_(2), [4, 1, 1]);
  // the guesses: right is the sum of the shares, not the number of places in the image
  const s = (WALKTHROUGHS.find((a) => a.id === 'proportional') as import('@symcrys/app-kit/js/walkthrough.js').Walkthrough).steps;
  for (const i of [0, 1]) {
    const [spots, share] = count_(i);
    assert.equal(Number(s[i].guess?.[(s[i].correct as number)]), share, `step ${i + 1}`);
    assert.ok(s[i].guess?.includes(String(spots)), `step ${i + 1}: number in the image as distractor`);
  }
  assert.equal(s[2].guess, undefined, 'p6mm without guess: the sum is always 1');
});

// design mode: images per cell (orbits.ts), positions and the group determined in “Lattice and basis”
test('learning experiments in “Design a pattern”: images, positions and group as the app', async () => {
  const { group, pos } = await import('../src/symmetry.ts');
  const { imagesWithOperation } = await import('../src/orbits.ts');
  const { metric } = await import('../src/drawing.ts');
  const { structureSymmetry } = await import('../src/structure.ts');
  const z = (id: string, i: number) => { const to_ = startState(); applyHash(to_, (WALKTHROUGHS.find((a) => a.id === id)?.steps[i].action?.hash as string)); return to_; };
  /** Images per cell, distinct places, Wyckoff position of the representative. */
  const design = (id: string, i: number) => {
    const en = z(id, i).design; const g = group(en.group); const e = en.basis[0];
    assert.equal(en.basis.length, 1, `${id} ${i}`);
    const b = imagesWithOperation(g, metric(en), e).map((x) => x.image);
    const l = pos(g, e.p, 1e-4);
    return { group: en.group, images: b.length, spots: new Set(b.map((x) => x.p.map((v) => v.toFixed(6)).join())).size, pos: `${l.multiplicity}${l.letter}`, symbol: l.symbol, points: b.map((x) => x.p) };
  };
  // one atom in p1 and the same pattern in p2 (same lattice, one image, position 1d); the symmetry of the pattern,
  // determined independently of the design in “Lattice and basis”, is p2
  const [p1, p2] = [0, 1].map((i) => design('design-lattice', i));
  assert.deepEqual([p1.group, p1.images, p2.group, p2.images, p2.pos], ['p1', 1, 'p2', 1, '1d']);
  assert.deepEqual(p1.points, p2.points);
  const [e1, e2] = [0, 1].map((i) => z('design-lattice', i).design);
  assert.deepEqual([e1.ba, Number(e1.gamma)], [e2.ba, Number(e2.gamma)]);
  const st = startState().structure;
  Object.assign(st, { ba: e1.ba, gamma: e1.gamma, basis: e1.basis });
  assert.equal(structureSymmetry(st)?.symbol, 'p2');
  const sg = (WALKTHROUGHS.find((a) => a.id === 'design-lattice') as import('@symcrys/app-kit/js/walkthrough.js').Walkthrough).steps[1];
  assert.match(String(sg.guess?.[(sg.correct as number)]), /2-zählige Drehpunkte/);
  // pm: atom on the mirror line once (1b); pg: on the glide line twice (2a, site symmetry 1), both at x = ½
  assert.deepEqual([design('design-glideLine', 0).images, design('design-glideLine', 0).pos], [1, '1b']);
  const pg = design('design-glideLine', 1);
  assert.deepEqual([pg.group, pg.images, pg.pos, pg.symbol], ['pg', 2, '2a', '1']);
  assert.ok(pg.points.every((q) => Math.abs(q[0] - 0.5) < 1e-9));
  assert.ok(Math.abs(Math.abs(pg.points[0][1] - pg.points[1][1]) - 0.5) < 1e-9, 'shifted by b/2');
  // cm: 4 flags in the conventional cell (4b), all inside
  const cm = design('design-centred', 0);
  assert.deepEqual([cm.group, cm.images, cm.spots, cm.pos], ['cm', 4, 4, '4b']);
  assert.equal(group('cm').data.pointGroup, 'm');
  assert.ok(cm.points.every((q) => q.every((v) => v > 1e-6)));
  // triangle on the mirror line: across it two images at one place, along it one image
  assert.deepEqual([design('design-alignment', 0).images, design('design-alignment', 0).spots], [2, 1]);
  assert.deepEqual([design('design-alignment', 1).images, design('design-alignment', 1).spots], [1, 1]);
  assert.equal(design('design-alignment', 0).symbol, '.m.');
  // the guesses marked as right name these numbers
  const correct = (id: string, i: number) => { const sch = (WALKTHROUGHS.find((a) => a.id === id) as import('@symcrys/app-kit/js/walkthrough.js').Walkthrough).steps[i]; return String(sch.guess?.[(sch.correct as number)]); };
  assert.equal(Number(correct('design-glideLine', 0)), design('design-glideLine', 0).images);
  assert.equal(Number(correct('design-glideLine', 1)), pg.images);
  assert.equal(Number(correct('design-centred', 0)), cm.images);
  assert.equal(correct('design-alignment', 0), 'zwei übereinander');
  assert.equal(correct('design-alignment', 1), 'eines');
});

test('where a step switches between start and result, the two differ in the app', () => {
  const state = (h: string) => {
    const z = startState();
    applyHash(z, h);
    return hashOf(z);
  };
  let n = 0;
  for (const a of WALKTHROUGHS) for (const s of a.steps) {
    if (!s.compare) continue;
    n++;
    assert.notEqual(state(s.start!), state(s.action!.hash!), a.id);
  }
  assert.equal(n, 16);
});

test('“At how many sites?”: starts from the general position, no start where that is the answer', () => {
  for (const param of FOLDNESS_PARAMS()) {
    const d = foldnessData(param);
    const [s] = FOLDNESS.make(param);
    if (d.multiplicity === d.order) { assert.equal(s.start, undefined, param); continue; }
    const z = startState();
    assert.ok(applyHash(z, s.start!), param);
    assert.ok(valid(s.start!), param);
    assert.equal(posParts(pos(group(d.id), z.point).symbol).order, 1, param);
  }
});
