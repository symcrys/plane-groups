// Sketches that do not exist in the app and that notes and quiz need together (without DOM, also for the Moodle
// export). Colours in the form of the panels (colorsFrom in quiz-image.ts).

import { f2, pt, rotSymbol } from './drawing.ts';
import { t } from 'crystallography-shared/js/language.ts';
import { OPERATIONS } from './point-operations.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { Colors } from './drawing.ts';
import type { PointOperation } from './point-operations.ts';

export const arrowHead = (id: string, color: string) => `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="${color}"/></marker>`;
export const line = (p: Vec2, q: Vec2, attr: string) => `<line x1="${f2(p[0])}" y1="${f2(p[1])}" x2="${f2(q[0])}" y2="${f2(q[1])}" ${attr}/>`;
export const text = (p: Vec2, t: string, attr: string = '') => `<text x="${f2(p[0])}" y="${f2(p[1])}" ${attr}>${t}</text>`;
export const SERIF = 'font-family="Source Serif 4, serif" font-style="italic"';
export const SANS = 'font-family="IBM Plex Sans, sans-serif"';

/**
 * Point group 3m of the equilateral triangle for the group table (ch. 4): places 1 (bottom left), 2 (bottom right), 3
 * (top); mirror lines m1, m2, m3 through the places, fixed in space; +3 rotates by 120° anticlockwise.
 */
export function triangle3m(f: Colors) {
  const c: Vec2 = [260, 215]; const R = 115;
  const pol = (w: number, r: number): Vec2 => [c[0] + r * Math.cos((w * Math.PI) / 180), c[1] - r * Math.sin((w * Math.PI) / 180)];
  const angle = [210, 330, 90]; // places 1, 2, 3
  const corners = angle.map((w) => pol(w, R));
  const svg = [`<rect width="520" height="400" fill="${f.paper}"/>`, `<defs>${arrowHead('dr-pf', f.accent2)}</defs>`];
  svg.push(`<path d="M${corners.map((q) => `${f2(q[0])} ${f2(q[1])}`).join(' L')} Z" fill="${f.crystal}" fill-opacity="0.35" stroke="${f.ink}" stroke-width="1.6"/>`);
  angle.forEach((w, i) => {
    svg.push(line(pol(w, 170), pol(w + 180, 95), `stroke="${f.accent}" stroke-width="3"`));
    const t = pol(w, 190);
    svg.push(`<text x="${f2(t[0])}" y="${f2(t[1] + 9)}" ${SERIF} font-size="30" fill="${f.accent}" text-anchor="middle">m<tspan font-size="20" dy="6" font-style="normal">${i + 1}</tspan></text>`);
    const z = pol(w - 14, R - 42); // beside the mirror line
    svg.push(text([z[0], z[1] + 9], String(i + 1), `${SANS} font-size="26" font-weight="600" fill="${f.ink}" text-anchor="middle"`));
  });
  // 3-fold rotation point in the middle
  svg.push(rotSymbol(3, c, f.ink, f.paper, 2, 1.5));
  // +3: arc anticlockwise
  const a = pol(-30, 66); const b = pol(50, 66);
  svg.push(`<path d="M${f2(a[0])} ${f2(a[1])} A66 66 0 0 0 ${f2(b[0])} ${f2(b[1])}" fill="none" stroke="${f.accent2}" stroke-width="3" marker-end="url(#dr-pf)"/>`);
  const t = pol(10, 98);
  svg.push(text([t[0], t[1] + 8], '+3', `${SANS} font-size="26" fill="${f.accent2}" text-anchor="middle"`));
  return svg.join('');
}

/**
 * Point groups 2mm, 4mm and 6mm with the names of the operations (Fig. 4.5, point-operations.ts): rectangle, square or
 * hexagon with the mirror lines and their names, the axes as in the app (a downwards, b to the right; hexagonal a1,
 * a2, a3), rotation point in the middle and arrow +n.
 */
export function pointGroup(pg: '2mm' | '4mm' | '6mm', f: Colors) {
  const c: Vec2 = [260, 200];
  const pol = (w: number, r: number, m: Vec2 = c): Vec2 => [m[0] + r * Math.cos((w * Math.PI) / 180), m[1] - r * Math.sin((w * Math.PI) / 180)];
  const n = Number(pg[0]);
  const svg = [`<rect width="520" height="400" fill="${f.paper}"/>`, `<defs>${arrowHead(`pg-pf-${pg}`, f.accent2)}${arrowHead(`pg-ax-${pg}`, f.ink)}</defs>`];
  // index: letters italic, digits and signs upright; ⊥ superscript at the m
  const part = (t: string) => t.split(/([a-z])/).filter(Boolean)
    .map((x) => (/^[a-z]$/.test(x) ? `<tspan font-style="italic">${x}</tspan>` : `<tspan font-style="normal">${x}</tspan>`)).join('');
  const mark = (q: Vec2, o: PointOperation) => `<text x="${f2(q[0])}" y="${f2(q[1] + 7)}" ${SERIF} font-size="30" fill="${f.accent}" text-anchor="middle">m`
    + `${o.char ? `<tspan font-size="20" dy="-12" font-style="normal">${o.char}</tspan><tspan font-size="20" dy="18" dx="-12">` : '<tspan font-size="20" dy="6">'}${part((o.index as string))}</tspan></text>`;
  const corners = pg === '2mm' ? ([[-125, -80], [125, -80], [125, 80], [-125, 80]] as Vec2[]).map(([x, y]) => ([c[0] + x, c[1] + y] as Vec2))
    : Array.from({ length: n }, (_, i) => pol(n === 4 ? 45 + 90 * i : 60 * i, n === 4 ? 92 * Math.SQRT2 : 118));
  svg.push(`<path d="M${corners.map((q) => `${f2(q[0])} ${f2(q[1])}`).join(' L')} Z" fill="${f.crystal}" fill-opacity="0.35" stroke="${f.ink}" stroke-width="1.6"/>`);
  // mirror lines and their names from point-operations.ts, so that image and questions agree
  for (const o of OPERATIONS[pg].filter((x) => x.kind === 'm')) {
    svg.push(line(pol(o.w, 148), pol(o.w + 180, 148), `stroke="${f.accent}" stroke-width="3"`));
    svg.push(mark(pol(o.w, 170), o));
  }
  // Axes as in the app (angle in the image): rectangular and square a 270°, b 0°; hexagonal a1 240°, a2 0°, a3 120°.
  // Name beside the middle of the arrow (side: angle of the offset) or at the tip.
  const name = (t: string) => t.replace(/([a-z])(\d?)/, (m: string, x: string, d: string) => `<tspan font-style="italic">${x}</tspan>${d ? `<tspan font-size="18" dy="6" font-style="normal">${d}</tspan>` : ''}`);
  const arrow = (o: Vec2, w: number, l: number, t: string, page: number | null = null) => {
    const e = pol(w, l, o);
    const q = page === null ? pol(w, l + 18, o) : pol(page, 18, pol(w, l / 2, o));
    svg.push(line(o, e, `stroke="${f.ink}" stroke-width="2.6" marker-end="url(#pg-ax-${pg})"`));
    svg.push(`<text x="${f2(q[0])}" y="${f2(q[1] + 8)}" ${SERIF} font-size="26" fill="${f.ink}" text-anchor="middle">${name(t)}</text>`);
  };
  if (n === 6) {
    const o: Vec2 = [100, 330];
    arrow(o, 240, 44, 'a1'); arrow(o, 0, 44, 'a2'); arrow(o, 120, 44, 'a3');
  } else {
    const o: Vec2 = pg === '2mm' ? [c[0] - 125, c[1] - 80] : [100, 320];
    arrow(o, 270, 62, 'a', 180); arrow(o, 0, 62, 'b', 90);
  }
  if (pg !== '2mm') {
    // +n: arc anticlockwise as in Fig. 4.4
    const a = pol(-30, 66); const b = pol(50, 66);
    svg.push(`<path d="M${f2(a[0])} ${f2(a[1])} A66 66 0 0 0 ${f2(b[0])} ${f2(b[1])}" fill="none" stroke="${f.accent2}" stroke-width="3" marker-end="url(#pg-pf-${pg})"/>`);
    const t = pol(n === 4 ? 22 : 15, 104);
    svg.push(text([t[0], t[1] + 6], `+${n}`, `${SANS} font-size="26" fill="${f.accent2}" text-anchor="middle"`));
  }
  svg.push(rotSymbol(n, c, f.ink, f.paper, 2, 1.5));
  return svg.join('');
}

/**
 * Tiles in the style of Escher (ch. 7): the edges of a square are deformed so that the tiles stay without gaps.
 * data-variant “p1-bau”: one tile, opposite edges deformed alike (translation); “p1”: the pattern from it; “p2”: every
 * edge by itself point-symmetric about its middle, neighbours rotated by 180° about the edge midpoints. Coordinates in
 * tile units, x to the right, y downwards (as the image). Without symbols (quiz) the rotation points are missing,
 * which would otherwise show the answer. viewBox 520 × 520.
 */
export function tile(v: string, f: Colors, symbols: boolean = true) {
  const N = 48;
  const t = Array.from({ length: N + 1 }, (_, i) => i / N);
  const sin = (k: number, x: number) => Math.sin(2 * Math.PI * k * x);
  // edge from S to E with sideways deflection h(t) (positive: left of the direction of travel in the image)
  const edge_ = (S: Vec2, E: Vec2, h: (u: number) => number): Vec2[] => t.map((u) => {
    const d = [E[0] - S[0], E[1] - S[1]]; const n = [d[1], -d[0]];
    return ([S[0] + u * d[0] + h(u) * n[0], S[1] + u * d[1] + h(u) * n[1]] as Vec2);
  });
  let topEdge: Vec2[]; let leftEdge: Vec2[]; let rightEdge: Vec2[]; let bottomEdge: Vec2[];
  if (v === 'p2') {
    // every edge point-symmetric about its middle: only parts sin(2πkt)
    topEdge = edge_([0, 0], [1, 0], (u) => 0.13 * sin(1, u) + 0.05 * sin(2, u));
    rightEdge = edge_([1, 0], [1, 1], (u) => -0.11 * sin(1, u) + 0.06 * sin(2, u));
    bottomEdge = edge_([1, 1], [0, 1], (u) => 0.1 * sin(1, u) - 0.05 * sin(2, u));
    leftEdge = edge_([0, 1], [0, 0], (u) => 0.12 * sin(1, u) + 0.04 * sin(2, u));
  } else {
    topEdge = edge_([0, 0], [1, 0], (u) => 0.2 * Math.sin(Math.PI * u) * Math.cos(Math.PI * u * 1.6));
    leftEdge = edge_([0, 1], [0, 0], (u) => 0.16 * sin(1, u) + 0.07 * Math.sin(Math.PI * u));
    rightEdge = leftEdge.map(([x, y]) => ([x + 1, y] as Vec2)).reverse();
    bottomEdge = topEdge.map(([x, y]) => ([x, y + 1] as Vec2)).reverse();
  }
  const outline_ = [...topEdge, ...rightEdge.slice(1), ...bottomEdge.slice(1), ...leftEdge.slice(1, -1)];
  const eye: Vec2 = [0.36, 0.4];
  // copies: [mapping, dark?]
  const copies: [(q: Vec2) => Vec2, boolean, Vec2][] = [];
  if (v === 'p2') {
    for (let i = -2; i <= 3; i++) for (let j = -2; j <= 3; j++) {
      if ((i + j) % 2 === 0) copies.push([(q) => [q[0] + i, q[1] + j], true, [i, j]]);
      else copies.push([(q) => [2 - q[0] + i - 1, 1 - q[1] + j], false, [i, j]]);
    }
  } else for (let i = -2; i <= 3; i++) for (let j = -2; j <= 3; j++) copies.push([(q) => [q[0] + i, q[1] + j], true, [i, j]]);
  const construction = v === 'p1-construction';
  const s = construction ? 250 : 140; const o = construction ? [135, 135] : [190, 190];
  const B = (q: Vec2): Vec2 => [o[0] + s * q[0], o[1] + s * q[1]];
  const path_ = (pts: Vec2[]) => pts.map((q) => pt(B(q))).join(' ');
  const svg = [`<rect width="520" height="520" fill="${f.paper}"/>`, `<defs>${arrowHead('ka-pf', f.ink)}<clipPath id="ka-clip-${v}${symbols ? '' : '-q'}"><rect x="6" y="6" width="508" height="508" rx="6"/></clipPath></defs>`];
  if (construction) {
    svg.push(`<rect x="${o[0]}" y="${o[1]}" width="${s}" height="${s}" fill="none" stroke="${f.muted}" stroke-width="1.4" stroke-dasharray="6 5"/>`);
    svg.push(`<polygon points="${path_(outline_)}" fill="${f.upper}" fill-opacity="0.16" stroke="none"/>`);
    const pairs: [Vec2[], Vec2[], string][] = [[topEdge, bottomEdge, f.ink], [leftEdge, rightEdge, f.accent]]; // not orange (mirror image) or green (viewing direction)
    for (const [k1, k2, c] of pairs) for (const k of [k1, k2]) svg.push(`<polyline points="${path_(k)}" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`);
    // translations: left → right by b, top → bottom by a
    const pf = (p: Vec2, q: Vec2, label: string, lp: Vec2) => line(B(p), B(q), `stroke="${f.ink}" stroke-width="1.8" marker-end="url(#ka-pf)"`) + text(B(lp), label, `${SERIF} font-weight="600" font-size="22" fill="${f.ink}" text-anchor="middle"`);
    svg.push(pf([0.12, 0.62], [0.9, 0.62], 'b', [0.5, 0.58]));
    svg.push(pf([0.62, 0.12], [0.62, 0.9], 'a', [0.69, 0.53]));
    svg.push(`<circle cx="${f2(B(eye)[0])}" cy="${f2(B(eye)[1])}" r="7" fill="${f.ink}"/>`);
    return svg.join('');
  }
  const g = [`<g clip-path="url(#ka-clip-${v}${symbols ? '' : '-q'})">`];
  for (const [fig, dark, [i, j]] of copies) {
    const pts = outline_.map(fig);
    const highlight = i === 0 && j === 0;
    g.push(`<polygon points="${path_(pts)}" fill="${f.upper}" fill-opacity="${highlight ? 0.5 : dark ? 0.26 : 0.1}" stroke="${f.ink}" stroke-width="1.3" stroke-linejoin="round"/>`);
    const a = B(fig(eye));
    g.push(`<circle cx="${f2(a[0])}" cy="${f2(a[1])}" r="6" fill="${f.ink}"/>`);
  }
  if (v === 'p2' && symbols) {
    // 2-fold rotation points on all edge midpoints (the corners are none)
    for (let i = -2; i <= 3; i++) for (let j = -2; j <= 3; j++) for (const q of ([[i + 0.5, j], [i, j + 0.5]] as Vec2[])) g.push(rotSymbol(2, B(q), f.ink, f.paper, 1.6, 1.5));
  }
  g.push('</g>');
  svg.push(...g);
  return svg.join('');
}

/** Symbol of a plane group in SVG: letters italic, digits upright. */
const symbolTspans = (s: string) => s.replace(/[a-z]+/g, (b) => `<tspan font-style="italic">${b}</tspan>`);

/**
 * Flowchart for determining the plane group (notes ch. 8, data in determine.ts), from left to right: questions as
 * boxes, answers on the edges, on the right the 17 groups one below another. Returns the content and the size of the
 * drawing.
 */
export function flowchart(root_: import('./determine.ts').Node, questions: Record<string, { short: string }>, f: Colors): { svg: string, width: number, height: number } {
  const SP = 186; const ROW = 34; const KB = 132; const KH = 44; const BB = 72; const MARGIN = 12;
  const boxList: { x: number, y: number, node: import('./determine.ts').Node }[] = [];
  const edges: string[] = [];
  let sheet = 0;
  // depth of the deepest box: leaves are in the column behind it
  const depth = (k: import('./determine.ts').Node): number => (typeof k === 'string' ? 0 : 1 + Math.max(...children(k).map(([, c]) => depth(c))));
  function children(k: Exclude<import('./determine.ts').Node, string>): [string, import('./determine.ts').Node][] { return 'branches' in k ? ['6', '4', '3', '2', '1'].map((z) => [z, k.branches[(z as '6')]]) : [[t('ja', 'yes'), k.yes], [t('nein', 'no'), k.no]]; }
  const sheetColumn = depth(root_);
  /** @returns y of the middle */
  function setIt(k: import('./determine.ts').Node, d: number): number {
    if (typeof k === 'string') {
      const y = MARGIN + ROW * sheet++ + ROW / 2;
      boxList.push({ x: MARGIN + sheetColumn * SP, y, node: k });
      return y;
    }
    const ys = children(k).map(([, c]) => setIt(c, d + 1));
    const y = (Math.min(...ys) + Math.max(...ys)) / 2;
    boxList.push({ x: MARGIN + d * SP, y, node: k });
    // edges from the right side of this box to the children: horizontal, vertical, horizontal
    const x0 = MARGIN + d * SP + KB; const xm = x0 + 14;
    children(k).forEach(([mark, c], i) => {
      const yc = ys[i]; const x1 = typeof c === 'string' ? MARGIN + sheetColumn * SP : MARGIN + (d + 1) * SP;
      edges.push(`<path d="M${f2(x0)} ${f2(y)} H${f2(xm)} V${f2(yc)} H${f2(x1)}" fill="none" stroke="${f.muted}" stroke-width="1.4"/>`);
      edges.push(text([xm + 6, yc - 5], mark, `${SANS} font-size="12.5" fill="${f.muted}"`));
    });
    return y;
  }
  setIt(root_, 0);
  const svg = [...edges];
  for (const { x, y, node } of boxList) {
    if (typeof node === 'string') {
      svg.push(`<rect x="${f2(x)}" y="${f2(y - 13)}" width="${BB}" height="26" rx="5" fill="${f.paper}" stroke="${f.accent}" stroke-width="1.6"/>`);
      svg.push(`<text x="${f2(x + BB / 2)}" y="${f2(y + 6)}" font-family="Source Serif 4, serif" font-size="17" fill="${f.ink}" text-anchor="middle">${symbolTspans(node)}</text>`);
      continue;
    }
    const rows = questions[node.question].short.split('\n');
    svg.push(`<rect x="${f2(x)}" y="${f2(y - KH / 2)}" width="${KB}" height="${KH}" rx="8" fill="${f.paper}" stroke="${f.ink}" stroke-width="1.4"/>`);
    rows.forEach((z, i) => svg.push(text([x + KB / 2, y + 5 + (i - (rows.length - 1) / 2) * 16], z.replace(/\bm\b/, '<tspan font-family="Source Serif 4, serif" font-style="italic">m</tspan>'), `${SANS} font-size="13.5" fill="${f.ink}" text-anchor="middle"`)));
  }
  const width = MARGIN * 2 + sheetColumn * SP + BB; const height = MARGIN * 2 + ROW * sheet;
  return { svg: `<rect width="${width}" height="${height}" fill="${f.paper}"/>` + svg.join(''), width, height };
}
