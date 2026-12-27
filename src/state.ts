// Zustand der App und seine Link-Adresse (#m=eg&g=p4gm&x=0.12&y=0.31 …).
// Die Link-Adressen sind eine Schnittstelle (Skript, Quiz, andere Apps): Format im README, durch
// tests/state.test.ts abgesichert; in der Entwicklung darf es sich ändern (Leitfaden Abschn. 8). Geschrieben wird nur, was vom Startzustand
// abweicht; ein Link stellt genau diese Ansicht her.

import { UNITS } from './units.ts';
import { PLANE_GROUPS } from './plane-groups.ts';
import { PRESETS, preset } from './presets.ts';
import { MOTIFS, chiral, hasJoint } from './motifs.ts';
import { degrees, STROKE_LIMIT } from './drawing.ts';
import { group } from './symmetry.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { LatticeParams } from './drawing.ts';
import type { BasisEntry, Stroke } from './motifs.ts';
import type { System } from './plane-groups.ts';
/**
 * Struktur im Modus „Gitter und Basis“ mit den Schaltern ihrer Tafeln: alle Motive der Basis.
 */
export type StructureState = LatticeParams & { preset: string, basis: BasisEntry[], elements: boolean, cell: boolean, au: boolean, bonds: boolean };
/**
 * Entwurf im Modus „Muster entwerfen“ (#136): die Ebenengruppe (immer fest; ein eigenes Feld, nicht `gruppe` von
 * „Ebenengruppen“), das Gitter im System der Gruppe und je Bahn ein Vertreter (orbits.ts); elemente und ae sind
 * die Anzeigen von Tafel A.
 */
export type DesignState = LatticeParams & { group: string, basis: BasisEntry[], strokes: Stroke[], elements: boolean, au: boolean, bonds: boolean };
/**
 * Zustand der App (Felder siehe startzustand()).
 */
export type AppState = {
  mode: 'group' | 'structure' | 'design';
  group: string;
  point: Vec2;
  elements: boolean;
  object: boolean;
  au: boolean;
  cells: number;
  /** 0: freie App, sonst Nummer der gezeigten Einheit */
  unit: number;
  form: string;
  wallpaper: boolean;
  zoomB: number;
  objectSize: number;
  colors: boolean;
  snap: boolean;
  zoomA: number;
  viewport: Viewport;
  orbit: boolean;
  patternElements: boolean;
  derivation: boolean;
  explain: string | null;
  buildUp: number;
  aeFill: boolean;
  step: number;
  aeParts: number[];
  lattice: Record<System, LatticeParams>;
  structure: StructureState;
  design: DesignState;
};
/** Schalter des Zustands (Wahrheitswerte in der Adresse). */
export type ToggleField = 'elements' | 'object' | 'au' | 'colors' | 'snap' | 'patternElements' | 'orbit' | 'aeFill' | 'wallpaper';
/**
 * Mitte des Ausschnitts von Tafel A je Modus (Bruchkoordinaten der Zelle des Modus), nur im Speicher, nicht im Link
 * (Thomas, 13.11.2026, #162); null: um das Objekt bzw. das gewählte Motiv, sonst die Mitte der Zelle.
 */
export type Viewport = { group: Vec2 | null, structure: Vec2 | null, design: Vec2 | null };
export type StructureToggleField = 'elements' | 'cell' | 'au' | 'bonds';


/** Formen des Objekts (wie FORMEN in drawing.ts; tests/state.test.ts prüft die Übereinstimmung). */
export const SHAPES = ['flag', 'comma'];

/** Gittermetrik je Kristallsystem: b/a und γ (Grad). Frei nur, wo das System es erlaubt. */
export const LATTICE_START: Record<System, LatticeParams> = ({
  oblique: { ba: 1.25, gamma: 105 },
  rectangular: { ba: 1.35, gamma: 90 },
  square: { ba: 1, gamma: 90 },
  hexagonal: { ba: 1, gamma: 120 },
} as Record<System, LatticeParams>);
/**
 * Bereich der Gitterregler in allen Modi (eigene Festlegung der App, Konzept „Muster entwerfen“, Entscheidung 12):
 * alle Metriken ausser fast entarteten. Er schliesst höhere Metrik nicht aus (b/a = 1 oder γ = 90° sind einstellbar);
 * zufällige Zusatzsymmetrie ist hier gewollt und zeigt sich in den Kenndaten.
 */
export const LATTICE_RANGE: Record<'ba' | 'gamma', [number, number]> = {
  ba: [0.5, 2],
  gamma: [60, 150],
};
/** Freie Gitterparameter je System. */
export const FREE: Record<System, ('ba' | 'gamma')[]> = {
  oblique: ['ba', 'gamma'],
  rectangular: ['ba'],
  square: [],
  hexagonal: [],
};

/** Bereiche der Regler im Modus „Gitter und Basis“: die Gitterbereiche (GITTER_BEREICH) und die Grösse der Motive. */
export const STRUCTURE_RANGE: Record<'ba' | 'gamma' | 'size', [number, number]> = { ...LATTICE_RANGE, size: [0.02, 1] };

/** Schritte des Reglers für die Grösse der Motive: logarithmisch von STRUKTUR_BEREICH.groesse (Atome liegen meist zwischen 0,05 und 0,2); ein Schritt ändert die Grösse um 1,6 %, mehr als die Rundung auf drei Ziffern (höchstens 0,25 %), so läuft die Grösse im Zustand immer auf dieselbe Stellung zurück. */
export const SIZE_STEPS = 250;
/** Grösse zur Reglerstellung 0 … GROESSE_SCHRITTE, auf drei gültige Ziffern gerundet (kurze Adresse, Rücklauf stabil). */
export function sizeFromSlider(notch: number) {
  const [lo, hi] = STRUCTURE_RANGE.size;
  return Number((lo * (hi / lo) ** (Math.min(Math.max(notch, 0), SIZE_STEPS) / SIZE_STEPS)).toPrecision(3));
}
/** Reglerstellung (ganzzahlig) zur Grösse. */
export function sliderFromSize(size: number) {
  const [lo, hi] = STRUCTURE_RANGE.size;
  return Math.round(SIZE_STEPS * Math.log(Math.min(Math.max(size, lo), hi) / lo) / Math.log(hi / lo));
}
/** Höchste Nummer im Ablauf „Schritt für Schritt“ in Link und Speicher (die Anzeige begrenzt auf die Gruppe). */
export const STEP_LIMIT = 25;
/** Höchstzahl der Motive in der Basis. */
export const BASIS_LIMIT = 48;
/** Bereiche des Zooms von Muster (Tafel B) und Tafel A und der Grösse des Objekts (#162). */
export const ZOOM_RANGE: [number, number] = [0.5, 3];
export const ZOOM_A_RANGE: [number, number] = [1, 8];
export const OBJECT_RANGE: [number, number] = [0.5, 3];
export const STRUCTURE_START = 'triangle1';
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** Struktur im Modus „Gitter und Basis“ aus einer Vorgabe (presets.ts). */
export function structureStart(id: string = STRUCTURE_START): StructureState {
  const v = ((preset(id) ?? preset(STRUCTURE_START)) as import('./presets.ts').Preset); // STRUKTUR_START gibt es
  return { preset: v.id, ba: v.lattice.ba, gamma: v.lattice.gamma, basis: copy(v.basis), elements: true, cell: true, au: false, bonds: true };
}

/** Gruppe des leeren Entwurfs. */
export const DESIGN_START = 'p4mm';
/** Entwurf im Modus „Muster entwerfen“: leer, in der Gruppe ENTWURF_START mit dem Startgitter ihres Systems. */
export function designStart(sym: string = DESIGN_START): DesignState {
  const latticeP = LATTICE_START[systemOf(sym)];
  return { group: sym, ba: latticeP.ba, gamma: latticeP.gamma, basis: [], strokes: [], elements: true, au: false, bonds: true };
}

/**
 * Gewicht eines Vertreters im Entwurf für BASIS_GRENZE: die Zähligkeit der allgemeinen Lage der Gruppe, wo der Vertreter
 * auch liegt (GUIDE.md, „Muster entwerfen“, Grenze).
 */
export const orbitWeight = (sym: string) => group(sym).ordering;

/**
 * Gitter passend zum System einer Gruppe: mit den exakten Werten des Systems, oder null, wenn es
 * nicht passt. „Passt“ heisst innerhalb der Genauigkeit des Links (b/a auf 0,0005, γ auf 0,005°).
 */
export function latticeForGroup(ba: number, gamma: number, symbol: string): LatticeParams | null {
  const sys = systemOf(symbol);
  const near: (x: number, y: number, t: number) => boolean = (x, y, t) => Math.abs(x - y) <= t;
  if (sys === 'oblique') return { ba, gamma: degrees(gamma) };
  if (!near(gamma, sys === 'hexagonal' ? 120 : 90, 0.005)) return null;
  if (sys === 'rectangular') return { ba, gamma: degrees(90) };
  if (!near(ba, 1, 0.0005)) return null;
  return { ba: 1, gamma: degrees(sys === 'hexagonal' ? 120 : 90) };
}
/** Gleicht die Struktur (Gitter und Basis) noch ihrer Vorgabe? */
export function likePreset(st: StructureState) {
  const v = preset(st.preset);
  if (!v || Math.abs(v.lattice.ba - st.ba) > 1e-9 || Math.abs(v.lattice.gamma - st.gamma) > 1e-9 || v.basis.length !== st.basis.length) return false;
  return v.basis.every((e, i) => {
    const f = st.basis[i];
    return e.motif === f.motif && (e.color ?? 0) === (f.color ?? 0) && Math.abs(e.p[0] - f.p[0]) < 1e-9 && Math.abs(e.p[1] - f.p[1]) < 1e-9
      && Boolean(e.mirror) === Boolean(f.mirror) && Boolean(e.joint) === Boolean(f.joint)
      && Math.abs((e.angle ?? 0) - (f.angle ?? 0)) < 1e-9 && Math.abs((e.size ?? MOTIFS[e.motif].size) - (f.size ?? MOTIFS[f.motif].size)) < 1e-9;
  });
}

/**
 * Gesehene Erste Schritte aus dem gespeicherten Wert von `ebenen-intro`: Modi, durch Komma getrennt.
 */
export const introSeen = (value_: string | null | undefined): Set<string> => new Set(String(value_ ?? '').split(',').filter(Boolean));

/** Startzustand. */
export function startState(): AppState {
  return {
    mode: 'group',
    unit: 0, // 0: freie App; 1 … EINHEITEN.length: Einheit mit Skript, Experimenten und Fragen (unit.ts)
    group: 'p2mg',
    point: [0.12, 0.31], // Objekt in allgemeiner Lage, Bruchkoordinaten
    elements: true, // Symmetrieelemente in Tafel A
    object: true, // Objekt mit allen Bildern
    au: false, // asymmetrische Einheit
    cells: 1, // 1 oder 2 (2 × 2 Zellen) in Tafel A
    form: 'flag', // eine der FORMEN: Fähnchen oder Kreis mit Komma (ITA)
    wallpaper: false, // Muster (Tafel B) als Tapete: ohne Zelle und Elemente, einfarbig
    zoomB: 1, // Vergrösserung des Musters (Tafel B): kleinerer Ausschnitt, alles grösser (ZOOM_BEREICH)
    objectSize: 1, // Grösse des Objekts (Fähnchen, Komma) in beiden Tafeln (OBJ_BEREICH)
    colors: true, // nach Blickrichtung färben
    snap: true,
    zoomA: 1, // Zoom von Tafel A in allen Modi (ZOOM_A_BEREICH, zoomAusschnitt in drawing.ts; vorher die Lupe)
    viewport: { group: null, structure: null, design: null }, // Mitte des Ausschnitts von Tafel A je Modus, nur im Speicher
    orbit: false, // Bilder rund um die Zelle (wie in ITA), Rand ORBIT_RAND in drawing.ts
    patternElements: false, // Symmetrieelemente in Tafel B
    derivation: false, // „Herkunft der Elemente“: ein gewähltes Element zeigt, woher es kommt
    explain: null, // gewähltes Element (Schlüssel aus derivation.ts, z. B. „m;1/4,0;0,1“)
    buildUp: 0, // Aufbau aus Erzeugenden: 0 aus, sonst Schritt 1, 2, …
    aeFill: false, // asymmetrische Einheit gefüllt und vervielfältigt
    step: 0, // Schritt für Schritt: 0 aus, sonst Operation 1 … N der ITA-Liste, N + 1 Gittertranslationen
    aeParts: [], // angetippte Bedingungen der asymmetrischen Einheit (Nummern ab 0, aufsteigend)
    lattice: JSON.parse(JSON.stringify(LATTICE_START)),
    structure: structureStart(), // Modus „Gitter und Basis“
    design: designStart(), // Modus „Muster entwerfen“
  };
}

const SYMBOL_SET = new Set(PLANE_GROUPS.map((g) => g.symbol));
const B = (v: boolean) => (v ? '1' : '0');
const an = (s: string | null) => s === '1' || s === 'yes' || s === 'true';
/**
 * Zahl aus der Adresse („0.25“ oder Bruch „1/3“); fehlend, leer oder ausserhalb [lo, hi]: null. Für
 * Auswahlen (schritt, aufbau, Farbe) und Schutzgrenzen (Koordinaten); Regler: zahlBegrenzt.
 */
function num_(s: string | null | undefined, lo: number, hi: number): number | null {
  if (s === null || s === undefined || String(s).trim() === '') return null;
  const m = String(s).trim().match(/^(-?\d+)\/(\d+)$/);
  const v = m ? Number(m[1]) / Number(m[2]) : Number(s);
  return Number.isFinite(v) && v >= lo && v <= hi ? v : null;
}
/**
 * Zahl aus der Adresse wie zahl(), aber ausserhalb [lo, hi] auf den nächsten gültigen Wert gesetzt (Leitfaden
 * Abschn. 5.2); fehlend, leer oder keine Zahl: null. Für Werte auf einer stetigen Skala (Regler).
 */
function clampedNumber(s: string | null | undefined, lo: number, hi: number): number | null {
  const v = num_(s, -Infinity, Infinity);
  return v === null ? null : Math.min(hi, Math.max(lo, v));
}
const short = (v: number, n: number = 4) => String(Number(v.toFixed(n)));
/**
 * Koordinate für die Adresse: exakt als Bruch, wenn sie einer mit kleinem Nenner ist (spezielle
 * Lagen wie 1/3 bleiben so beim Neuladen speziell), sonst mit sechs Stellen.
 */
export function coordText(v: number) {
  for (let n = 1; n <= 12; n++) {
    const z = Math.round(v * n);
    if (Math.abs(v - z / n) < 1e-9) return n === 1 ? String(z) : `${z}/${n}`;
  }
  return short(v, 6);
}
/** System einer Ebenengruppe (id ist eines der 17 Symbole). */
const systemOf = (id: string) => (PLANE_GROUPS.find((g) => g.symbol === id) as import('./plane-groups.ts').PlaneGroup).system;

/** Schlüssel eines erklärten Elements (derivation.ts), z. B. „4;1/2,1/2“ oder „m;1/4,0;0,1“. */
export const EXPLAIN_PATTERN = /^([2346];-?[\d/]+,-?[\d/]+|[mg];-?[\d/]+,-?[\d/]+;-?\d+,-?\d+)$/;

/** Grenze für Koordinaten des Objekts und gezeichneter Striche (wie in der Link-Adresse). */
const COORD_LIMIT = 1e6;
const inBounds = (p: unknown) => numberPair(p) && (p as number[]).every((v) => Math.abs(v) <= COORD_LIMIT);

/**
 * Die eine Prüfung für Link und Speicher (Leitfaden Abschn. 5.2, crystallography-common#63): alle Felder
 * mit ihren Abhängigkeiten. Zahlen auf einer stetigen Skala (Regler) ausserhalb ihres Bereichs werden auf den
 * nächsten gültigen Wert gesetzt; alles andere Ungültige wird zum Startwert, auch ganzzahlige Auswahlen
 * (schritt, aufbau) und Koordinaten jenseits der Schutzgrenze. ausSpeicher ruft sie für den
 * Speicher des Browsers, hashAnwenden nach dem Lesen der Link-Adresse. Ändert z und gibt es zurück.
 */
export function checkState(z: AppState) {
  const s = startState();
  if (!SYMBOL_SET.has(z.group)) z.group = s.group;
  if (z.mode !== 'group' && z.mode !== 'structure' && z.mode !== 'design') z.mode = s.mode;
  if (!inBounds(z.point)) z.point = s.point;
  for (const [, f] of TOGGLES) if (typeof z[f] !== 'boolean') z[f] = s[f];
  if (typeof z.derivation !== 'boolean') z.derivation = s.derivation;
  if (!SHAPES.includes(z.form)) z.form = s.form;
  if (z.cells !== 2) z.cells = s.cells;
  if (!Number.isInteger(z.unit) || z.unit < 0 || z.unit > UNITS.length) z.unit = s.unit;
  if (!(typeof z.explain === 'string' && EXPLAIN_PATTERN.test(z.explain))) z.explain = null;
  if (!Number.isInteger(z.buildUp) || z.buildUp < 0 || z.buildUp > 20) z.buildUp = s.buildUp;
  if (!Number.isInteger(z.step) || z.step < 0 || z.step > STEP_LIMIT) z.step = s.step;
  // Ein gewähltes Element gibt es nur in „Herkunft der Elemente“ (Startwert, nicht umgedeutet)
  if (!z.derivation) z.explain = null;
  // „Schritt für Schritt“, Aufbau und „Herkunft der Elemente“ schliessen sich aus (eine Erklärung, Auswahl über Tafel A,
  // #162): zu zweit oder dritt ungültig, alle zum Startwert (Leitfaden Abschn. 5.2)
  if (Number(z.step > 0) + Number(z.buildUp > 0) + Number(z.derivation) > 1) {
    z.step = s.step; z.buildUp = s.buildUp; z.derivation = s.derivation; z.explain = s.explain;
  }
  z.zoomB = clamped(z.zoomB, ZOOM_RANGE) ?? s.zoomB;
  z.zoomA = clamped(z.zoomA, ZOOM_A_RANGE) ?? s.zoomA;
  const from_ = ((z.viewport && typeof z.viewport === 'object' ? z.viewport : {}) as Record<string, unknown>);
  z.viewport = { group: null, structure: null, design: null };
  for (const m of (['group', 'structure', 'design'] as ('group' | 'structure' | 'design')[])) {
    const p = from_[m];
    if (inBounds(p)) z.viewport[m] = (p as Vec2);
  }
  z.objectSize = clamped(z.objectSize, OBJECT_RANGE) ?? s.objectSize;
  // Bedingungen der asymmetrischen Einheit: Nummern der Gruppe, ohne Doppelte, aufsteigend
  const partCount = group(z.group).aeConditions.length;
  z.aeParts = Array.isArray(z.aeParts) ? [...new Set(z.aeParts.filter((i) => Number.isInteger(i) && i >= 0 && i < partCount))].sort((x, y) => x - y) : [];
  z.lattice = checkLattice(z.lattice);
  z.structure = checkStructure(z.structure) ?? structureStart();
  z.design = checkDesign(z.design) ?? designStart();
  return z;
}

/**
 * Gitter je System wie in der Link-Adresse: Die freien Parameter des Systems (FREI) in GITTER_BEREICH,
 * die übrigen auf den Startwert des Systems (Abhängigkeiten zwischen den Feldern, z. B. γ = 90° im
 * rechteckigen System). Werte ausserhalb des Bereichs: nächster gültiger Wert; keine Zahl oder fehlend:
 * Startwert (#96, Leitfaden Abschn. 5.2).
 */
export function checkLattice(g: unknown): Record<System, LatticeParams> {
  const raw = isObject(g) ? g : {};
  const from_ = (copy(LATTICE_START) as Record<System, LatticeParams>);
  for (const sys of (Object.keys(LATTICE_START) as System[])) {
    const e = raw[sys];
    if (!isObject(e)) continue;
    const ba = clamped(e.ba, LATTICE_RANGE.ba); const gamma = clamped(e.gamma, LATTICE_RANGE.gamma);
    if (FREE[sys].includes('ba') && ba !== null) from_[sys].ba = ba;
    if (FREE[sys].includes('gamma') && gamma !== null) from_[sys].gamma = degrees(gamma);
  }
  return from_;
}

/**
 * Zustand aus dem Speicher des Browsers (JSON.parse von { v: 3, z }), geprüft mit zustandPruefen wie die
 * Link-Adresse. Ohne gültigen Stand der Startzustand. Gegenstück: speicherStand.
 */
export function fromStorage(stored: unknown): AppState {
  const z = startState();
  if (!isObject(stored) || stored.v !== STORAGE_VERSION || !isObject(stored.z)) return z;
  // nur die Felder des Zustands (keine fremden Schlüssel, kein __proto__)
  const g = stored.z;
  const target_ = ((z as unknown) as Record<string, unknown>);
  for (const k of Object.keys(z)) if (Object.hasOwn(g, k)) target_[k] = g[k];
  return checkState(z);
}

/**
 * Version des Speicherformats (Leitfaden Abschn. 8): steigt, wenn sich das Format ändert; ein Stand mit anderer
 * Version wird verworfen (Startzustand). 2: Feld `warum` heisst `herkunft`, `brechen` und `frei` entfallen
 * (v1.x hatte 1; Entscheidung dazu in docs/entscheidungen-bis-2026-12.md). 3: neuer Modus „Muster entwerfen“ (Feld `entwurf`), die
 * Struktur hat kein `festeGruppe` mehr („Symmetrie festhalten“ zog in den neuen Modus). 4: Zoom statt Lupe in Tafel A
 * (`zoomA`, `ausschnitt` statt `lupe`; #162).
 */
export const STORAGE_VERSION = 5;

/** Stand für den Speicher des Browsers (Gegenstück zu ausSpeicher). */
export const storageState = (z: AppState) => ({ v: STORAGE_VERSION, z });

/** Schalter in der Adresse: Schlüssel → Feld im Zustand. */
const TOGGLES: [string, ToggleField][] = [['el', 'elements'], ['obj', 'object'], ['au', 'au'], ['col', 'colors'], ['snap', 'snap'], ['pe', 'patternElements'], ['orbit', 'orbit'], ['fill', 'aeFill'], ['wall', 'wallpaper']];
/**
 * „Darstellung“ und Einrasten gelten in allen Modi (Konzept „Muster entwerfen“, Schritt 3): dieselben Felder des
 * Zustands und dieselben Schlüssel im Link; die übrigen Schalter von SCHALTER gehören nur zu „Ebenengruppen“.
 */
const COMMON_TOGGLES: [string, ToggleField][] = TOGGLES.filter(([k]) => ['col', 'pe', 'wall', 'fill', 'snap'].includes(k));

/**
 * Zoom beider Tafeln im Link, in allen Modi gleich (#162): `zoomA` (Tafel A), `zoomB` (Muster; vorher `zoom`, mit neuem
 * Namen, weil Tafel A jetzt auch einen Zoom hat). Die Mitte des Ausschnitts von Tafel A steht nur im Speicher.
 */
function zoomHash(z: AppState, q: URLSearchParams) {
  const s = startState();
  if (z.zoomA !== s.zoomA) q.set('zoomA', short(z.zoomA, 3));
  if (z.zoomB !== s.zoomB) q.set('zoomB', short(z.zoomB, 3));
}
/**
 * Zoom aus dem Link (Gegenstück zu zoomHash). Die Mitte des Ausschnitts bleibt die gespeicherte: Die App kann das
 * Öffnen eines Links nicht vom Neuladen unterscheiden, und beim Neuladen soll der Ausschnitt bleiben; zoomAusschnitt
 * hält sie in der ganzen Ansicht.
 */
function readZoom(z: AppState, q: URLSearchParams) {
  const s = startState();
  z.zoomA = clampedNumber(q.get('zoomA'), ...ZOOM_A_RANGE) ?? s.zoomA;
  z.zoomB = clampedNumber(q.get('zoomB'), ...ZOOM_RANGE) ?? s.zoomB;
}

/**
 * Basis als Text: Motive durch „;“ getrennt, je motiv,farbe,x,y,winkel[,grösse][,m][,f]; „m“: gespiegelt (nur bei
 * chiralen Motiven, sonst ohne Wirkung und weggelassen), „f“: mit Fuge (nur beim Ziegel).
 */
export function basisText(basis: BasisEntry[]) {
  return basis.map((e) => {
    const parts = [e.motif, String(e.color ?? 0), coordText(e.p[0]), coordText(e.p[1]), short(e.angle ?? 0, 3)];
    if (e.size !== undefined && Math.abs(e.size - MOTIFS[e.motif].size) > 1e-9) parts.push(short(e.size, 4));
    if (e.mirror && chiral(e.motif)) parts.push('m');
    if (e.joint && hasJoint(e.motif)) parts.push('f');
    return parts.join(',');
  }).join(';');
}
/** Umkehrung von basisText; ungültige Einträge fallen weg. */
export function readBasis(text: string) {
  const out: BasisEntry[] = [];
  for (const part of String(text).split(';')) {
    const fields = part.split(',');
    // letzte Felder „m“ (gespiegelt) und „f“ (mit Fuge); ohne sie nicht gespiegelt und ohne Fuge
    let mirrored = false; let joint = false;
    while (fields.length > 5 && (fields[fields.length - 1] === 'm' || fields[fields.length - 1] === 'f')) {
      if (fields.pop() === 'm') mirrored = true; else joint = true;
    }
    const [motif, color, x, y, angle, size] = fields;
    if (!Object.hasOwn(MOTIFS, motif ?? '')) continue;
    const f = num_(color, 0, 3); const px = num_(x, -1e3, 1e3); const py = num_(y, -1e3, 1e3);
    const w = wrapAngle(num_(angle ?? '0', -Infinity, Infinity) ?? 0); const gr = size === undefined ? null : clampedNumber(size, ...STRUCTURE_RANGE.size);
    if (f === null || !Number.isInteger(f) || px === null || py === null) continue;
    const e: BasisEntry = { motif: motif, color: f, p: [px, py], angle: degrees(w) };
    if (gr !== null) e.size = gr;
    if (mirrored && chiral(motif)) e.mirror = true;
    if (joint && hasJoint(motif)) e.joint = true;
    out.push(e);
    if (out.length >= BASIS_LIMIT) break;
  }
  return out;
}

/** Objekt mit beliebigen Feldern (Eingabe von aussen, Felder noch ungeprüft). */
export const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
/** Endliche Zahl im Bereich. */
export const inRange = (v: unknown, [lo, hi]: [number, number]): v is number => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
/** Endliche Zahl auf den Bereich gesetzt (nächster gültiger Wert, Leitfaden Abschn. 5.2), sonst null. */
export const clamped = (v: unknown, [lo, hi]: [number, number]) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
/** Umlaufender Winkel in 0° bis unter 360° (Leitfaden Abschn. 5.2). */
export const wrapAngle = (w: number) => { const r = ((w % 360) + 360) % 360; return r >= 360 ? 0 : r; };
/** Paar endlicher Zahlen. */
export const numberPair = (p: unknown): p is Vec2 => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

/**
 * Basis aus dem Speicher des Browsers prüfen: gültige Kopien, höchstens BASIS_GRENZE (ein Eintrag zählt mit gewicht).
 * Anders als liesBasis() bleiben die Zahlen unverändert (keine Rundung).
 */
function checkBasis(list: unknown[], weight: number): BasisEntry[] {
  const basis: BasisEntry[] = [];
  for (const e of list) {
    if ((basis.length + 1) * weight > BASIS_LIMIT) break;
    if (!isObject(e)) continue;
    const { motif: motif, p } = e, color = e.color ?? 0, angle = e.angle ?? 0;
    const size = e.size === undefined ? undefined : clamped(e.size, STRUCTURE_RANGE.size);
    if (typeof motif !== 'string' || !Object.hasOwn(MOTIFS, motif) || !numberPair(p)) continue;
    if (typeof color !== 'number' || ![0, 1, 2, 3].includes(color) || typeof angle !== 'number' || !Number.isFinite(angle)) continue;
    if (size === null) continue;
    // gespiegelt nur, wenn ausdrücklich true und das Motiv chiral ist (sonst ohne Wirkung)
    const mirror = e.mirror === true && chiral(motif);
    const joint = e.joint === true && hasJoint(motif);
    basis.push({ motif: motif, color: color, p: [p[0], p[1]], angle: degrees(wrapAngle(angle)), ...(size === undefined ? {} : { size: size }), ...(mirror ? { mirror: true } : {}), ...(joint ? { joint: true } : {}) });
  }
  return basis;
}

/**
 * Struktur aus dem Speicher des Browsers prüfen: gültige Kopie oder null.
 * @param st Eingabe aus dem Speicher des Browsers, unbekannten Aufbaus
 */
export function checkStructure(st: unknown): StructureState | null {
  if (!isObject(st) || !Array.isArray(st.basis)) return null;
  // wie im Link (hashLesen): fehlt ba oder γ oder ist keine Zahl, gilt 1 bzw. 90°
  const ba = clamped(st.ba, STRUCTURE_RANGE.ba) ?? 1; const gamma = clamped(st.gamma, STRUCTURE_RANGE.gamma) ?? 90;
  const { preset } = st;
  const display = { elements: st.elements !== false, cell: st.cell !== false, au: st.au === true, bonds: st.bonds !== false };
  const fromPreset = typeof preset === 'string' && PRESETS.some((v) => v.id === preset) ? preset : STRUCTURE_START;
  return { preset: fromPreset, ba, gamma: degrees(gamma), basis: checkBasis(st.basis, 1), ...display };
}

/**
 * Striche aus dem Speicher prüfen (nicht im Link): Punktfolgen ab zwei Punkten, alle im Feld, Farbe eine der vier
 * Atomsorten (sonst die erste); höchstens STRICH_GRENZE Punkte, die ältesten Striche fallen zuerst weg.
 */
export function checkStrokes(strokes: unknown): Stroke[] {
  if (!Array.isArray(strokes)) return [];
  const out: Stroke[] = [];
  for (const st of strokes) {
    if (!isObject(st) || !Array.isArray(st.points) || st.points.length < 2 || !st.points.every(inBounds)) continue;
    const color = Number(st.color);
    out.push({ points: st.points.map((p) => ([p[0], p[1]] as Vec2)), color: Number.isInteger(color) && color >= 0 && color < 4 ? color : 0 });
  }
  let n = out.reduce((s, st) => s + st.points.length, 0);
  while (n > STROKE_LIMIT) n -= (out.shift() as Stroke).points.length;
  return out;
}

/**
 * Entwurf aus Speicher oder Link prüfen: gültige Kopie oder null. Unbekannte Gruppe: null (der leere Startentwurf;
 * nicht umdeuten, Leitfaden Abschn. 5.2). Ein Gitter, das nicht zum System der Gruppe passt, wird das Startgitter des
 * Systems (gitterZurGruppe: innerhalb der Genauigkeit des Links gilt der exakte Wert des Systems). Die Vertreter
 * zählen mit der Zähligkeit der allgemeinen Lage; überzählige fallen am Ende weg.
 */
export function checkDesign(en: unknown): DesignState | null {
  if (!isObject(en) || !Array.isArray(en.basis)) return null;
  const sym = en.group;
  if (typeof sym !== 'string' || !SYMBOL_SET.has(sym)) return null;
  const start = LATTICE_START[systemOf(sym)];
  const ba = clamped(en.ba, STRUCTURE_RANGE.ba) ?? start.ba; const gamma = clamped(en.gamma, STRUCTURE_RANGE.gamma) ?? start.gamma;
  const latticeP = latticeForGroup(ba, gamma, sym) ?? start;
  return { group: sym, ba: latticeP.ba, gamma: degrees(latticeP.gamma), basis: checkBasis(en.basis, orbitWeight(sym)), strokes: checkStrokes(en.strokes), elements: en.elements !== false, au: en.au === true, bonds: en.bonds !== false };
}

const STRUCTURE_TOGGLES: [string, StructureToggleField][] = [['sel', 'elements'], ['scell', 'cell'], ['sau', 'au'], ['sbonds', 'bonds']];

/**
 * Link-Adresse im Modus „Gitter und Basis“: immer die Vorgabe (v=…), damit „Zurücksetzen“ nach dem Öffnen des
 * Links zur richtigen Vorgabe führt; weicht die Struktur ab, dazu Gitter und Basis ausgeschrieben.
 */
function structureHash(z: AppState, q: URLSearchParams) {
  const st = z.structure; const s0 = structureStart();
  q.set('p', st.preset);
  if (!likePreset(st)) {
    q.set('ba', short(st.ba, 3));
    q.set('gamma', short(st.gamma, 2));
    q.set('basis', basisText(st.basis));
  }
  for (const [k, f] of STRUCTURE_TOGGLES) if (st[f] !== s0[f]) q.set(k, B(st[f]));
  const s = startState();
  for (const [k, f] of COMMON_TOGGLES) if (z[f] !== s[f]) q.set(k, B(z[f]));
  zoomHash(z, q);
}

/**
 * Link-Adresse im Modus „Muster entwerfen“: Gruppe (g), Gitter (ba, gamma nur, wo das System sie freigibt und sie vom
 * Startgitter abweichen), Vertreter (basis, wenn es welche gibt), Anzeigen (el, ae, bind) und „Darstellung“.
 */
function designHash(z: AppState, q: URLSearchParams) {
  const en = z.design; const s0 = designStart(); const sys = systemOf(en.group); const start = LATTICE_START[sys];
  q.set('g', en.group);
  for (const k of FREE[sys]) if (Math.abs(en[k] - start[k]) > 1e-9) q.set(k, short(en[k], k === 'ba' ? 3 : 2));
  if (en.basis.length) q.set('basis', basisText(en.basis));
  if (en.elements !== s0.elements) q.set('el', B(en.elements));
  if (en.au !== s0.au) q.set('au', B(en.au));
  if (en.bonds !== s0.bonds) q.set('bonds', B(en.bonds));
  const s = startState();
  for (const [k, f] of COMMON_TOGGLES) if (z[f] !== s[f]) q.set(k, B(z[f]));
  zoomHash(z, q);
}

/** Link-Adresse (Hash) zum Zustand. */
export function hashOf(z: AppState) {
  const s = startState();
  const q = new URLSearchParams();
  q.set('m', z.mode);
  if (z.unit) q.set('u', String(z.unit));
  if (z.mode === 'structure' || z.mode === 'design') {
    if (z.mode === 'structure') structureHash(z, q); else designHash(z, q);
    return '#' + q.toString().replace(/%2F/g, '/').replace(/%3B/g, ';').replace(/%2C/g, ',');
  }
  q.set('g', z.group);
  q.set('x', coordText(z.point[0]));
  q.set('y', coordText(z.point[1]));
  for (const [k, f] of TOGGLES) if (z[f] !== s[f]) q.set(k, B(z[f]));
  if (z.cells !== s.cells) q.set('cells', String(z.cells));
  zoomHash(z, q);
  if (z.objectSize !== s.objectSize) q.set('os', short(z.objectSize, 3));
  if (z.form !== s.form) q.set('form', z.form);
  if (z.derivation) q.set('derivation', '1');
  if (z.explain) q.set('explain', z.explain);
  if (z.buildUp > 0) q.set('build', String(z.buildUp));
  if (z.step > 0) q.set('step', String(z.step));
  if (z.aeParts?.length) q.set('aup', z.aeParts.join(','));
  const sys = systemOf(z.group);
  for (const k of FREE[sys]) {
    const v = z.lattice[sys][k];
    if (Math.abs(v - LATTICE_START[sys][k]) > 1e-9) q.set(k, short(v, 3));
  }
  // lesbar: Brüche (x=1/3) und Elementschlüssel (erkl=m;1/4,0;0,1)
  return '#' + q.toString().replace(/%2F/g, '/').replace(/%3B/g, ';').replace(/%2C/g, ',');
}

/** Liest die Link-Adresse in z (ohne die gemeinsame Prüfung). */
function readHash(z: AppState, hash: string): boolean {
  const q = new URLSearchParams(String(hash).replace(/^#/, ''));
  if (!q.has('m')) return false;
  const s = startState();
  // Struktur und Entwurf bleiben beim Öffnen eines Links erhalten (der Link des anderen Modus ändert sie nicht); die
  // Striche des Entwurfs stehen nicht im Link und bleiben auch im Entwurf erhalten (unten)
  // ebenso der Ausschnitt von Tafel A (nicht im Link, zoomLesen)
  Object.assign(z, s, { lattice: JSON.parse(JSON.stringify(z.lattice ?? s.lattice)), structure: z.structure ?? s.structure, design: z.design ?? s.design, viewport: z.viewport ?? s.viewport });
  const e = num_(q.get('u'), 1, UNITS.length);
  z.unit = e !== null && Number.isInteger(e) ? e : s.unit;
  if (q.get('m') === 'group') z.mode = 'group';
  if (q.get('m') === 'structure') {
    // Modus „Gitter und Basis“: Vorgabe, darauf Gitter und Basis aus dem Link
    z.mode = 'structure';
    const st = structureStart(PRESETS.some((v) => v.id === q.get('p')) ? (q.get('p') as string) : STRUCTURE_START);
    if (q.has('basis')) {
      st.basis = readBasis((q.get('basis') as string));
      st.ba = clampedNumber(q.get('ba'), ...STRUCTURE_RANGE.ba) ?? 1;
      st.gamma = degrees(clampedNumber(q.get('gamma'), ...STRUCTURE_RANGE.gamma) ?? 90);
    }
    for (const [k, f] of STRUCTURE_TOGGLES) if (q.has(k)) st[f] = an(q.get(k));
    for (const [k, f] of COMMON_TOGGLES) if (q.has(k)) z[f] = an(q.get(k));
    z.structure = st;
    readZoom(z, q);
    return true;
  }
  if (q.get('m') === 'design') {
    // Modus „Muster entwerfen“: Gruppe, darauf Gitter und Vertreter aus dem Link; geprüft in pruefeEntwurf (über
    // zustandPruefen): unbekannte Gruppe oder ein Gitter, das nicht zum System passt, ergeben den Startwert
    z.mode = 'design';
    const sym = q.get('g');
    const known = sym !== null && SYMBOL_SET.has(sym);
    const en = designStart(known ? sym : DESIGN_START);
    if (known) { // unbekannte oder fehlende Gruppe: der leere Startentwurf, wie im Speicher (nicht umdeuten)
      en.ba = clampedNumber(q.get('ba'), ...STRUCTURE_RANGE.ba) ?? en.ba;
      en.gamma = degrees(clampedNumber(q.get('gamma'), ...STRUCTURE_RANGE.gamma) ?? en.gamma);
      if (q.has('basis')) en.basis = readBasis((q.get('basis') as string)).slice(0, Math.floor(BASIS_LIMIT / orbitWeight(en.group)));
      if (q.has('el')) en.elements = an(q.get('el'));
      if (q.has('au')) en.au = an(q.get('au'));
      if (q.has('bonds')) en.bonds = an(q.get('bonds'));
    }
    for (const [k, f] of COMMON_TOGGLES) if (q.has(k)) z[f] = an(q.get(k));
    en.strokes = checkStrokes(z.design?.strokes);
    z.design = en;
    readZoom(z, q);
    return true;
  }
  const g = q.get('g');
  if (g !== null && SYMBOL_SET.has(g)) z.group = g;
  // Koordinaten einzeln: eine fehlende behält ihren Startwert
  const x = num_(q.get('x'), -1e6, 1e6); const y = num_(q.get('y'), -1e6, 1e6);
  z.point = [x ?? s.point[0], y ?? s.point[1]];
  for (const [k, f] of TOGGLES) if (q.has(k)) z[f] = an(q.get(k));
  if (q.get('cells') === '2') z.cells = 2;
  readZoom(z, q);
  z.objectSize = clampedNumber(q.get('os'), ...OBJECT_RANGE) ?? s.objectSize;
  const form = q.get('form');
  if (form !== null && SHAPES.includes(form)) z.form = form;
  if (q.has('derivation')) z.derivation = an(q.get('derivation'));
  const explain = q.get('explain');
  if (explain && EXPLAIN_PATTERN.test(explain)) z.explain = explain;
  const buildUp = num_(q.get('build'), 0, 20);
  if (buildUp !== null && Number.isInteger(buildUp)) z.buildUp = buildUp;
  const step = num_(q.get('step'), 0, STEP_LIMIT);
  if (step !== null && Number.isInteger(step)) z.step = step;
  // Bedingungen der asymmetrischen Einheit: höchstens so viele, wie die Gruppe hat
  const aet = q.get('aup');
  if (aet && /^\d(,\d)*$/.test(aet)) {
    const partCount = group(z.group).aeConditions.length;
    z.aeParts = [...new Set(aet.split(',').map(Number))].filter((i) => i < partCount).sort((a, b) => a - b);
  }
  const sys = systemOf(z.group);
  z.lattice[sys] = { ...LATTICE_START[sys] };
  for (const k of FREE[sys]) {
    const v = clampedNumber(q.get(k), ...LATTICE_RANGE[k]);
    if (v !== null) z.lattice[sys][k] = degrees(v); // ba oder gamma; grad() kennzeichnet nur
  }
  return true;
}

/**
 * Link-Adresse auf einen Zustand anwenden. Unbekannte oder ungültige Werte werden ignoriert
 * (der Startwert bleibt). Gibt false zurück, wenn der Hash keinen Modus enthält.
 */
export function applyHash(z: AppState, hash: string) {
  if (!readHash(z, hash)) return false;
  checkState(z); // dieselbe Prüfung wie für den Speicher, auch für Abhängigkeiten zwischen Feldern
  return true;
}
