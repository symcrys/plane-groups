// Rundlauf-Tests nach Leitfaden Abschn. 9 (crystallography-common#63, #96): Zustand → Link → Zustand,
// Zustand → Speicher → Zustand, alter oder verdorbener Speicherstand → gültiger Zustand, Zurücksetzen vor
// und nach dem Neuladen gleich. Die Erwartungen stehen hier unabhängig vom Code (feste Listen und Bereiche).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startState, hashOf, applyHash, fromStorage, storageState, structureStart, designStart, sizeFromSlider, sliderFromSize, SIZE_STEPS, STRUCTURE_RANGE } from '../src/zustand.ts';
import { PRESETS } from '../src/vorgaben.ts';
import { degrees } from '../src/zeichnung.ts';
import { writtenOut } from '../src/bahnen.ts';

import type { AppState } from '../src/zustand.ts';

// unabhängig vom Code festgehalten: die 17 Symbole, Systeme mit festen Werten, Bereiche der Regler
const SYMBOLE = ['p1', 'p2', 'pm', 'pg', 'cm', 'p2mm', 'p2mg', 'p2gg', 'c2mm', 'p4', 'p4mm', 'p4gm', 'p3', 'p3m1', 'p31m', 'p6', 'p6mm'];
const FIXED = { rechteckig: { gamma: 90 }, quadratisch: { ba: 1, gamma: 90 }, hexagonal: { ba: 1, gamma: 120 } };
const RANGE = { ba: [0.5, 2], gamma: [60, 150] }; // ein Bereich für alle Modi (Konzept „Muster entwerfen“, Entscheidung 12)
// System und Zähligkeit der allgemeinen Lage je Gruppe (ITA Vol. A, Part 6), für „Muster entwerfen“
const GENERAL: Record<string, [string, number]> = {
  p1: ['schiefwinklig', 1], p2: ['schiefwinklig', 2], pm: ['rechteckig', 2], pg: ['rechteckig', 2], cm: ['rechteckig', 4],
  p2mm: ['rechteckig', 4], p2mg: ['rechteckig', 4], p2gg: ['rechteckig', 4], c2mm: ['rechteckig', 8], p4: ['quadratisch', 4],
  p4mm: ['quadratisch', 8], p4gm: ['quadratisch', 8], p3: ['hexagonal', 3], p3m1: ['hexagonal', 6], p31m: ['hexagonal', 6],
  p6: ['hexagonal', 6], p6mm: ['hexagonal', 12],
};

/** Neu laden: Speicher wie im Browser (JSON), dann der Link, wie main.ts. */
const reloadPage = (z: AppState, hash?: string) => {
  const n = fromStorage(JSON.parse(JSON.stringify(storageState(z))));
  if (hash) applyHash(n, hash);
  return n;
};

/** Gültig nach den festen Erwartungen oben. */
function checkValid(z: AppState) {
  assert.ok(SYMBOLE.includes(z.gruppe), `gruppe ${z.gruppe}`);
  assert.ok(['eg', 'struktur', 'entwurf'].includes(z.modus), `modus ${z.modus}`);
  assert.ok(Array.isArray(z.punkt) && z.punkt.length === 2 && z.punkt.every(Number.isFinite), 'punkt');
  for (const [sys, g] of Object.entries(z.gitter)) {
    for (const k of (['ba', 'gamma'] as const)) {
      const fixed = (FIXED as Record<string, Record<string, number>>)[sys]?.[k];
      if (fixed !== undefined) assert.equal(g[k], fixed, `${sys}.${k}`);
      else assert.ok(g[k] >= RANGE[k][0] && g[k] <= RANGE[k][1], `${sys}.${k} = ${g[k]}`);
    }
  }
  assert.ok(Number.isInteger(z.schritt) && z.schritt >= 0 && z.schritt <= 25, `schritt ${z.schritt}`);
  assert.ok(Number.isInteger(z.aufbau) && z.aufbau >= 0 && z.aufbau <= 20, `aufbau ${z.aufbau}`);
  assert.ok(z.zoomB >= 0.5 && z.zoomB <= 3 && z.objectSize >= 0.5 && z.objectSize <= 3, 'zoomB, objGroesse');
  assert.ok(Array.isArray(z.aeParts) && z.aeParts.every((i, k) => Number.isInteger(i) && i >= 0 && (k === 0 || i > z.aeParts[k - 1])), `aeTeile ${z.aeParts}`);
  assert.equal(typeof z.herkunft, 'boolean', 'herkunft');
  assert.ok(PRESETS.some((v) => v.id === z.struktur.preset), `struktur.vorgabe ${z.struktur.preset}`);
  assert.ok(Array.isArray(z.struktur.basis) && z.struktur.basis.length > 0, 'struktur.basis');
  // Entwurf: eine der 17 Gruppen, Gitter nach dem System, Grenze 48 nach Zähligkeit, zeichnen ohne Fehler
  const en = z.entwurf;
  assert.ok(SYMBOLE.includes(en.gruppe), `entwurf.gruppe ${en.gruppe}`);
  const [sys, n] = GENERAL[en.gruppe];
  const fixed = (FIXED as Record<string, Record<string, number>>)[sys] ?? {};
  for (const k of (['ba', 'gamma'] as const)) if (fixed[k] !== undefined) assert.equal(en[k], fixed[k], `${en.gruppe}: ${k}`);
  assert.ok(en.basis.length * n <= 48, `${en.gruppe}: ${en.basis.length} Vertreter`);
  assert.doesNotThrow(() => writtenOut(en), en.gruppe);
  assert.equal(typeof en.elemente, 'boolean'); assert.equal(typeof en.ae, 'boolean');
  assert.deepEqual(Object.keys(z).sort(), Object.keys(startState()).sort(), 'nur die Felder des Zustands');
  assert.equal(typeof hashOf(z), 'string');
}

/** Zustände zum Hin und Zurück: jede Gruppe, beide Modi, Gitter, Schalter, Vorgaben. */
function examples(): AppState[] {
  const out: AppState[] = [];
  for (const g of SYMBOLE) {
    const z = startState();
    Object.assign(z, { gruppe: g, punkt: [0.21, 0.37], ae: true, zellen: 2, form: 'komma', schritt: 3, aufbau: 0 });
    z.gitter.schiefwinklig = { ba: 1.4, gamma: degrees(110) };
    z.gitter.rechteckig = { ba: 0.8, gamma: degrees(90) };
    out.push(z);
    // Aufbau aus Erzeugenden (schliesst „Schritt für Schritt“ aus, #162)
    out.push({ ...startState(), gruppe: g, aufbau: 2 });
  }
  for (const v of PRESETS) {
    const z = startState();
    z.modus = 'struktur'; z.struktur = structureStart(v.id);
    out.push(z);
  }
  // Grenzen des Gitterbereichs und „Herkunft der Elemente“
  for (const [g, ba, gamma] of ([['p1', 0.5, 60], ['p2', 2, 150], ['pm', 2, 90]] as [string, number, number][])) {
    const z = startState();
    Object.assign(z, { gruppe: g, herkunft: true, erkl: 'm;1/2,0;0,1' });
    z.gitter.schiefwinklig = { ba, gamma: degrees(gamma) };
    z.gitter.rechteckig = { ba, gamma: degrees(90) };
    out.push(z);
  }
  // verändert gegenüber der Vorgabe (Zurücksetzen muss die Vorgabe kennen)
  const z = startState();
  z.modus = 'struktur'; z.struktur = structureStart('graphen'); z.struktur.ba = 1.3; z.struktur.basis.pop();
  out.push(z);
  // „Darstellung“ und Zoom in „Gitter und Basis“ (Schlüssel farb, mel, tap, fuell, zoomA, zoomB wie in „Ebenengruppen“)
  for (const v of [{ farben: false }, { musterElemente: true, tapete: true }, { aeFuell: true, zoomA: 2.5, zoomB: 1.7 }, { farben: false, musterElemente: true, tapete: true, aeFuell: true, zoomA: 8, zoomB: 0.6 }]) {
    const zd = startState();
    zd.modus = 'struktur'; zd.struktur = structureStart('quadratisch'); Object.assign(zd, v);
    out.push(zd);
  }
  // gespiegelte Motive (Link-Feld m)
  const zs = startState();
  zs.modus = 'struktur'; zs.struktur = structureStart('dreieck1');
  zs.struktur.basis = [{ motiv: 'fahne', farbe: 0, p: [0.2, 0.3], winkel: degrees(30) }, { motiv: 'fahne', farbe: 0, p: [0.8, 0.3], winkel: degrees(150), spiegel: true }];
  out.push(zs);
  // Muster entwerfen (#136): Gruppe, Gitter, Vertreter, Anzeigen; leerer Entwurf in jeder Gruppe
  for (const g of SYMBOLE) {
    const ze = startState();
    ze.modus = 'entwurf'; ze.entwurf = designStart(g);
    out.push(ze);
  }
  for (const [sg, ba, gamma, basis] of ([
    ['p4mm', 1, 90, [{ motiv: 'fahne', farbe: 0, p: [0.1, 0.2], winkel: degrees(0) }, { motiv: 'atom', farbe: 1, p: [0.5, 0], winkel: degrees(0) }]],
    ['p6', 1, 120, [{ motiv: 'fahne', farbe: 2, p: [0.15, 0.3], winkel: degrees(40), spiegel: true, groesse: 0.2 }]],
    ['c2mm', 1.6, 90, [{ motiv: 'dreieck', farbe: 0, p: [0, 0.25], winkel: degrees(90) }]],
    ['p2', 1.25, 105, [{ motiv: 'w2', farbe: 0, p: [0.5, 0.5], winkel: degrees(20) }]],
    ['p3', 1, 120, [{ motiv: 'ranke', farbe: 1, p: [0.25, 0.25], winkel: degrees(30), spiegel: true, groesse: 0.15 }, { motiv: 'tropfen', farbe: 2, p: [0.6, 0.1], winkel: degrees(0) }, { motiv: 'blatt', farbe: 3, p: [0.1, 0.8], winkel: degrees(300) }]],
    ['pm', 1.5, 90, [{ motiv: 'fahne', farbe: 0, p: [0.2, 0.3], winkel: degrees(0) }]],
  ] as [string, number, number, import('../src/motive.ts').BasisEntry[]][])) {
    const zf = startState();
    zf.modus = 'entwurf'; zf.entwurf = { ...designStart(sg), ba, gamma: degrees(gamma), basis };
    out.push(zf);
  }
  // Anzeigen und „Darstellung“ im Entwurf
  for (const v of [{ farben: false }, { musterElemente: true, tapete: true }, { aeFuell: true, zoomA: 2.5, zoomB: 1.7 }]) {
    const zd = startState();
    zd.modus = 'entwurf'; zd.entwurf = { ...designStart('p4gm'), elemente: false, ae: true, bindungen: false, basis: [{ motiv: 'fahne', farbe: 0, p: [0.1, 0.2], winkel: degrees(0) }] }; Object.assign(zd, v);
    out.push(zd);
  }
  return out;
}

test('Rundlauf: Zustand → Link → Zustand (die Link-Adresse ist stabil)', () => {
  for (const z of examples()) {
    const h = hashOf(z);
    const z2 = startState();
    assert.equal(applyHash(z2, h), true, h);
    assert.equal(hashOf(z2), h);
    checkValid(z2);
  }
});

test('Rundlauf: Zustand → Speicher → Zustand (alles bleibt, auch was nicht im Link steht)', () => {
  for (const z of examples()) {
    if (z.modus === 'entwurf') z.entwurf.striche = [{ points: [[0.1, 0.1], [0.4, 0.2]], farbe: 2 }];
    const z2 = reloadPage(z);
    assert.deepEqual(JSON.parse(JSON.stringify(z2)), JSON.parse(JSON.stringify(z)), hashOf(z));
  }
});

test('Rundlauf: alter oder verdorbener Speicherstand → gültiger Zustand, ohne Fehler (#96)', () => {
  const states: unknown[] = [
    null, 'x', 42, { v: 5 }, { v: 5, z: null }, { v: 5, z: {} },
    // falsche Arten in allen Feldern
    { v: 5, z: { gruppe: '<b>', modus: 'tafel', punkt: [1, 'a'], gitter: { schiefwinklig: { ba: 'gross', gamma: NaN }, rechteckig: { ba: 9, gamma: 45 }, hexagonal: { ba: 2, gamma: 90 } }, schritt: 999, aufbau: -3, zoomB: 'x', objectSize: 50, aeParts: [7, -1, 'a'], striche: [[1, 2]], struktur: { preset: 'gibtsnicht' } } },
    { v: 5, z: { gitter: 'kaputt', schritt: 2.5, form: 'stern', erkl: '<img>', zeichnen: true, radieren: true, herkunft: 'ja' } },
    { v: 5, z: { gitter: { quadratisch: { ba: 1.3, gamma: 100 } } } }, // Werte, die das System nicht zulässt
    // Entwurf: falsche Art, unbekannte Gruppe, Gitter passt nicht zum System, zu viele Vertreter, kein Entwurf
    ...[5, 'p7', '<b>', true, null].map((group) => ({ v: 5, z: { modus: 'entwurf', entwurf: { gruppe: group, ba: 1, gamma: 90, basis: [{ motiv: 'fahne', p: [0.1, 0.2] }] } } })),
    { v: 5, z: { modus: 'entwurf', entwurf: { gruppe: 'p6', ba: 1, gamma: 90, basis: [{ motiv: 'fahne', p: [0.1, 0.2] }] } } },
    { v: 5, z: { modus: 'entwurf', entwurf: { gruppe: 'p4mm', ba: 1.3, gamma: 90, basis: [{ motiv: 'fahne', p: [0.1, 0.2] }] } } },
    { v: 5, z: { modus: 'entwurf', entwurf: { gruppe: 'p4mm', ba: 1, gamma: 90, basis: Array.from({ length: 9 }, (_, i) => ({ motiv: 'atom', p: [i / 10, 0.3] })) } } },
    { v: 5, z: { modus: 'entwurf' } }, { v: 5, z: { modus: 'entwurf', entwurf: 'x' } }, { v: 5, z: { modus: 'entwurf', entwurf: { gruppe: 'p2', basis: 'x', elemente: 3, ae: 'ja', bindungen: 'nein' } } },
  ];
  for (const s of states) {
    const z = fromStorage(JSON.parse(JSON.stringify(s) ?? 'null'));
    checkValid(z);
    // stabil: noch einmal gespeichert und geladen bleibt er gleich
    assert.deepEqual(JSON.parse(JSON.stringify(reloadPage(z))), JSON.parse(JSON.stringify(z)));
  }
  // gültige Werte bleiben erhalten
  const z = fromStorage({ v: 5, z: { gitter: { schiefwinklig: { ba: 1.5, gamma: 100 }, rechteckig: { ba: 0.7, gamma: 90 } }, schritt: 4 } });
  assert.deepEqual([z.gitter.schiefwinklig.ba, z.gitter.schiefwinklig.gamma, z.gitter.rechteckig.ba, z.schritt], [1.5, 100, 0.7, 4]);
});

test('Rundlauf: Zurücksetzen vor und nach dem Neuladen gleich (Speicher und Link)', () => {
  for (const z of examples().filter((x) => x.modus === 'struktur')) {
    // „Vorgabe wiederherstellen“ setzt auf strukturStart(vorgabe) zurück (struktur-ui.ts)
    const previous = structureStart(z.struktur.preset);
    for (const n of [reloadPage(z), reloadPage(startState(), hashOf(z))]) {
      assert.equal(n.struktur.preset, z.struktur.preset);
      assert.deepEqual(structureStart(n.struktur.preset), previous);
    }
  }
});

test('Rundlauf: Grenzen und Abhängigkeiten in Link und Speicher gleich (Review #97)', () => {
  const storage = (fields: Record<string, unknown>) => fromStorage({ v: 5, z: fields });
  // Gitter: Grenzen der Regler eingeschlossen, darüber hinaus der nächste gültige Wert (Leitfaden 5.2), keine Zahl: Startwert
  const g = (ba: number) => storage({ gitter: { schiefwinklig: { ba, gamma: 110 } } }).gitter.schiefwinklig.ba;
  assert.equal(g(2), 2); assert.equal(g(0.5), 0.5); assert.equal(g(2.05), 2); assert.equal(g(0.45), 0.5);
  const gg = (gamma: number) => storage({ gitter: { schiefwinklig: { ba: 1.25, gamma } } }).gitter.schiefwinklig.gamma;
  assert.deepEqual([gg(150), gg(60), gg(151), gg(59)], [150, 60, 150, 60]);
  assert.equal(storage({ gitter: { schiefwinklig: { ba: '1.3', gamma: 110 } } }).gitter.schiefwinklig.ba, 1.25);
  const lg = (ba: string) => { const z = startState(); applyHash(z, `#m=eg&g=p1&ba=${ba}`); return z.gitter.schiefwinklig.ba; };
  assert.deepEqual([lg('2'), lg('0.5'), lg('2.05'), lg('0.45'), lg('x')], [2, 0.5, 2, 0.5, 1.25]);
  const lgg = (gamma: string) => { const z = startState(); applyHash(z, `#m=eg&g=p1&gamma=${gamma}`); return z.gitter.schiefwinklig.gamma; };
  assert.deepEqual([lgg('150'), lgg('60'), lgg('151'), lgg('59'), lgg('x')], [150, 60, 150, 60, 105]);
  // „Schritt für Schritt“ und Aufbau schliessen sich aus: zusammen beide zum Startwert, in beiden Wegen (#162)
  assert.deepEqual([storage({ schritt: 3, aufbau: 2 }).schritt, storage({ schritt: 3, aufbau: 2 }).aufbau], [0, 0]);
  { const z = startState(); applyHash(z, '#m=eg&schritt=3&aufbau=2'); assert.deepEqual([z.schritt, z.aufbau], [0, 0]); }
  { const z = startState(); applyHash(z, '#m=eg&aufbau=2'); assert.deepEqual([z.schritt, z.aufbau], [0, 2]); }
  // „Herkunft der Elemente“ ist die dritte Erklärung: mit `schritt` oder `aufbau` alle zum Startwert, auch das Element
  for (const [h, sp] of ([['#m=eg&g=p4mm&herkunft=1&erkl=4;0,0&aufbau=2', { herkunft: true, erkl: '4;0,0', aufbau: 2 }], ['#m=eg&g=p4mm&herkunft=1&schritt=3', { herkunft: true, schritt: 3 }]] as const)) {
    const z = startState(); applyHash(z, h);
    assert.deepEqual([z.schritt, z.aufbau, z.herkunft, z.erkl], [0, 0, false, null], h);
    const zs = storage({ gruppe: 'p4mm', ...sp });
    assert.deepEqual([zs.schritt, zs.aufbau, zs.herkunft, zs.erkl], [0, 0, false, null], JSON.stringify(sp));
  }
  { const z = startState(); applyHash(z, '#m=eg&g=p4mm&herkunft=1&erkl=4;0,0'); assert.deepEqual([z.herkunft, z.erkl], [true, '4;0,0']); }
  assert.equal(storage({ gruppe: 'p4mm', erkl: '4;0,0' }).erkl, null);
  // schritt (ganzzahlige Auswahl): 25 bleibt, 26 wird zum Startwert, in beiden Wegen
  assert.deepEqual([storage({ schritt: 25 }).schritt, storage({ schritt: 26 }).schritt], [25, 0]);
  const ls = (n: string) => { const z = startState(); applyHash(z, `#m=eg&schritt=${n}`); return z.schritt; };
  assert.deepEqual([ls('25'), ls('26')], [25, 0]);
  // Gitter im rechteckigen System: nur b/a ist frei, γ bleibt 90°, auch mit γ in Speicher und Link
  const r = storage({ gruppe: 'pm', gitter: { rechteckig: { ba: 9, gamma: 45 } } }).gitter.rechteckig;
  assert.deepEqual([r.ba, r.gamma], [2, 90]);
  const rl = startState(); applyHash(rl, '#m=eg&g=pm&ba=9&gamma=45');
  assert.deepEqual([rl.gitter.rechteckig.ba, rl.gitter.rechteckig.gamma], [2, 90]);
  // Stand und Link aus Fassungen mit „Symmetrie brechen“ oder `warum`: Der Speicher von v1 gilt nicht mehr (Leitfaden
  // Abschn. 8); die Felder brechen, frei, warum und die Link-Schlüssel brechen=1 und warum=1 haben keine Wirkung
  assert.deepEqual(JSON.parse(JSON.stringify(fromStorage({ v: 1, z: { gruppe: 'p4mm', schritt: 3 } }))), JSON.parse(JSON.stringify(startState())));
  const alt1 = fromStorage({ v: 5, z: { gruppe: 'p6mm', brechen: true, frei: { ba: 1.8, gamma: 70 }, warum: true } });
  assert.deepEqual([alt1.gruppe, alt1.herkunft, 'brechen' in alt1, 'frei' in alt1, 'warum' in alt1], ['p6mm', false, false, false, false]);
  const alt2 = startState(); applyHash(alt2, '#m=eg&g=p6mm&brechen=1&warum=1');
  assert.deepEqual([alt2.gruppe, alt2.herkunft, 'brechen' in alt2, 'warum' in alt2], ['p6mm', false, false, false]);
  // `warum=1` wird nicht zu `herkunft`; ein Element ohne „Herkunft der Elemente“ gibt es nicht (Startwert)
  const alt3 = startState(); applyHash(alt3, '#m=eg&g=p4mm&warum=1&erkl=4;0,0');
  assert.deepEqual([alt3.herkunft, alt3.erkl], [false, null]);
  // Vergrösserung, Objekt, Struktur und Motivgrösse: in beiden Wegen der nächste gültige Wert
  const zs = storage({ zoomB: 9, objectSize: 0.1, struktur: { ba: 5, gamma: 10, basis: [{ motiv: 'atom', p: [0, 0], groesse: 7 }] } });
  assert.deepEqual([zs.zoomB, zs.objectSize, zs.struktur.ba, zs.struktur.gamma, zs.struktur.basis[0].groesse], [3, 0.5, 2, 60, 1]);
  const zl2 = startState(); applyHash(zl2, '#m=struktur&v=quadratisch&basis=atom,0,0,0,0,7&ba=5&gamma=10&zoomB=9');
  assert.deepEqual([zl2.zoomB, zl2.struktur.ba, zl2.struktur.gamma, zl2.struktur.basis[0].groesse], [3, 2, 60, 1]);
  // Drehwinkel der Motive laufen um: 0° bis unter 360°, in beiden Wegen und stabil (Review #99)
  const ws = storage({ struktur: { ba: 1, gamma: 90, basis: [800, -1000, -45, 360].map((angle) => ({ motiv: 'fahne', p: [0, 0], winkel: angle })) } });
  assert.deepEqual(ws.struktur.basis.map((e) => e.winkel), [80, 80, 315, 0]);
  const wl = startState(); applyHash(wl, '#m=struktur&v=quadratisch&basis=fahne,0,0,0,800;fahne,0,0,0,-1000;fahne,0,0,0,-45;fahne,0,0,0,360');
  assert.deepEqual(wl.struktur.basis.map((e) => e.winkel), [80, 80, 315, 0]);
  assert.equal(hashOf(reloadPage(ws, hashOf(ws))), hashOf(ws));
  // Entwurf: ungültig → leerer Startentwurf (nicht umgedeutet); Gitter, das nicht zum System passt → Startgitter;
  // Grenze kappt am Ende; Gitter in der Genauigkeit des Links; in Speicher und Link gleich
  const es = (en: Record<string, unknown>) => storage({ modus: 'entwurf', entwurf: en }).entwurf;
  const el = (h: string) => { const z = startState(); applyHash(z, `#m=entwurf&${h}`); return z.entwurf; };
  const atom = { motiv: 'atom', farbe: 0, winkel: 0 };
  const empty = designStart();
  for (const [en, h] of ([
    [{ gruppe: 'p7', ba: 1, gamma: 90, basis: [{ ...atom, p: [0.1, 0.2] }] }, 'g=p7&ba=1&gamma=90&basis=atom,0,1/10,1/5,0'],
    [{ ba: 1, gamma: 90, basis: [{ ...atom, p: [0.1, 0.2] }] }, 'ba=1&gamma=90&basis=atom,0,1/10,1/5,0'],
  ] as [Record<string, unknown>, string][])) assert.deepEqual([es(en), el(h)], [empty, empty], h);
  // p6 mit quadratischem Gitter, p4mm mit b/a = 1,3: Startgitter des Systems, Vertreter bleiben
  for (const [sg, ba, gamma] of ([['p6', 1, 90], ['p4mm', 1.3, 90]] as [string, number, number][])) {
    const a = es({ gruppe: sg, ba, gamma, basis: [{ ...atom, p: [0.1, 0.2] }] });
    const b = el(`g=${sg}&ba=${ba}&gamma=${gamma}&basis=atom,0,1/10,1/5,0`);
    const start = designStart(sg);
    assert.deepEqual([a.ba, a.gamma, a.basis.length, b.ba, b.gamma, b.basis.length], [start.ba, start.gamma, 1, start.ba, start.gamma, 1], sg);
  }
  // p4mm: 7 Vertreter × 8 > 48 → 6 in beiden Wegen; b/a = 1,0004 liegt in der Genauigkeit des Links → exakt 1
  const seven = Array.from({ length: 7 }, (_, i) => ({ ...atom, p: [(i + 1) / 20, 0.3] }));
  const ks = es({ gruppe: 'p4mm', ba: 1.0004, gamma: 90, basis: seven });
  const sm_ = el(`g=p4mm&ba=1.0004&gamma=90&basis=${seven.map((e) => `atom,0,${e.p[0]},0.3,0`).join(';')}`);
  assert.deepEqual([ks.gruppe, ks.basis.length, ks.ba, sm_.gruppe, sm_.basis.length, sm_.ba], ['p4mm', 6, 1, 'p4mm', 6, 1]);
  // Gitter im rechteckigen System: nur b/a ist frei; Anzeigen el und ae
  const re = el('g=pm&ba=1.5&el=0&ae=1');
  assert.deepEqual([re.ba, re.gamma, re.elemente, re.ae], [1.5, 90, false, true]);
  assert.deepEqual([el('g=pm&ba=1.5&gamma=45').ba, el('g=pm&ba=1.5&gamma=45').gamma], [designStart('pm').ba, 90], 'γ ≠ 90° passt nicht zum System');
  // ein Stand von v2 (vor „Muster entwerfen“) und von v3 (mit Lupe, #162) gilt nicht mehr
  assert.deepEqual(JSON.parse(JSON.stringify(fromStorage({ v: 2, z: { modus: 'entwurf', gruppe: 'p4mm', schritt: 3 } }))), JSON.parse(JSON.stringify(startState())));
  assert.deepEqual(JSON.parse(JSON.stringify(fromStorage({ v: 3, z: { gruppe: 'p4mm', lupe: true } }))), JSON.parse(JSON.stringify(startState())));
  // Zoom und Ausschnitt von Tafel A (#162): Zoom auf seinen Bereich, Ausschnitt je Modus ein Punkt oder null
  const zz = storage({ zoomA: 20, ausschnitt: { eg: [0.2, 0.3], struktur: 'x', entwurf: [1, 'a'], fremd: [1, 1] } });
  assert.deepEqual([zz.zoomA, zz.ausschnitt], [8, { eg: [0.2, 0.3], struktur: null, entwurf: null }]);
  assert.deepEqual([storage({ zoomA: 0.2 }).zoomA, storage({ zoomA: 'x' }).zoomA, storage({ ausschnitt: 5 }).ausschnitt], [1, 1, { eg: null, struktur: null, entwurf: null }]);
  // ein Link setzt den Zoom, die Mitte bleibt die gespeicherte (Neuladen behält den Ausschnitt)
  const zl = storage({ ausschnitt: { eg: [0.2, 0.3], struktur: [0.5, 0.5], entwurf: null } });
  applyHash(zl, '#m=eg&g=p4&zoomA=3');
  assert.deepEqual([zl.zoomA, zl.ausschnitt], [3, { eg: [0.2, 0.3], struktur: [0.5, 0.5], entwurf: null }]);
  assert.ok(!/ausschnitt|mitte/.test(hashOf({ ...zl, ausschnitt: { eg: [0.2, 0.3], struktur: null, entwurf: null } })), 'Mitte nicht im Link');
  // ohne ba oder γ: 1 bzw. 90° in beiden Wegen
  const without = storage({ modus: 'struktur', struktur: { basis: [] } }).struktur;
  const withoutL = startState(); applyHash(withoutL, '#m=struktur&v=quadratisch&basis=');
  assert.deepEqual([without.ba, without.gamma, withoutL.struktur.ba, withoutL.struktur.gamma], [1, 90, 1, 90]);
  const zl3 = startState(); applyHash(zl3, '#m=eg&g=p4&zoomB=9&og=0.1');
  assert.deepEqual([zl3.zoomB, zl3.objectSize], [3, 0.5]);
  // Objekt innerhalb ±10⁶
  assert.deepEqual(storage({ punkt: [2e6, 0] }).punkt, startState().punkt);
  // Striche des Entwurfs: Punkte innerhalb ±10⁶, Farbe 0 … 3 (sonst 0), mindestens 2 Punkte, höchstens STRICH_GRENZE Punkte (1200, zeichnung.ts)
  const strokeEn = (strokes: unknown) => storage({ modus: 'entwurf', entwurf: { gruppe: 'p4', ba: 1, gamma: 90, basis: [], striche: strokes } }).entwurf.striche;
  assert.deepEqual(strokeEn([{ points: [[0, 0], [1e300, 0]], farbe: 1 }, { points: [[0, 0], [1, 1]], farbe: 2 }, { points: [[0, 0]], farbe: 1 }, { points: [[0, 0], [1, 1]], farbe: 7 }, 'x']),
    [{ points: [[0, 0], [1, 1]], farbe: 2 }, { points: [[0, 0], [1, 1]], farbe: 0 }]);
  assert.deepEqual(strokeEn('x'), []); assert.deepEqual(strokeEn(undefined), []);
  const many = strokeEn(Array.from({ length: 30 }, () => ({ points: Array.from({ length: 100 }, (_, i) => [i / 100, 0]), farbe: 1 })));
  assert.ok(many.reduce((n, s) => n + s.points.length, 0) <= 1200 && many.length > 0, `${many.length} Striche`);
  // ein Link bringt keine Striche mit (nur der Speicher), und die des Entwurfs davor bleiben beim Öffnen eines Entwurf-Links
  const alt = startState(); alt.entwurf.striche = [{ points: [[0, 0], [1, 1]], farbe: 1 }];
  applyHash(alt, '#m=entwurf&g=p4');
  assert.equal(alt.entwurf.striche.length, 1);
  assert.ok(!/striche/.test(hashOf(alt)));
  // hashAnwenden prüft auch, was es aus dem bisherigen Zustand übernimmt (Gitter)
  const oldG = (({ ...startState(), gitter: { schiefwinklig: { ba: 'x', gamma: 1 } } } as unknown) as AppState);
  applyHash(oldG, '#m=eg&g=p4');
  assert.equal(oldG.gitter.schiefwinklig.ba, 1.25);
  // aeTeile: Doppelte weg, aufsteigend
  assert.deepEqual(storage({ gruppe: 'p2mm', aeParts: [1, 0, 0, 1, 99] }).aeParts, [0, 1]);
  // fremde Schlüssel und __proto__ werden nicht übernommen
  const z = fromStorage(JSON.parse('{"v":5,"z":{"__proto__":{"boese":1},"fremd":2,"gruppe":"p4"}}'));
  assert.equal(z.gruppe, 'p4');
  assert.ok(!('fremd' in z) && !('boese' in z) && Object.getPrototypeOf(z) === Object.prototype);
});

test('Regler der Motivgrösse: logarithmisch von 0,02 bis 1, Rücklauf stabil', () => {
  const [lo, hi] = STRUCTURE_RANGE.groesse;
  assert.equal(sizeFromSlider(0), lo);
  assert.equal(sizeFromSlider(SIZE_STEPS), hi);
  let previous = 0;
  for (let i = 0; i <= SIZE_STEPS; i++) {
    const g = sizeFromSlider(i);
    assert.ok(g >= previous && g >= lo && g <= hi, `Stellung ${i}: ${g}`);
    assert.equal(sliderFromSize(g), i, `Rücklauf ${i}`); // die Grösse im Zustand setzt den Regler wieder auf dieselbe Stelle
    previous = g;
  }
  // der typische Bereich der Atome (0,05 bis 0,2) nimmt mehr als ein Drittel des Reglers ein (linear: 15 %)
  assert.ok((sliderFromSize(0.2) - sliderFromSize(0.05)) / SIZE_STEPS > 0.35);
  assert.equal(sliderFromSize(0.045) > 0 && sliderFromSize(0.045) < sliderFromSize(0.1), true);
});

test('Rundlauf: die gezeigte Einheit steht im Link und im Speicher, Ungültiges wird zur freien App', () => {
  const z = startState();
  assert.equal(z.unit, 0);
  assert.ok(!/[#&]e=/.test(hashOf(z)));
  for (const mode of (['eg', 'struktur', 'entwurf'] as const)) {
    const e = { ...startState(), modus: mode, unit: 7 };
    assert.match(hashOf(e), /&e=7&|&e=7$/);
    assert.equal(reloadPage(startState(), hashOf(e)).unit, 7);
    assert.equal(reloadPage(e).unit, 7);
  }
  // ein Link ohne e öffnet die freie App, auch wenn zuletzt eine Einheit offen war
  assert.equal(reloadPage({ ...startState(), unit: 7 }, '#m=eg&g=p4').unit, 0);
  for (const hash of ['#m=eg&e=0', '#m=eg&e=19', '#m=eg&e=2.5', '#m=eg&e=x']) assert.equal(reloadPage(startState(), hash).unit, 0, hash);
  for (const unit of [-1, 19, 1.5, '3', null]) assert.equal(fromStorage({ ...storageState(z), z: { ...z, unit } }).unit, 0);
});
