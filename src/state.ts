// State of the app and its link address (#m=group&g=p4gm&x=0.12&y=0.31 …).
// The link addresses are an interface (notes, quiz, other apps): format in the README, secured by tests/state.test.ts;
// during development it may change (shared guide §8). Only what differs from the start state is written; a link restores
// exactly this view.

import { UNITS } from './units.ts';
import { PLANE_GROUPS } from './plane-groups.ts';
import { PRESETS, preset } from './presets.ts';
import { MOTIFS, chiral, hasJoint } from './motifs.ts';
import { degrees, STROKE_LIMIT } from './drawing.ts';
import { group } from './symmetry.ts';

import type { Vec2 } from '@symcrys/app-kit/js/types.js';
import type { LatticeParams } from './drawing.ts';
import type { BasisEntry, Stroke } from './motifs.ts';
import type { System } from './plane-groups.ts';
/**
 * Structure in the mode “lattice and basis” with the switches of its panels: all motifs of the basis.
 */
export type StructureState = LatticeParams & { preset: string, basis: BasisEntry[], elements: boolean, cell: boolean, au: boolean, bonds: boolean };
/**
 * Design in the mode “design a pattern” (#136): the plane group (always fixed; a field of its own, not the `group` of
 * “plane groups”), the lattice in the system of the group and one representative per orbit (orbits.ts); elements and
 * au are the displays of panel A.
 */
export type DesignState = LatticeParams & { group: string, basis: BasisEntry[], strokes: Stroke[], elements: boolean, au: boolean, bonds: boolean };
/**
 * State of the app (fields see startState()).
 */
export type AppState = {
  mode: 'group' | 'structure' | 'design';
  group: string;
  point: Vec2;
  elements: boolean;
  object: boolean;
  au: boolean;
  cells: number;
  /** 0: no unit, otherwise number of the unit shown (area “Learn”) */
  unit: number;
  /** Start page of the area “Learn” (only without a unit; with a unit the area is “Learn” anyway) */
  learn: boolean;
  /** Unit opened last, for “Continue” on the start page; 0: none. Only in storage, not in the link */
  lastUnit: number;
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
/** Switches of the state (truth values in the address). */
export type ToggleField = 'elements' | 'object' | 'au' | 'colors' | 'snap' | 'patternElements' | 'orbit' | 'aeFill' | 'wallpaper';
/**
 * Centre of the section of panel A per mode (fractional coordinates of the cell of the mode), only in storage, not in
 * the link (Thomas, 13.11.2026, #162); null: around the object or the chosen motif, otherwise the middle of the cell.
 */
export type Viewport = { group: Vec2 | null, structure: Vec2 | null, design: Vec2 | null };
export type StructureToggleField = 'elements' | 'cell' | 'au' | 'bonds';


/** Forms of the object (like SHAPES in drawing.ts; tests/state.test.ts checks the agreement). */
export const SHAPES = ['flag', 'comma'];

/** Lattice metric per crystal system: b/a and γ (degrees). Free only where the system allows it. */
export const LATTICE_START: Record<System, LatticeParams> = ({
  oblique: { ba: 1.25, gamma: 105 },
  rectangular: { ba: 1.35, gamma: 90 },
  square: { ba: 1, gamma: 90 },
  hexagonal: { ba: 1, gamma: 120 },
} as Record<System, LatticeParams>);
/**
 * Range of the lattice sliders in all modes (own definition of the app, concept “design a pattern”, decision 12): all
 * metrics except nearly degenerate ones. It does not exclude higher metric (b/a = 1 or γ = 90° can be set); accidental
 * additional symmetry is wanted here and shows in the key data.
 */
export const LATTICE_RANGE: Record<'ba' | 'gamma', [number, number]> = {
  ba: [0.5, 2],
  gamma: [60, 150],
};
/** Free lattice parameters per system. */
export const FREE: Record<System, ('ba' | 'gamma')[]> = {
  oblique: ['ba', 'gamma'],
  rectangular: ['ba'],
  square: [],
  hexagonal: [],
};

/** Ranges of the sliders in the mode “lattice and basis”: the lattice ranges (LATTICE_RANGE) and the size of the
 * motifs. */
export const STRUCTURE_RANGE: Record<'ba' | 'gamma' | 'size', [number, number]> = { ...LATTICE_RANGE, size: [0.02, 1] };

/** Steps of the slider for the size of the motifs: logarithmic over STRUCTURE_RANGE.size (atoms mostly lie between 0.05
 * and 0.2); one step changes the size by 1.6 %, more than the rounding to three digits (at most 0.25 %), so the size
 * in the state always runs back to the same position. */
export const SIZE_STEPS = 250;
/** Size for the slider position 0 … SIZE_STEPS, rounded to three significant digits (short address, stable round trip). */
export function sizeFromSlider(notch: number) {
  const [lo, hi] = STRUCTURE_RANGE.size;
  return Number((lo * (hi / lo) ** (Math.min(Math.max(notch, 0), SIZE_STEPS) / SIZE_STEPS)).toPrecision(3));
}
/** Slider position (integral) for the size. */
export function sliderFromSize(size: number) {
  const [lo, hi] = STRUCTURE_RANGE.size;
  return Math.round(SIZE_STEPS * Math.log(Math.min(Math.max(size, lo), hi) / lo) / Math.log(hi / lo));
}
/** Highest number in the sequence “step by step” in link and storage (the display limits to the group). */
export const STEP_LIMIT = 25;
/** Maximum number of motifs in the basis. */
export const BASIS_LIMIT = 48;
/** Ranges of the zoom of pattern (panel B) and panel A and of the size of the object (#162). */
export const ZOOM_RANGE: [number, number] = [0.5, 3];
export const ZOOM_A_RANGE: [number, number] = [1, 8];
export const OBJECT_RANGE: [number, number] = [0.5, 3];
export const STRUCTURE_START = 'triangle1';
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** Structure in the mode “lattice and basis” from a preset (presets.ts). */
export function structureStart(id: string = STRUCTURE_START): StructureState {
  const v = ((preset(id) ?? preset(STRUCTURE_START)) as import('./presets.ts').Preset); // STRUCTURE_START exists
  return { preset: v.id, ba: v.lattice.ba, gamma: v.lattice.gamma, basis: copy(v.basis), elements: true, cell: true, au: false, bonds: true };
}

/** Group of the empty design. */
export const DESIGN_START = 'p4mm';
/** Design in the mode “design a pattern”: empty, in the group DESIGN_START with the start lattice of its system. */
export function designStart(sym: string = DESIGN_START): DesignState {
  const latticeP = LATTICE_START[systemOf(sym)];
  return { group: sym, ba: latticeP.ba, gamma: latticeP.gamma, basis: [], strokes: [], elements: true, au: false, bonds: true };
}

/**
 * Weight of a representative in the design for BASIS_LIMIT: the multiplicity of the general position of the group,
 * wherever the representative lies (GUIDE.md, “Design a pattern”, limit).
 */
export const orbitWeight = (sym: string) => group(sym).order;

/**
 * Lattice fitting the system of a group: with the exact values of the system, or null if it does not fit. “Fits” means
 * within the accuracy of the link (b/a to 0.0005, γ to 0.005°).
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
/** Is the structure (lattice and basis) still the same as its preset? */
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
 * First steps seen, from the stored value of `plane-groups-intro`: modes, separated by commas.
 */
export const introSeen = (value_: string | null | undefined): Set<string> => new Set(String(value_ ?? '').split(',').filter(Boolean));

/** Start state. */
export function startState(): AppState {
  return {
    mode: 'group',
    unit: 0, // 0: no unit; 1 … UNITS.length: unit with notes, experiments and questions (unit.ts)
    learn: false, // start page of “Learn” (learn.ts); false with unit 0: area “Explore”
    lastUnit: 0, // unit opened last (only in storage)
    group: 'p2mg',
    point: [0.12, 0.31], // object in general position, fractional coordinates
    elements: true, // symmetry elements in panel A
    object: true, // object with all images
    au: false, // asymmetric unit
    cells: 1, // 1 or 2 (2 × 2 cells) in panel A
    form: 'flag', // one of SHAPES: flag or circle with comma (ITA)
    wallpaper: false, // pattern (panel B) as wallpaper: without cell and elements, single colour
    zoomB: 1, // magnification of the pattern (panel B): smaller section, everything larger (ZOOM_RANGE)
    objectSize: 1, // size of the object (flag, comma) in both panels (OBJECT_RANGE)
    colors: true, // colour by viewing direction
    snap: true,
    zoomA: 1, // zoom of panel A in all modes (ZOOM_A_RANGE, zoomViewport in drawing.ts; before it the magnifier)
    viewport: { group: null, structure: null, design: null }, // centre of the section of panel A per mode, only in storage
    orbit: false, // images around the cell (as in ITA), margin NEIGHBOUR_MARGIN in drawing.ts
    patternElements: false, // symmetry elements in panel B
    derivation: false, // “Origin of the elements”: a chosen element shows where it comes from
    explain: null, // chosen element (key from derivation.ts, e.g. “m;1/4,0;0,1”)
    buildUp: 0, // build-up from generators: 0 off, otherwise step 1, 2, …
    aeFill: false, // asymmetric unit filled and multiplied
    step: 0, // step by step: 0 off, otherwise operation 1 … N of the ITA list, N + 1 lattice translations
    aeParts: [], // tapped conditions of the asymmetric unit (numbers from 0, ascending)
    lattice: JSON.parse(JSON.stringify(LATTICE_START)),
    structure: structureStart(), // mode “lattice and basis”
    design: designStart(), // mode “design a pattern”
  };
}

const SYMBOL_SET = new Set(PLANE_GROUPS.map((g) => g.symbol));
const B = (v: boolean) => (v ? '1' : '0');
const isOn = (s: string | null) => s === '1' || s === 'yes' || s === 'true';
/**
 * Number from the address (“0.25” or fraction “1/3”); missing, empty or outside [lo, hi]: null. For choices (step,
 * build, colour) and protective limits (coordinates); sliders: clampedNumber.
 */
function num_(s: string | null | undefined, lo: number, hi: number): number | null {
  if (s === null || s === undefined || String(s).trim() === '') return null;
  const m = String(s).trim().match(/^(-?\d+)\/(\d+)$/);
  const v = m ? Number(m[1]) / Number(m[2]) : Number(s);
  return Number.isFinite(v) && v >= lo && v <= hi ? v : null;
}
/**
 * Number from the address like num_(), but outside [lo, hi] set to the nearest valid value (shared guide §5.2);
 * missing, empty or not a number: null. For values on a continuous scale (sliders).
 */
function clampedNumber(s: string | null | undefined, lo: number, hi: number): number | null {
  const v = num_(s, -Infinity, Infinity);
  return v === null ? null : Math.min(hi, Math.max(lo, v));
}
const short = (v: number, n: number = 4) => String(Number(v.toFixed(n)));
/** b/a for the address. The metric is compared to 1e-9 (determination.ts): a rounded √3 would no longer be hexagonal. */
const ratio = (v: number) => String(Number(v.toPrecision(12)));
/**
 * Coordinate for the address: exact as a fraction if it is one with a small denominator (special positions such as 1/3
 * thus stay special on reloading), otherwise with six places.
 */
export function coordText(v: number) {
  for (let n = 1; n <= 12; n++) {
    const z = Math.round(v * n);
    if (Math.abs(v - z / n) < 1e-9) return n === 1 ? String(z) : `${z}/${n}`;
  }
  return short(v, 6);
}
/** System of a plane group (id is one of the 17 symbols). */
const systemOf = (id: string) => (PLANE_GROUPS.find((g) => g.symbol === id) as import('./plane-groups.ts').PlaneGroup).system;

/** Key of an explained element (derivation.ts), e.g. “4;1/2,1/2” or “m;1/4,0;0,1”. */
export const EXPLAIN_PATTERN = /^([2346];-?[\d/]+,-?[\d/]+|[mg];-?[\d/]+,-?[\d/]+;-?\d+,-?\d+)$/;

/** Limit for coordinates of the object and of drawn strokes (as in the link address). */
const COORD_LIMIT = 1e6;
const inBounds = (p: unknown) => numberPair(p) && (p as number[]).every((v) => Math.abs(v) <= COORD_LIMIT);

/**
 * The one check for link and storage (shared guide §5.2, crystallography-common#63): all fields with their
 * dependencies. Numbers on a continuous scale (sliders) outside their range are set to the nearest valid value;
 * everything else invalid becomes the start value, also integral choices (step, build-up) and coordinates beyond the
 * protective limit. fromStorage calls it for the storage of the browser, applyHash after reading the link address.
 * Changes z and returns it.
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
  if (typeof z.learn !== 'boolean' || z.unit > 0) z.learn = false;
  if (!Number.isInteger(z.lastUnit) || z.lastUnit < 0 || z.lastUnit > UNITS.length) z.lastUnit = s.lastUnit;
  if (!(typeof z.explain === 'string' && EXPLAIN_PATTERN.test(z.explain))) z.explain = null;
  if (!Number.isInteger(z.buildUp) || z.buildUp < 0 || z.buildUp > 20) z.buildUp = s.buildUp;
  if (!Number.isInteger(z.step) || z.step < 0 || z.step > STEP_LIMIT) z.step = s.step;
  // A chosen element exists only in “origin of the elements” (start value, not reinterpreted)
  if (!z.derivation) z.explain = null;
  // “Step by step”, build-up and “origin of the elements” exclude each other (one explanation, choice via panel A,
  // #162): two or three of them are invalid, all go to the start value (shared guide §5.2)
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
  // conditions of the asymmetric unit: numbers of the group, without duplicates, ascending
  const partCount = group(z.group).aeConditions.length;
  z.aeParts = Array.isArray(z.aeParts) ? [...new Set(z.aeParts.filter((i) => Number.isInteger(i) && i >= 0 && i < partCount))].sort((x, y) => x - y) : [];
  z.lattice = checkLattice(z.lattice);
  z.structure = checkStructure(z.structure) ?? structureStart();
  z.design = checkDesign(z.design) ?? designStart();
  return z;
}

/**
 * Lattice per system as in the link address: the free parameters of the system (FREE) in LATTICE_RANGE, the others on
 * the start value of the system (dependencies between the fields, e.g. γ = 90° in the rectangular system). Values
 * outside the range: nearest valid value; not a number or missing: start value (#96, shared guide §5.2).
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
 * State from the storage of the browser (JSON.parse of { v: STORAGE_VERSION, z }), checked with checkState like the
 * link address. Without a valid state the start state. Counterpart: storageState.
 */
export function fromStorage(stored: unknown): AppState {
  const z = startState();
  if (!isObject(stored) || stored.v !== STORAGE_VERSION || !isObject(stored.z)) return z;
  // only the fields of the state (no foreign keys, no __proto__)
  const g = stored.z;
  const target_ = ((z as unknown) as Record<string, unknown>);
  for (const k of Object.keys(z)) if (Object.hasOwn(g, k)) target_[k] = g[k];
  return checkState(z);
}

/**
 * Version of the storage format (shared guide §8): rises when the format changes; a state with another version is
 * discarded (start state). 2: field `warum` renamed to `herkunft`, `brechen` and `frei` dropped (v1.x had 1; decision
 * in docs/entscheidungen-bis-2026-12.md). 3: new mode “design a pattern” (field `entwurf`), the structure no longer
 * has `festeGruppe` (“keep symmetry” moved into the new mode). 4: zoom instead of magnifier in panel A (`zoomA`,
 * `ausschnitt` instead of `lupe`; #162). 5: English names of fields and values.
 */
export const STORAGE_VERSION = 5;

/** State for the storage of the browser (counterpart of fromStorage). */
export const storageState = (z: AppState) => ({ v: STORAGE_VERSION, z });

/** Switches in the address: key → field in the state. */
const TOGGLES: [string, ToggleField][] = [['el', 'elements'], ['obj', 'object'], ['au', 'au'], ['col', 'colors'], ['snap', 'snap'], ['pe', 'patternElements'], ['orbit', 'orbit'], ['fill', 'aeFill'], ['wall', 'wallpaper']];
/**
 * “Display” and snapping apply in all modes (concept “design a pattern”, step 3): the same fields of the state and the
 * same keys in the link; the other switches of TOGGLES belong only to “plane groups”.
 */
const COMMON_TOGGLES: [string, ToggleField][] = TOGGLES.filter(([k]) => ['col', 'pe', 'wall', 'fill', 'snap'].includes(k));

/**
 * Zoom of both panels in the link, the same in all modes (#162): `zoomA` (panel A), `zoomB` (pattern; before it
 * `zoom`, with a new name because panel A now has a zoom too). The centre of the section of panel A is only in
 * storage.
 */
function zoomHash(z: AppState, q: URLSearchParams) {
  const s = startState();
  if (z.zoomA !== s.zoomA) q.set('zoomA', short(z.zoomA, 3));
  if (z.zoomB !== s.zoomB) q.set('zoomB', short(z.zoomB, 3));
}
/**
 * Zoom from the link (counterpart of zoomHash). The centre of the section stays the stored one: the app cannot tell
 * opening a link from reloading, and on reloading the section should stay; zoomViewport keeps it within the whole
 * view.
 */
function readZoom(z: AppState, q: URLSearchParams) {
  const s = startState();
  z.zoomA = clampedNumber(q.get('zoomA'), ...ZOOM_A_RANGE) ?? s.zoomA;
  z.zoomB = clampedNumber(q.get('zoomB'), ...ZOOM_RANGE) ?? s.zoomB;
}

/**
 * Basis as text: motifs separated by “;”, each motif,colour,x,y,angle[,size][,m][,f]; “m”: mirrored (only for chiral
 * motifs, otherwise without effect and omitted), “f”: with joint (only for the brick).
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
/** Inverse of basisText; invalid entries are dropped. */
export function readBasis(text: string) {
  const out: BasisEntry[] = [];
  for (const part of String(text).split(';')) {
    const fields = part.split(',');
    // last fields “m” (mirrored) and “f” (with joint); without them not mirrored and without joint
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

/** Object with arbitrary fields (input from outside, fields not yet checked). */
export const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
/** Finite number in the range. */
export const inRange = (v: unknown, [lo, hi]: [number, number]): v is number => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
/** Finite number set to the range (nearest valid value, shared guide §5.2), otherwise null. */
export const clamped = (v: unknown, [lo, hi]: [number, number]) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
/** Circular angle in 0° to below 360° (shared guide §5.2). */
export const wrapAngle = (w: number) => { const r = ((w % 360) + 360) % 360; return r >= 360 ? 0 : r; };
/** Pair of finite numbers. */
export const numberPair = (p: unknown): p is Vec2 => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

/**
 * Check the basis from the storage of the browser: valid copies, at most BASIS_LIMIT (an entry counts with weight).
 * Unlike readBasis() the numbers stay unchanged (no rounding).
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
    // mirrored only if explicitly true and the motif is chiral (otherwise without effect)
    const mirror = e.mirror === true && chiral(motif);
    const joint = e.joint === true && hasJoint(motif);
    basis.push({ motif: motif, color: color, p: [p[0], p[1]], angle: degrees(wrapAngle(angle)), ...(size === undefined ? {} : { size: size }), ...(mirror ? { mirror: true } : {}), ...(joint ? { joint: true } : {}) });
  }
  return basis;
}

/**
 * Check the structure from the storage of the browser: valid copy or null.
 * @param st input from the storage of the browser, of unknown structure
 */
export function checkStructure(st: unknown): StructureState | null {
  if (!isObject(st) || !Array.isArray(st.basis)) return null;
  // as in the link (readHash): if ba or gamma is missing or not a number, 1 or 90° applies
  const ba = clamped(st.ba, STRUCTURE_RANGE.ba) ?? 1; const gamma = clamped(st.gamma, STRUCTURE_RANGE.gamma) ?? 90;
  const { preset } = st;
  const display = { elements: st.elements !== false, cell: st.cell !== false, au: st.au === true, bonds: st.bonds !== false };
  const fromPreset = typeof preset === 'string' && PRESETS.some((v) => v.id === preset) ? preset : STRUCTURE_START;
  return { preset: fromPreset, ba, gamma: degrees(gamma), basis: checkBasis(st.basis, 1), ...display };
}

/**
 * Check strokes from storage (not in the link): sequences of at least two points, all in the field, colour one of the
 * four atom types (otherwise the first); at most STROKE_LIMIT points, the oldest strokes are dropped first.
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
 * Check a design from storage or link: valid copy or null. Unknown group: null (the empty start design; do not
 * reinterpret, shared guide §5.2). A lattice that does not fit the system of the group becomes the start lattice of
 * the system (latticeForGroup: within the accuracy of the link the exact value of the system applies). The
 * representatives count with the multiplicity of the general position; surplus ones are dropped at the end.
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
 * Link address in the mode “lattice and basis”: always the preset (v=…), so that “Reset” after opening the link leads
 * to the right preset; if the structure deviates, lattice and basis written out in addition.
 */
function structureHash(z: AppState, q: URLSearchParams) {
  const st = z.structure; const s0 = structureStart();
  q.set('p', st.preset);
  if (!likePreset(st)) {
    q.set('ba', ratio(st.ba));
    q.set('gamma', short(st.gamma, 2));
    q.set('basis', basisText(st.basis));
  }
  for (const [k, f] of STRUCTURE_TOGGLES) if (st[f] !== s0[f]) q.set(k, B(st[f]));
  const s = startState();
  for (const [k, f] of COMMON_TOGGLES) if (z[f] !== s[f]) q.set(k, B(z[f]));
  zoomHash(z, q);
}

/**
 * Link address in the mode “design a pattern”: group (g), lattice (ba, gamma only where the system frees them and they
 * deviate from the start lattice), representatives (basis if there are any), displays (el, au, bind) and “display”.
 */
function designHash(z: AppState, q: URLSearchParams) {
  const en = z.design; const s0 = designStart(); const sys = systemOf(en.group); const start = LATTICE_START[sys];
  q.set('g', en.group);
  for (const k of FREE[sys]) if (Math.abs(en[k] - start[k]) > 1e-9) q.set(k, k === 'ba' ? ratio(en[k]) : short(en[k], 2));
  if (en.basis.length) q.set('basis', basisText(en.basis));
  if (en.elements !== s0.elements) q.set('el', B(en.elements));
  if (en.au !== s0.au) q.set('au', B(en.au));
  if (en.bonds !== s0.bonds) q.set('bonds', B(en.bonds));
  const s = startState();
  for (const [k, f] of COMMON_TOGGLES) if (z[f] !== s[f]) q.set(k, B(z[f]));
  zoomHash(z, q);
}

/** Link address (hash) for the state. */
export function hashOf(z: AppState) {
  const s = startState();
  const q = new URLSearchParams();
  q.set('m', z.mode);
  if (z.unit) q.set('u', String(z.unit));
  else if (z.learn) q.set('learn', '1');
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
  // readable: fractions (x=1/3) and element keys (explain=m;1/4,0;0,1)
  return '#' + q.toString().replace(/%2F/g, '/').replace(/%3B/g, ';').replace(/%2C/g, ',');
}

/** Reads the link address into z (without the shared check). */
function readHash(z: AppState, hash: string): boolean {
  const q = new URLSearchParams(String(hash).replace(/^#/, ''));
  if (!q.has('m')) {
    // “#learn=1” without a mode names the area and no state: the stored state stays
    if (!isOn(q.get('learn'))) return false;
    z.unit = 0; z.learn = true;
    return true;
  }
  const s = startState();
  // Structure and design are kept when a link is opened (the link of the other mode does not change them); the strokes
  // of the design are not in the link and are also kept in the design (below)
  // likewise the section of panel A (not in the link, readZoom) and the unit opened last
  Object.assign(z, s, { lattice: JSON.parse(JSON.stringify(z.lattice ?? s.lattice)), structure: z.structure ?? s.structure, design: z.design ?? s.design, viewport: z.viewport ?? s.viewport, lastUnit: z.lastUnit ?? s.lastUnit });
  const e = num_(q.get('u'), 1, UNITS.length);
  z.unit = e !== null && Number.isInteger(e) ? e : s.unit;
  z.learn = !z.unit && isOn(q.get('learn'));
  if (q.get('m') === 'group') z.mode = 'group';
  if (q.get('m') === 'structure') {
    // mode “lattice and basis”: preset, on it lattice and basis from the link
    z.mode = 'structure';
    const st = structureStart(PRESETS.some((v) => v.id === q.get('p')) ? (q.get('p') as string) : STRUCTURE_START);
    if (q.has('basis')) {
      st.basis = readBasis((q.get('basis') as string));
      st.ba = clampedNumber(q.get('ba'), ...STRUCTURE_RANGE.ba) ?? 1;
      st.gamma = degrees(clampedNumber(q.get('gamma'), ...STRUCTURE_RANGE.gamma) ?? 90);
    }
    for (const [k, f] of STRUCTURE_TOGGLES) if (q.has(k)) st[f] = isOn(q.get(k));
    for (const [k, f] of COMMON_TOGGLES) if (q.has(k)) z[f] = isOn(q.get(k));
    z.structure = st;
    readZoom(z, q);
    return true;
  }
  if (q.get('m') === 'design') {
    // mode “design a pattern”: group, on it lattice and representatives from the link; checked in checkDesign (via
    // checkState): an unknown group or a lattice that does not fit the system give the start value
    z.mode = 'design';
    const sym = q.get('g');
    const known = sym !== null && SYMBOL_SET.has(sym);
    const en = designStart(known ? sym : DESIGN_START);
    if (known) { // unknown or missing group: the empty start design, as in storage (do not reinterpret)
      en.ba = clampedNumber(q.get('ba'), ...STRUCTURE_RANGE.ba) ?? en.ba;
      en.gamma = degrees(clampedNumber(q.get('gamma'), ...STRUCTURE_RANGE.gamma) ?? en.gamma);
      if (q.has('basis')) en.basis = readBasis((q.get('basis') as string)).slice(0, Math.floor(BASIS_LIMIT / orbitWeight(en.group)));
      if (q.has('el')) en.elements = isOn(q.get('el'));
      if (q.has('au')) en.au = isOn(q.get('au'));
      if (q.has('bonds')) en.bonds = isOn(q.get('bonds'));
    }
    for (const [k, f] of COMMON_TOGGLES) if (q.has(k)) z[f] = isOn(q.get(k));
    en.strokes = checkStrokes(z.design?.strokes);
    z.design = en;
    readZoom(z, q);
    return true;
  }
  const g = q.get('g');
  if (g !== null && SYMBOL_SET.has(g)) z.group = g;
  // coordinates individually: a missing one keeps its start value
  const x = num_(q.get('x'), -1e6, 1e6); const y = num_(q.get('y'), -1e6, 1e6);
  z.point = [x ?? s.point[0], y ?? s.point[1]];
  for (const [k, f] of TOGGLES) if (q.has(k)) z[f] = isOn(q.get(k));
  if (q.get('cells') === '2') z.cells = 2;
  readZoom(z, q);
  z.objectSize = clampedNumber(q.get('os'), ...OBJECT_RANGE) ?? s.objectSize;
  const form = q.get('form');
  if (form !== null && SHAPES.includes(form)) z.form = form;
  if (q.has('derivation')) z.derivation = isOn(q.get('derivation'));
  const explain = q.get('explain');
  if (explain && EXPLAIN_PATTERN.test(explain)) z.explain = explain;
  const buildUp = num_(q.get('build'), 0, 20);
  if (buildUp !== null && Number.isInteger(buildUp)) z.buildUp = buildUp;
  const step = num_(q.get('step'), 0, STEP_LIMIT);
  if (step !== null && Number.isInteger(step)) z.step = step;
  // conditions of the asymmetric unit: at most as many as the group has
  const aet = q.get('aup');
  if (aet && /^\d(,\d)*$/.test(aet)) {
    const partCount = group(z.group).aeConditions.length;
    z.aeParts = [...new Set(aet.split(',').map(Number))].filter((i) => i < partCount).sort((a, b) => a - b);
  }
  const sys = systemOf(z.group);
  z.lattice[sys] = { ...LATTICE_START[sys] };
  for (const k of FREE[sys]) {
    const v = clampedNumber(q.get(k), ...LATTICE_RANGE[k]);
    if (v !== null) z.lattice[sys][k] = degrees(v); // ba or gamma; degrees() only marks
  }
  return true;
}

/**
 * Apply a link address to a state. Unknown or invalid values are ignored (the start value stays). Returns false if the
 * hash contains neither a mode nor “learn=1”.
 */
export function applyHash(z: AppState, hash: string) {
  if (!readHash(z, hash)) return false;
  checkState(z); // the same check as for storage, also for dependencies between fields
  return true;
}
