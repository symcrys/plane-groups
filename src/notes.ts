// Notes of the app “Symmetry in the Plane”: draws the figures with the code of the app. A figure of the app is
// described by its link address (data-app="#m=…"); from it state.ts and drawing.ts or structure.ts create exactly the
// panel that the app shows for this address (data-panel="a" or "b"). In addition there are some sketches that do not
// exist in the app (data-kind “lattice”, “cells”, “coord”). Table of contents, app links and overbars come from
// @symcrys/app-kit js/notes-core.

import { initLanguage, t } from '@symcrys/app-kit/js/language.js';
import { initPortalLink } from '@symcrys/app-kit/js/portal.js';
import { initPhone } from '@symcrys/app-kit/js/phone.js';
import { initTheme, onThemeChange } from '@symcrys/app-kit/js/theme.js';
import { appLink, toc, overbars, sections } from '@symcrys/app-kit/js/notes-core.js';
import { insertVersion, offline, elements } from '@symcrys/app-kit/js/page.js';
import { VERSION } from './version.ts';
import { startState, applyHash } from './state.ts';
import { panelA, panelB, metric, cart, view, f2, pt, degrees } from './drawing.ts';
import { structurePanelA, structurePanelB, motifSVG, motifColors, fixedDetermination } from './structure.ts';
import { writtenOut } from './orbits.ts';
import { MOTIFS } from './motifs.ts';
import { arrowHead, line, text, SERIF, SANS, triangle3m, pointGroup, tile, flowchart } from './sketches.ts';
import { FLOWCHART, KEY_QUESTIONS } from './determine.ts';
import { group, applyTo, kind, elements as symmetryElements } from './symmetry.ts';

import type { Vec2 } from '@symcrys/app-kit/js/types.js';
import type { View, Colors, Box } from './drawing.ts';
/** Colours of the panels with the form colours --fc0 … --fc5. */
export type NotesColors = Colors & { fc: string[] };

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
const colors = (): NotesColors => ({
  paper: css('paper'), ink: css('ink'), muted: css('muted'), line: css('line'), field: css('field'), accent: css('accent'), accent2: css('accent2'),
  upper: css('upper'), crystal: css('crystal'), dir: [css('dir1'), css('dir2'), css('dir3')],
  fc3: css('fc3'), fc4: css('fc4'), fc: [0, 1, 2, 3, 4, 5].map((i) => css(`fc${i}`)),
});

/** State of the app for a link address. */
function stateOf(hash: string) {
  const z = startState();
  applyHash(z, hash);
  return z;
}

/**
 * Size of the symbols in the notes (in the pattern also of the flags; in panel A they follow the lattice). The app
 * draws them for a panel of about 520 px; in the notes a figure is often only half or a third as wide, and the symbols
 * would be tiny next to the cell. They therefore grow with the number of columns of the figure row (data-large fixes
 * the value for one figure). Patterns (panel B) are denser, there somewhat less.
 */
function symbolSize(fig: HTMLElement, panelB: boolean) {
  if (fig.dataset.large) return Number(fig.dataset.large);
  const row_ = fig.parentElement?.classList;
  const k = row_?.contains('fig-row3') ? 2.3 : row_?.contains('fig-grid5') ? 1.9 : row_?.contains('fig-row') ? 1.5 : 1.4;
  return panelB ? 1 + (k - 1) * 0.5 : k;
}

/** Panel A or B of the app for its link address (data-app). */
function appPanel(fig: HTMLElement, f: Colors) {
  const app = (fig.dataset.app as string);
  const z = stateOf(app);
  const b = fig.dataset.panel === 'b';
  if (z.mode === 'structure') {
    const st = z.structure;
    const a = structurePanelA(st, { elements: st.elements, cell: st.cell, au: st.au, bonds: st.bonds, colors: false }, f);
    // data-cell="0": without conventional cell; data-elements="1": symmetry elements in the pattern (ch. 8)
    return b ? structurePanelB(st, f, a.result, z.zoomB, { cell: fig.dataset.cell !== '0', elements: fig.dataset.elements === '1' }).svg : a.svg;
  }
  if (z.mode === 'design') {
    const st = { ...writtenOut(z.design), bonds: false }; // the orbits of the representatives written out, as in the app
    const r = fixedDetermination(z.design);
    const a = structurePanelA(st, { elements: z.design.elements, cell: true, au: z.design.au, bonds: false, colors: false }, f, null, null, r);
    // wallpaper (tap=1) without cell and single-coloured as in the app; the elements only with data-elements="1" (also
    // above the wallpaper)
    return b ? structurePanelB(st, f, r, z.zoomB, { cell: fig.dataset.cell !== '0' && !z.wallpaper, elements: fig.dataset.elements === '1', directionColors: z.colors, fill: z.aeFill, monochrome: z.wallpaper }).svg : a.svg;
  }
  // with the size of the object (os) in the address the figure shows exactly what the app shows
  const k = /[#&]os=/.test(app) ? 1 : symbolSize(fig, b);
  return b ? panelB(z.group, z, f, { k }).svg : panelA(z.group, z, f, { k }).svg;
}

// ------------------------------------------------------------------ sketches
/** lattice points in the region [lo, hi]² as circles. */
function points(A: View, lo: number, hi: number, f: Colors, r: number = 4.2) {
  const out = [];
  for (let u = lo; u <= hi; u++) for (let v = lo; v <= hi; v++) {
    const q = A.toImage([u, v]);
    if (q[0] > -10 && q[0] < 530 && q[1] > -10 && q[1] < 530) out.push(`<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${r}" fill="${f.ink}"/>`);
  }
  return out.join('');
}

/** label next to the middle of a segment, offset by d pixels perpendicular to it. */
function sideways(p: Vec2, q: Vec2, d: number): Vec2 {
  const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; const v = [q[0] - p[0], q[1] - p[1]]; const l = Math.hypot(...v) || 1;
  return [m[0] - (d * v[1]) / l, m[1] + (d * v[0]) / l];
}

/**
 * lattice with lattice vectors a, b, angle γ and a lattice translation t = 2a + b (data-metric="b/a,γ").
 */
function latticeSketch(fig: HTMLElement, f: NotesColors) {
  const [ba, gamma] = (fig.dataset.metric || '1.25,105').split(',').map(Number);
  const M = metric({ ba, gamma: degrees(gamma) });
  const corners = ([[-1.3, -1.3], [3.3, -1.3], [-1.3, 2.6], [3.3, 2.6]] as Vec2[]).map((p) => cart(M, p));
  const A = view(M, [Math.min(...corners.map((c) => c[0])), Math.min(...corners.map((c) => c[1])), Math.max(...corners.map((c) => c[0])), Math.max(...corners.map((c) => c[1]))], 520, 10);
  const o = A.toImage([0, 0]); const pa = A.toImage([1, 0]); const pb = A.toImage([0, 1]); const pt2 = A.toImage([2, 1]);
  const svg = [`<defs>${arrowHead('pa', f.accent)}${arrowHead('pt', f.accent2)}</defs>`, `<rect width="520" height="520" fill="${f.paper}"/>`,
    points(A, -4, 6, f),
    line(o, pt2, `stroke="${f.accent2}" stroke-width="2.4" marker-end="url(#pt)"`),
    line(o, pa, `stroke="${f.accent}" stroke-width="3" marker-end="url(#pa)"`),
    line(o, pb, `stroke="${f.accent}" stroke-width="3" marker-end="url(#pa)"`),
  ];
  // angle γ between a and b
  const r = 34; const wa = Math.atan2(pa[1] - o[1], pa[0] - o[0]); const wb = Math.atan2(pb[1] - o[1], pb[0] - o[0]);
  const arc = (w: number): Vec2 => [o[0] + r * Math.cos(w), o[1] + r * Math.sin(w)];
  const s = arc(wa); const e = arc(wb); const mw = (wa + wb) / 2;
  svg.push(`<path d="M${f2(s[0])} ${f2(s[1])} A${r} ${r} 0 0 ${wb > wa ? 1 : 0} ${f2(e[0])} ${f2(e[1])}" fill="none" stroke="${f.muted}" stroke-width="1.4"/>`);
  svg.push(text([o[0] + 52 * Math.cos(mw), o[1] + 52 * Math.sin(mw) + 6], 'γ', `${SERIF} font-size="20" fill="${f.ink}" text-anchor="middle"`));
  svg.push(text(sideways(o, pa, 16), 'a', `${SERIF} font-weight="600" font-size="22" fill="${f.accent}" text-anchor="middle" dominant-baseline="middle"`));
  svg.push(text(sideways(o, pb, -16), 'b', `${SERIF} font-weight="600" font-size="22" fill="${f.accent}" text-anchor="middle" dominant-baseline="middle"`));
  svg.push(text(sideways([(o[0] + pt2[0]) / 2, (o[1] + pt2[1]) / 2], pt2, 52), '<tspan font-style="italic">t</tspan> = 2<tspan font-style="italic">a</tspan> + <tspan font-style="italic">b</tspan>', `font-family="Source Serif 4, serif" font-size="20" fill="${f.accent2}" text-anchor="middle" dominant-baseline="middle"`));
  return svg.join('');
}

/**
 * Possible unit cells in a lattice: three primitive ones (I–III) of equal area and a non-primitive one (IV) with
 * double area.
 */
function cellsSketch(fig: HTMLElement, f: NotesColors) {
  const M = metric({ ba: 1.25, gamma: degrees(105) });
  const A = view(M, [cart(M, [0, 0]), cart(M, [5, 5]), cart(M, [0, 5]), cart(M, [5, 0])].reduce((b, c) => [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[0]), Math.max(b[3], c[1])], ([Infinity, Infinity, -Infinity, -Infinity] as Box)), 520, 30);
  const cells: { name: string, o: Vec2, a: Vec2, b: Vec2, color: string }[] = [
    { name: 'I', o: [0.0, 0.0], a: [1, 0], b: [0, 1], color: f.accent },
    { name: 'II', o: [0, 2], a: [1, 0], b: [1, 1], color: f.fc[1] },
    { name: 'III', o: [3, 1], a: [1, -1], b: [0, 1], color: f.fc[2] },
    { name: 'IV', o: [3, 3], a: [1, 1], b: [-1, 1], color: f.fc[4] },
  ];
  const svg = [`<rect width="520" height="520" fill="${f.paper}"/>`];
  for (const z of cells) {
    const e: Vec2[] = [z.o, [z.o[0] + z.a[0], z.o[1] + z.a[1]], [z.o[0] + z.a[0] + z.b[0], z.o[1] + z.a[1] + z.b[1]], [z.o[0] + z.b[0], z.o[1] + z.b[1]]];
    const q = e.map((p) => A.toImage(p));
    svg.push(`<polygon points="${q.map(pt).join(' ')}" fill="${z.color}" fill-opacity="0.16" stroke="${z.color}" stroke-width="2.4" stroke-linejoin="round"/>`);
    const m = A.toImage([z.o[0] + (z.a[0] + z.b[0]) / 2, z.o[1] + (z.a[1] + z.b[1]) / 2]);
    // name not on a lattice point (cell IV has one in the middle); halo in the paper colour, because the colour misses
    // 4.5 : 1 on the tint of the cell (shared guide §5.4, #114)
    svg.push(text([m[0], m[1] + (z.name === 'IV' ? -22 : 0)], z.name, `${SANS} font-weight="600" font-size="19" fill="${z.color}" stroke="${f.paper}" stroke-width="5" stroke-linejoin="round" paint-order="stroke" text-anchor="middle" dominant-baseline="middle"`));
  }
  svg.push(points(A, -1, 6, f));
  return svg.join('');
}

/**
 * Fractional coordinates: the same point P = x a + y b in a lattice (data-metric="b/a,γ"), with the parts x a and y b
 * (data-point="x,y").
 */
function coordSketch(fig: HTMLElement, f: NotesColors) {
  const [ba, gamma] = (fig.dataset.metric || '1,90').split(',').map(Number);
  const [x, y] = (fig.dataset.point || '0.75,0.3333333').split(',').map(Number);
  const M = metric({ ba, gamma: degrees(gamma) });
  const corners = ([[-0.12, -0.12], [1.12, 1.12], [-0.12, 1.12], [1.12, -0.12]] as Vec2[]).map((p) => cart(M, p));
  const A = view(M, [Math.min(...corners.map((c) => c[0])), Math.min(...corners.map((c) => c[1])), Math.max(...corners.map((c) => c[0])), Math.max(...corners.map((c) => c[1]))], 520, 30);
  const o = A.toImage([0, 0]); const P = A.toImage([x, y]); const X = A.toImage([x, 0]);
  const cell = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Vec2[]).map((p) => pt(A.toImage(p))).join(' ');
  const svg = [`<defs>${arrowHead(`ka${fig.dataset.no}`, f.accent)}${arrowHead(`kx${fig.dataset.no}`, f.fc[1])}</defs>`,
    `<rect width="520" height="520" fill="${f.paper}"/>`,
    `<polygon points="${cell}" fill="${f.crystal}" fill-opacity="0.35" stroke="${f.field}" stroke-width="1.4"/>`];
  // auxiliary lines: grid lines in steps of 1/4 (thin)
  for (let k = 1; k < 4; k++) {
    svg.push(line(A.toImage([k / 4, 0]), A.toImage([k / 4, 1]), `stroke="${f.line}" stroke-width="0.8" stroke-dasharray="3 3"`));
    svg.push(line(A.toImage([0, k / 4]), A.toImage([1, k / 4]), `stroke="${f.line}" stroke-width="0.8" stroke-dasharray="3 3"`));
  }
  svg.push(line(o, A.toImage([1, 0]), `stroke="${f.accent}" stroke-width="2.6" marker-end="url(#ka${fig.dataset.no})"`));
  svg.push(line(o, A.toImage([0, 1]), `stroke="${f.accent}" stroke-width="2.6" marker-end="url(#ka${fig.dataset.no})"`));
  svg.push(line(o, X, `stroke="${f.fc[1]}" stroke-width="3.2" marker-end="url(#kx${fig.dataset.no})"`));
  svg.push(line(X, P, `stroke="${f.fc[1]}" stroke-width="3.2" marker-end="url(#kx${fig.dataset.no})"`));
  svg.push(points(A, 0, 1, f, 4.6));
  svg.push(`<circle cx="${f2(P[0])}" cy="${f2(P[1])}" r="7" fill="${f.accent2}" stroke="${f.paper}" stroke-width="1.5"/>`);
  svg.push(text([P[0] + 14, P[1] - 12], 'P', `${SERIF} font-size="22" fill="${f.accent2}"`));
  svg.push(text(sideways(o, A.toImage([1, 0]), 18), 'a', `${SERIF} font-weight="600" font-size="22" fill="${f.accent}" text-anchor="middle" dominant-baseline="middle"`));
  svg.push(text(sideways(o, A.toImage([0, 1]), -18), 'b', `${SERIF} font-weight="600" font-size="22" fill="${f.accent}" text-anchor="middle" dominant-baseline="middle"`));
  svg.push(text(sideways(o, X, -18), fig.dataset.xa || '¾ <tspan font-style="italic">a</tspan>', `font-family="Source Serif 4, serif" font-size="19" fill="${f.fc[1]}" text-anchor="middle" dominant-baseline="middle"`));
  svg.push(text(sideways(X, P, 18), fig.dataset.yb || '⅓ <tspan font-style="italic">b</tspan>', `font-family="Source Serif 4, serif" font-size="19" fill="${f.fc[1]}" text-anchor="middle" dominant-baseline="middle"`));
  return svg.join('');
}

/**
 * A 5-fold rotation point generates a regular pentagon from one point; the parallel segments II–V and III–IV have the
 * length ratio 1.618 (after Borchardt-Ott & Sowa Fig. 6.8a).
 */
function fiveSketch(fig: HTMLElement, f: NotesColors) {
  const m: Vec2 = [260, 270]; const r = 175;
  const p = Array.from({ length: 5 }, (_, k) => { const w = ((-90 + 72 * k) * Math.PI) / 180; return ([m[0] + r * Math.cos(w), m[1] + r * Math.sin(w)] as Vec2); });
  const names = ['I', 'II', 'III', 'IV', 'V'];
  const svg = [`<rect width="520" height="520" fill="${f.paper}"/>`];
  svg.push(`<polygon points="${p.map(pt).join(' ')}" fill="none" stroke="${f.field}" stroke-width="1.2"/>`);
  svg.push(line(p[1], p[4], `stroke="${f.accent}" stroke-width="3"`));
  svg.push(line(p[2], p[3], `stroke="${f.fc[1]}" stroke-width="3"`));
  // rotation point in the middle (pentagon, filled) and arrow of the rotation by 72°
  const fz = Array.from({ length: 5 }, (_, k) => { const w = ((-90 + 72 * k) * Math.PI) / 180; return ([m[0] + 11 * Math.cos(w), m[1] + 11 * Math.sin(w)] as Vec2); });
  svg.push(`<polygon points="${fz.map(pt).join(' ')}" fill="${f.ink}"/>`);
  p.forEach((q, k) => {
    svg.push(`<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="7" fill="${f.ink}"/>`);
    const d = [q[0] - m[0], q[1] - m[1]]; const l = Math.hypot(...d);
    svg.push(text([q[0] + (26 * d[0]) / l, q[1] + (26 * d[1]) / l + 6], names[k], `font-family="Source Serif 4, serif" font-size="20" fill="${f.ink}" text-anchor="middle"`));
  });
  svg.push(text([m[0], (p[1][1] + p[4][1]) / 2 - 12], t('1,618', '1.618'), `${SANS} font-size="17" fill="${f.accent}" text-anchor="middle"`));
  svg.push(text([m[0], p[2][1] - 12], '1', `${SANS} font-size="17" fill="${f.fc[1]}" text-anchor="middle"`));
  return svg.join('');
}

/**
 * The motifs of the app with their own symmetry (point group of the plane), ordered like the 10 point groups: 1, 2, m,
 * 2mm, 3, 3m, 4, 4mm, 6, 6mm.
 */
function motifSketch(fig: HTMLElement, f: NotesColors) {
  const list = ['flag', 'w2', 'triangle', 'island', 'w3', 'triangle3', 'w4', 'square', 'w6', 'hexagon'];
  const M = metric({ ba: 1, gamma: degrees(90) }); // a downwards, b to the right: rows along a
  const A = view(M, [0, 0, 5, 2], 520, 6);
  const color = motifColors(f)[0];
  const svg = [`<rect width="520" height="520" fill="${f.paper}"/>`];
  list.forEach((id, k) => {
    const p: Vec2 = [Math.floor(k / 5) + 0.42, (k % 5) + 0.5];
    const size = id === 'island' ? 0.34 : 0.27;
    // the flag lies with its foot on the position and protrudes 2 units upwards: one unit lower, so that it stays
    // centred
    const pm: Vec2 = id === 'flag' ? [p[0] + size, p[1]] : p;
    svg.push(motifSVG({ motif: id, color: 0, p: pm, angle: degrees(0), size: size }, pm, A, M, color, f.paper));
    const t = A.toImage([p[0] + 0.43, p[1]]);
    const sym = MOTIFS[id].symmetry.replace(/m/g, '<tspan font-style="italic">m</tspan>');
    svg.push(text(t, sym, `font-family="Source Serif 4, serif" font-size="22" fill="${f.ink}" text-anchor="middle"`));
  });
  return svg.join('');
}

/**
 * Footprints (ch. 4, after Hoffmann Fig. 4.7–4.9): hopping on one leg (translation), jumping with both legs (mirror
 * line along the walking direction), walking (glide line). Walking direction to the right; the right foot is at the
 * bottom.
 */
function trailsSketch(fig: HTMLElement, f: NotesColors) {
  // foot with toes towards +x; right: big toe on the inside (towards −y), left mirrored
  const foot = (x: number, y: number, right_: boolean) => {
    const s = right_ ? 1 : -1;
    const sole = `M-16 0 C-16 ${-5.5 * s} -10 ${-6.5 * s} -4 ${-5 * s} C2 ${-4 * s} 7 ${-8 * s} 12 ${-6 * s} C15 ${-4.5 * s} 15 ${4 * s} 12 ${7 * s} C8 ${10 * s} 0 ${8 * s} -5 ${6 * s} C-11 ${5 * s} -16 ${5 * s} -16 0 Z`;
    const toes = [[18.5, -4.6, 3.4], [19.3, 0.4, 2.3], [18.2, 4.2, 2], [16.4, 7.2, 1.8], [14, 9.6, 1.5]]
      .map(([zx, zy, r]) => `<circle cx="${zx}" cy="${zy * s}" r="${r}"/>`).join('');
    return `<g transform="translate(${x} ${y})" fill="${f.ink}" opacity="0.85"><path d="${sole}"/>${toes}</g>`;
  };
  const x0 = 120; const step = 96; const n = 4;
  const rows: { y: number, name: string, sym: string, feet: (i: number) => string[] }[] = [
    { y: 70, name: t('auf einem Bein hüpfen', 'hop on one leg'), sym: 't', feet: (i) => [foot(x0 + i * step, 70, true)] },
    { y: 190, name: t('mit beiden Beinen springen', 'jump with both legs'), sym: 'm', feet: (i) => [foot(x0 + i * step, 172, false), foot(x0 + i * step, 208, true)] },
    { y: 310, name: t('gehen', 'walk'), sym: 'g', feet: (i) => [foot(x0 + i * step, 292, false), foot(x0 + i * step + step / 2, 328, true)] },
  ];
  const svg = [`<rect width="520" height="380" fill="${f.paper}"/>`, `<defs>${arrowHead('sp-pf', f.accent)}</defs>`];
  for (const z of rows) {
    svg.push(text([12, z.y - 36], z.name, `${SANS} font-size="15" fill="${f.muted}"`));
    for (let i = 0; i < n; i++) svg.push(...z.feet(i));
    if (z.sym === 'm') svg.push(line([x0 - 40, z.y], [x0 + (n - 1) * step + 40, z.y], `stroke="${f.accent}" stroke-width="2.4"`));
    if (z.sym === 'g') svg.push(line([x0 - 40, z.y], [x0 + (n - 1) * step + step / 2 + 40, z.y], `stroke="${f.accent}" stroke-width="2.4" stroke-dasharray="9 6"`));
    svg.push(text([28, z.y + 7], z.sym, `${SERIF} font-size="24" fill="${f.accent}"`));
  }
  // translation t in the first row, glide component t/2 in the third
  const arrow = (y: number, x1: number, x2: number, label: string) => line([x1, y], [x2, y], `stroke="${f.accent}" stroke-width="1.8" marker-end="url(#sp-pf)"`)
    + text([(x1 + x2) / 2, y - 7], label, `${SERIF} font-size="18" fill="${f.accent}" text-anchor="middle"`);
  svg.push(arrow(100, x0 - 15, x0 + step - 15, 't'));
  svg.push(arrow(358, x0 - 15, x0 + step / 2 - 15, 't/2'));
  return svg.join('');
}

/**
 * Features after Conway (ch. 9) on an ornament pattern: the wallpaper of the app with its symmetry elements (data-app
 * as for a figure of the app, mode “design a pattern” with tap=1; the sketch draws the elements itself), above it the
 * features as in Conway: all marks in one colour (accent2), because the motifs are blue already. data-variant: '4*2'
 * (p4gm), '*x' (cm) or 'o' (p1).
 */
function conwaySketch(fig: HTMLElement, f: NotesColors) {
  const z = stateOf((fig.dataset.app as string));
  const en = z.design;
  // the pattern of the mode “design a pattern” as wallpaper, with the symmetry elements above it (the app locks them
  // for the wallpaper)
  const r = structurePanelB({ ...writtenOut(en), bonds: false }, f, fixedDetermination(en), z.zoomB, { cell: false, elements: true, directionColors: false, monochrome: z.wallpaper });
  const A = r.view;
  const representative = en.basis[0].p; // position of the motif whose images form the pattern
                                        // one mark colour, clearly different from the blue of the motifs
  const color = f.accent2;
  type Vec2 = import('@symcrys/app-kit/js/types.js').Vec2;
  const image = (p: Vec2) => A.toImage(p);
  /** Label with a halo in the paper colour. @param b image point */
  const font = (b: Vec2, t: string) => `<text x="${f2(b[0])}" y="${f2(b[1])}" font-family="IBM Plex Sans, sans-serif" font-size="38" font-weight="700" fill="${color}" stroke="${f.paper}" stroke-width="7" paint-order="stroke" text-anchor="middle" dominant-baseline="middle">${t}</text>`;
  /** Ring around a point with a label top right. */
  const ring = (p: Vec2, t: string) => { const b = image(p); return `<circle cx="${f2(b[0])}" cy="${f2(b[1])}" r="16" fill="none" stroke="${color}" stroke-width="3.5"/>${font([b[0] + 30, b[1] - 24], t)}`; };
  /** Point (motif as start or end of a path). */
  const point = (p: Vec2) => { const b = image(p); return `<circle cx="${f2(b[0])}" cy="${f2(b[1])}" r="7" fill="${color}" stroke="${f.paper}" stroke-width="2"/>`; };
  /** Path from p to q (dotted). */
  const way = (p: Vec2, q: Vec2) => { const [a, b] = [image(p), image(q)]; return `<line x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="${color}" stroke-width="4" stroke-dasharray="1 8" stroke-linecap="round"/>${point(p)}${point(q)}`; };
  /** A piece of a mirror line highlighted. */
  const mirror = (p: Vec2, q: Vec2) => { const [a, b] = [image(p), image(q)]; return `<line x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="${color}" stroke-width="7" stroke-opacity="0.75" stroke-linecap="round"/>`; };
  /** Label beside the middle of p–q, by d pixels. */
  const sideways = (p: Vec2, q: Vec2, d: number, t: string) => {
    const [a, b] = [image(p), image(q)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return font([(a[0] + b[0]) / 2 - d * (b[1] - a[1]) / l, (a[1] + b[1]) / 2 + d * (b[0] - a[0]) / l], t);
  };
  const g = group(en.group);
  const parts = [r.svg];
  const v = fig.dataset.variant;
  if (v === '4*2') {
    // gyration: 4-fold rotation point on no mirror line; kaleidoscope: corner of two mirror lines (2-fold)
    const e = symmetryElements(g);
    /** Rotation point of order n near the middle of the cell. */
    const nearby = (n: number): Vec2 => (e.rotationPoints.filter((d) => d.n === n)
      .sort((a, b) => Math.hypot(a.point[0] - 0.5, a.point[1] - 0.5) - Math.hypot(b.point[0] - 0.5, b.point[1] - 0.5)
        || a.point[0] - b.point[0] || b.point[1] - a.point[1])[0].point as Vec2);
    parts.push(ring(nearby(4), '4'), ring(nearby(2), '*2'));
  } else if (v === '*x') {
    // kaleidoscope: one mirror line; miracle: path from the motif to its mirror image that crosses no mirror line
    // mirror lines x = n/2 (from symmetry.ts); bring the motif into the strip 0 < x < ½ (translation, if necessary
    // reflection at x = ½), then its image under the glide reflection x = ¼ stays in the same strip
    const gl = (g.all.find((o) => kind(o).kind === 'glide') as import('./symmetry.ts').Op);
    const sp = symmetryElements(g).lines.filter((l) => l.kind === 'mirror' && Math.abs(l.direction[0]) < 1e-9);
    const x0 = sp.map((l) => l.point[0]).filter((x) => x > 0.25).sort((a, b) => a - b)[0];
    const xr = representative[0] - Math.floor(representative[0]);
    const p: Vec2 = [xr > 0.5 ? 1 - xr : xr, representative[1]];
    const q = applyTo(gl, p);
    const s: [Vec2, Vec2] = [[x0, p[1] - 0.9], [x0, p[1] - 0.2]];
    parts.push(mirror(...s), sideways(...s, -26, '*'), way(p, q), sideways(p, q, 26, '×'));
  } else if (v === 'o') {
    // wandering: two paths to shifted copies, without reflection and rotation
    const p = representative;
    parts.push(way(p, [p[0] + 1, p[1]]), way(p, [p[0], p[1] + 1]), font(image([p[0] + 0.5, p[1] + 0.5]), 'o'));
  }
  return parts.join('');
}

const SKETCHES: Record<string, (fig: HTMLElement, f: NotesColors) => string> = { conway: conwaySketch, tile: (fig, f) => tile(fig.dataset.variant || 'p1', f), triangle3m: (fig, f) => triangle3m(f), pointGroup: (fig, f) => pointGroup((fig.dataset.pg as '2mm' | '4mm' | '6mm'), f), lattice: latticeSketch, cells: cellsSketch, coord: coordSketch, five: fiveSketch, motifs: motifSketch, trails: trailsSketch,
  // flowchart (ch. 8): size from the drawing
  flow: (fig, f) => { const r = flowchart(FLOWCHART, KEY_QUESTIONS, f); fig.dataset.viewbox = `0 0 ${r.width} ${r.height}`; return r.svg; } };

function figures() {
  const f = colors();
  for (const fig of elements('figure[data-kind]')) {
    if (fig.dataset.app) appLink(fig, 'index.html');
    const kind = (fig.querySelector('.fig-art') as HTMLElement);
    const child = (fig.dataset.kind as string);
    const content = child === 'app' ? appPanel(fig, f) : SKETCHES[child](fig, f);
    kind.innerHTML = `<svg viewBox="${fig.dataset.viewbox || '0 0 520 520'}" role="img" aria-label="${fig.dataset.alt || t('Abbildung', 'Figure')}">${content}</svg>`;
    if (child === 'app' && fig.dataset.panel !== 'b' && !fig.dataset.viewbox) trim((kind.firstElementChild as SVGSVGElement));
  }
}

/**
 * Panel A is a square of 520 px; a rectangular or oblique cell leaves a lot of empty margin at the top and bottom. The
 * notes therefore crop the image to the content (without the background), with some margin; the background moves
 * along.
 */
function trim(svg: SVGSVGElement) {
  const children = ([...svg.children].slice(1) as SVGGraphicsElement[]);
  if (!children.length || !svg.getBBox) return;
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const el of children) {
    let b: DOMRect;
    try { b = el.getBBox(); } catch { continue; }
    if (!b.width && !b.height) continue;
    x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
  }
  if (!Number.isFinite(x0)) return;
  const r = 14;
  x0 = Math.max(0, x0 - r); y0 = Math.max(0, y0 - r); x1 = Math.min(520, x1 + r); y1 = Math.min(520, y1 + r);
  svg.setAttribute('viewBox', `${f2(x0)} ${f2(y0)} ${f2(x1 - x0)} ${f2(y1 - y0)}`);
}

initLanguage();
initPortalLink();
initTheme();
initPhone();
insertVersion(VERSION);
figures();
sections();
toc();
document.fonts.ready.then(overbars);
onThemeChange(() => { figures(); overbars(); });
offline();
