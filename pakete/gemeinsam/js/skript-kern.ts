// Skript: gemeinsame Teile aller Apps der Familie. Inhaltsverzeichnis mit Kennzeichnung der Vertiefungen,
// Links „In der App öffnen“, Nachladen aufwendiger Abbildungen beim Hineinscrollen, Querstriche in SVG-Text.
// Die Abbildungen selbst zeichnet jede App mit ihrem eigenen Code. Stile in css/skript.css.

import { t } from './language.ts';
import { elements } from './seite.ts';

/**
 * „In der App öffnen“ an die Bildunterschrift einer Abbildung mit data-app (Link-Adresse der App).
 */
export function appLink(fig: HTMLElement, page: string = 'index.html') {
  const cap = fig.querySelector('figcaption');
  if (!cap || cap.querySelector('.to-app')) return;
  const a = document.createElement('a');
  a.className = 'to-app';
  a.href = page + fig.dataset.app;
  a.textContent = fig.closest('.fig-grid5') ? t('App', 'App') : t('In der App öffnen', 'Open in the app');
  cap.append(' ', a);
}

// ------------------------------------------------------------------ Nachladen beim Hineinscrollen
// Für Abbildungen, die viel kosten (z. B. 3D-Ansichten mit WebGL: Browser halten nur wenige Kontexte gleichzeitig,
// Safari auf iPhone/iPad etwa 8). Nur Abbildungen in der Nähe des sichtbaren Bereichs leben: beim Hineinscrollen
// zeigen(fig), beim Verlassen freigeben(fig). Rückgabe: lebt(fig), z. B. um nach einem asynchronen Laden zu prüfen,
// ob die Abbildung inzwischen wieder aus dem Bild gescrollt ist.
export function reload(figs: Element[], { zeigen: show, release, errorText = t('Die Abbildung konnte nicht geladen werden.', 'The figure could not be loaded.'), edge = '300px 0px' }: { zeigen: (fig: Element) => unknown, release: (fig: Element) => void, errorText?: string, edge?: string }): { alive: (fig: Element) => boolean } {
  const live: Set<Element> = new Set();
  const alive = (fig: Element) => live.has(fig);
  if (!figs.length) return { alive };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) { live.delete(e.target); release(e.target); continue; }
      if (live.has(e.target)) continue;
      live.add(e.target);
      let p;
      try { p = Promise.resolve(show(e.target)); } catch (err) { p = Promise.reject(err); }
      p.catch((err) => {
        const art = e.target.querySelector('.fig-art');
        if (art) art.innerHTML = `<p class="fig-err">${errorText}</p>`;
        console.error(err);
      });
    }
  }, { rootMargin: edge });
  figs.forEach((f) => io.observe(f));
  return { alive };
}

// ------------------------------------------------------------------ Querstriche in gezeichneten Abbildungen
// In SVG-Text sitzt text-decoration: overline auf Höhe der Oberlänge, deutlich zu hoch, und läuft über
// benachbarte Ziffern durch. Deshalb eigene Striche knapp über jeder Ziffer
// (<tspan class="ovs">); Lage aus der gerenderten Schrift, Farbe wie der Text.
export function overbars() {
  for (const old of document.querySelectorAll('.ovs-bar')) old.remove();
  for (const text of elements('figure svg text', SVGTextElement)) {
    const marked = [...text.querySelectorAll('tspan.ovs')];
    if (!marked.length) continue;
    const cs = getComputedStyle(text);
    const fs = parseFloat(cs.fontSize);
    const h = Math.max(1, 0.075 * fs);
    const base = parseFloat(text.getAttribute('y') ?? '');
    let i = 0;
    for (const node of text.childNodes) {
      const n = [...(node.textContent ?? '')].length;
      if (node instanceof Element && node.classList.contains('ovs')) {
        for (let k = 0; k < n; k++) {
          const e = text.getExtentOfChar(i + k);
          const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          r.setAttribute('class', 'ovs-bar');
          r.setAttribute('x', (e.x + 0.09 * fs).toFixed(1));
          r.setAttribute('y', (base - 0.82 * fs - h).toFixed(1));
          r.setAttribute('width', Math.max(1, e.width - 0.18 * fs).toFixed(1));
          r.setAttribute('height', h.toFixed(2));
          r.style.fill = cs.fill;
          text.after(r);
        }
      }
      i += n;
    }
  }
}

// ------------------------------------------------------------------ Inhaltsverzeichnis
export function toc() {
  const links = [...document.querySelectorAll('.toc a[href^="#"]')];
  const byId = new Map(links.map((a) => [(a.getAttribute('href') ?? '').slice(1), a]));
  const secs = elements('main section[id]').filter((s) => byId.has(s.id));
  if (!secs.length) return;
  // Vertiefungen im Inhaltsverzeichnis kennzeichnen; die Einstufung steht nur am Abschnitt (data-level)
  for (const s of secs) {
    if (s.dataset.level !== 'vertiefung') continue;
    // ganze Kapitel: Randlinie am Eintrag (unter der Zwischenüberschrift „Vertiefungen“)
    if (s.parentElement?.tagName === 'ARTICLE') { byId.get(s.id)?.parentElement?.classList.add('vertiefung'); continue; }
    const tag = document.createElement('span');
    tag.className = 'etikett';
    tag.textContent = t('Vertiefung', 'In depth');
    byId.get(s.id)?.append(tag);
  }
  const io = new IntersectionObserver(() => {
    // aktueller Abschnitt: der letzte, dessen Anfang oberhalb der Bildschirmmitte liegt
    let cur = secs[0];
    for (const s of secs) if (s.getBoundingClientRect().top < window.innerHeight * 0.35) cur = s;
    for (const a of links) a.removeAttribute('aria-current');
    byId.get(cur.id)?.setAttribute('aria-current', 'true');
  }, { threshold: [0, 1], rootMargin: '0px 0px -60% 0px' });
  secs.forEach((s) => io.observe(s));
  // Telefon: Inhaltsverzeichnis nach Auswahl schliessen
  const det = (document.querySelector('.toc details') as HTMLDetailsElement | null);
  if (det && window.matchMedia('(max-width: 899px)').matches) det.open = false;
  for (const a of links) a.addEventListener('click', () => { if (det && window.matchMedia('(max-width: 899px)').matches) det.open = false; });
}

// ------------------------------------------------------------------ Abschnittsnummern und Verweise (#85)
// Jeder Abschnitt (<section> mit <h3> direkt in einem Kapitel mit <h2><span class="nr">) bekommt Kapitel und
// laufende Nummer, z. B. „8.2“, in der Überschrift und im Inhaltsverzeichnis; Abschnitte, die Vertiefung sind,
// zählen mit. Verweise im Text wie „Abschnitt 8.2“, „Abschn. 8.2“ oder „Abschnitte 3.3–3.4“ werden Links auf den
// Abschnitt, auch gebeugt („des Abschnitts 3.1“, „in den Abschnitten 3.1 und 3.2“) und auf Englisch („section 8.2“,
// „sections 3.1 and 3.2“; Zitate anderer Werke schreiben dort „sec.“). Nummer und Wort
// stehen im selben Textknoten (nicht „Abschnitt <b>4.5</b>“). Ein einzelner Verweis bekommt den Titel des Abschnitts
// dazu („Abschnitt 4.5 „Titel““, Thomas, 15.11.2026), damit er auch ohne Nachschlagen verständlich ist und der Titel im
// Text nie veraltet; in Listen („Abschnitte 3.3–3.4“) steht er als Tooltip. Kein Verweis auf einen eigenen Abschnitt ist:
// - Text in .quellen, in Abbildungen (SVG) und in Links (Querverweise auf das Skript einer anderen App sind schon Links);
// - eine Nummer mit drei Stufen („Abschn. 2.2.7“, International Tables);
// - ein Zitat „Werk, Abschn. x.y“ (Komma davor) oder mit Seitenangabe („Abschn. 7.2, S. 104“).
// Die Tests der Apps prüfen mit pruefeAbschnittsverweise, dass jeder Verweis einen Abschnitt trifft.

const NUMBER = String.raw`\d+\.\d+(?![.\d]*\d)`;
const REFERENCE = new RegExp(String.raw`(?:Abschnitt(?:e|en|s)?|Abschn\.|\b[Ss]ections?)\s+${NUMBER}(?:\s*(?:,|und|bis|and|to|–|-)\s*${NUMBER})*`, 'g');
/** Werke, deren Abschnitte ein Skript zitiert; ein Verweis im selben Satz ohne Zitierform wird gemeldet. */
const WORKS = /Borchardt|Hoffmann|Kleber|Schwarzenbach|Conway|Paufler|Brückler|Rosebrock|Glosauer|Wipf|Wagner|Schattschneider|Grünbaum|ebenda/;

/** Grenze zwischen zwei Textknoten bzw. Elementen im Text, den abschnitte() und skriptGliederung() bilden. */
const LIMIT = '\u0001';
const NO_LIMIT = new RegExp(LIMIT, 'g');

/**
 * Verweise auf eigene Abschnitte in einem Text, je Nummer ein Treffer. Der erste Treffer eines Verweises beginnt
 * beim Wort („Abschnitt 4.2“), weitere stehen nur auf ihrer Nummer („und 3.4“); `einzeln` heisst: ein Verweis mit nur
 * einer Nummer. Zitate anderer Werke (Komma davor, Seitenangabe danach) zählen nicht.
 */
export function sectionLinks(text: string): { start: number, ende: number, number_: string, single: boolean }[] {
  const hit: { start: number, ende: number, number_: string, single: boolean }[] = [];
  for (const m of text.matchAll(REFERENCE)) {
    const start = m.index ?? 0;
    const ende = start + m[0].length;
    if (/,\s*$/.test(text.slice(Math.max(0, start - 20), start).replace(NO_LIMIT, ''))) continue;
    if (/^,\s*(?:S\.|pp?\.)\s/.test(text.slice(ende, ende + 20).replace(NO_LIMIT, ''))) continue;
    const nums = [...m[0].matchAll(new RegExp(NUMBER, 'g'))];
    nums.forEach((z, i) => {
      const s = start + (z.index ?? 0);
      hit.push({ start: i ? s : start, ende: s + z[0].length, number_: z[0], single: nums.length === 1 });
    });
  }
  return hit;
}

const EMPTY = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const BLOCK = new Set(['p', 'li', 'ul', 'ol', 'dl', 'dt', 'dd', 'div', 'section', 'article', 'figure', 'figcaption',
  'table', 'caption', 'tr', 'td', 'th', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'nav', 'header', 'footer', 'main', 'aside', 'details', 'summary']);
const ENTITIES: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", ndash: '–', mdash: '—', thinsp: ' ' };
const decode = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (e, n) => {
  if (n[0] === '#') return String.fromCodePoint(n[1] === 'x' || n[1] === 'X' ? parseInt(n.slice(2), 16) : Number(n.slice(1)));
  return ENTITIES[n] ?? e;
});

/**
 * Gliederung und Text eines Skripts aus dem HTML, ohne Browser (für die Tests der Apps): Nummern der Abschnitte wie
 * abschnitte() sie vergibt, und der Text des Artikels, in dem Links und .quellen durch Platzhalter ersetzt sind.
 */
export function notesOutline(html: string): { numbers: Map<string, { id: string, titel: string }>, text: string } {
  const numbers: Map<string, { id: string, titel: string }> = new Map();
  const pile: { tag: string, cls: string, id: string, kapitel?: { nr: string, n: number } }[] = [];
  let text = '';
  let chapterNo: { nr: string, n: number } | null = null; // Kapitel, dessen <h2> gerade gelesen wird
  let noText = '';
  let h3: { number_: string, id: string } | null = null;
  let h3Text = '';
  const tok = /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g;
  for (const m of html.matchAll(tok)) {
    const [, , to_, name, attr = '', raw] = m;
    if (raw !== undefined) {
      if (!pile.some((e) => e.tag === 'article')) continue;
      const t = decode(raw);
      const locked = pile.some((e) => ['a', 'h1', 'h2', 'h3', 'svg'].includes(e.tag) || /\bquellen\b/.test(e.cls));
      text += locked ? '\u0000'.repeat(t.length) : t;
      if (pile.some((e) => e.cls.split(/\s+/).includes('nr')) && chapterNo) noText += t;
      if (h3) h3Text += t;
      continue;
    }
    if (!name) continue;
    const tag = name.toLowerCase();
    text += BLOCK.has(tag) ? '\n' : LIMIT;
    if (to_) {
      const i = pile.map((e) => e.tag).lastIndexOf(tag);
      if (i < 0) continue;
      if (tag === 'h2' && chapterNo) { chapterNo.nr = noText.trim(); chapterNo = null; }
      if (tag === 'h3' && h3) { numbers.set(h3.number_, { id: h3.id, titel: h3Text.replace(/\s+/g, ' ').trim() }); h3 = null; }
      pile.length = i;
      continue;
    }
    if (EMPTY.has(tag) || /\/\s*$/.test(attr)) continue;
    const cls = attr.match(/(?:^|\s)class\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/)?.slice(1).find((x) => x !== undefined) ?? '';
    const id = attr.match(/(?:^|\s)id\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/)?.slice(1).find((x) => x !== undefined) ?? '';
    const top_ = pile[pile.length - 1];
    const entry: { tag: string, cls: string, id: string, kapitel?: { nr: string, n: number } } = { tag, cls, id };
    if (tag === 'section' && top_?.tag === 'article') entry.kapitel = { nr: '', n: 0 };
    if (tag === 'h2' && top_?.kapitel) { chapterNo = top_.kapitel; noText = ''; }
    if (tag === 'h3' && top_?.tag === 'section') {
      const ch = pile[pile.length - 2]?.kapitel;
      if (ch?.nr) { h3 = { number_: `${ch.nr}.${++ch.n}`, id: top_.id }; h3Text = ''; }
    }
    pile.push(entry);
  }
  return { numbers, text };
}

/**
 * Prüfung für die Tests der Apps: Jeder Verweis „Abschnitt x.y“ im Skript zeigt auf einen Abschnitt, den es gibt,
 * und steht nicht im selben Satz wie ein zitiertes Werk (dort gehört die Zitierform „Werk, Abschn. x.y“ hin).
 * Rückgabe: Befunde (leer, wenn alles stimmt) und die Zahl der Verweise.
 */
export function checkSectionLinks(html: string): { findings: string[], links_: number } {
  const { numbers, text } = notesOutline(html);
  const findings: string[] = [];
  for (const [number_, { id, titel: title }] of numbers) if (!id) findings.push(`Abschnitt ${number_} „${title}“ hat keine id; Verweise darauf werden kein Link`);
  const hit = sectionLinks(text);
  // Verweise, die über eine Elementgrenze reichen („Abschnitt <b>4.5</b>“), verlinkt abschnitte() nicht
  const without = sectionLinks(text.replace(NO_LIMIT, '')).map((t) => t.number_);
  for (const t of hit) without.splice(without.indexOf(t.number_), 1);
  for (const n of without) findings.push(`Verweis auf Abschnitt ${n} über eine Elementgrenze (Wort und Nummer im selben Text schreiben)`);
  for (const t of hit) {
    const environment = text.slice(Math.max(0, t.start - 40), t.ende + 20).replaceAll('\u0000', '').replaceAll(LIMIT, '').replace(/\s+/g, ' ');
    if (!numbers.has(t.number_)) findings.push(`Abschnitt ${t.number_} gibt es nicht: „…${environment}…“`);
    // den Titel setzt abschnitte() selbst dazu; von Hand geschrieben stünde er doppelt
    else if (t.single && /^\s*[„“"]/.test(text.slice(t.ende, t.ende + 3).replace(NO_LIMIT, ''))) findings.push(`Abschnitt ${t.number_}: Titel steht schon im Text (setzt das Skript selbst dazu): „…${environment}…“`);
    const sentence = text.slice(0, t.start).split(/[.!?]\s|\n/).pop() ?? '';
    if (WORKS.test(sentence)) findings.push(`Abschnitt ${t.number_} im Satz eines zitierten Werks (Zitierform „Werk, Abschn. x.y“?): „…${environment}…“`);
  }
  return { findings, links_: hit.length };
}

/**
 * Abschnittsnummern in Überschriften und Inhaltsverzeichnis schreiben und Verweise im Text verlinken (#85). Vor
 * inhaltsverzeichnis() aufrufen. Rückgabe: Nummer → Abschnitt.
 */
export function sections(): Map<string, HTMLElement> {
  const numbers: Map<string, HTMLElement> = new Map();
  const article = document.querySelector('main article');
  if (!article) return numbers;
  for (const ch of article.querySelectorAll(':scope > section')) {
    const no_ = ch.querySelector(':scope > h2 .nr')?.textContent?.trim();
    if (!no_) continue;
    let n = 0;
    for (const s of ch.querySelectorAll(':scope > section')) {
      const h = s.querySelector(':scope > h3');
      if (!(s instanceof HTMLElement) || !h) continue;
      const number_ = `${no_}.${++n}`;
      numbers.set(number_, s);
      if (h.querySelector(':scope > .nr')) continue;
      s.dataset.titel = (h.textContent ?? '').replace(/\s+/g, ' ').trim();
      const span = document.createElement('span');
      span.className = 'nr';
      span.textContent = number_;
      // Leerzeichen nach der Nummer, damit Lesezeichen im PDF und vorgelesener Text „8.2 Titel“ lauten
      h.prepend(span, ' ');
      const toc = s.id ? document.querySelector(`.toc a[href="#${CSS.escape(s.id)}"]`) : null;
      if (toc && !toc.querySelector('.nr')) toc.prepend(span.cloneNode(true), ' ');
    }
  }
  // Text des Artikels am Stück, damit Komma und Seitenangabe über Grenzen von Elementen hinweg erkannt werden
  const parts: { node: Text, start: number }[] = [];
  let text = '';
  let block: Element | null = null;
  const w = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
  for (let node = (w.nextNode() as Text | null); node; node = (w.nextNode() as Text | null)) {
    const el = node.parentElement;
    const b = el?.closest(`${[...BLOCK].join(',')}`) ?? null;
    text += b !== block ? '\n' : LIMIT;
    block = b;
    const t = node.data;
    if (el?.closest('a, .quellen, h1, h2, h3, svg, script, style')) { text += '\u0000'.repeat(t.length); continue; }
    parts.push({ node, start: text.length });
    text += t;
  }
  const hit = sectionLinks(text);
  for (let i = parts.length - 1; i >= 0; i--) {
    const { node, start } = parts[i];
    const ende = start + node.data.length;
    for (const t of hit.filter((x) => x.start >= start && x.ende <= ende).reverse()) { // Treffer liegen nie über einer Grenze
      const target_ = numbers.get(t.number_);
      if (!target_?.id) continue;
      const rest = node.splitText(t.start - start);
      rest.splitText(t.ende - t.start);
      const a = document.createElement('a');
      a.className = 'abschnitt-link';
      a.href = `#${target_.id}`;
      // Wort und Nummer nicht trennen; der Titel danach darf umbrechen
      rest.data = rest.data.replace(/\s+(?=\d)/, '\u00a0');
      rest.replaceWith(a);
      a.append(rest);
      if (t.single) a.append(article.closest('[lang]')?.getAttribute('lang') === 'en' ? ` “${target_.dataset.titel ?? ''}”` : ` „${target_.dataset.titel ?? ''}“`);
      else a.title = `${t.number_} ${target_.dataset.titel ?? ''}`;
    }
  }
  return numbers;
}
