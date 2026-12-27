// Bilder der Hilfeseite erzeugen (Leitfaden Abschn. 5.3, #24, #114): Ausschnitte der App im hellen Modus. Je Schritt
// einer Anleitung mit `zeige` das Bedienelement umrahmt, je Bereich zum Nachschlagen die Elemente mit nummerierten
// Marken (Nummer in der Reihenfolge der Einträge).
//
//   npm run hilfe-bilder            (im Ordner der App: baut die App und fotografiert dist/)
//
// Je Sprache ein Lauf; mit --lang de werden die deutschen Texte der Daten gelesen und die App deutsch geöffnet.
//
// Liest die Daten der Hilfeseite aus js/hilfe-daten.ts der App (Export HILFE, Typ HilfeDaten aus
// pakete/gemeinsam/js/hilfe-seite.ts), öffnet die App je Bild mit seiner Adresse (`hilfeBilder`), klappt geschlossene
// Abschnitte um die Elemente auf (die Überschrift eines Abschnitts lässt ihn zu), führt `vorher` des Schritts aus
// (Klicks, Ziehen), markiert sie und schneidet den
// Ausschnitt aus: `ausschnitt` des Bereichs, sonst der Baustein um die Elemente (Karte, Tafel oder Kopfzeile), mit Rand.
// Ist der Ausschnitt höher als das Fenster oder hat er einen eigenen Scrollbereich (Seitenleiste), wird das Fenster so
// hoch, dass er ganz hineinpasst. Ausgabe unter public/<bilder> (Standard hilfe/); Bilder, die nicht mehr gebraucht werden oder
// nicht entstehen, löscht das Werkzeug. Breite 1280 px, deviceScaleFactor 2, Service Worker gesperrt.
// Fehlt links neben einem grossen nummerierten Baustein der Platz für seine Nummer (Übersichtsbild: Bausteine am Rand
// und dicht nebeneinander), bekommt die Seite nur für dieses Bild links Rand und grössere Abstände zwischen den Tafeln
// (RAUM), damit die Nummern links daneben stehen statt auf der Rahmenlinie (Thomas, 15.11.2026, #114).
//
// Braucht Playwright mit Chromium (wie tools/skript-pdf.ts); mit CHROMIUM_PFAD=<Pfad> ein anderer Chromium.

import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { server } from './server.ts';

import type { HelpData } from '../js/hilfe-seite.ts';

// hilfe-seite.ts liegt in common unter js/, in einer App unter pakete/gemeinsam/js/ (diese Datei dort in pakete/gemeinsam/tools/)
const here = dirname(fileURLToPath(import.meta.url));
const core = [join(here, '../js/hilfe-seite.ts'), join(here, '../../pakete/gemeinsam/js/hilfe-seite.ts')].find((p) => existsSync(p));
if (!core) throw new Error('hilfe-seite.ts nicht gefunden (weder ../js/ noch ../../pakete/gemeinsam/js/)');
// Sprache des Laufs; vor jedem Import von Texten, denn diese stehen mit dem Laden fest
const lang = process.argv[process.argv.indexOf('--lang') + 1] === 'de' ? 'de' : 'en';
if (process.argv.includes('--lang')) (globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = lang;
const coreModule: typeof import('../js/hilfe-seite.ts') = await import(pathToFileURL(core).href);
const helpImages = coreModule.helpImages;

/** Bausteine, deren Ausschnitt ein Bild zeigt (der nächste um das Element), wenn der Bereich keinen `ausschnitt` nennt. */
export const BUILDING_BLOCK = '.card, .panel, header.top';
/** Rand um den Ausschnitt in CSS-Pixeln. */
const MARGIN = 12;
/** Farbe der Markierung (Akzent hell, wie --accent2 in base.css). */
const MARK = '#bc3f0c';
/** Platz für eine Nummer links neben einem grossen Baustein (Durchmesser 20 px, Abstand 6 px, Rand 2 px). */
const SPACE = 30;
/** Fenster: Breite und Höhe, die das Fenster höchstens bekommt (für hohe Ausschnitte). */
const WIDTH = 1280, HEIGHT = 900, HEIGHT_MAX = 4000;

/**
 * Bilder erzeugen. root: Ordner der gebauten App; ziel: Ordner, unter dem die Bilder liegen; daten: Daten der
 * Hilfeseite; chrome: Pfad zu einem anderen Chromium.
 * Gibt die geschriebenen Dateien und die Fehler zurück (z. B. fehlendes Element).
 */
export async function makeHelpImages({ root, target_ = root, data, chrome = process.env.CHROMIUM_PFAD, lang = 'en' }: { root: string, target_?: string, data: HelpData, chrome?: string, lang?: 'en' | 'de' }): Promise<{ files: string[], fehler: string[] }> {
  const require = createRequire(import.meta.url);
  const { chromium }: typeof import('playwright') = require('playwright');
  const app = data.app ?? 'index.html';
  const folder = join(target_, data.images ?? 'hilfe/');
  mkdirSync(folder, { recursive: true });
  const srv = await server(root);
  const basis = `http://127.0.0.1:${(srv.address() as import('node:net').AddressInfo).port}/`;
  const browser = await chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const files: string[] = [], error = [];
  try {
    for (const b of helpImages(data)) {
      // je Bild ein neuer Kontext: leerer Speicher, damit kein Zustand aus dem vorigen Bild übrig bleibt
      const ctx = await browser.newContext({ colorScheme: 'light', viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const console_: string[] = [];
      page.on('pageerror', (e) => console_.push(e.message));
      try {
        const urlState = new URL(app + b.urlState, basis);
        urlState.searchParams.set('lang', lang);
        await page.goto(urlState.href, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        // die App zeichnet erst nach dem Laden des Rechenkerns; fehlt das Element dann noch, meldet es der Schritt unten
        for (const sel of b.showIt) await page.waitForSelector(sel, { state: 'attached', timeout: 5000 }).catch(() => {});
        // 1. Abschnitte aufklappen, Ausschnitt bestimmen und die nötige Höhe des Fensters messen
        const prepared = await page.evaluate(({ showIt, ausschnitt: viewport, buildingBlock, numbers, space }) => {
          const els: Element[] = [];
          for (const sel of showIt) {
            const el = document.querySelector(sel);
            if (!(el instanceof HTMLElement || el instanceof SVGElement)) return { fehlt: sel };
            // Abschnitte um das Element aufklappen; ist es die Überschrift eines Abschnitts, bleibt dieser zu (der
            // Schritt zeigt, wo man ihn öffnet)
            const start = el.tagName === 'SUMMARY' ? el.parentElement?.parentElement : el.parentElement;
            for (let d = start?.closest('details'); d; d = d.parentElement?.closest('details')) {
              if (d instanceof HTMLDetailsElement) d.open = true;
            }
            els.push(el);
          }
          // Platz links neben grossen Bausteinen für die Nummer: am Rand oder dicht an einem anderen Element fehlt er
          if (numbers) {
            const rs = els.map((el) => el.getBoundingClientRect());
            const narrow = rs.some((r, i) => r.width > 140 && r.height > 80 && (r.left < space
              || rs.some((o, j) => j !== i && o.right > r.left - space && o.left < r.left && o.top < r.bottom && o.bottom > r.top)));
            if (narrow) {
              const st = document.createElement('style');
              st.textContent = `html { padding-left: ${space}px; } .layout { gap: ${space + 6}px; } .figs { column-gap: ${space}px; } .werk { row-gap: ${space - 8}px; }`;
              document.head.append(st);
            }
          }
          const frame = viewport ? document.querySelector(viewport) : null;
          if (viewport && !frame) return { fehlt: viewport };
          const boxes = frame ? [frame] : [...new Set(els.map((el) => el.closest(buildingBlock) ?? el))];
          // Höhe, damit alle Bausteine samt eigenem Scrollbereich ganz ins Fenster passen
          let height = 0;
          for (const box of boxes) {
            const r = box.getBoundingClientRect();
            const top_ = r.top + scrollY;
            const full = box instanceof HTMLElement && box.scrollHeight > box.clientHeight + 1 ? box.scrollHeight + (r.height - box.clientHeight) : r.height;
            height = Math.max(height, top_ + full);
          }
          return { height: Math.ceil(height + 40) };
        }, { showIt: b.showIt, ausschnitt: b.ausschnitt ?? null, buildingBlock: BUILDING_BLOCK, numbers: b.numbers, space: SPACE });
        if ('fehlt' in prepared) throw new Error(`kein Element ${prepared.fehlt} unter ${b.urlState}`);
        if (prepared.height > HEIGHT_MAX) error.push(`${b.quelle}: Ausschnitt ${prepared.height} px hoch, abgeschnitten bei ${HEIGHT_MAX} px`);
        if (prepared.height > HEIGHT) {
          await page.setViewportSize({ width: WIDTH, height: Math.min(HEIGHT_MAX, prepared.height) });
          await page.waitForTimeout(100);
        }
        // Bedienhandlungen für Zustand, der nicht in der Adresse steht (Werkzeug, Striche): nach dem Aufklappen und der
        // Grösse des Fensters, damit kein Neuzeichnen danach den Zustand ändert
        for (const h of b.previous ?? []) {
          if ('klick' in h) { await page.click(h.klick, { timeout: 5000 }); continue; }
          if (h.points.length < 2) throw new Error(`Ziehen über ${h.drag} ohne mindestens zwei Punkte`);
          const place_ = page.locator(h.drag);
          await place_.scrollIntoViewIfNeeded({ timeout: 5000 });
          const box = await place_.boundingBox();
          if (!box) throw new Error(`kein sichtbares Element ${h.drag} zum Ziehen unter ${b.urlState}`);
          const windowEl = page.viewportSize() ?? { width: WIDTH, height: HEIGHT };
          const pt = ([fx, fy]: [number, number]) => [box.x + fx * box.width, box.y + fy * box.height];
          const points = h.points.map(pt);
          if (points.some(([x, y]) => x < 0 || y < 0 || x > windowEl.width || y > windowEl.height)) throw new Error(`Ziehen über ${h.drag}: Punkte ausserhalb des Fensters`);
          await page.mouse.move(points[0][0], points[0][1]);
          await page.mouse.down();
          for (const [x, y] of points.slice(1)) await page.mouse.move(x, y, { steps: 8 });
          await page.mouse.up();
        }
        if (b.previous) {
          // Zeiger weg, damit kein Tooltip ins Bild gerät
          await page.mouse.move(0, 0);
          await page.waitForTimeout(200);
        }
        // 2. an den Ausschnitt scrollen, Marken zeichnen, Ausschnitt in Koordinaten des Fensters zurückgeben
        const frame = await page.evaluate(({ showIt, numbers, ausschnitt: viewport, buildingBlock, edge, mark }) => {
          const els = showIt.map((sel) => (document.querySelector(sel) as Element));
          const frameEl = viewport ? document.querySelector(viewport) : null;
          const boxes = frameEl ? [frameEl] : [...new Set(els.map((el) => el.closest(buildingBlock) ?? el))];
          const topDoc = Math.min(...[...boxes, ...els].map((e) => e.getBoundingClientRect().top + scrollY));
          scrollTo(0, Math.max(0, topDoc - edge - 20));
          const parts: { left: number, top: number, right: number, bottom: number }[] = boxes.map((e) => e.getBoundingClientRect());
          const rects = els.map((el) => el.getBoundingClientRect());
          const fallback: number[] = [];
          const occupied = rects.map((r) => ({ left: r.left - 4, top: r.top - 4, right: r.right + 4, bottom: r.bottom + 4 }));
          /** Marke, die das Element umschliesst (verschachtelte Einträge): ihre Fläche ist kein Hindernis. */
          const covers = (o: { left: number, top: number, right: number, bottom: number }, r: DOMRect) => o.left <= r.left && o.top <= r.top && o.right >= r.right && o.bottom >= r.bottom;
          const intersects = (a: { left: number, top: number, right: number, bottom: number }, b: { left: number, top: number, right: number, bottom: number }) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          els.forEach((el, i) => {
            const r = rects[i];
            const m = document.createElement('div');
            m.setAttribute('data-hilfe-marke', '');
            Object.assign(m.style, {
              position: 'fixed', left: `${r.left - 4}px`, top: `${r.top - 4}px`, width: `${r.width + 8}px`, height: `${r.height + 8}px`,
              border: `${numbers ? 2 : 3}px solid ${mark}`, borderRadius: '8px', pointerEvents: 'none', zIndex: '2147483646', boxSizing: 'border-box',
            });
            document.body.append(m);
            parts.push({ left: r.left - 8, top: r.top - 8, right: r.right + 8, bottom: r.bottom + 8 });
          });
          if (numbers) els.forEach((_, i) => {
            const r = rects[i];
            // Nummer: Lagen der Reihe nach probieren, die erste, die keine andere Marke und keine Nummer überdeckt.
            // Grosse Elemente (z. B. Tafel): links davor nahe der oberen Ecke, sonst auf der oberen Rahmenlinie nahe der
            // linken, dann der rechten Ecke (dort kann die Nummer eine Überschrift darüber streifen); breite (z. B. Überschrift eines Abschnitts, nicht in einer anderen Marke): links davor; sonst darüber, darunter, links, rechts;
            // zuletzt innen in der Ecke oben links.
            const d = 20, h = d / 2;
            const large = r.width > 140 && r.height > 80, wide = r.width > 140;
            const p2 = (x: number, y: number): [number, number] => [x, y];
            const positions = large ? [p2(r.left - 6 - h, r.top + 10 + h), p2(r.left + 10 + h, r.top - 4), p2(r.right - 10 - h, r.top - 4)]
              : [...(wide && !occupied.some((o, j) => j !== i && covers(o, r)) ? [p2(r.left - 6 - h, r.top + r.height / 2)] : []), p2(r.left + r.width / 2, r.top - 2 - h), p2(r.left + r.width / 2, r.bottom + 2 + h),
                p2(r.left - 6 - h, r.top + r.height / 2), p2(r.right + 6 + h, r.top + r.height / 2)];
            const box = ([x, y]: [number, number]) => ({ left: x - h, top: y - h, right: x + h, bottom: y + h });
            const free = positions.find((p) => { const b = box(p); return b.left >= 2 && b.top >= 2 && b.right <= innerWidth - 2 && b.bottom <= innerHeight - 2 && occupied.every((o, j) => j === i || covers(o, r) || !intersects(b, o)); });
            if (!free) fallback.push(i + 1);
            // Notlösung: bei grossen Elementen auf der oberen Rahmenlinie (streift höchstens einen Nachbarrahmen), sonst innen
            const [x, y] = free ?? (large ? [r.left + 10 + h, Math.max(h + 2, r.top - 4)] : [r.left + h + 2, r.top + h + 2]);
            const cx = x, cy = y;
            const n = document.createElement('div');
            n.setAttribute('data-hilfe-marke', '');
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
          const links = Math.max(0, Math.min(...parts.map((t) => t.left)) - edge), top_ = Math.max(0, Math.min(...parts.map((t) => t.top)) - edge);
          const right_ = Math.min(innerWidth, Math.max(...parts.map((t) => t.right)) + edge), below_ = Math.min(innerHeight, Math.max(...parts.map((t) => t.bottom)) + edge);
          return { x: links, y: top_, width: right_ - links, height: below_ - top_, fallback };
        }, { showIt: b.showIt, numbers: b.numbers, ausschnitt: b.ausschnitt ?? null, buildingBlock: BUILDING_BLOCK, edge: MARGIN, mark: MARK });
        if (frame.width < 1 || frame.height < 1) throw new Error(`${b.showIt.join(', ')} ist nicht sichtbar`);
        if (frame.fallback.length) error.push(`${b.quelle}: Nummer ${frame.fallback.join(', ')} ohne freien Platz (Notlösung)`);
        await page.screenshot({ path: join(folder, b.file), clip: { x: frame.x, y: frame.y, width: frame.width, height: frame.height }, animations: 'disabled' });
        files.push(b.file);
        if (console_.length) error.push(`${b.quelle}: Fehler der Seite: ${console_.join('; ')}`);
      } catch (e) {
        // ein altes Bild nicht stehen lassen: pruefeHilfe() meldet das fehlende, ein veraltetes bliebe unbemerkt
        rmSync(join(folder, b.file), { force: true });
        error.push(`${b.quelle}: ${e instanceof Error ? e.message : String(e)}`);
      } finally {
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    srv.close();
  }
  // nicht mehr gebrauchte Bilder entfernen, damit pruefeHilfe() keine überzähligen meldet
  const used = new Set(helpImages(data).map((b) => b.file));
  for (const f of readdirSync(folder)) if (f.endsWith('.png') && !used.has(f)) rmSync(join(folder, f));
  return { files, fehler: error };
}

// Direkt gestartet: im Ordner der App
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const app = resolve('.');
  const module_: { HELP?: HelpData } = await import(pathToFileURL(join(app, 'src/hilfe-daten.ts')).href);
  if (!module_.HELP) { console.error('src/hilfe-daten.ts exportiert kein HILFE'); process.exit(2); }
  const { files, fehler: error } = await makeHelpImages({ root: join(app, 'dist'), target_: join(app, 'public'), data: module_.HELP, lang });
  console.log(`${files.length} Bilder in public/${module_.HELP.images ?? 'hilfe/'}`);
  for (const f of error) console.error(f);
  process.exit(error.length ? 1 : 0);
}
