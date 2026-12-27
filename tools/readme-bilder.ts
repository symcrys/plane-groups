// Bilder für das README erzeugen: das Bildschirmfoto der App (docs/screenshot.png) und kleine Bilder zu den Funktionen
// (docs/readme/). Jedes Bild ist eine Ansicht der App bzw. von Skript, Quiz oder Hilfeseite über ihre Adresse, wahlweise
// ein Ausschnitt (CSS-Selektor) und Bedienhandlungen davor (Klicks, Ziehen), die nicht in der Adresse stehen.
//
//   node tools/readme-bilder.ts            (im Ordner der App)
//
// Braucht Playwright mit Chromium (wie tools/skript-pdf.ts); mit CHROMIUM_PFAD=<Pfad> ein anderer Chromium.

import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { server } from 'kristallographie-gemeinsam/tools/server.ts';

/**
 * datei: Pfad unter dem Ordner der App; seite: HTML-Seite (Standard index.html); adresse: Hash bzw. Query und Hash;
 * ausschnitt: Selektor, sonst das ganze Fenster; hoehe: höchstens so viele CSS-Pixel von oben (Ausschnitt bzw. Fenster);
 * vorher: Klick auf einen Selektor oder Ziehen über Punkte in Bruchteilen eines Elements.
 */
export type Action = { klick: string } | { drag: string, points: [number, number][] };
export type Figure = { file: string, page?: string, urlState: string, ausschnitt?: string, height?: number, width?: number,
  previous?: Action[] };

/** Ein Strich im Entwurf (Werkzeug „Zeichnen“), Punkte in Bruchteilen von Tafel A. */
const STROKES: Action[] = [
  { klick: '#s-werkzeug-zeichnen' },
  { drag: '#bild-a', points: [[0.36, 0.3], [0.44, 0.33], [0.5, 0.4], [0.52, 0.5], [0.5, 0.58]] },
  { drag: '#bild-a', points: [[0.6, 0.32], [0.62, 0.38], [0.6, 0.44], [0.56, 0.47]] },
  { klick: '#s-werkzeug-verschieben' },
];
const DESIGN = '#m=entwurf&g=p4gm&basis=blatt,1,1/5,1/8,30;atom,2,1/2,0,0';

export const IMAGES: Figure[] = [
  { file: 'docs/screenshot.png', urlState: '#m=eg&g=p4gm' },
  // Ebenengruppen
  { file: 'docs/readme/eg-schritt.png', urlState: '#m=eg&g=p4mm&schritt=4', ausschnitt: '#bild-a' },
  { file: 'docs/readme/eg-herkunft.png', urlState: '#m=eg&g=p4gm&herkunft=1&erkl=4;0,0', ausschnitt: '#bild-a' },
  { file: 'docs/readme/eg-muster.png', urlState: '#m=eg&g=p4gm&mel=1', ausschnitt: '#bild-b' },
  // Gitter und Basis
  { file: 'docs/readme/struktur-hbn.png', urlState: '#m=struktur&v=hbn', ausschnitt: '#bild-a' },
  { file: 'docs/readme/struktur-parkett.png', urlState: '#m=struktur&v=a3464', ausschnitt: '#bild-b' },
  { file: 'docs/readme/struktur-mauer.png', urlState: '#m=struktur&v=fisch', ausschnitt: '#bild-b' },
  // Muster entwerfen
  { file: 'docs/readme/entwurf-zeichnen.png', urlState: DESIGN, previous: STROKES, ausschnitt: '.p-a', height: 530 },
  { file: 'docs/readme/entwurf-muster.png', urlState: `${DESIGN}&tap=1`, previous: STROKES, ausschnitt: '#bild-b' },
  { file: 'docs/readme/entwurf-ranken.png', urlState: '#m=entwurf&g=p6&basis=ranke,1,1/3,1/8,20;tropfen,2,3/5,1/3,40&tap=1', ausschnitt: '#bild-b' },
  // Skript, Quiz, Hilfe
  { file: 'docs/readme/skript.png', page: 'skript.html', urlState: '#gleitspiegelung', width: 1280, height: 800 },
  { file: 'docs/readme/quiz.png', page: 'quiz.html', urlState: '', width: 1280, height: 800 },
  { file: 'docs/readme/hilfe.png', page: 'hilfe.html', urlState: '#entwurf-tafel-a', width: 1280, height: 800 },
];

const WIDTH = 1440, HEIGHT = 860;

export async function readmeImages(root: string, images: Figure[], chrome: string | undefined = process.env.CHROMIUM_PFAD) {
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
        // Erste Schritte nicht im Bild
        await page.evaluate(() => document.querySelectorAll('#intro').forEach((e) => e.remove()));
        await page.waitForTimeout(400);
        for (const h of b.previous ?? []) {
          if ('klick' in h) { await page.click(h.klick, { timeout: 5000 }); continue; }
          const box = await page.locator(h.drag).boundingBox();
          if (!box) throw new Error(`${b.file}: ${h.drag} nicht sichtbar`);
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
        if (b.ausschnitt) {
          const el = page.locator(b.ausschnitt).first();
          await el.scrollIntoViewIfNeeded();
          const r = await el.boundingBox();
          if (!r) throw new Error(`${b.file}: ${b.ausschnitt} nicht sichtbar`);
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
