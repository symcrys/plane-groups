// Kontraste nach WCAG 2.2 messen (Leitfaden Abschn. 5.4, #65): Text (1.4.3) und Grafik (1.4.11), hell und dunkel.
//
//   node tools/kontraste.ts [Arbeitsordner] [Seite …]
//
// Arbeitsordner: absolut oder mit „.“ beginnend, Ordner mit den Repositories nebeneinander (Standard: der Ordner über
// crystallography-common bzw. über der App, wenn die Datei als pakete/gemeinsam/tools/ in einer App liegt). Seiten relativ dazu, z. B. `stereography/` oder `plane-groups/skript.html`; ohne Angabe App,
// Skript und Quiz jeder App im Arbeitsordner (Ordner mit lib/common/); eine Seite darf einen Zustand tragen
// (`stereography/#m=form`). Ausgabe: je Seite und Farbschema die Befunde, gruppiert nach Farbpaar; Exitcode 1, wenn ein
// Text die Schwelle verfehlt (Grafik entscheidet die Durchsicht).
//
// Gemessen wird die gerenderte Seite (Chromium über Playwright): Textfarbe gegen den Hintergrund, der sich aus den
// Hintergrundfarben der Vorfahren ergibt (mit Transparenz und Deckkraft); Text in SVG gegen seinen Hof oder die Flächen,
// die ihn umschliessen, mit denselben Schwellen. Gesperrte Bedienelemente sind nach WCAG ausgenommen und werden nur
// gezählt. Grafik (SVG-Linien und -Flächen unter 3 : 1) wird als Liste zur Durchsicht ausgegeben: Ob eine Linie zum
// Verständnis nötig ist (1.4.11) oder nur stützt, entscheidet der Mensch.
// Grenzen: Text über Bildern, Verläufen oder Mustern wird als „unsicher“ gemeldet, nicht gemessen; Inhalte von
// <canvas> (3D), Pfeilspitzen (<marker>), <use>, Tooltips und Zustände nach Bedienung ausser den angegebenen Adressen
// fehlen; Abbildungen, die erst beim Hineinscrollen geladen werden, fehlen, wenn sie beim Messen nicht da sind. Flächen
// unter SVG-Text: nur solche, die ihn mit ihrem umschreibenden Rechteck ganz umfassen und Mausereignisse annehmen
// (`elementsFromPoint`, also nicht mit `pointer-events: none`). Die Deckkraft einer Gruppe wird je Element
// verrechnet, nicht auf das fertige Bild der Gruppe (bei abgeblendeten Gruppen mit Hof leicht abweichend).
//
// Braucht Playwright mit Chromium (wie tools/skript-pdf.ts); mit CHROMIUM_PFAD=<Pfad> ein anderer Chromium.

import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { server } from './server.ts';

/**
 * Schwellen nach WCAG 2.2: Text 4,5, grosser Text 3 (1.4.3), Grafik und Bedienelemente 3 (1.4.11). Beschriftungen in
 * Abbildungen (SVG-Text) sind Text und haben dieselben Schwellen (Leitfaden Abschn. 5.4, Entscheidung Thomas, 8.11.2026).
 */
export const THRESHOLD = { text: 4.5, gross: 3, graphic: 3 };

export type RGBA = [number, number, number, number];

/**
 * Relative Leuchtdichte nach WCAG (sRGB, Werte 0–255).
 */
export function luminance(c: RGBA | [number, number, number]) {
  const k = c.slice(0, 3).map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2];
}

/**
 * Kontrastverhältnis zweier deckender Farben (1 bis 21).
 */
export function contrast(a: RGBA | [number, number, number], b: RGBA | [number, number, number]) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/**
 * Farbe a (mit Deckkraft a[3], 0–1) über der deckenden Farbe b.
 */
export function above(a: RGBA, b: RGBA): RGBA {
  const t = a[3];
  return [a[0] * t + b[0] * (1 - t), a[1] * t + b[1] * (1 - t), a[2] * t + b[2] * (1 - t), 1];
}

/** #rrggbb einer Farbe. */
export const hex = (c: RGBA | number[]) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/**
 * Im Browser: alle sichtbaren Texte und SVG-Grafiken mit Farbe, Hintergrund und Grösse. Läuft in der Seite
 * (page.evaluate); deshalb ohne Verweise nach aussen.
 */
function measureInBrowser() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const ctx = (cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D);
  /**
   * CSS-Farbe (jede Schreibweise, auch color-mix) mit zusätzlicher Deckkraft über eine deckende Farbe legen; die
   * Leinwand mischt, wie der Browser es tut. Ohne Umweg über eine Rückrechnung der Transparenz (ungenau bei kleinem
   * Alpha).
 */
  const shuffleIt = (css: string, under: number[], cover: number = 1) => {
    ctx.globalAlpha = 1; ctx.fillStyle = `rgb(${under.slice(0, 3).map(Math.round).join(',')})`; ctx.fillRect(0, 0, 1, 1);
    ctx.globalAlpha = Math.max(0, Math.min(1, cover)); ctx.fillStyle = '#000'; ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], 1];
  };
  /** Ist eine Farbe ganz durchsichtig (jede Schreibweise, auch color(… / 0))? Muster url(…) zählen nicht dazu. */
  const empty = (css: string) => {
    if (css === 'none' || css.startsWith('url(')) return css === 'none';
    ctx.clearRect(0, 0, 1, 1); ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1);
    return ctx.getImageData(0, 0, 1, 1).data[3] === 0;
  };
  /** Muster oder Verlauf (url(…)): Farbe nicht bestimmbar. */
  const pattern = (css: string) => css.startsWith('url(');
  /** Hintergrund hinter einem HTML-Element und ob ein Bild oder Verlauf darunter liegt. */
  const background = (el: Element) => {
    const chain: Element[] = [];
    for (let e = (el as Element | null); e; e = e.parentElement) chain.unshift(e);
    let bg = [255, 255, 255, 1];
    let unsure = false;
    for (const e of chain) {
      if (e instanceof SVGElement) continue;
      const cs = getComputedStyle(e);
      // eine deckende Farbe darüber macht ein Bild darunter bedeutungslos
      if (!empty(cs.backgroundColor)) {
        bg = shuffleIt(cs.backgroundColor, bg);
        if (shuffleIt(cs.backgroundColor, [0, 0, 0, 1]).every((v, i) => v === bg[i])) unsure = false;
      }
      if (cs.backgroundImage !== 'none') unsure = true;
    }
    return { bg, unsure };
  };
  /** Produkt der Deckkraft über die Vorfahren. */
  const opacity = (el: Element) => { let o = 1; for (let e = (el as Element | null); e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  const SHAPE = 'line, path, circle, ellipse, rect, polygon, polyline';
  /**
   * Hintergrund eines Texts in einer Grafik: die gefüllten Formen unter seiner Mitte, die ihn ganz umfassen, über dem
   * Hintergrund des HTML-Elements um die Grafik.
 */
  const reason = (el: Element, x: number, y: number) => {
    const svg = el.closest('svg');
    // elementsFromPoint sieht nur den sichtbaren Ausschnitt: das Element vorher hineinrollen
    if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) {
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect(); x = r.x + r.width / 2; y = r.y + r.height / 2;
    }
    const html = background(svg?.parentElement ?? el);
    if (!svg) return html;
    // nur Flächen, die den Text ganz umfassen (z. B. ein Kreis hinter einer Ziffer), keine Linien, die ihn kreuzen
    const t = el.getBoundingClientRect();
    const covers = (e: Element) => { const u = e.getBoundingClientRect(); return u.left <= t.left && u.right >= t.right && u.top <= t.top && u.bottom >= t.bottom; };
    const under = document.elementsFromPoint(x, y).filter((e) => e !== el && !el.contains(e) && svg.contains(e) && e.matches(SHAPE) && covers(e));
    // von unten nach oben über den HTML-Hintergrund legen (deckende Flächen ersetzen, was darunter liegt)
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
  /** Kurzer Selektor zur Wiedererkennung. */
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
    if (r.width <= 1 && r.height <= 1) return false; // auch .sr (1 × 1 px)
    const cs = getComputedStyle(el);
    return cs.visibility === 'visible' && el.getClientRects().length > 0;
  };
  /** Nach WCAG ausgenommen: gesperrtes Bedienelement, auch die Beschriftung eines gesperrten Felds. */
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
    if (pattern(colorText)) { texts.push({ fg: [0, 0, 0, 1], bg: [0, 0, 0, 1], unsure: true, svg, gross: false, gesperrt: false, where_: where_(el), text: '' }); continue; }
    if (empty(colorText)) continue;
    const r = el.getBoundingClientRect();
    const g0 = svg ? reason(el, r.x + r.width / 2, r.y + r.height / 2) : background(el);
    let { bg } = g0;
    const { unsure } = g0;
    // Text mit Hof (Strich unter der Füllung, paint-order: stroke): Grund ist der Hof
    const halo = svg && !empty(cs.stroke) && parseFloat(cs.strokeWidth) >= 1.5 && cs.paintOrder.startsWith('stroke');
    if (halo) bg = shuffleIt(cs.stroke, bg, Number(cs.strokeOpacity) * opacity(el));
    const size = parseFloat(cs.fontSize);
    const weight = Number(cs.fontWeight) || 400;
    texts.push({
      fg: shuffleIt(colorText, bg, (svg ? Number(cs.fillOpacity) : 1) * opacity(el)), bg, unsure, svg,
      gross: size >= 24 || (size >= 18.66 && weight >= 700),
      gesperrt: locked(el), where_: where_(el), text: (n.textContent ?? '').trim().slice(0, 40),
    });
  }
  const graphic: any[] = [];
  let equal = 0;
  for (const el of document.querySelectorAll(`svg :is(${SHAPE})`)) {
    if (!visible(el) || el.closest('defs, marker, pattern, clipPath, mask')) continue;
    const cs = getComputedStyle(el);
    // Grafik gegen den Grund der Tafel bzw. Abbildung (Linien kreuzen einander; ein Vergleich mit dem, was gerade
    // darunter liegt, sagte nichts)
    const { bg } = background(el.closest('svg')?.parentElement ?? el);
    const o = opacity(el);
    for (const [art, value_, cover] of [['Strich', cs.stroke, cs.strokeOpacity], ['Fläche', cs.fill, cs.fillOpacity]]) {
      if (empty(value_)) continue;
      if (art === 'Strich' && parseFloat(cs.strokeWidth) <= 0) continue;
      if (art === 'Fläche' && el.matches('line')) continue; // eine Linie hat keine Fläche
      const fg = shuffleIt(value_, bg, Number(cover) * o);
      // in der Farbe des Grunds: Freistellung (Rand um Symbole) oder Abdeckung, keine Information
      if (fg.every((v, i) => Math.abs(v - bg[i]) < 1.5)) { equal++; continue; }
      graphic.push({ fg, bg, art, where_: where_(el) });
    }
  }
  const canvasEl = document.querySelectorAll('canvas').length;
  return { texts, graphic, equal, canvasEl };
}

/**
 * Seiten messen.
 */
export async function contrasts({ root, pages, chrome = process.env.CHROMIUM_PFAD }: { root: string, pages: string[], chrome?: string }) {
  const require = createRequire(import.meta.url);
  const { chromium }: typeof import('playwright') = require('playwright');
  const srv = await server(root);
  const port = (srv.address() as import('node:net').AddressInfo).port;
  const browser = await chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const results: { page: string, schema: string, text: any[], gesperrt: number, unsure: any[], graphic: any[], equal: number, canvasEl: number, fehler: string[] }[] = [];
  try {
    for (const htmlFile of pages) {
      for (const schema of (['light', 'dark'] as const)) {
        const ctx = await browser.newContext({ colorScheme: schema, viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block' });
        const page = await ctx.newPage();
        const error: string[] = [];
        page.on('pageerror', (e: Error) => error.push(String(e)));
        const answer = await page.goto(`http://127.0.0.1:${port}/${htmlFile}`, { waitUntil: 'networkidle' }).catch(() => null);
        if (!answer || !answer.ok()) throw new Error(`kontraste: Seite ${htmlFile} nicht gefunden (Arbeitsordner ${root})`);
        await page.evaluate(() => document.fonts.ready);
        // eingeklappte Abschnitte öffnen, damit ihr Inhalt mitgemessen wird
        await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
        await page.waitForTimeout(200);
        const m = await page.evaluate(measureInBrowser);
        const text = [];
        let locked = 0;
        const unsure = [];
        for (const t of m.texts) {
          if (t.gesperrt) { locked++; continue; }
          if (t.unsure) { unsure.push(t); continue; }
          const k = contrast(t.fg, t.bg);
          const expected_ = t.gross ? THRESHOLD.gross : THRESHOLD.text;
          if (k < expected_) text.push({ ...t, k, expected_ });
        }
        const graphic = m.graphic.map((g: any) => ({ ...g, k: contrast(g.fg, g.bg) })).filter((g: any) => g.k < THRESHOLD.graphic);
        results.push({ page: htmlFile, schema: schema === 'light' ? 'hell' : 'dunkel', text, gesperrt: locked, unsure, graphic, equal: m.equal, canvasEl: m.canvasEl, fehler: error });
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
 * Befunde nach Farbpaar zusammenfassen (je Paar Anzahl, Verhältnis und Beispiele).
 */
function grouped(list: any[], extra: (x: any) => string = () => '') {
  const g: Map<string, { k: number, n: number, bsp: string[] }> = new Map();
  for (const x of list) {
    const schl = `${hex(x.fg)} auf ${hex(x.bg)}${extra(x)}`;
    const e = g.get(schl) ?? { k: x.k, n: 0, bsp: ([] as string[]) };
    e.n++; if (e.bsp.length < 3) e.bsp.push(`${x.where_}${x.text ? ` „${x.text}“` : ''}`);
    g.set(schl, e);
  }
  return [...g].sort((a, b) => a[1].k - b[1].k).map(([s, e]) => `  ${e.k.toFixed(2)} : 1  ${s}  (${e.n}×)  ${e.bsp.join(' | ')}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  // Arbeitsordner: absoluter oder mit „.“ beginnender Pfad; Seiten sind relativ zu ihm
  const here = dirname(fileURLToPath(import.meta.url));
  // in crystallography-common: tools/ → Arbeitsordner zwei Ebenen höher; in einer App: pakete/gemeinsam/tools/ → drei Ebenen
  const standard = join(here, ...(here.endsWith(join('tools', 'common')) ? ['..', '..', '..'] : ['..', '..']));
  const root = resolve(args[0] && (isAbsolute(args[0]) || args[0].startsWith('.')) ? args.shift() ?? '' : standard);
  const pages = args.length ? args : readdirSync(root).filter((d) => existsSync(join(root, d, 'lib', 'common')))
    .flatMap((d) => [`${d}/`, `${d}/skript.html`, `${d}/quiz.html`].filter((s) => existsSync(join(root, s.endsWith('/') ? s + 'index.html' : s))));
  if (!pages.length) {
    console.error(`kontraste: keine Seiten gefunden in ${root} (erwartet: Ordner mit lib/common/ und index.html)`);
    process.exit(2);
  }
  const res = await contrasts({ root, pages });
  let isMissing = 0;
  for (const e of res) {
    console.log(`\n== ${e.page} (${e.schema})`);
    if (e.fehler.length) console.log('  Fehler auf der Seite: ' + e.fehler.join('; '));
    if (e.text.length) { isMissing += e.text.length; console.log('Text unter der Schwelle:'); console.log(grouped(e.text, (x) => ` (Soll ${x.expected_})`).join('\n')); }
    if (e.unsure.length) console.log(`Text über Bild oder Verlauf, nicht gemessen: ${e.unsure.length}`);
    if (e.graphic.length) { console.log('Grafik unter 3 : 1 (Durchsicht: nötig oder schmückend?):'); console.log(grouped(e.graphic, (x) => `, ${x.art}`).join('\n')); }
    console.log(`  gesperrte Elemente (ausgenommen): ${e.gesperrt}; Grafik in der Farbe des Grunds (Freistellung): ${e.equal}; <canvas> nicht gemessen: ${e.canvasEl}`);
  }
  process.exitCode = isMissing ? 1 : 0;
}
