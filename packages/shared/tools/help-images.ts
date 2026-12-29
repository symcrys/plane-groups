// Create the images of the help page (shared guide §5.3, #24, #114): sections of the app in light mode. Per step of an
// instruction with `showIt` the control framed, per area for reference the elements with numbered markers (number in
// the order of the entries).
//
//   npm run help-images            (in the folder of the app: builds the app and photographs dist/)
//
// One run per language; with --lang de the German texts of the data are read and the app is opened in German.
//
// Reads the data of the help page from js/help-data.ts of the app (export HELP, type HelpData from
// packages/shared/js/help-page.ts), opens the app per image with its address (`helpImages`), opens closed sections
// around the elements (the heading of a section leaves it closed), performs `previous` of the step (clicks, dragging),
// marks them and cuts out the section: `viewport` of the area, otherwise the block around the elements (card, panel or
// header), with a margin. If the section is higher than the window or has a scroll area of its own (sidebar), the
// window is made so high that it fits completely. Output under public/<images> (default help/); images that are no
// longer needed or are not created are deleted by the tool. Width 1280 px, deviceScaleFactor 2, service worker blocked.
// If there is no room for the number to the left of a large numbered block (overview image: blocks at the edge and
// close to each other), the page gets for this image only a margin on the left and larger gaps between the panels
// (SPACE), so that the numbers stand next to them on the left instead of on the frame line (Thomas, 15.11.2026, #114).
//
// Needs Playwright with Chromium (like tools/notes-pdf.ts); with CHROMIUM_PATH=<path> another Chromium.

import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { server } from './server.ts';

import type { HelpData } from '../js/help-page.ts';

// help-page.ts is in packages/shared/js/ (this file in packages/shared/tools/)
const here = dirname(fileURLToPath(import.meta.url));
const core = [join(here, '../js/help-page.ts'), join(here, '../../packages/shared/js/help-page.ts')].find((p) => existsSync(p));
if (!core) throw new Error('help-page.ts not found (neither ../js/ nor ../../packages/shared/js/)');
// language of the run; before any import of texts, because these are fixed at load time
const lang = process.argv[process.argv.indexOf('--lang') + 1] === 'de' ? 'de' : 'en';
if (process.argv.includes('--lang')) (globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = lang;
const coreModule: typeof import('../js/help-page.ts') = await import(pathToFileURL(core).href);
const helpImages = coreModule.helpImages;

/** Blocks whose section an image shows (the nearest around the element) if the area names no `viewport`. */
export const BUILDING_BLOCK = '.card, .panel, header.top';
/** Margin around the section in CSS pixels. */
const MARGIN = 12;
/** Colour of the marking (light accent, like --accent2 in base.css). */
const MARK = '#bc3f0c';
/** Room for a number to the left of a large block (diameter 20 px, distance 6 px, margin 2 px). */
const SPACE = 30;
/** Window: width, and height that the window gets at most (for tall sections). */
const WIDTH = 1280, HEIGHT = 900, HEIGHT_MAX = 4000;

/**
 * Create images. root: folder of the built app; target_: folder under which the images are; data: data of the help
 * page; chrome: path to another Chromium. Returns the written files and the errors (e.g. missing element).
 */
export async function makeHelpImages({ root, target_ = root, data, chrome = process.env.CHROMIUM_PATH, lang = 'en' }: { root: string, target_?: string, data: HelpData, chrome?: string, lang?: 'en' | 'de' }): Promise<{ files: string[], error: string[] }> {
  const require = createRequire(import.meta.url);
  const { chromium }: typeof import('playwright') = require('playwright');
  const app = data.app ?? 'index.html';
  const folder = join(target_, data.images ?? 'help/');
  mkdirSync(folder, { recursive: true });
  const srv = await server(root);
  const basis = `http://127.0.0.1:${(srv.address() as import('node:net').AddressInfo).port}/`;
  const browser = await chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const files: string[] = [], error = [];
  try {
    for (const b of helpImages(data)) {
      // a new context per image: empty storage, so that no state from the previous image remains
      const ctx = await browser.newContext({ colorScheme: 'light', viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce' });
      // the same “random” order in every run, so that pictures with shuffled questions do not change by chance
      await ctx.addInitScript(() => { let x = 1; Math.random = () => (x = (x * 48271) % 2147483647) / 2147483647; });
      const page = await ctx.newPage();
      const console_: string[] = [];
      page.on('pageerror', (e) => console_.push(e.message));
      try {
        const urlState = new URL((b.page ?? app) + b.urlState, basis);
        urlState.searchParams.set('lang', lang);
        await page.goto(urlState.href, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        // clicks that lead to the view (e.g. a step of a unit); what they load (notes, questions) has to be there
        for (const h of b.open ?? []) {
          if (!('click' in h)) throw new Error('open: only clicks');
          await page.click(h.click, { timeout: 10000 });
        }
        if (b.open) {
          await page.waitForLoadState('networkidle');
          await page.mouse.move(0, 0);
          await page.waitForTimeout(800);
        }
        // the app only draws after the calculation core has loaded; if the element is still missing then, the step
        // below reports it
        for (const sel of b.showIt) await page.waitForSelector(sel, { state: 'attached', timeout: 5000 }).catch(() => {});
        // 1. open sections, determine the section and measure the necessary height of the window
        const prepared = await page.evaluate(({ showIt, viewport: viewport, buildingBlock, numbers, space }) => {
          const els: Element[] = [];
          for (const sel of showIt) {
            const el = document.querySelector(sel);
            if (!(el instanceof HTMLElement || el instanceof SVGElement)) return { isMissing: sel };
            // open the sections around the element; if it is the heading of a section, that one stays closed (the step
            // shows where to open it)
            const start = el.tagName === 'SUMMARY' ? el.parentElement?.parentElement : el.parentElement;
            for (let d = start?.closest('details'); d; d = d.parentElement?.closest('details')) {
              if (d instanceof HTMLDetailsElement) d.open = true;
            }
            els.push(el);
          }
          // room to the left of large blocks for the number: it is missing at the edge or close to another element
          if (numbers) {
            const rs = els.map((el) => el.getBoundingClientRect());
            const narrow = rs.some((r, i) => r.width > 140 && r.height > 80 && (r.left < space
              || rs.some((o, j) => j !== i && o.right > r.left - space && o.left < r.left && o.top < r.bottom && o.bottom > r.top)));
            if (narrow) {
              const st = document.createElement('style');
              st.textContent = `html { padding-left: ${space}px; } .layout { gap: ${space + 6}px; } .figs { column-gap: ${space}px; } .work { row-gap: ${space - 8}px; }`;
              document.head.append(st);
            }
          }
          const frame = viewport ? document.querySelector(viewport) : null;
          if (viewport && !frame) return { isMissing: viewport };
          const boxes = frame ? [frame] : [...new Set(els.map((el) => el.closest(buildingBlock) ?? el))];
          // height such that all blocks including their own scroll area fit completely into the window
          let height = 0;
          for (const box of boxes) {
            const r = box.getBoundingClientRect();
            const top = r.top + scrollY;
            const full = box instanceof HTMLElement && box.scrollHeight > box.clientHeight + 1 ? box.scrollHeight + (r.height - box.clientHeight) : r.height;
            height = Math.max(height, top + full);
          }
          return { height: Math.ceil(height + 40) };
        }, { showIt: b.showIt, viewport: b.viewport ?? null, buildingBlock: BUILDING_BLOCK, numbers: b.numbers, space: SPACE });
        if ('isMissing' in prepared) throw new Error(`no element ${prepared.isMissing} under ${b.urlState}`);
        if (prepared.height > HEIGHT_MAX) error.push(`${b.source}: crop ${prepared.height} px high, cut off at ${HEIGHT_MAX} px`);
        if (prepared.height > HEIGHT) {
          await page.setViewportSize({ width: WIDTH, height: Math.min(HEIGHT_MAX, prepared.height) });
          await page.waitForTimeout(100);
        }
        // operating actions for state that is not in the address (tool, strokes): after opening and after sizing the
        // window, so that no redraw afterwards changes the state
        for (const h of b.previous ?? []) {
          if ('click' in h) { await page.click(h.click, { timeout: 5000 }); continue; }
          if (h.points.length < 2) throw new Error(`dragging over ${h.drag} without at least two points`);
          const place_ = page.locator(h.drag);
          await place_.scrollIntoViewIfNeeded({ timeout: 5000 });
          const box = await place_.boundingBox();
          if (!box) throw new Error(`no visible element ${h.drag} to drag under ${b.urlState}`);
          const windowEl = page.viewportSize() ?? { width: WIDTH, height: HEIGHT };
          const pt = ([fx, fy]: [number, number]) => [box.x + fx * box.width, box.y + fy * box.height];
          const points = h.points.map(pt);
          if (points.some(([x, y]) => x < 0 || y < 0 || x > windowEl.width || y > windowEl.height)) throw new Error(`dragging over ${h.drag}: points outside the window`);
          await page.mouse.move(points[0][0], points[0][1]);
          await page.mouse.down();
          for (const [x, y] of points.slice(1)) await page.mouse.move(x, y, { steps: 8 });
          await page.mouse.up();
        }
        if (b.previous) {
          // move the pointer away, so that no tooltip gets into the picture
          await page.mouse.move(0, 0);
          await page.waitForTimeout(200);
        }
        // 2. scroll to the section, draw the markers, return the section in window coordinates
        const frame = await page.evaluate(({ showIt, numbers, viewport: viewport, buildingBlock, margin, mark }) => {
          const els = showIt.map((sel) => (document.querySelector(sel) as Element));
          const frameEl = viewport ? document.querySelector(viewport) : null;
          const boxes = frameEl ? [frameEl] : [...new Set(els.map((el) => el.closest(buildingBlock) ?? el))];
          const topDoc = Math.min(...[...boxes, ...els].map((e) => e.getBoundingClientRect().top + scrollY));
          scrollTo(0, Math.max(0, topDoc - margin - 20));
          const parts: { left: number, top: number, right: number, bottom: number }[] = boxes.map((e) => e.getBoundingClientRect());
          const rects = els.map((el) => el.getBoundingClientRect());
          const fallback: number[] = [];
          const occupied = rects.map((r) => ({ left: r.left - 4, top: r.top - 4, right: r.right + 4, bottom: r.bottom + 4 }));
          /** marker that encloses the element (nested entries): its area is no obstacle */
          const covers = (o: { left: number, top: number, right: number, bottom: number }, r: DOMRect) => o.left <= r.left && o.top <= r.top && o.right >= r.right && o.bottom >= r.bottom;
          const intersects = (a: { left: number, top: number, right: number, bottom: number }, b: { left: number, top: number, right: number, bottom: number }) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          els.forEach((el, i) => {
            const r = rects[i];
            const m = document.createElement('div');
            m.setAttribute('data-help-mark', '');
            Object.assign(m.style, {
              position: 'fixed', left: `${r.left - 4}px`, top: `${r.top - 4}px`, width: `${r.width + 8}px`, height: `${r.height + 8}px`,
              border: `${numbers ? 2 : 3}px solid ${mark}`, borderRadius: '8px', pointerEvents: 'none', zIndex: '2147483646', boxSizing: 'border-box',
            });
            document.body.append(m);
            parts.push({ left: r.left - 8, top: r.top - 8, right: r.right + 8, bottom: r.bottom + 8 });
          });
          if (numbers) els.forEach((_, i) => {
            const r = rects[i];
            // number: try positions in turn, the first that covers no other marker and no number. Large elements (e.g.
            // panel): left of it near the upper corner, otherwise on the upper frame line near the left, then the right
            // corner (there the number may touch a heading above); wide ones (e.g. heading of a section, not inside
            // another marker): left of it; otherwise above, below, left, right; finally inside in the top left corner.
            const d = 20, h = d / 2;
            const large = r.width > 140 && r.height > 80, wide = r.width > 140;
            const p2 = (x: number, y: number): [number, number] => [x, y];
            const positions = large ? [p2(r.left - 6 - h, r.top + 10 + h), p2(r.left + 10 + h, r.top - 4), p2(r.right - 10 - h, r.top - 4)]
              : [...(wide && !occupied.some((o, j) => j !== i && covers(o, r)) ? [p2(r.left - 6 - h, r.top + r.height / 2)] : []), p2(r.left + r.width / 2, r.top - 2 - h), p2(r.left + r.width / 2, r.bottom + 2 + h),
                p2(r.left - 6 - h, r.top + r.height / 2), p2(r.right + 6 + h, r.top + r.height / 2)];
            const box = ([x, y]: [number, number]) => ({ left: x - h, top: y - h, right: x + h, bottom: y + h });
            const free = positions.find((p) => { const b = box(p); return b.left >= 2 && b.top >= 2 && b.right <= innerWidth - 2 && b.bottom <= innerHeight - 2 && occupied.every((o, j) => j === i || covers(o, r) || !intersects(b, o)); });
            if (!free) fallback.push(i + 1);
            // fallback: for large elements on the upper frame line (touches at most one neighbouring frame), otherwise
            // inside
            const [x, y] = free ?? (large ? [r.left + 10 + h, Math.max(h + 2, r.top - 4)] : [r.left + h + 2, r.top + h + 2]);
            const cx = x, cy = y;
            const n = document.createElement('div');
            n.setAttribute('data-help-mark', '');
            n.textContent = String(i + 1);
            Object.assign(n.style, {
              position: 'fixed', left: `${cx - h}px`, top: `${cy - h}px`, width: `${d}px`, height: `${d}px`, borderRadius: '50%',
              background: mark, color: '#fff', border: '2px solid #fff', boxSizing: 'border-box', zIndex: '2147483647', pointerEvents: 'none',
              font: '700 11px/16px system-ui, sans-serif', textAlign: 'center', boxShadow: '0 0 0 1px rgb(0 0 0 / 0.25)',
            });
            document.body.append(n);
            const b = box([cx, cy]);
            occupied.push(b);
            parts.push(b);
          });
          const left = Math.max(0, Math.min(...parts.map((t) => t.left)) - margin), top = Math.max(0, Math.min(...parts.map((t) => t.top)) - margin);
          const right = Math.min(innerWidth, Math.max(...parts.map((t) => t.right)) + margin), bottom = Math.min(innerHeight, Math.max(...parts.map((t) => t.bottom)) + margin);
          return { x: left, y: top, width: right - left, height: bottom - top, fallback };
        }, { showIt: b.showIt, numbers: b.numbers, viewport: b.viewport ?? null, buildingBlock: BUILDING_BLOCK, margin: MARGIN, mark: MARK });
        if (frame.width < 1 || frame.height < 1) throw new Error(`${b.showIt.join(', ')} is not visible`);
        if (frame.fallback.length) error.push(`${b.source}: number ${frame.fallback.join(', ')} without free space (emergency solution)`);
        await page.screenshot({ path: join(folder, b.file), clip: { x: frame.x, y: frame.y, width: frame.width, height: frame.height }, animations: 'disabled' });
        files.push(b.file);
        if (console_.length) error.push(`${b.source}: errors of the page: ${console_.join('; ')}`);
      } catch (e) {
        // do not leave an old image in place: checkHelp() reports the missing one, an outdated one would go unnoticed
        rmSync(join(folder, b.file), { force: true });
        error.push(`${b.source}: ${e instanceof Error ? e.message : String(e)}`);
      } finally {
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    srv.close();
  }
  // remove images that are no longer needed, so that checkHelp() reports no surplus ones
  const used = new Set(helpImages(data).map((b) => b.file));
  for (const f of readdirSync(folder)) if (f.endsWith('.png') && !used.has(f)) rmSync(join(folder, f));
  return { files, error: error };
}

// started directly: in the folder of the app
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const app = resolve('.');
  const module_: { HELP?: HelpData } = await import(pathToFileURL(join(app, 'src/help-data.ts')).href);
  if (!module_.HELP) { console.error('src/help-data.ts does not export HELP'); process.exit(2); }
  const { files, error: error } = await makeHelpImages({ root: join(app, 'dist'), target_: join(app, 'public'), data: module_.HELP, lang });
  console.log(`${files.length} images in public/${module_.HELP.images ?? 'help/'}`);
  for (const f of error) console.error(f);
  process.exit(error.length ? 1 : 0);
}
