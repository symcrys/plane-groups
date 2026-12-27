// Measure contrasts according to WCAG 2.2 (shared guide §5.4, #65): text (1.4.3) and graphics (1.4.11), light and dark.
//
//   node tools/contrast.ts [working folder] [page …]
//
// Working folder: absolute or starting with “.”, folder with the repositories side by side (default: the folder above
// the shared code or above the app if the file is in an app as packages/shared/tools/). Pages relative to it, e.g.
// `stereography/` or `plane-groups/notes.html`; without it app, notes and quiz of every app in the working folder
// (folders with lib/common/); a page may carry a state (`stereography/#m=form`). Output: per page and colour scheme the
// findings, grouped by colour pair; exit code 1 if a text misses the threshold (graphics are decided by looking through
// them).
//
// The rendered page is measured (Chromium via Playwright): text colour against the background that results from the
// background colours of the ancestors (with transparency and opacity); text in SVG against its halo or the faces that
// enclose it, with the same thresholds. Disabled controls are exempt according to WCAG and are only counted. Graphics
// (SVG lines and faces below 3 : 1) are printed as a list to look through: whether a line is needed for understanding
// (1.4.11) or only supports is decided by a person.
// Limits: text over images, gradients or patterns is reported as “uncertain”, not measured; contents of <canvas> (3D),
// arrow heads (<marker>), <use>, tooltips and states after operation other than the given addresses are missing;
// figures that are only loaded on scrolling into view are missing if they are not there when measuring. Faces under SVG
// text: only those that enclose it completely with their bounding rectangle and accept mouse events
// (`elementsFromPoint`, so not with `pointer-events: none`). The opacity of a group is applied per element, not to the
// finished image of the group (slightly different for dimmed groups with a halo).
//
// Needs Playwright with Chromium (like tools/notes-pdf.ts); with CHROMIUM_PATH=<path> another Chromium.

import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { server } from './server.ts';

/**
 * Thresholds according to WCAG 2.2: text 4.5, large text 3 (1.4.3), graphics and controls 3 (1.4.11). Labels in
 * figures (SVG text) are text and have the same thresholds (shared guide §5.4, decision of Thomas, 8.11.2026).
 */
export const THRESHOLD = { text: 4.5, large: 3, graphic: 3 };

export type RGBA = [number, number, number, number];

/**
 * Relative luminance according to WCAG (sRGB, values 0–255).
 */
export function luminance(c: RGBA | [number, number, number]) {
  const k = c.slice(0, 3).map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2];
}

/**
 * Contrast ratio of two opaque colours (1 to 21).
 */
export function contrast(a: RGBA | [number, number, number], b: RGBA | [number, number, number]) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/**
 * Colour a (with opacity a[3], 0–1) over the opaque colour b.
 */
export function above(a: RGBA, b: RGBA): RGBA {
  const t = a[3];
  return [a[0] * t + b[0] * (1 - t), a[1] * t + b[1] * (1 - t), a[2] * t + b[2] * (1 - t), 1];
}

/** #rrggbb of a colour. */
export const hex = (c: RGBA | number[]) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/**
 * In the browser: all visible texts and SVG graphics with colour, background and size. Runs in the page
 * (page.evaluate); therefore without references to the outside.
 */
function measureInBrowser() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const ctx = (cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D);
  /**
   * Put a CSS colour (any notation, also color-mix) with additional opacity over an opaque colour; the canvas blends
   * as the browser does. Without the detour of calculating the transparency back (inaccurate with small alpha).
 */
  const shuffleIt = (css: string, under: number[], cover: number = 1) => {
    ctx.globalAlpha = 1; ctx.fillStyle = `rgb(${under.slice(0, 3).map(Math.round).join(',')})`; ctx.fillRect(0, 0, 1, 1);
    ctx.globalAlpha = Math.max(0, Math.min(1, cover)); ctx.fillStyle = '#000'; ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], 1];
  };
  /** Is a colour fully transparent (any notation, also color(… / 0))? Patterns url(…) do not count. */
  const empty = (css: string) => {
    if (css === 'none' || css.startsWith('url(')) return css === 'none';
    ctx.clearRect(0, 0, 1, 1); ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1);
    return ctx.getImageData(0, 0, 1, 1).data[3] === 0;
  };
  /** Pattern or gradient (url(…)): colour cannot be determined. */
  const pattern = (css: string) => css.startsWith('url(');
  /** Background behind an HTML element and whether there is an image or gradient under it. */
  const background = (el: Element) => {
    const chain: Element[] = [];
    for (let e = (el as Element | null); e; e = e.parentElement) chain.unshift(e);
    let bg = [255, 255, 255, 1];
    let unsure = false;
    for (const e of chain) {
      if (e instanceof SVGElement) continue;
      const cs = getComputedStyle(e);
      // an opaque colour above makes an image below meaningless
      if (!empty(cs.backgroundColor)) {
        bg = shuffleIt(cs.backgroundColor, bg);
        if (shuffleIt(cs.backgroundColor, [0, 0, 0, 1]).every((v, i) => v === bg[i])) unsure = false;
      }
      if (cs.backgroundImage !== 'none') unsure = true;
    }
    return { bg, unsure };
  };
  /** Product of the opacity over the ancestors. */
  const opacity = (el: Element) => { let o = 1; for (let e = (el as Element | null); e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  const SHAPE = 'line, path, circle, ellipse, rect, polygon, polyline';
  /**
   * Background of a text in a graphic: the filled shapes under its centre that enclose it completely, over the
   * background of the HTML element around the graphic.
 */
  const reason = (el: Element, x: number, y: number) => {
    const svg = el.closest('svg');
    // elementsFromPoint only sees the visible section: scroll the element into view first
    if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) {
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect(); x = r.x + r.width / 2; y = r.y + r.height / 2;
    }
    const html = background(svg?.parentElement ?? el);
    if (!svg) return html;
    // only faces that enclose the text completely (e.g. a circle behind a digit), no lines that cross it
    const t = el.getBoundingClientRect();
    const covers = (e: Element) => { const u = e.getBoundingClientRect(); return u.left <= t.left && u.right >= t.right && u.top <= t.top && u.bottom >= t.bottom; };
    const under = document.elementsFromPoint(x, y).filter((e) => e !== el && !el.contains(e) && svg.contains(e) && e.matches(SHAPE) && covers(e));
    // lay from bottom to top over the HTML background (opaque faces replace what is below)
    let bg = html.bg;
    let unsure = html.unsure;
    for (const e of under.reverse()) {
      const cs = getComputedStyle(e);
      if (e.matches('line, polyline')) continue;
      if (pattern(cs.fill)) { unsure = true; continue; }
      if (empty(cs.fill)) continue;
      bg = shuffleIt(cs.fill, bg, Number(cs.fillOpacity) * opacity(e));
    }
    return { bg, unsure };
  };
  /** Short selector for recognition. */
  const where_ = (el: Element) => {
    const parts = [];
    for (let e = (el as Element | null); e && parts.length < 3; e = e.parentElement) {
      if (e.id) { parts.unshift('#' + e.id); break; }
      const k = [...e.classList].slice(0, 2).map((c) => '.' + c).join('');
      parts.unshift(e.tagName.toLowerCase() + k);
    }
    const fig = el.closest('figure[id], figure');
    const no_ = fig?.querySelector('figcaption')?.textContent?.match(/Abb\.\s*[\d.]+[a-z]?/)?.[0];
    return (no_ ? `${no_}: ` : '') + parts.join(' > ');
  };
  const visible = (el: Element) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 1 && r.height <= 1) return false; // also .sr (1 × 1 px)
    const cs = getComputedStyle(el);
    return cs.visibility === 'visible' && el.getClientRects().length > 0;
  };
  /** Exempt according to WCAG: disabled control, also the label of a disabled field. */
  const locked = (el: Element) => !!el.closest(':disabled, [aria-disabled="true"]')
    || (() => { const l = el.closest('label'); return !!(l && l.control && (l.control as HTMLInputElement).disabled); })();
  const texts: any[] = [];
  const seen = new Set();
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const el = n.parentElement;
    if (!el || seen.has(el) || !/\S/.test(n.textContent ?? '')) continue;
    seen.add(el);
    if (el.closest('script, style, noscript, option')) continue;
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    const svg = el instanceof SVGElement;
    const colorText = svg ? cs.fill : cs.color;
    if (pattern(colorText)) { texts.push({ fg: [0, 0, 0, 1], bg: [0, 0, 0, 1], unsure: true, svg, large: false, locked: false, where_: where_(el), text: '' }); continue; }
    if (empty(colorText)) continue;
    const r = el.getBoundingClientRect();
    const g0 = svg ? reason(el, r.x + r.width / 2, r.y + r.height / 2) : background(el);
    let { bg } = g0;
    const { unsure } = g0;
    // text with a halo (stroke under the fill, paint-order: stroke): the background is the halo
    const halo = svg && !empty(cs.stroke) && parseFloat(cs.strokeWidth) >= 1.5 && cs.paintOrder.startsWith('stroke');
    if (halo) bg = shuffleIt(cs.stroke, bg, Number(cs.strokeOpacity) * opacity(el));
    const size = parseFloat(cs.fontSize);
    const weight = Number(cs.fontWeight) || 400;
    texts.push({
      fg: shuffleIt(colorText, bg, (svg ? Number(cs.fillOpacity) : 1) * opacity(el)), bg, unsure, svg,
      large: size >= 24 || (size >= 18.66 && weight >= 700),
      locked: locked(el), where_: where_(el), text: (n.textContent ?? '').trim().slice(0, 40),
    });
  }
  const graphic: any[] = [];
  let equal = 0;
  for (const el of document.querySelectorAll(`svg :is(${SHAPE})`)) {
    if (!visible(el) || el.closest('defs, marker, pattern, clipPath, mask')) continue;
    const cs = getComputedStyle(el);
    // graphic against the background of the panel or figure (lines cross each other; a comparison with what happens to
    // lie below would say nothing)
    const { bg } = background(el.closest('svg')?.parentElement ?? el);
    const o = opacity(el);
    for (const [kind, value_, cover] of [['stroke', cs.stroke, cs.strokeOpacity], ['fill', cs.fill, cs.fillOpacity]]) {
      if (empty(value_)) continue;
      if (kind === 'stroke' && parseFloat(cs.strokeWidth) <= 0) continue;
      if (kind === 'fill' && el.matches('line')) continue; // a line has no area
      const fg = shuffleIt(value_, bg, Number(cover) * o);
      // in the colour of the background: clearance (border around symbols) or cover, no information
      if (fg.every((v, i) => Math.abs(v - bg[i]) < 1.5)) { equal++; continue; }
      graphic.push({ fg, bg, kind, where_: where_(el) });
    }
  }
  const canvasEl = document.querySelectorAll('canvas').length;
  return { texts, graphic, equal, canvasEl };
}

/**
 * Measure pages.
 */
export async function contrasts({ root, pages, chrome = process.env.CHROMIUM_PATH }: { root: string, pages: string[], chrome?: string }) {
  const require = createRequire(import.meta.url);
  const { chromium }: typeof import('playwright') = require('playwright');
  const srv = await server(root);
  const port = (srv.address() as import('node:net').AddressInfo).port;
  const browser = await chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const results: { page: string, schema: string, text: any[], locked: number, unsure: any[], graphic: any[], equal: number, canvasEl: number, error: string[] }[] = [];
  try {
    for (const htmlFile of pages) {
      for (const schema of (['light', 'dark'] as const)) {
        const ctx = await browser.newContext({ colorScheme: schema, viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block' });
        const page = await ctx.newPage();
        const error: string[] = [];
        page.on('pageerror', (e: Error) => error.push(String(e)));
        const answer = await page.goto(`http://127.0.0.1:${port}/${htmlFile}`, { waitUntil: 'networkidle' }).catch(() => null);
        if (!answer || !answer.ok()) throw new Error(`contrasts: page ${htmlFile} not found (working folder ${root})`);
        await page.evaluate(() => document.fonts.ready);
        // open collapsed sections so that their content is measured too
        await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
        await page.waitForTimeout(200);
        const m = await page.evaluate(measureInBrowser);
        const text = [];
        let locked = 0;
        const unsure = [];
        for (const t of m.texts) {
          if (t.locked) { locked++; continue; }
          if (t.unsure) { unsure.push(t); continue; }
          const k = contrast(t.fg, t.bg);
          const expected_ = t.large ? THRESHOLD.large : THRESHOLD.text;
          if (k < expected_) text.push({ ...t, k, expected_ });
        }
        const graphic = m.graphic.map((g: any) => ({ ...g, k: contrast(g.fg, g.bg) })).filter((g: any) => g.k < THRESHOLD.graphic);
        results.push({ page: htmlFile, schema: schema === 'light' ? 'light' : 'dark', text, locked: locked, unsure, graphic, equal: m.equal, canvasEl: m.canvasEl, error: error });
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    srv.close();
  }
  return results;
}

/**
 * Summarise findings by colour pair (per pair number, ratio and examples).
 */
function grouped(list: any[], extra: (x: any) => string = () => '') {
  const g: Map<string, { k: number, n: number, example: string[] }> = new Map();
  for (const x of list) {
    const schl = `${hex(x.fg)} on ${hex(x.bg)}${extra(x)}`;
    const e = g.get(schl) ?? { k: x.k, n: 0, example: ([] as string[]) };
    e.n++; if (e.example.length < 3) e.example.push(`${x.where_}${x.text ? ` „${x.text}“` : ''}`);
    g.set(schl, e);
  }
  return [...g].sort((a, b) => a[1].k - b[1].k).map(([s, e]) => `  ${e.k.toFixed(2)} : 1  ${s}  (${e.n}×)  ${e.example.join(' | ')}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  // working folder: absolute path or path starting with “.”; pages are relative to it
  const here = dirname(fileURLToPath(import.meta.url));
  // in the shared repository: tools/ → working folder two levels up; in an app: packages/shared/tools/ → three levels
  const standard = join(here, ...(here.endsWith(join('tools', 'common')) ? ['..', '..', '..'] : ['..', '..']));
  const root = resolve(args[0] && (isAbsolute(args[0]) || args[0].startsWith('.')) ? args.shift() ?? '' : standard);
  const pages = args.length ? args : readdirSync(root).filter((d) => existsSync(join(root, d, 'lib', 'common')))
    .flatMap((d) => [`${d}/`, `${d}/notes.html`, `${d}/quiz.html`].filter((s) => existsSync(join(root, s.endsWith('/') ? s + 'index.html' : s))));
  if (!pages.length) {
    console.error(`contrasts: no pages found in ${root} (expected: folder with lib/common/ and index.html)`);
    process.exit(2);
  }
  const res = await contrasts({ root, pages });
  let isMissing = 0;
  for (const e of res) {
    console.log(`\n== ${e.page} (${e.schema})`);
    if (e.error.length) console.log('  errors on the page: ' + e.error.join('; '));
    if (e.text.length) { isMissing += e.text.length; console.log('text below the threshold:'); console.log(grouped(e.text, (x) => ` (Soll ${x.expected_})`).join('\n')); }
    if (e.unsure.length) console.log(`text over image or gradient, not measured: ${e.unsure.length}`);
    if (e.graphic.length) { console.log('graphics below 3 : 1 (to look through: needed or decorative?):'); console.log(grouped(e.graphic, (x) => `, ${x.kind}`).join('\n')); }
    console.log(`  disabled elements (excluded): ${e.locked}; graphics in the colour of the background (cut-out): ${e.equal}; <canvas> not measured: ${e.canvasEl}`);
  }
  process.exitCode = isMissing ? 1 : 0;
}
