// Lernexperimente der Karte „Erste Schritte“ (src/hilfetexte.ts, pakete/gemeinsam/js/ablauf.ts): Daten vollständig,
// jede Adresse übersteht die Prüfung der App unverändert, und die Aussagen der Beobachtungen stimmen mit der App.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkWalkthroughs } from 'kristallographie-gemeinsam/js/ablauf.ts';
import { WALKTHROUGHS, FIRST_STEPS } from '../src/hilfetexte.ts';
import { CHAPTERS } from '../src/quiz-kapitel.ts';
import { EXPERIMENTS } from '../src/hilfe-daten.ts';
import { GUIDES, AREAS, QUESTIONS, PURPOSE, CONCEPTS, ADDENDA } from '../src/hilfe-anleitung.ts';
import { startState, applyHash, hashOf } from '../src/zustand.ts';
import { GENERATED, FOLDNESS, FOLDNESS_PARAMS, foldnessData, posParts, placeText, pointInside, possibleInside, TIGHT } from '../src/experimente.ts';
import { variant } from 'kristallographie-gemeinsam/js/ablauf.ts';
import { PLANE_GROUPS } from '../src/ebenengruppen.ts';

const ANCHORS = [...readFileSync(new URL('../skript.html', import.meta.url), 'utf8').matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);

/** Adresse auf den Startzustand anwenden; gültig, wenn sie wieder genau so geschrieben wird. */
function valid(h: string) {
  const z = startState();
  if (!applyHash(z, h)) return false;
  const fresh_ = new URLSearchParams(hashOf(z).slice(1));
  // jede Angabe der Adresse muss im Zustand ankommen (die App schreibt darüber hinaus Startwerte wie x, y)
  return [...new URLSearchParams(h.slice(1))].every(([k, v]) => fresh_.get(k) === v);
}

test('Lernexperimente: Daten vollständig, Adressen gültig, Modi und Anker bekannt', () => {
  // in der Reihenfolge der Liste (hilfe-daten.ts), mit den Kapiteln: Kapitel bekannt, je Modus in ihrer Reihenfolge
  assert.equal(EXPERIMENTS.length, WALKTHROUGHS.length + GENERATED.length);
  assert.deepEqual(checkWalkthroughs(EXPERIMENTS, { hashValid: valid, modi: ['eg', 'struktur', 'entwurf'], anchor: ANCHORS, kapitel: CHAPTERS }), []);
  for (const m of ['eg', 'struktur', 'entwurf']) {
    const no_ = EXPERIMENTS.filter((a) => a.modus === m).map((a) => CHAPTERS.findIndex((k) => k.nr === a.kapitel));
    assert.ok(no_.every((x, i) => x >= 0 && (i === 0 || x >= no_[i - 1])), `${m}: Kapitel ${no_}`);
  }
  // jede Handlung bleibt im Modus des Experiments: ein Wechsel des Modus beendet das laufende Experiment (ablaufKarte)
  for (const a of WALKTHROUGHS) for (const sch of a.schritte) {
    const h = sch.action?.hash;
    if (h) assert.equal(new URLSearchParams(h.slice(1)).get('m') ?? 'eg', a.modus, `${a.id}: ${h}`);
  }
  // Ziel (Thomas, 7.11.2026, #109): 8 bis 12 feste Experimente je Modus; in „Muster entwerfen“ etwa 6 (Thomas, 13.11.2026)
  for (const [m, min] of ([['eg', 8], ['struktur', 8], ['entwurf', 5]] as [string, number][])) {
    const n = WALKTHROUGHS.filter((a) => a.modus === m).length;
    assert.ok(n >= min && n <= 12, `${m}: ${n} Experimente`);
  }
});

test('Hilfeseite (src/hilfe-anleitung.ts): Adressen der Anleitungen, Bilder und Fragen gültig, Skript-Anker vorhanden', () => {
  // Schritte ohne Handlung sind auf der Hilfeseite Text, nicht Teil einer Karte; pruefeAblaeufe gilt deshalb nicht
  for (const a of GUIDES) {
    assert.ok(['eg', 'struktur', 'entwurf'].includes(a.modus ?? ''), a.id);
    for (const s of a.schritte) if (s.action?.hash) assert.ok(valid(s.action.hash), `${a.id}: ${s.action.hash}`);
  }
  for (const b of AREAS) if (b.urlState) assert.ok(valid(b.urlState), `${b.modus}-${b.id}: ${b.urlState}`);
  for (const f of QUESTIONS) if (f.app) assert.ok(valid(f.app), `${f.id}: ${f.app}`);
  const texts = JSON.stringify([AREAS, QUESTIONS, GUIDES, PURPOSE, CONCEPTS, ADDENDA]);
  for (const a of [...QUESTIONS.flatMap((f) => (f.skript ? [f.skript] : [])), ...[...texts.matchAll(/skript\.html#([\w-]+)/g)].map((m) => m[1])]) {
    assert.ok(ANCHORS.includes(a), `Skript-Anker ${a}`);
  }
});

test('Erste Schritte: je Modus ein Ablauf mit 3–4 Bedienschritten, der letzte öffnet die Experimente', () => {
  assert.deepEqual(checkWalkthroughs(FIRST_STEPS, { hashValid: valid, modi: ['eg', 'struktur', 'entwurf'], anchor: ANCHORS, acts: ['hinzufuegen', 'experimente'] }), []);
  for (const m of ['eg', 'struktur', 'entwurf']) {
    const a = FIRST_STEPS.filter((x) => x.modus === m);
    assert.equal(a.length, 1, m);
    assert.ok(a[0].schritte.length >= 3 && a[0].schritte.length <= 4, m);
    assert.ok(a[0].schritte.every((s) => !s.guess), `${m}: ohne Vermutung`);
    assert.equal(a[0].schritte.at(-1)?.action?.act, 'experimente', m);
  }
});

test('Lernexperimente: Beobachtungen stimmen mit der App (Zähligkeit, Operationen je Zelle, bestimmte Gruppe)', async () => {
  const { group, pos } = await import('../src/symmetrie.ts');
  const { structureSymmetry } = await import('../src/struktur.ts');
  const { preset } = await import('../src/vorgaben.ts');
  const urlState = (id: string, i: number) => (WALKTHROUGHS.find((a) => a.id === id)?.schritte[i].action?.hash as string);
  const appState = (h: string) => { const z = startState(); applyHash(z, h); return z; };
  // allgemeine und spezielle Lage: 4-mal auf der Spiegellinie, 1-mal auf dem Drehpunkt
  // Objekt nicht auf dem Rand der Zelle (Entscheidung Thomas, 7.11.2026): sonst sieht man mehr Bilder, als die
  // Zähligkeit sagt, weil Bilder auf Kanten und Ecken nur anteilig zur Zelle gehören
  const { applyTo } = await import('../src/symmetrie.ts');
  for (const [id, i] of ([['lage', 0], ['lage', 1], ['gleitung', 0]] as [string, number][])) {
    const z = appState(urlState(id, i));
    for (const op of group(z.gruppe).alle) {
      const q = applyTo(op, z.punkt).map((c) => c - Math.floor(c + 1e-9));
      assert.ok(q.every((c) => c > 1e-6), `${z.gruppe} (${z.punkt}): Bild auf dem Rand bei (${q})`);
    }
  }
  for (const [i, n] of [[0, 4], [1, 1]]) { const z = appState(urlState('lage', i)); assert.equal(pos(group(z.gruppe), z.punkt).zaehligkeit, n); }
  // asymmetrische Einheit: ein Achtel, weil beide Gruppen 8 Operationen je (konventioneller) Zelle haben
  for (const i of [0, 1]) { const z = appState(urlState('ae', i)); assert.ok(z.ae); assert.equal(group(z.gruppe).ordering, 8, z.gruppe); }
  // Gitter und Basis: die bestimmte Gruppe
  for (const [id, i, g] of ([['zentrierung', 0, 'pm'], ['zentrierung', 1, 'cm'], ['drehen', 0, 'p2mg'], ['graphen', 0, 'p6mm']] as [string, number, string][])) {
    assert.equal(structureSymmetry(appState(urlState(id, i)).struktur)?.symbol, g, `${id} ${i}`);
  }
  assert.equal(preset('graphen')?.basis.length, 2, 'Graphen: zwei Atome in der Basis');
  // Ausbau (#109): bestimmte Gruppen der Strukturen
  for (const [id, i, g] of ([['erniedrigen', 0, 'p4'], ['erniedrigen', 1, 'p2'], ['versatz', 0, 'c2mm'], ['versatz', 1, 'p2'], ['metrik', 0, 'c2mm'], ['farbe', 0, 'p3m1'], ['farbe', 1, 'p6mm'], ['gitterpunkte', 0, 'c2mm']] as [string, number, string][])) {
    assert.equal(structureSymmetry(appState(urlState(id, i)).struktur)?.symbol, g, `${id} ${i}`);
  }
  // Motive entfernen: dieselbe Zelle (primitiv, gleiche Fläche), die Hälfte der Fähnchen, asymmetrische Einheit doppelt
  {
    const [a, b] = [0, 1].map((i) => appState(urlState('erniedrigen', i)).struktur);
    assert.equal(b.basis.length * 2, a.basis.length);
    assert.equal(structureSymmetry(a)?.primitive, 1);
    assert.equal(structureSymmetry(b)?.primitive, 1);
    assert.equal(group('p4').ordering, 2 * group('p2').ordering);
    // entfernt sind die um 90° und 270° gedrehten Fähnchen (Mast waagrecht), es bleiben 0° und 180°
    assert.deepEqual(b.basis.map((e) => Number(e.winkel)).sort(), a.basis.map((e) => Number(e.winkel)).filter((w) => w % 180 === 0).sort());
  }
  // Läuferverband: konventionelle Zelle quadratisch, Gruppe ohne 4-zählige Drehpunkte
  { const v = (preset('laeufer') as import('../src/vorgaben.ts').Preset); assert.equal(v.gitter.ba, 1); assert.equal(Number(v.gitter.gamma), 90); }
  // Gitterpunkte zählen: zwei Gitterpunkte (Atome) in der konventionellen zentrierten Zelle, Zelle doppelt so gross wie primitiv
  assert.equal(appState(urlState('gitterpunkte', 0)).struktur.basis.length, 2);
  assert.equal(structureSymmetry(appState(urlState('gitterpunkte', 0)).struktur)?.primitive, 2);
  // Ebenengruppen: Lage und Zähligkeit der Elemente, wie die Texte sie nennen
  const { elements, orbit } = await import('../src/symmetrie.ts');
  const onto = (p: number[], l: { punkt: number[], richtung: number[] }) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => Math.abs((p[0] - l.punkt[0] + i) * l.richtung[1] - (p[1] - l.punkt[1] + j) * l.richtung[0]) < 1e-6));
  const mirror = (g: string) => elements(group(g)).lines.filter((l) => l.art === 'spiegel');
  const rot = (g: string, p: number[]) => elements(group(g)).drehpunkte.find((d) => Math.hypot(d.punkt[0] - p[0], d.punkt[1] - p[1]) < 1e-6)?.n;
  // p6: (⅔, ⅓) 3-zählig, (½, 0) und (½, ½) 2-zählig, Ecken 6-zählig; die Adressen erklären genau diese Punkte
  assert.equal(rot('p6', [2 / 3, 1 / 3]), 3); assert.equal(rot('p6', [1 / 3, 2 / 3]), 3);
  assert.equal(rot('p6', [0.5, 0]), 2); assert.equal(rot('p6', [0.5, 0.5]), 2); assert.equal(rot('p6', [0, 0]), 6);
  assert.equal(appState(urlState('drehpunkte-p6', 0)).erkl, '3;2/3,1/3');
  assert.equal(appState(urlState('drehpunkte-p6', 1)).erkl, '2;1/2,0');
  // pm: Spiegellinien bei x = 0 und x = ½
  assert.deepEqual(mirror('pm').map((l) => l.punkt[0]).sort(), [0, 0.5, 1]);
  // pg: das Bild des Fähnchens bei (⅗, ¾), keines bei (⅗, ¼); Gleitspiegellinie bei x = ½
  {
    const z = appState(urlState('gleitung', 0));
    const b = orbit(group('pg'), z.punkt);
    assert.ok(b.some((r) => Math.hypot(r[0] - 0.6, r[1] - 0.75) < 1e-9) && !b.some((r) => Math.hypot(r[0] - 0.6, r[1] - 0.25) < 1e-9));
    assert.ok(elements(group('pg')).lines.some((l) => l.art === 'gleit' && Math.abs(l.punkt[0] - 0.5) < 1e-9 && l.richtung[0] === 0));
  }
  // Punktgruppen wie in den Daten
  const { planeGroup } = await import('../src/ebenengruppen.ts');
  assert.equal(planeGroup('pg').punktgruppe, 'm'); assert.equal(planeGroup('p4gm').punktgruppe, '4mm');
  // Herkunft der Elemente: Spiegelung bzw. Drehung um den Ursprung, gefolgt von der Translation um a
  {
    const { explanationData, metric } = await import('../src/zeichnung.ts');
    const { art } = await import('../src/symmetrie.ts');
    for (const [id, i, b] of ([['zwei-spiegel', 0, 'spiegel'], ['drehpunkte-p6', 0, 'dreh'], ['drehpunkte-p6', 1, 'dreh']] as [string, number, string][])) {
      const z = appState(urlState(id, i));
      const d = (explanationData(group(z.gruppe), (z.erkl as string), z.punkt, 1, metric(z.gitter[planeGroup(z.gruppe).system])) as any);
      assert.equal(art(d.B).art, b, `${id} ${i}: B`);
      assert.deepEqual(d.B.t.map((v: number) => Math.abs(v)), [0, 0], `${id} ${i}: B durch den Ursprung`);
      assert.equal(art(d.A).art, 't', `${id} ${i}: A Translation`);
      assert.deepEqual(d.A.t, [1, 0], `${id} ${i}: Translation um a`);
    }
  }
  // h-BN und Graphen: die Sechseckmitte ist 3- bzw. 6-zählig (konventionelle Zelle der App)
  for (const [i, n] of [[0, 3], [1, 6]]) {
    const r = (structureSymmetry(appState(urlState('farbe', i)).struktur) as import('../src/bestimmung.ts').Determination);
    const centre = elements(group(r.symbol)).drehpunkte.filter((d) => Math.max(...d.punkt.map((v) => Math.abs(v - Math.round(v)))) < 1e-9);
    assert.ok(centre.length > 0 && centre.every((d) => d.n === n), `farbe ${i}`);
  }
  // p31m: nur die Drehpunkte auf den Ecken auf Spiegellinien; p3m1: alle
  for (const [g, all] of ([['p31m', false], ['p3m1', true]] as [string, boolean][])) {
    const d = elements(group(g)).drehpunkte;
    assert.equal(d.every((x) => mirror(g).some((l) => onto(x.punkt, l))), all, g);
    if (!all) assert.deepEqual(d.filter((x) => !mirror(g).some((l) => onto(x.punkt, l))).map((x) => x.punkt.map((v) => Math.round(v * 3)).join()).sort(), ['1,2', '2,1']);
  }
});

test('Erzeugte Experimente: Zähligkeit stimmt für jede Lage mit der App, Bilder nur im Innern der Zelle', async () => {
  const { group, pos, orbit, stabilizer, pointOnPosition, elements } = await import('../src/symmetrie.ts');
  const appState = (h: string) => { const z = startState(); applyHash(z, h); return z; };
  const params = FOLDNESS_PARAMS();
  assert.equal(params.length, 33);
  const questions = new Set(params.map((p) => variant(FOLDNESS, p).schritte[0].frage));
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
    if (!onBoundary && !params.includes(p)) assert.ok(questions.has(variant(FOLDNESS, p).schritte[0].frage), `${p} fehlt`);
  }
  for (const p of params) {
    const d = foldnessData(p);
    const z = appState(d.hash);
    assert.equal(z.gruppe, d.id, p);
    const g = group(z.gruppe);
    const l = pos(g, z.punkt);
    assert.equal(l.letter, d.b, `${p}: Wyckoff-Lage an der Adresse`);
    const b = orbit(g, z.punkt);
    assert.equal(b.length, l.zaehligkeit, `${p}: Stellen in der Zelle`);
    assert.ok(b.every((r) => r.every((v) => v > 1e-6)), `${p}: Bilder im Innern`);
    const t = posParts(l.symbol);
    assert.equal(t.ordering, stabilizer(g, l.punkt).length, `${p}: Ordnung der Lagesymmetrie ${l.symbol}`);
    assert.equal(l.zaehligkeit * t.ordering, g.ordering, `${p}: Zähligkeit mal Lagesymmetrie`);
    // Spiegel- und Gleitspiegellinien unabhängig aus der Zeichnung der App: Spiegellinien durch das Objekt je
    // Richtung einmal; ein allgemeiner Punkt liegt auf keiner Gleitspiegellinie
    const el = elements(g);
    // modulo Gitter: die App zeichnet jede Linie einmal je Zelle, als Strecke mit einem Punkt darauf
    const through = (x: import('../src/symmetrie.ts').Line, r: [number, number]) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => Math.abs((r[0] - x.punkt[0] + i) * x.richtung[1] - (r[1] - x.punkt[1] + j) * x.richtung[0]) < 1e-6));
    const directions = new Set(el.lines.filter((x) => x.art === 'spiegel' && through(x, z.punkt)).map((x) => { const a = Math.atan2(x.richtung[1], x.richtung[0]); return ((a + Math.PI) % Math.PI).toFixed(4); }));
    assert.equal(directions.size, t.lines, `${p}: Spiegellinien durch das Objekt`);
    if (l.general) for (const r of b) assert.ok(!el.lines.some((x) => x.art === 'gleit' && through(x, r)), `${p}: auf einer Gleitspiegellinie`);
    // gut getrennt: sonst kleineres Objekt in der Adresse
    assert.ok(d.value_ >= TIGHT || (z.objectSize === 0.5 && d.value_ >= TIGHT / 2.5), `${p}: Trennung ${d.value_}`);
    const sch = variant(FOLDNESS, p).schritte[0];
    const nums = (sch.guess ?? []).map((v) => (v === 'an einer' ? 1 : Number(v.replace('an ', ''))));
    assert.equal(nums[(sch.richtig as number)], l.zaehligkeit, p);
    assert.equal(new Set(nums).size, nums.length, `${p}: Antworten verschieden`);
    assert.ok(nums.every((x) => g.ordering % x === 0), `${p}: Antworten teilen die Zahl der Operationen`);
    assert.match(sch.frage, new RegExp(placeText(l.symbol)), p);
  }
  // jede Art von Lage kommt vor
  const kinds = new Set(params.map((p) => { const t = posParts(foldnessData(p).symbol); return `${t.n}/${t.lines}`; }));
  for (const a of ['1/0', '1/1', '2/0', '2/2', '3/0', '3/3', '4/0', '4/4']) assert.ok(kinds.has(a), a);
});

// Die als richtig markierte Vermutung passt zu dem, was die App zeigt; keine andere Vermutung nennt denselben Wert
test('Lernexperimente: richtige Vermutung wie die App (Gruppe, Zähligkeit, Anteil, Punktgruppe)', async () => {
  const { structureSymmetry } = await import('../src/struktur.ts');
  const { group, pos, elements } = await import('../src/symmetrie.ts');
  const { planeGroup } = await import('../src/ebenengruppen.ts');
  const appState = (h: string) => { const z = startState(); applyHash(z, h); return z; };
  const text = (s: string) => s.replace(/<[^>]+>/g, '');
  /** Gruppe als Wort in einer Vermutung. */
  const groupIn = (g: string) => new RegExp(`(^|[ (])${g}(\\)|$| )`);
  const STRUCTURE = (z: ReturnType<typeof appState>) => groupIn((structureSymmetry(z.struktur)?.symbol as string));
  /** Wert, den die App zum Schritt zeigt, als Muster für die richtige Vermutung. */
  const value_: Record<string, (z: ReturnType<typeof appState>) => RegExp> = {
    'drehpunkte-p6': (z) => new RegExp(`^${elements(group(z.gruppe)).drehpunkte.find((d) => z.erkl?.endsWith(d.punkt.map((v) => (v === 0 ? '0' : v === 0.5 ? '1/2' : v < 0.5 ? '1/3' : '2/3')).join(',')))?.n}$`),
    lage: (z) => new RegExp(`^an ${pos(group(z.gruppe), z.punkt).zaehligkeit === 1 ? 'einer' : pos(group(z.gruppe), z.punkt).zaehligkeit}$`),
    punktgruppe: (z) => new RegExp(`^${planeGroup(z.gruppe).punktgruppe}$`),
    gitterpunkte: (z) => new RegExp(`^${structureSymmetry(z.struktur)?.primitive}$`),
    zentrierung: STRUCTURE, erniedrigen: STRUCTURE, metrik: STRUCTURE,
    // h-BN: Frage nach der Sechseckmitte (3-zählig), Graphen: nach der Gruppe
    farbe: (z) => (structureSymmetry(z.struktur)?.symbol === 'p3m1' ? /nur 3-zählig/ : STRUCTURE(z)),
  };
  let n = 0;
  for (const a of WALKTHROUGHS) {
    const f = value_[a.id];
    if (!f) continue;
    for (const s of a.schritte) {
      if (!s.guess || s.richtig === undefined || !s.action?.hash) continue;
      const re = f(appState(s.action.hash));
      s.guess.forEach((v, i) => assert.equal(re.test(text(v)), i === s.richtig, `${a.id}: „${text(v)}“ (${re})`));
      n++;
    }
  }
  assert.ok(n >= 12, `${n} Schritte geprüft`);
});

// #108: anteilig zählen. Die Bilder im Symmetriegerüst (eine Zelle, rand 0) mit ihrem Anteil an der Zelle summiert,
// unabhängig von der Zähligkeit der App: innen 1, Kante ½, Ecke Winkel/360°
test('Lernexperiment „anteilig“: Bilder auf dem Rand, Anteile ergeben die Zähligkeit', async () => {
  const { group, pos } = await import('../src/symmetrie.ts');
  const { images } = await import('../src/zeichnung.ts');
  const { planeGroup } = await import('../src/ebenengruppen.ts');
  const z = (i: number) => { const to_ = startState(); applyHash(to_, (WALKTHROUGHS.find((a) => a.id === 'anteilig')?.schritte[i].action?.hash as string)); return to_; };
  /** @returns Stellen im Bild, Summe der Anteile, Zähligkeit */
  const count_ = (i: number): [number, number, number] => {
    const to_ = z(i); const g = group(to_.gruppe);
    const gamma = Number(to_.gitter[planeGroup(to_.gruppe).system].gamma);
    const onto = (v: number) => Math.abs(v) < 1e-9 || Math.abs(v - 1) < 1e-9;
    const spots = [...new Map(images(g, to_.punkt, 0, 1, 0).map((b) => [b.punkt.map((v) => v.toFixed(6)).join(), b.punkt])).values()];
    const share = spots.reduce((sum, q) => {
      if (onto(q[0]) && onto(q[1])) return sum + (Math.round(q[0]) === Math.round(q[1]) ? gamma : 180 - gamma) / 360;
      return sum + (onto(q[0]) || onto(q[1]) ? 0.5 : 1);
    }, 0);
    return [spots.length, share, pos(g, to_.punkt).zaehligkeit];
  };
  // Kante in p4mm: 8 Stellen, alle auf dem Rand, je ½
  assert.deepEqual(count_(0), [8, 4, 4]);
  assert.equal(pos(group('p4mm'), z(0).punkt).letter, 'd');
  assert.deepEqual(count_(1), [4, 1, 1]);
  // p6mm: Raute mit 120° bei (0, 0) und (1, 1), 60° an den anderen Ecken
  assert.equal(Number(z(2).gitter.hexagonal.gamma), 120);
  assert.deepEqual(count_(2), [4, 1, 1]);
  // die Vermutungen: richtig ist die Summe der Anteile, nicht die Zahl der Stellen im Bild
  const s = (WALKTHROUGHS.find((a) => a.id === 'anteilig') as import('kristallographie-gemeinsam/js/ablauf.ts').Walkthrough).schritte;
  for (const i of [0, 1]) {
    const [spots, share] = count_(i);
    assert.equal(Number(s[i].guess?.[(s[i].richtig as number)]), share, `Schritt ${i + 1}`);
    assert.ok(s[i].guess?.includes(String(spots)), `Schritt ${i + 1}: Zahl im Bild als Ablenker`);
  }
  assert.equal(s[2].guess, undefined, 'p6mm ohne Vermutung: die Summe ist immer 1');
});

// Muster entwerfen: Bilder je Zelle (bahnen.ts), Lagen und die in „Gitter und Basis“ bestimmte Gruppe
test('Lernexperimente in „Muster entwerfen“: Bilder, Lagen und Gruppe wie die App', async () => {
  const { group, pos } = await import('../src/symmetrie.ts');
  const { imagesWithOperation } = await import('../src/bahnen.ts');
  const { metric } = await import('../src/zeichnung.ts');
  const { structureSymmetry } = await import('../src/struktur.ts');
  const z = (id: string, i: number) => { const to_ = startState(); applyHash(to_, (WALKTHROUGHS.find((a) => a.id === id)?.schritte[i].action?.hash as string)); return to_; };
  /** Bilder je Zelle, verschiedene Stellen, Wyckoff-Lage des Vertreters. */
  const design = (id: string, i: number) => {
    const en = z(id, i).entwurf; const g = group(en.gruppe); const e = en.basis[0];
    assert.equal(en.basis.length, 1, `${id} ${i}`);
    const b = imagesWithOperation(g, metric(en), e).map((x) => x.bild);
    const l = pos(g, e.p, 1e-4);
    return { gruppe: en.gruppe, images: b.length, spots: new Set(b.map((x) => x.p.map((v) => v.toFixed(6)).join())).size, lage: `${l.zaehligkeit}${l.letter}`, symbol: l.symbol, points: b.map((x) => x.p) };
  };
  // ein Atom in p1 und dasselbe Muster in p2 (gleiches Gitter, ein Bild, Lage 1d); die Symmetrie des Musters,
  // unabhängig vom Entwurf in „Gitter und Basis“ bestimmt, ist p2
  const [p1, p2] = [0, 1].map((i) => design('entwurf-gitter', i));
  assert.deepEqual([p1.gruppe, p1.images, p2.gruppe, p2.images, p2.lage], ['p1', 1, 'p2', 1, '1d']);
  assert.deepEqual(p1.points, p2.points);
  const [e1, e2] = [0, 1].map((i) => z('entwurf-gitter', i).entwurf);
  assert.deepEqual([e1.ba, Number(e1.gamma)], [e2.ba, Number(e2.gamma)]);
  const st = startState().struktur;
  Object.assign(st, { ba: e1.ba, gamma: e1.gamma, basis: e1.basis });
  assert.equal(structureSymmetry(st)?.symbol, 'p2');
  const sg = (WALKTHROUGHS.find((a) => a.id === 'entwurf-gitter') as import('kristallographie-gemeinsam/js/ablauf.ts').Walkthrough).schritte[1];
  assert.match(String(sg.guess?.[(sg.richtig as number)]), /2-zählige Drehpunkte/);
  // pm: Atom auf der Spiegellinie einmal (1b); pg: auf der Gleitspiegellinie zweimal (2a, Lagesymmetrie 1), beide auf x = ½
  assert.deepEqual([design('entwurf-gleitlinie', 0).images, design('entwurf-gleitlinie', 0).lage], [1, '1b']);
  const pg = design('entwurf-gleitlinie', 1);
  assert.deepEqual([pg.gruppe, pg.images, pg.lage, pg.symbol], ['pg', 2, '2a', '1']);
  assert.ok(pg.points.every((q) => Math.abs(q[0] - 0.5) < 1e-9));
  assert.ok(Math.abs(Math.abs(pg.points[0][1] - pg.points[1][1]) - 0.5) < 1e-9, 'um b/2 verschoben');
  // cm: 4 Fähnchen in der konventionellen Zelle (4b), alle im Innern
  const cm = design('entwurf-zentriert', 0);
  assert.deepEqual([cm.gruppe, cm.images, cm.spots, cm.lage], ['cm', 4, 4, '4b']);
  assert.equal(group('cm').data.punktgruppe, 'm');
  assert.ok(cm.points.every((q) => q.every((v) => v > 1e-6)));
  // Dreieck auf der Spiegellinie: quer zwei Bilder an einer Stelle, entlang ein Bild
  assert.deepEqual([design('entwurf-ausrichtung', 0).images, design('entwurf-ausrichtung', 0).spots], [2, 1]);
  assert.deepEqual([design('entwurf-ausrichtung', 1).images, design('entwurf-ausrichtung', 1).spots], [1, 1]);
  assert.equal(design('entwurf-ausrichtung', 0).symbol, '.m.');
  // die als richtig markierten Vermutungen nennen diese Zahlen
  const correct = (id: string, i: number) => { const sch = (WALKTHROUGHS.find((a) => a.id === id) as import('kristallographie-gemeinsam/js/ablauf.ts').Walkthrough).schritte[i]; return String(sch.guess?.[(sch.richtig as number)]); };
  assert.equal(Number(correct('entwurf-gleitlinie', 0)), design('entwurf-gleitlinie', 0).images);
  assert.equal(Number(correct('entwurf-gleitlinie', 1)), pg.images);
  assert.equal(Number(correct('entwurf-zentriert', 0)), cm.images);
  assert.equal(correct('entwurf-ausrichtung', 0), 'zwei übereinander');
  assert.equal(correct('entwurf-ausrichtung', 1), 'eines');
});
