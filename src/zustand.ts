// Zustand der App und seine Link-Adresse (#m=eg&g=p4gm&x=0.12&y=0.31 …).
// Die Link-Adressen sind eine Schnittstelle (Skript, Quiz, andere Apps): Format im README, durch
// tests/zustand.test.ts abgesichert; in der Entwicklung darf es sich ändern (Leitfaden Abschn. 8). Geschrieben wird nur, was vom Startzustand
// abweicht; ein Link stellt genau diese Ansicht her.

import { UNITS } from './einheiten.ts';
import { PLANE_GROUPS } from './ebenengruppen.ts';
import { PRESETS, preset } from './vorgaben.ts';
import { MOTIFS, chiral, hasJoint } from './motive.ts';
import { degrees, STROKE_LIMIT } from './zeichnung.ts';
import { group } from './symmetrie.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { LatticeParams } from './zeichnung.ts';
import type { BasisEntry, Stroke } from './motive.ts';
import type { System } from './ebenengruppen.ts';
/**
 * Struktur im Modus „Gitter und Basis“ mit den Schaltern ihrer Tafeln: alle Motive der Basis.
 */
export type StructureState = LatticeParams & { preset: string, basis: BasisEntry[], elemente: boolean, zelle: boolean, ae: boolean, bindungen: boolean };
/**
 * Entwurf im Modus „Muster entwerfen“ (#136): die Ebenengruppe (immer fest; ein eigenes Feld, nicht `gruppe` von
 * „Ebenengruppen“), das Gitter im System der Gruppe und je Bahn ein Vertreter (bahnen.ts); elemente und ae sind
 * die Anzeigen von Tafel A.
 */
export type DesignState = LatticeParams & { gruppe: string, basis: BasisEntry[], striche: Stroke[], elemente: boolean, ae: boolean, bindungen: boolean };
/**
 * Zustand der App (Felder siehe startzustand()).
 */
export type AppState = {
  modus: 'eg' | 'struktur' | 'entwurf';
  gruppe: string;
  punkt: Vec2;
  elemente: boolean;
  objekt: boolean;
  ae: boolean;
  zellen: number;
  /** 0: freie App, sonst Nummer der gezeigten Einheit */
  unit: number;
  form: string;
  tapete: boolean;
  zoomB: number;
  objectSize: number;
  farben: boolean;
  einrasten: boolean;
  zoomA: number;
  ausschnitt: Viewport;
  orbit: boolean;
  musterElemente: boolean;
  herkunft: boolean;
  erkl: string | null;
  aufbau: number;
  aeFuell: boolean;
  schritt: number;
  aeParts: number[];
  gitter: Record<System, LatticeParams>;
  struktur: StructureState;
  entwurf: DesignState;
};
/** Schalter des Zustands (Wahrheitswerte in der Adresse). */
export type ToggleField = 'elemente' | 'objekt' | 'ae' | 'farben' | 'einrasten' | 'musterElemente' | 'orbit' | 'aeFuell' | 'tapete';
/**
 * Mitte des Ausschnitts von Tafel A je Modus (Bruchkoordinaten der Zelle des Modus), nur im Speicher, nicht im Link
 * (Thomas, 13.11.2026, #162); null: um das Objekt bzw. das gewählte Motiv, sonst die Mitte der Zelle.
 */
export type Viewport = { eg: Vec2 | null, struktur: Vec2 | null, entwurf: Vec2 | null };
export type StructureToggleField = 'elemente' | 'zelle' | 'ae' | 'bindungen';


/** Formen des Objekts (wie FORMEN in zeichnung.ts; tests/zustand.test.ts prüft die Übereinstimmung). */
export const SHAPES = ['fahne', 'komma'];

/** Gittermetrik je Kristallsystem: b/a und γ (Grad). Frei nur, wo das System es erlaubt. */
export const LATTICE_START: Record<System, LatticeParams> = ({
  schiefwinklig: { ba: 1.25, gamma: 105 },
  rechteckig: { ba: 1.35, gamma: 90 },
  quadratisch: { ba: 1, gamma: 90 },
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
  schiefwinklig: ['ba', 'gamma'],
  rechteckig: ['ba'],
  quadratisch: [],
  hexagonal: [],
};

/** Bereiche der Regler im Modus „Gitter und Basis“: die Gitterbereiche (GITTER_BEREICH) und die Grösse der Motive. */
export const STRUCTURE_RANGE: Record<'ba' | 'gamma' | 'groesse', [number, number]> = { ...LATTICE_RANGE, groesse: [0.02, 1] };

/** Schritte des Reglers für die Grösse der Motive: logarithmisch von STRUKTUR_BEREICH.groesse (Atome liegen meist zwischen 0,05 und 0,2); ein Schritt ändert die Grösse um 1,6 %, mehr als die Rundung auf drei Ziffern (höchstens 0,25 %), so läuft die Grösse im Zustand immer auf dieselbe Stellung zurück. */
export const SIZE_STEPS = 250;
/** Grösse zur Reglerstellung 0 … GROESSE_SCHRITTE, auf drei gültige Ziffern gerundet (kurze Adresse, Rücklauf stabil). */
export function sizeFromSlider(notch: number) {
  const [lo, hi] = STRUCTURE_RANGE.groesse;
  return Number((lo * (hi / lo) ** (Math.min(Math.max(notch, 0), SIZE_STEPS) / SIZE_STEPS)).toPrecision(3));
}
/** Reglerstellung (ganzzahlig) zur Grösse. */
export function sliderFromSize(size: number) {
  const [lo, hi] = STRUCTURE_RANGE.groesse;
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
export const STRUCTURE_START = 'dreieck1';
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** Struktur im Modus „Gitter und Basis“ aus einer Vorgabe (vorgaben.ts). */
export function structureStart(id: string = STRUCTURE_START): StructureState {
  const v = ((preset(id) ?? preset(STRUCTURE_START)) as import('./vorgaben.ts').Preset); // STRUKTUR_START gibt es
  return { preset: v.id, ba: v.gitter.ba, gamma: v.gitter.gamma, basis: copy(v.basis), elemente: true, zelle: true, ae: false, bindungen: true };
}

/** Gruppe des leeren Entwurfs. */
export const DESIGN_START = 'p4mm';
/** Entwurf im Modus „Muster entwerfen“: leer, in der Gruppe ENTWURF_START mit dem Startgitter ihres Systems. */
export function designStart(sym: string = DESIGN_START): DesignState {
  const latticeP = LATTICE_START[systemOf(sym)];
  return { gruppe: sym, ba: latticeP.ba, gamma: latticeP.gamma, basis: [], striche: [], elemente: true, ae: false, bindungen: true };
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
  if (sys === 'schiefwinklig') return { ba, gamma: degrees(gamma) };
  if (!near(gamma, sys === 'hexagonal' ? 120 : 90, 0.005)) return null;
  if (sys === 'rechteckig') return { ba, gamma: degrees(90) };
  if (!near(ba, 1, 0.0005)) return null;
  return { ba: 1, gamma: degrees(sys === 'hexagonal' ? 120 : 90) };
}
/** Gleicht die Struktur (Gitter und Basis) noch ihrer Vorgabe? */
export function likePreset(st: StructureState) {
  const v = preset(st.preset);
  if (!v || Math.abs(v.gitter.ba - st.ba) > 1e-9 || Math.abs(v.gitter.gamma - st.gamma) > 1e-9 || v.basis.length !== st.basis.length) return false;
  return v.basis.every((e, i) => {
    const f = st.basis[i];
    return e.motiv === f.motiv && (e.farbe ?? 0) === (f.farbe ?? 0) && Math.abs(e.p[0] - f.p[0]) < 1e-9 && Math.abs(e.p[1] - f.p[1]) < 1e-9
      && Boolean(e.spiegel) === Boolean(f.spiegel) && Boolean(e.fuge) === Boolean(f.fuge)
      && Math.abs((e.winkel ?? 0) - (f.winkel ?? 0)) < 1e-9 && Math.abs((e.groesse ?? MOTIFS[e.motiv].groesse) - (f.groesse ?? MOTIFS[f.motiv].groesse)) < 1e-9;
  });
}

/**
 * Gesehene Erste Schritte aus dem gespeicherten Wert von `ebenen-intro`: Modi, durch Komma getrennt.
 */
export const introSeen = (value_: string | null | undefined): Set<string> => new Set(String(value_ ?? '').split(',').filter(Boolean));

/** Startzustand. */
export function startState(): AppState {
  return {
    modus: 'eg',
    unit: 0, // 0: freie App; 1 … EINHEITEN.length: Einheit mit Skript, Experimenten und Fragen (einheit.ts)
    gruppe: 'p2mg',
    punkt: [0.12, 0.31], // Objekt in allgemeiner Lage, Bruchkoordinaten
    elemente: true, // Symmetrieelemente in Tafel A
    objekt: true, // Objekt mit allen Bildern
    ae: false, // asymmetrische Einheit
    zellen: 1, // 1 oder 2 (2 × 2 Zellen) in Tafel A
    form: 'fahne', // eine der FORMEN: Fähnchen oder Kreis mit Komma (ITA)
    tapete: false, // Muster (Tafel B) als Tapete: ohne Zelle und Elemente, einfarbig
    zoomB: 1, // Vergrösserung des Musters (Tafel B): kleinerer Ausschnitt, alles grösser (ZOOM_BEREICH)
    objectSize: 1, // Grösse des Objekts (Fähnchen, Komma) in beiden Tafeln (OBJ_BEREICH)
    farben: true, // nach Blickrichtung färben
    einrasten: true,
    zoomA: 1, // Zoom von Tafel A in allen Modi (ZOOM_A_BEREICH, zoomAusschnitt in zeichnung.ts; vorher die Lupe)
    ausschnitt: { eg: null, struktur: null, entwurf: null }, // Mitte des Ausschnitts von Tafel A je Modus, nur im Speicher
    orbit: false, // Bilder rund um die Zelle (wie in ITA), Rand ORBIT_RAND in zeichnung.ts
    musterElemente: false, // Symmetrieelemente in Tafel B
    herkunft: false, // „Herkunft der Elemente“: ein gewähltes Element zeigt, woher es kommt
    erkl: null, // gewähltes Element (Schlüssel aus herkunft.ts, z. B. „m;1/4,0;0,1“)
    aufbau: 0, // Aufbau aus Erzeugenden: 0 aus, sonst Schritt 1, 2, …
    aeFuell: false, // asymmetrische Einheit gefüllt und vervielfältigt
    schritt: 0, // Schritt für Schritt: 0 aus, sonst Operation 1 … N der ITA-Liste, N + 1 Gittertranslationen
    aeParts: [], // angetippte Bedingungen der asymmetrischen Einheit (Nummern ab 0, aufsteigend)
    gitter: JSON.parse(JSON.stringify(LATTICE_START)),
    struktur: structureStart(), // Modus „Gitter und Basis“
    entwurf: designStart(), // Modus „Muster entwerfen“
  };
}

const SYMBOLE = new Set(PLANE_GROUPS.map((g) => g.symbol));
const B = (v: boolean) => (v ? '1' : '0');
const an = (s: string | null) => s === '1' || s === 'ja' || s === 'true';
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
const systemOf = (id: string) => (PLANE_GROUPS.find((g) => g.symbol === id) as import('./ebenengruppen.ts').PlaneGroup).system;

/** Schlüssel eines erklärten Elements (herkunft.ts), z. B. „4;1/2,1/2“ oder „m;1/4,0;0,1“. */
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
  if (!SYMBOLE.has(z.gruppe)) z.gruppe = s.gruppe;
  if (z.modus !== 'eg' && z.modus !== 'struktur' && z.modus !== 'entwurf') z.modus = s.modus;
  if (!inBounds(z.punkt)) z.punkt = s.punkt;
  for (const [, f] of TOGGLES) if (typeof z[f] !== 'boolean') z[f] = s[f];
  if (typeof z.herkunft !== 'boolean') z.herkunft = s.herkunft;
  if (!SHAPES.includes(z.form)) z.form = s.form;
  if (z.zellen !== 2) z.zellen = s.zellen;
  if (!Number.isInteger(z.unit) || z.unit < 0 || z.unit > UNITS.length) z.unit = s.unit;
  if (!(typeof z.erkl === 'string' && EXPLAIN_PATTERN.test(z.erkl))) z.erkl = null;
  if (!Number.isInteger(z.aufbau) || z.aufbau < 0 || z.aufbau > 20) z.aufbau = s.aufbau;
  if (!Number.isInteger(z.schritt) || z.schritt < 0 || z.schritt > STEP_LIMIT) z.schritt = s.schritt;
  // Ein gewähltes Element gibt es nur in „Herkunft der Elemente“ (Startwert, nicht umgedeutet)
  if (!z.herkunft) z.erkl = null;
  // „Schritt für Schritt“, Aufbau und „Herkunft der Elemente“ schliessen sich aus (eine Erklärung, Auswahl über Tafel A,
  // #162): zu zweit oder dritt ungültig, alle zum Startwert (Leitfaden Abschn. 5.2)
  if (Number(z.schritt > 0) + Number(z.aufbau > 0) + Number(z.herkunft) > 1) {
    z.schritt = s.schritt; z.aufbau = s.aufbau; z.herkunft = s.herkunft; z.erkl = s.erkl;
  }
  z.zoomB = clamped(z.zoomB, ZOOM_RANGE) ?? s.zoomB;
  z.zoomA = clamped(z.zoomA, ZOOM_A_RANGE) ?? s.zoomA;
  const from_ = ((z.ausschnitt && typeof z.ausschnitt === 'object' ? z.ausschnitt : {}) as Record<string, unknown>);
  z.ausschnitt = { eg: null, struktur: null, entwurf: null };
  for (const m of (['eg', 'struktur', 'entwurf'] as ('eg' | 'struktur' | 'entwurf')[])) {
    const p = from_[m];
    if (inBounds(p)) z.ausschnitt[m] = (p as Vec2);
  }
  z.objectSize = clamped(z.objectSize, OBJECT_RANGE) ?? s.objectSize;
  // Bedingungen der asymmetrischen Einheit: Nummern der Gruppe, ohne Doppelte, aufsteigend
  const partCount = group(z.gruppe).aeConditions.length;
  z.aeParts = Array.isArray(z.aeParts) ? [...new Set(z.aeParts.filter((i) => Number.isInteger(i) && i >= 0 && i < partCount))].sort((x, y) => x - y) : [];
  z.gitter = checkLattice(z.gitter);
  z.struktur = checkStructure(z.struktur) ?? structureStart();
  z.entwurf = checkDesign(z.entwurf) ?? designStart();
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
const TOGGLES: [string, ToggleField][] = [['el', 'elemente'], ['obj', 'objekt'], ['ae', 'ae'], ['farb', 'farben'], ['rast', 'einrasten'], ['mel', 'musterElemente'], ['orbit', 'orbit'], ['fuell', 'aeFuell'], ['tap', 'tapete']];
/**
 * „Darstellung“ und Einrasten gelten in allen Modi (Konzept „Muster entwerfen“, Schritt 3): dieselben Felder des
 * Zustands und dieselben Schlüssel im Link; die übrigen Schalter von SCHALTER gehören nur zu „Ebenengruppen“.
 */
const COMMON_TOGGLES: [string, ToggleField][] = TOGGLES.filter(([k]) => ['farb', 'mel', 'tap', 'fuell', 'rast'].includes(k));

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
    const parts = [e.motiv, String(e.farbe ?? 0), coordText(e.p[0]), coordText(e.p[1]), short(e.winkel ?? 0, 3)];
    if (e.groesse !== undefined && Math.abs(e.groesse - MOTIFS[e.motiv].groesse) > 1e-9) parts.push(short(e.groesse, 4));
    if (e.spiegel && chiral(e.motiv)) parts.push('m');
    if (e.fuge && hasJoint(e.motiv)) parts.push('f');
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
    const w = wrapAngle(num_(angle ?? '0', -Infinity, Infinity) ?? 0); const gr = size === undefined ? null : clampedNumber(size, ...STRUCTURE_RANGE.groesse);
    if (f === null || !Number.isInteger(f) || px === null || py === null) continue;
    const e: BasisEntry = { motiv: motif, farbe: f, p: [px, py], winkel: degrees(w) };
    if (gr !== null) e.groesse = gr;
    if (mirrored && chiral(motif)) e.spiegel = true;
    if (joint && hasJoint(motif)) e.fuge = true;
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
    const { motiv: motif, p } = e, color = e.farbe ?? 0, angle = e.winkel ?? 0;
    const size = e.groesse === undefined ? undefined : clamped(e.groesse, STRUCTURE_RANGE.groesse);
    if (typeof motif !== 'string' || !Object.hasOwn(MOTIFS, motif) || !numberPair(p)) continue;
    if (typeof color !== 'number' || ![0, 1, 2, 3].includes(color) || typeof angle !== 'number' || !Number.isFinite(angle)) continue;
    if (size === null) continue;
    // gespiegelt nur, wenn ausdrücklich true und das Motiv chiral ist (sonst ohne Wirkung)
    const mirror = e.spiegel === true && chiral(motif);
    const joint = e.fuge === true && hasJoint(motif);
    basis.push({ motiv: motif, farbe: color, p: [p[0], p[1]], winkel: degrees(wrapAngle(angle)), ...(size === undefined ? {} : { groesse: size }), ...(mirror ? { spiegel: true } : {}), ...(joint ? { fuge: true } : {}) });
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
  const display = { elemente: st.elemente !== false, zelle: st.zelle !== false, ae: st.ae === true, bindungen: st.bindungen !== false };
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
    const color = Number(st.farbe);
    out.push({ points: st.points.map((p) => ([p[0], p[1]] as Vec2)), farbe: Number.isInteger(color) && color >= 0 && color < 4 ? color : 0 });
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
  const sym = en.gruppe;
  if (typeof sym !== 'string' || !SYMBOLE.has(sym)) return null;
  const start = LATTICE_START[systemOf(sym)];
  const ba = clamped(en.ba, STRUCTURE_RANGE.ba) ?? start.ba; const gamma = clamped(en.gamma, STRUCTURE_RANGE.gamma) ?? start.gamma;
  const latticeP = latticeForGroup(ba, gamma, sym) ?? start;
  return { gruppe: sym, ba: latticeP.ba, gamma: degrees(latticeP.gamma), basis: checkBasis(en.basis, orbitWeight(sym)), striche: checkStrokes(en.striche), elemente: en.elemente !== false, ae: en.ae === true, bindungen: en.bindungen !== false };
}

const STRUCTURE_TOGGLES: [string, StructureToggleField][] = [['sel', 'elemente'], ['szelle', 'zelle'], ['sae', 'ae'], ['sbind', 'bindungen']];

/**
 * Link-Adresse im Modus „Gitter und Basis“: immer die Vorgabe (v=…), damit „Zurücksetzen“ nach dem Öffnen des
 * Links zur richtigen Vorgabe führt; weicht die Struktur ab, dazu Gitter und Basis ausgeschrieben.
 */
function structureHash(z: AppState, q: URLSearchParams) {
  const st = z.struktur; const s0 = structureStart();
  q.set('v', st.preset);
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
  const en = z.entwurf; const s0 = designStart(); const sys = systemOf(en.gruppe); const start = LATTICE_START[sys];
  q.set('g', en.gruppe);
  for (const k of FREE[sys]) if (Math.abs(en[k] - start[k]) > 1e-9) q.set(k, short(en[k], k === 'ba' ? 3 : 2));
  if (en.basis.length) q.set('basis', basisText(en.basis));
  if (en.elemente !== s0.elemente) q.set('el', B(en.elemente));
  if (en.ae !== s0.ae) q.set('ae', B(en.ae));
  if (en.bindungen !== s0.bindungen) q.set('bind', B(en.bindungen));
  const s = startState();
  for (const [k, f] of COMMON_TOGGLES) if (z[f] !== s[f]) q.set(k, B(z[f]));
  zoomHash(z, q);
}

/** Link-Adresse (Hash) zum Zustand. */
export function hashOf(z: AppState) {
  const s = startState();
  const q = new URLSearchParams();
  q.set('m', z.modus);
  if (z.unit) q.set('e', String(z.unit));
  if (z.modus === 'struktur' || z.modus === 'entwurf') {
    if (z.modus === 'struktur') structureHash(z, q); else designHash(z, q);
    return '#' + q.toString().replace(/%2F/g, '/').replace(/%3B/g, ';').replace(/%2C/g, ',');
  }
  q.set('g', z.gruppe);
  q.set('x', coordText(z.punkt[0]));
  q.set('y', coordText(z.punkt[1]));
  for (const [k, f] of TOGGLES) if (z[f] !== s[f]) q.set(k, B(z[f]));
  if (z.zellen !== s.zellen) q.set('zellen', String(z.zellen));
  zoomHash(z, q);
  if (z.objectSize !== s.objectSize) q.set('og', short(z.objectSize, 3));
  if (z.form !== s.form) q.set('form', z.form);
  if (z.herkunft) q.set('herkunft', '1');
  if (z.erkl) q.set('erkl', z.erkl);
  if (z.aufbau > 0) q.set('aufbau', String(z.aufbau));
  if (z.schritt > 0) q.set('schritt', String(z.schritt));
  if (z.aeParts?.length) q.set('aet', z.aeParts.join(','));
  const sys = systemOf(z.gruppe);
  for (const k of FREE[sys]) {
    const v = z.gitter[sys][k];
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
  Object.assign(z, s, { gitter: JSON.parse(JSON.stringify(z.gitter ?? s.gitter)), struktur: z.struktur ?? s.struktur, entwurf: z.entwurf ?? s.entwurf, ausschnitt: z.ausschnitt ?? s.ausschnitt });
  const e = num_(q.get('e'), 1, UNITS.length);
  z.unit = e !== null && Number.isInteger(e) ? e : s.unit;
  if (q.get('m') === 'eg') z.modus = 'eg';
  if (q.get('m') === 'struktur') {
    // Modus „Gitter und Basis“: Vorgabe, darauf Gitter und Basis aus dem Link
    z.modus = 'struktur';
    const st = structureStart(PRESETS.some((v) => v.id === q.get('v')) ? (q.get('v') as string) : STRUCTURE_START);
    if (q.has('basis')) {
      st.basis = readBasis((q.get('basis') as string));
      st.ba = clampedNumber(q.get('ba'), ...STRUCTURE_RANGE.ba) ?? 1;
      st.gamma = degrees(clampedNumber(q.get('gamma'), ...STRUCTURE_RANGE.gamma) ?? 90);
    }
    for (const [k, f] of STRUCTURE_TOGGLES) if (q.has(k)) st[f] = an(q.get(k));
    for (const [k, f] of COMMON_TOGGLES) if (q.has(k)) z[f] = an(q.get(k));
    z.struktur = st;
    readZoom(z, q);
    return true;
  }
  if (q.get('m') === 'entwurf') {
    // Modus „Muster entwerfen“: Gruppe, darauf Gitter und Vertreter aus dem Link; geprüft in pruefeEntwurf (über
    // zustandPruefen): unbekannte Gruppe oder ein Gitter, das nicht zum System passt, ergeben den Startwert
    z.modus = 'entwurf';
    const sym = q.get('g');
    const known = sym !== null && SYMBOLE.has(sym);
    const en = designStart(known ? sym : DESIGN_START);
    if (known) { // unbekannte oder fehlende Gruppe: der leere Startentwurf, wie im Speicher (nicht umdeuten)
      en.ba = clampedNumber(q.get('ba'), ...STRUCTURE_RANGE.ba) ?? en.ba;
      en.gamma = degrees(clampedNumber(q.get('gamma'), ...STRUCTURE_RANGE.gamma) ?? en.gamma);
      if (q.has('basis')) en.basis = readBasis((q.get('basis') as string)).slice(0, Math.floor(BASIS_LIMIT / orbitWeight(en.gruppe)));
      if (q.has('el')) en.elemente = an(q.get('el'));
      if (q.has('ae')) en.ae = an(q.get('ae'));
      if (q.has('bind')) en.bindungen = an(q.get('bind'));
    }
    for (const [k, f] of COMMON_TOGGLES) if (q.has(k)) z[f] = an(q.get(k));
    en.striche = checkStrokes(z.entwurf?.striche);
    z.entwurf = en;
    readZoom(z, q);
    return true;
  }
  const g = q.get('g');
  if (g !== null && SYMBOLE.has(g)) z.gruppe = g;
  // Koordinaten einzeln: eine fehlende behält ihren Startwert
  const x = num_(q.get('x'), -1e6, 1e6); const y = num_(q.get('y'), -1e6, 1e6);
  z.punkt = [x ?? s.punkt[0], y ?? s.punkt[1]];
  for (const [k, f] of TOGGLES) if (q.has(k)) z[f] = an(q.get(k));
  if (q.get('zellen') === '2') z.zellen = 2;
  readZoom(z, q);
  z.objectSize = clampedNumber(q.get('og'), ...OBJECT_RANGE) ?? s.objectSize;
  const form = q.get('form');
  if (form !== null && SHAPES.includes(form)) z.form = form;
  if (q.has('herkunft')) z.herkunft = an(q.get('herkunft'));
  const explain = q.get('erkl');
  if (explain && EXPLAIN_PATTERN.test(explain)) z.erkl = explain;
  const buildUp = num_(q.get('aufbau'), 0, 20);
  if (buildUp !== null && Number.isInteger(buildUp)) z.aufbau = buildUp;
  const step = num_(q.get('schritt'), 0, STEP_LIMIT);
  if (step !== null && Number.isInteger(step)) z.schritt = step;
  // Bedingungen der asymmetrischen Einheit: höchstens so viele, wie die Gruppe hat
  const aet = q.get('aet');
  if (aet && /^\d(,\d)*$/.test(aet)) {
    const partCount = group(z.gruppe).aeConditions.length;
    z.aeParts = [...new Set(aet.split(',').map(Number))].filter((i) => i < partCount).sort((a, b) => a - b);
  }
  const sys = systemOf(z.gruppe);
  z.gitter[sys] = { ...LATTICE_START[sys] };
  for (const k of FREE[sys]) {
    const v = clampedNumber(q.get(k), ...LATTICE_RANGE[k]);
    if (v !== null) z.gitter[sys][k] = degrees(v); // ba oder gamma; grad() kennzeichnet nur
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
