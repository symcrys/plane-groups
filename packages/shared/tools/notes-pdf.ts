// PDF version of notes (A4) with the browser Chromium via Playwright, for all apps of the family. The app calls
// notesPDF() from its own tools/notes-pdf.ts (title, address, preparation).
//
// The page is loaded via a small built-in web server, the figures are drawn by the same code as online. For the PDF:
// - figures with WebGL (selector static_) are drawn one at a time and inserted as images;
// - interactive figures (IDs in interactive) show a fixed state with a note on the online version;
// - relative links (app, quiz) point to the published page (base);
// - table of contents at the front, each chapter on a new page, bookmarks, header and footer.
//
// Needs Playwright with Chromium (npm install --no-save playwright && npx playwright install chromium); with
// CHROMIUM_PATH=<path> an existing Chromium (like tools/contrast.ts and tools/help-images.ts).

import { createRequire } from 'node:module';
import { server } from './server.ts';

const require = createRequire(import.meta.url);

const PRINT_CSS = `
  @page { size: A4; margin: 16mm 18mm 18mm 18mm; }
  html, body { background: #fff !important; }
  body { font-size: 10.5pt; line-height: 1.5; }
  article p, article li, article dd, .lead, figcaption, .fig-note { max-width: none !important; }
  header.top { position: static !important; box-shadow: none !important; border: 0 !important; padding: 0 0 6mm !important; }
  header.top .headtools { display: none !important; }
  header.top h1 { font-size: 24pt !important; }
  .page { display: block !important; max-width: none !important; padding: 0 !important; }
  .toc { position: static !important; max-height: none !important; overflow: visible !important; margin-bottom: 8mm; }
  .toc .card { border: 0 !important; background: none !important; padding: 0 !important; }
  .toc a { color: inherit !important; text-decoration: none !important; }
  main, article { max-width: none !important; margin: 0 !important; padding: 0 !important; }
  article > section { break-before: page; margin-top: 0 !important; }
  .teil { break-before: page; break-inside: avoid; }
  .teil + section { break-before: avoid; }
  h2, h3, h4, h5 { break-after: avoid; }
  figure, .fig-row, .fig-grid5, table, .tabwrap, .schema, .symlegende li, pre, .fig-note,
  .box.merke, .box.app, .box.ziele, .box.zusammen { break-inside: avoid; }
  /* zwei Reihen derselben Abbildung und ihre gemeinsame Anmerkung nicht trennen */
  .fig-row + .fig-row, .fig-row + .fig-note, .fig-grid5 + .fig-note { break-before: avoid; }
  p { orphans: 3; widows: 3; }
  .tabwrap { overflow: visible !important; }
  .static3d img { display: block; width: 100%; height: auto; }
  .pdfnote { color: #586472; }
  a { color: #0b63b6; }
  *, *::before, *::after { animation: none !important; transition: none !important; }
`;

const header_ = (links: string, right_: string) => `<div style="font: 7.5pt sans-serif; color:#7a8794; width:100%; padding:0 18mm; display:flex; justify-content:space-between;"><span>${links}</span><span>${right_}</span></div>`;

/**
 * root: folder of the app; out: output file; base: published address (with / at the end); title: name of the app;
 * version: version of the app; page: page of the notes; prepare(page): app-specific steps before capturing (e.g. bring
 * interactive figures into a state); static_: figures that are inserted as images; remainders: elements outside these
 * images that are removed afterwards (e.g. labels of the 3D views); interactive: IDs of interactive figures (note on
 * the online version); css: additional print styles.
 * @param options.chrome path of an existing Chromium (default: CHROMIUM_PATH, otherwise the one of Playwright)
 */
export async function notesPDF({
  root, out, base, title: title, version, page: htmlFile = 'notes.html', prepare = async () => {},
  static_ = 'figure[data-kind="3d"]', remainders = '.lbl3d', interactive = [], css = '', chrome = process.env.CHROMIUM_PATH,
}: { root: string; out: string; base: string; title: string; version: string; page?: string; prepare?: (page: import('playwright').Page) => Promise<void>; static_?: string; remainders?: string; interactive?: string[]; css?: string; chrome?: string }): Promise<{ count: number, error: string[] }> {
  const { chromium }: typeof import('playwright') = require('playwright');
  const srv = await server(root);
  const url = `http://127.0.0.1:${(srv.address() as import('node:net').AddressInfo).port}/${htmlFile}`;
  const browser = await chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const error: string[] = [];
  let count: number;
  try {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light', serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => error.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') error.push(m.text()); });
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    await prepare(page);

    // let figures with WebGL be drawn one at a time (the page only keeps the visible ones alive) and capture them
    const images: string[] = [];
    for (const fig of await page.$$(static_)) {
      await fig.scrollIntoViewIfNeeded();
      const kind = ((await fig.$('.fig-art')) as import('playwright').ElementHandle);
      await page.waitForFunction((el) => (el as Element).querySelector('canvas'), kind, { timeout: 20000 });
      await page.waitForTimeout(700);
      images.push((await kind.screenshot({ type: 'png' })).toString('base64'));
    }
    count = images.length;

    const german = await page.evaluate(() => document.documentElement.lang !== 'en');
    await page.evaluate(({ images, BASE, PAGE, PRINT_CSS, static_, remainders, interactive, german }) => {
      [...(document.querySelectorAll(static_) as NodeListOf<HTMLElement>)].forEach((fig, i) => {
        const fresh_ = document.createElement('div');
        fresh_.className = 'fig-art static3d';
        const img = document.createElement('img');
        img.alt = fig.dataset.alt || '';
        img.src = `data:image/png;base64,${images[i]}`;
        fresh_.appendChild(img);
        (fig.querySelector('.fig-art') as Element).replaceWith(fresh_);
        fig.removeAttribute('data-kind');
      });
      if (remainders) document.querySelectorAll(remainders).forEach((e) => { if (!e.closest('.static3d')) e.remove(); });
      for (const a of document.querySelectorAll('a[href]')) {
        const h = a.getAttribute('href');
        if (!h || h.startsWith('#') || /^[a-z]+:/i.test(h)) continue;
        // from the German version, app, quiz and help open in German
        a.setAttribute('href', BASE + (german ? h.replace(/^(index|quiz|help)\.html(\?|(?=#)|$)/, (_, s, q) => `${s}.html?lang=de${q ? '&' : ''}`) : h));
        a.removeAttribute('target');
      }
      for (const id of interactive) {
        const cap = document.querySelector(`#${id} figcaption`);
        const target_ = `${BASE}${PAGE}#${id}`;
        if (cap) cap.insertAdjacentHTML('beforeend', german ? ` <i class="pdfnote">Im PDF ein fester Zustand; interaktiv in der <a href="${target_}">Online-Version</a>.</i>` : ` <i class="pdfnote">A fixed state in the PDF; interactive in the <a href="${target_}">online version</a>.</i>`);
      }
      const el = document.createElement('style');
      el.textContent = PRINT_CSS;
      document.head.appendChild(el);
      document.documentElement.dataset.theme = 'light';
    }, { images, BASE: base, PAGE: htmlFile, PRINT_CSS: PRINT_CSS + css, static_, remainders, interactive, german });

    await page.emulateMedia({ media: 'print', colorScheme: 'light' });
    await page.waitForTimeout(800);
    await page.pdf({
      path: out, format: 'A4', printBackground: true, preferCSSPageSize: true, outline: true, tagged: true,
      displayHeaderFooter: true,
      headerTemplate: header_(`${title} · ${german ? 'Skript' : 'Notes'}`, `Version ${version}`),
      footerTemplate: header_(base.replace(/^https?:\/\//, '').replace(/\/$/, ''), german ? 'Seite <span class="pageNumber"></span> von <span class="totalPages"></span>' : 'Page <span class="pageNumber"></span> of <span class="totalPages"></span>'),
    });
  } finally {
    await browser.close();
    srv.close();
  }
  return { count: count, error: error };
}
