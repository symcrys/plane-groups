// Produce images for the README: the screenshot of the app (docs/screenshot.png) and small images of the functions
// (docs/readme/). Every image is a view of the app or of the notes, quiz or help page through its address, optionally a
// crop (CSS selector) and actions before it (clicks, dragging) that are not in the address.
//
//   node tools/readme-images.ts            (in the folder of the app)
//
// Needs Playwright with Chromium (as tools/notes-pdf.ts); with CHROMIUM_PATH=<path> another Chromium.

import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { server } from 'crystallography-shared/tools/server.ts';

/**
 * file: path below the folder of the app; page: HTML page (default index.html); urlState: hash, or query and hash;
 * crop: selector, otherwise the whole window; height: at most this many CSS pixels from the top (crop or window);
 * before: click on a selector, or drag over points in fractions of an element.
 */
export type Action = { click: string } | { drag: string, points: [number, number][] };
export type Figure = { file: string, page?: string, urlState: string, crop?: string, height?: number, width?: number,
  before?: Action[] };

/** A stroke in the design (tool “Draw”), points in fractions of panel A. */
const STROKES: Action[] = [
  { click: '#s-tool-draw' },
  { drag: '#image-a', points: [[0.36, 0.3], [0.44, 0.33], [0.5, 0.4], [0.52, 0.5], [0.5, 0.58]] },
  { drag: '#image-a', points: [[0.6, 0.32], [0.62, 0.38], [0.6, 0.44], [0.56, 0.47]] },
  { click: '#s-tool-shift' },
];
const DESIGN = '#m=design&g=p4gm&basis=leaf,1,1/5,1/8,30;atom,2,1/2,0,0';

export const IMAGES: Figure[] = [
  { file: 'docs/screenshot.png', urlState: '#m=group&g=p4gm' },
  // plane groups
  { file: 'docs/readme/group-step.png', urlState: '#m=group&g=p4mm&step=4', crop: '#image-a' },
  { file: 'docs/readme/group-derivation.png', urlState: '#m=group&g=p4gm&derivation=1&explain=4;0,0', crop: '#image-a' },
  { file: 'docs/readme/group-pattern.png', urlState: '#m=group&g=p4gm&pe=1', crop: '#image-b' },
  // Lattice and basis
  { file: 'docs/readme/structure-hbn.png', urlState: '#m=structure&p=hbn', crop: '#image-a' },
  { file: 'docs/readme/structure-tiling.png', urlState: '#m=structure&p=a3464', crop: '#image-b' },
  { file: 'docs/readme/structure-brickwork.png', urlState: '#m=structure&p=herringbone', crop: '#image-b' },
  // design a pattern
  { file: 'docs/readme/design-draw.png', urlState: DESIGN, before: STROKES, crop: '.p-a', height: 530 },
  { file: 'docs/readme/design-pattern.png', urlState: `${DESIGN}&wall=1`, before: STROKES, crop: '#image-b' },
  { file: 'docs/readme/design-tendrils.png', urlState: '#m=design&g=p6&basis=tendril,1,1/3,1/8,20;drop,2,3/5,1/3,40&wall=1', crop: '#image-b' },
  // notes, quiz, help
  { file: 'docs/readme/notes.png', page: 'notes.html', urlState: '#glideReflection', width: 1280, height: 800 },
  { file: 'docs/readme/quiz.png', page: 'quiz.html', urlState: '', width: 1280, height: 800 },
  { file: 'docs/readme/help.png', page: 'help.html', urlState: '#design-panel-a', width: 1280, height: 800 },
];

const WIDTH = 1440, HEIGHT = 860;

export async function readmeImages(root: string, images: Figure[], chrome: string | undefined = process.env.CHROMIUM_PATH) {
  const require = createRequire(import.meta.url);
  const { chromium }: typeof import('playwright') = require('playwright');
  const srv = await server(root);
  const basis = `http://127.0.0.1:${(srv.address() as import('node:net').AddressInfo).port}/`;
  const browser = await chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const b of images) {
      const ctx = await browser.newContext({ colorScheme: 'light', viewport: { width: b.width ?? WIDTH, height: HEIGHT }, deviceScaleFactor: 1.5, serviceWorkers: 'block', reducedMotion: 'reduce' });
      try {
        const page = await ctx.newPage();
        const error: string[] = [];
        page.on('pageerror', (e) => error.push(e.message));
        await page.goto(basis + (b.page ?? 'index.html') + b.urlState, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        // “Getting started” not in the image
        await page.evaluate(() => document.querySelectorAll('#intro').forEach((e) => e.remove()));
        await page.waitForTimeout(400);
        for (const h of b.before ?? []) {
          if ('click' in h) { await page.click(h.click, { timeout: 5000 }); continue; }
          const box = await page.locator(h.drag).boundingBox();
          if (!box) throw new Error(`${b.file}: ${h.drag} not visible`);
          const [x0, y0] = h.points[0];
          await page.mouse.move(box.x + x0 * box.width, box.y + y0 * box.height);
          await page.mouse.down();
          for (const [x, y] of h.points.slice(1)) await page.mouse.move(box.x + x * box.width, box.y + y * box.height, { steps: 8 });
          await page.mouse.up();
        }
        await page.mouse.move(0, 0);
        await page.waitForTimeout(300);
        if (error.length) throw new Error(`${b.file}: ${error.join('; ')}`);
        const path_ = join(root, b.file);
        mkdirSync(dirname(path_), { recursive: true });
        if (b.crop) {
          const el = page.locator(b.crop).first();
          await el.scrollIntoViewIfNeeded();
          const r = await el.boundingBox();
          if (!r) throw new Error(`${b.file}: ${b.crop} not visible`);
          const clip = { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, b.height ?? r.height) };
          await page.screenshot({ path: path_, clip, animations: 'disabled' });
        } else {
          await page.screenshot({ path: path_, clip: { x: 0, y: 0, width: b.width ?? WIDTH, height: Math.min(b.height ?? HEIGHT, HEIGHT) }, animations: 'disabled' });
        }
        console.log(b.file);
      } finally {
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    srv.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await readmeImages(join(dirname(fileURLToPath(import.meta.url)), '..'), IMAGES);
}
