// Notes: parts shared by all apps of the family. Table of contents with marking of the advanced parts, links “Open in
// the app”, loading of expensive figures on scrolling into view, overbars in SVG text. Each app draws the figures
// themselves with its own code. Styles in css/notes.css.

import { t } from './language.ts';
import { elements } from './page.ts';

/**
 * “Open in the app” at the caption of a figure with data-app (link address of the app).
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

// ------------------------------------------------------------------ Loading on scrolling into view
// For figures that are expensive (e.g. 3D views with WebGL: browsers only keep a few contexts at a time, Safari on
// iPhone/iPad about 8). Only figures near the visible area are alive: show(fig) on scrolling in, release(fig) on
// leaving. Returns isAlive(fig), e.g. to check after asynchronous loading whether the figure has meanwhile scrolled out
// of view again.
export function reload(figs: Element[], { show: show, release, errorText = t('Die Abbildung konnte nicht geladen werden.', 'The figure could not be loaded.'), margin = '300px 0px' }: { show: (fig: Element) => unknown, release: (fig: Element) => void, errorText?: string, margin?: string }): { alive: (fig: Element) => boolean } {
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
        const kind = e.target.querySelector('.fig-art');
        if (kind) kind.innerHTML = `<p class="fig-err">${errorText}</p>`;
        console.error(err);
      });
    }
  }, { rootMargin: margin });
  figs.forEach((f) => io.observe(f));
  return { alive };
}

// ------------------------------------------------------------------ Overbars in drawn figures
// In SVG text, text-decoration: overline sits at the height of the ascenders, clearly too high, and runs across
// neighbouring digits. Hence separate bars just above each digit (<tspan class="ovs">); position from the rendered
// font, colour like the text.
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

// ------------------------------------------------------------------ table of contents
export function toc() {
  const links = [...document.querySelectorAll('.toc a[href^="#"]')];
  const byId = new Map(links.map((a) => [(a.getAttribute('href') ?? '').slice(1), a]));
  const secs = elements('main section[id]').filter((s) => byId.has(s.id));
  if (!secs.length) return;
  // Mark advanced parts in the table of contents; the classification is only on the section (data-level)
  for (const s of secs) {
    if (s.dataset.level !== 'advanced') continue;
    // whole chapters: line in the margin of the entry (below the subheading “Advanced”)
    if (s.parentElement?.tagName === 'ARTICLE') { byId.get(s.id)?.parentElement?.classList.add('advanced'); continue; }
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = t('Vertiefung', 'In depth');
    byId.get(s.id)?.append(tag);
  }
  const io = new IntersectionObserver(() => {
    // current section: the last one whose start is above the middle of the screen
    let cur = secs[0];
    for (const s of secs) if (s.getBoundingClientRect().top < window.innerHeight * 0.35) cur = s;
    for (const a of links) a.removeAttribute('aria-current');
    byId.get(cur.id)?.setAttribute('aria-current', 'true');
  }, { threshold: [0, 1], rootMargin: '0px 0px -60% 0px' });
  secs.forEach((s) => io.observe(s));
  // phone: close the table of contents after a choice
  const det = (document.querySelector('.toc details') as HTMLDetailsElement | null);
  if (det && window.matchMedia('(max-width: 899px)').matches) det.open = false;
  for (const a of links) a.addEventListener('click', () => { if (det && window.matchMedia('(max-width: 899px)').matches) det.open = false; });
}

// ------------------------------------------------------------------ Section numbers and references (#85)
// Every section (<section> with <h3> directly in a chapter with <h2><span class="nr">) gets chapter and running number,
// e.g. “8.2”, in the heading and in the table of contents; advanced sections count too. References in the text such as
// “Abschnitt 8.2”, “Abschn. 8.2” or “Abschnitte 3.3–3.4” become links to the section, also inflected (“des Abschnitts
// 3.1”, “in den Abschnitten 3.1 und 3.2”) and in English (“section 8.2”, “sections 3.1 and 3.2”; citations of other
// works write “sec.” there). Number and word are in the same text node (not “section <b>4.5</b>”). A single reference
// gets the title of the section added (“section 4.5 “Title””, Thomas, 15.11.2026), so that it can be understood without
// looking it up and the title in the text never gets out of date; in lists (“sections 3.3–3.4”) it is the tooltip. The
// following are not references to an own section:
// - text in .sources, in figures (SVG) and in links (cross-references to the notes of another app are links already);
// - a number with three levels (“sec. 2.2.7”, International Tables);
// - a citation “work, sec. x.y” (comma before it) or one with a page number (“sec. 7.2, p. 104”).
// The tests of the apps check with checkSectionLinks that every reference hits a section.

const NUMBER = String.raw`\d+\.\d+(?![.\d]*\d)`;
const REFERENCE = new RegExp(String.raw`(?:Abschnitt(?:e|en|s)?|Abschn\.|\b[Ss]ections?)\s+${NUMBER}(?:\s*(?:,|und|bis|and|to|–|-)\s*${NUMBER})*`, 'g');
/** Works whose sections a script cites; a reference in the same sentence without the citation form is reported. */
const WORKS = /Borchardt|Hoffmann|Kleber|Schwarzenbach|Conway|Paufler|Brückler|Rosebrock|Glosauer|Wipf|Wagner|Schattschneider|Grünbaum|ebenda/;

/** Boundary between two text nodes or elements in the text that sections() and notesOutline() build. */
const LIMIT = '\u0001';
const NO_LIMIT = new RegExp(LIMIT, 'g');

/**
 * References to own sections in a text, one match per number. The first match of a reference starts at the word
 * (“section 4.2”), further ones cover only their number (“and 3.4”); `single` means: a reference with only one number.
 * Citations of other works (comma before, page number after) do not count.
 */
export function sectionLinks(text: string): { start: number, end: number, number_: string, single: boolean }[] {
  const hit: { start: number, end: number, number_: string, single: boolean }[] = [];
  for (const m of text.matchAll(REFERENCE)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    if (/,\s*$/.test(text.slice(Math.max(0, start - 20), start).replace(NO_LIMIT, ''))) continue;
    if (/^,\s*(?:S\.|pp?\.)\s/.test(text.slice(end, end + 20).replace(NO_LIMIT, ''))) continue;
    const nums = [...m[0].matchAll(new RegExp(NUMBER, 'g'))];
    nums.forEach((z, i) => {
      const s = start + (z.index ?? 0);
      hit.push({ start: i ? s : start, end: s + z[0].length, number_: z[0], single: nums.length === 1 });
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
 * Outline and text of notes from the HTML, without a browser (for the tests of the apps): numbers of the sections as
 * sections() assigns them, and the text of the article in which links and .sources are replaced by placeholders.
 */
export function notesOutline(html: string): { numbers: Map<string, { id: string, title: string }>, text: string } {
  const numbers: Map<string, { id: string, title: string }> = new Map();
  const pile: { tag: string, cls: string, id: string, chapter?: { no: string, n: number } }[] = [];
  let text = '';
  let chapterNo: { no: string, n: number } | null = null; // chapter whose <h2> is being read
  let noText = '';
  let h3: { number_: string, id: string } | null = null;
  let h3Text = '';
  const tok = /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g;
  for (const m of html.matchAll(tok)) {
    const [, , to_, name, attr = '', raw] = m;
    if (raw !== undefined) {
      if (!pile.some((e) => e.tag === 'article')) continue;
      const t = decode(raw);
      const locked = pile.some((e) => ['a', 'h1', 'h2', 'h3', 'svg'].includes(e.tag) || /\bsources\b/.test(e.cls));
      text += locked ? '\u0000'.repeat(t.length) : t;
      if (pile.some((e) => e.cls.split(/\s+/).includes('no')) && chapterNo) noText += t;
      if (h3) h3Text += t;
      continue;
    }
    if (!name) continue;
    const tag = name.toLowerCase();
    text += BLOCK.has(tag) ? '\n' : LIMIT;
    if (to_) {
      const i = pile.map((e) => e.tag).lastIndexOf(tag);
      if (i < 0) continue;
      if (tag === 'h2' && chapterNo) { chapterNo.no = noText.trim(); chapterNo = null; }
      if (tag === 'h3' && h3) { numbers.set(h3.number_, { id: h3.id, title: h3Text.replace(/\s+/g, ' ').trim() }); h3 = null; }
      pile.length = i;
      continue;
    }
    if (EMPTY.has(tag) || /\/\s*$/.test(attr)) continue;
    const cls = attr.match(/(?:^|\s)class\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/)?.slice(1).find((x) => x !== undefined) ?? '';
    const id = attr.match(/(?:^|\s)id\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/)?.slice(1).find((x) => x !== undefined) ?? '';
    const top_ = pile[pile.length - 1];
    const entry: { tag: string, cls: string, id: string, chapter?: { no: string, n: number } } = { tag, cls, id };
    if (tag === 'section' && top_?.tag === 'article') entry.chapter = { no: '', n: 0 };
    if (tag === 'h2' && top_?.chapter) { chapterNo = top_.chapter; noText = ''; }
    if (tag === 'h3' && top_?.tag === 'section') {
      const ch = pile[pile.length - 2]?.chapter;
      if (ch?.no) { h3 = { number_: `${ch.no}.${++ch.n}`, id: top_.id }; h3Text = ''; }
    }
    pile.push(entry);
  }
  return { numbers, text };
}

/**
 * Check for the tests of the apps: every reference “section x.y” in the notes points to a section that exists and is
 * not in the same sentence as a cited work (there the citation form “work, sec. x.y” belongs). Returns: findings
 * (empty if everything is right) and the number of references.
 */
export function checkSectionLinks(html: string): { findings: string[], links_: number } {
  const { numbers, text } = notesOutline(html);
  const findings: string[] = [];
  for (const [number_, { id, title: title }] of numbers) if (!id) findings.push(`Section ${number_} “${title}” has no id; references to it do not become a link`);
  const hit = sectionLinks(text);
  // references that span an element boundary (“section <b>4.5</b>”) are not linked by sections()
  const without = sectionLinks(text.replace(NO_LIMIT, '')).map((t) => t.number_);
  for (const t of hit) without.splice(without.indexOf(t.number_), 1);
  for (const n of without) findings.push(`Reference to section ${n} across an element boundary (write word and number in the same text)`);
  for (const t of hit) {
    const environment = text.slice(Math.max(0, t.start - 40), t.end + 20).replaceAll('\u0000', '').replaceAll(LIMIT, '').replace(/\s+/g, ' ');
    if (!numbers.has(t.number_)) findings.push(`Section ${t.number_} does not exist: “…${environment}…”`);
    // sections() adds the title itself; written by hand it would appear twice
    else if (t.single && /^\s*[„“"]/.test(text.slice(t.end, t.end + 3).replace(NO_LIMIT, ''))) findings.push(`Section ${t.number_}: the title is already in the text (the script adds it itself): “…${environment}…”`);
    const sentence = text.slice(0, t.start).split(/[.!?]\s|\n/).pop() ?? '';
    if (WORKS.test(sentence)) findings.push(`Section ${t.number_} in the sentence of a cited work (citation form “work, sec. x.y”?): “…${environment}…”`);
  }
  return { findings, links_: hit.length };
}

/**
 * Write section numbers into headings and table of contents and link references in the text (#85). Call before toc().
 * Returns: number → section.
 */
export function sections(): Map<string, HTMLElement> {
  const numbers: Map<string, HTMLElement> = new Map();
  const article = document.querySelector('main article');
  if (!article) return numbers;
  for (const ch of article.querySelectorAll(':scope > section')) {
    const no_ = ch.querySelector(':scope > h2 .no')?.textContent?.trim();
    if (!no_) continue;
    let n = 0;
    for (const s of ch.querySelectorAll(':scope > section')) {
      const h = s.querySelector(':scope > h3');
      if (!(s instanceof HTMLElement) || !h) continue;
      const number_ = `${no_}.${++n}`;
      numbers.set(number_, s);
      if (h.querySelector(':scope > .no')) continue;
      s.dataset.title = (h.textContent ?? '').replace(/\s+/g, ' ').trim();
      const span = document.createElement('span');
      span.className = 'no';
      span.textContent = number_;
      // space after the number, so that bookmarks in the PDF and text read aloud say “8.2 Title”
      h.prepend(span, ' ');
      const toc = s.id ? document.querySelector(`.toc a[href="#${CSS.escape(s.id)}"]`) : null;
      if (toc && !toc.querySelector('.no')) toc.prepend(span.cloneNode(true), ' ');
    }
  }
  // text of the article in one piece, so that comma and page number are recognised across element boundaries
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
    if (el?.closest('a, .sources, h1, h2, h3, svg, script, style')) { text += '\u0000'.repeat(t.length); continue; }
    parts.push({ node, start: text.length });
    text += t;
  }
  const hit = sectionLinks(text);
  for (let i = parts.length - 1; i >= 0; i--) {
    const { node, start } = parts[i];
    const end = start + node.data.length;
    for (const t of hit.filter((x) => x.start >= start && x.end <= end).reverse()) { // matches never lie across a boundary
      const target_ = numbers.get(t.number_);
      if (!target_?.id) continue;
      const rest = node.splitText(t.start - start);
      rest.splitText(t.end - t.start);
      const a = document.createElement('a');
      a.className = 'section-link';
      a.href = `#${target_.id}`;
      // do not separate word and number; the title after them may wrap
      rest.data = rest.data.replace(/\s+(?=\d)/, '\u00a0');
      rest.replaceWith(a);
      a.append(rest);
      if (t.single) a.append(article.closest('[lang]')?.getAttribute('lang') === 'en' ? ` “${target_.dataset.title ?? ''}”` : ` „${target_.dataset.title ?? ''}“`);
      else a.title = `${t.number_} ${target_.dataset.title ?? ''}`;
    }
  }
  return numbers;
}
