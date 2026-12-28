// Images of the quiz from the code of the app: an image spec is a link address of the app (“#m=group&g=p4mm”, panel A) or
// the same with “B” in front (“B#m=group&g=p4mm”, panel B, the pattern). “@1.8” at the end fixes the size of the symbols
// (“#m=group&g=p4mm&obj=0@1.8”). Sketches from the notes that do not exist in the app are called “sketch:…” (SKETCHES).
// The page (quiz.ts) and the Moodle export (tools/moodle-export.ts) draw the same images with it.

import { startState, applyHash } from './state.ts';
import { panelA, panelB } from './drawing.ts';
import { structurePanelA, structurePanelB, fixedDetermination } from './structure.ts';
import { writtenOut } from './orbits.ts';
import { triangle3m, pointGroup, tile } from './sketches.ts';

import type { Colors } from './drawing.ts';
import type { ImageOptions } from 'crystallography-shared/js/quiz-core.ts';

/** Sketches from the notes (viewBox 520 × 400, tile 520 × 520): drawing, height of its centre and magnification
 * (default K_SKETCH); centred in the quiz image. */
const SKETCHES: Record<string, [(f: Colors) => string, number, number?]> = {
  '3m': [triangle3m, 190],
  '2mm': [(f) => pointGroup('2mm', f), 200],
  '4mm': [(f) => pointGroup('4mm', f), 200],
  '6mm': [(f) => pointGroup('6mm', f), 200],
  'tile-p2': [(f) => tile('p2', f, false), 260, 1],
};

/** Colours from CSS variables ({ paper: '#fff', …, dir1, dir2, dir3, fc0 … fc5 }) in the form of the panels. */
export const colorsOff = (v: Record<string, string>): Colors & { fc: string[] } => ({
  paper: v.paper, ink: v.ink, muted: v.muted, line: v.line, field: v.field, accent: v.accent, accent2: v.accent2,
  upper: v.upper, crystal: v.crystal, dir: [v.dir1, v.dir2, v.dir3], fc3: v.fc3, fc4: v.fc4,
  fc: [0, 1, 2, 3, 4, 5].map((i) => v[`fc${i}`]),
});

/** Size of the symbols: question image panel A, answer image panel A, pattern (panel B, also flags), sketches. In panel
 * A the flag follows the lattice (objectScale in drawing.ts). */
export const K_QUESTION = 1.8;
export const K_ANSWER = 2;
export const K_PATTERN = 1.15;
const K_SKETCH = 1.25;

/**
 * Image spec → { panel: 'a' | 'b', hash, k } or { sketch } (k: size of the symbols or null).
 */
export function decompose(spec: string): { sketch: string, hash: string, panel?: undefined, k?: undefined } | { panel: 'a' | 'b', hash: string, k: number | null, sketch?: undefined } {
  if (spec.startsWith('sketch:')) return { sketch: spec.slice(7), hash: '' };
  const [rest, large] = spec.split('@');
  const b = rest.startsWith('B#');
  return { panel: b ? 'b' : 'a', hash: b ? rest.slice(1) : rest, k: large ? Number(large) : null };
}

/** Does the sketch exist? */
export const isSketch = (name: string) => Object.hasOwn(SKETCHES, name);

/** Link address of the app for an image spec (for “Open in the app”; empty for sketches). */
export const appUrl = (spec: string) => decompose(spec).hash;

/**
 * Content of an SVG (viewBox 0 0 520 520) for an image spec. opt.small: answer image, larger symbols. Returns null if
 * the link address contains no mode.
 */
export function imageContent(spec: string, f: Colors, opt: ImageOptions = {}): string | null {
  const { panel: panel, hash, k: large, sketch } = decompose(spec);
  if (sketch) {
    if (!isSketch(sketch)) return null;
    const [drawIt, centre, k = K_SKETCH] = SKETCHES[sketch];
    return `<rect width="520" height="520" fill="${f.paper}"/><g transform="translate(260 260) scale(${k}) translate(-260 -${centre})">${drawIt(f)}</g>`;
  }
  const z = startState();
  if (!applyHash(z, hash)) return null;
  if (z.mode === 'structure') {
    const st = z.structure;
    const a = structurePanelA(st, { elements: st.elements, cell: st.cell, au: st.au, bonds: st.bonds, colors: false, k: large ?? K_QUESTION }, f);
    return panel === 'b' ? structurePanelB(st, f, a.result, z.zoomB).svg : a.svg;
  }
  if (z.mode === 'design') {
    const st = { ...writtenOut(z.design), bonds: false }; // the orbits of the representatives written out, as in the app
    const r = fixedDetermination(z.design);
    const a = structurePanelA(st, { elements: z.design.elements, cell: true, au: z.design.au, bonds: false, colors: false, k: large ?? K_QUESTION }, f, null, null, r);
    return panel === 'b' ? structurePanelB(st, f, r, z.zoomB, { cell: !z.wallpaper, monochrome: z.wallpaper, directionColors: z.colors, fill: z.aeFill }).svg : a.svg;
  }
  // Panel A: symbols equally large in all question images (K_QUESTION), larger in answer images; the flag in the same
  // ratio to the cell as in the app. Panel B (pattern): own, smaller size for symbols and flags, so that the flags do
  // not cover each other
  if (panel === 'b') return panelB(z.group, z, f, { k: large ?? K_PATTERN }).svg;
  return panelA(z.group, z, f, { k: large ?? (opt.small ? K_ANSWER : K_QUESTION) }).svg;
}
