// Hilfen: Tooltips (Laptop: Maus oder Tastaturfokus) und ⓘ-Erklärungen je Abschnitt (alle Geräte, #140).
// Die Texte liefert die App (initHelp); hier steht nur die Mechanik. Stile in css/app.css (.tip, .infobtn, .helpbox).
// Das zuletzt benutzte Zeigegerät steht als `data-zeiger` (maus | touch) an <html>; danach richten sich die Texte für
// Maus und Touch (.only-fine, .only-coarse), auch im ⓘ, und die Touch-Ziele (--ziel in css/app.css, #135), etwa das ⓘ
// mit 28 px für die Maus und 40 px für Touch. Ein Stift zählt als Touch (kein Tooltip, Texte „antippen“). Das Gerät
// wechselt nur bei pointerdown und pointermove, nicht bei pointerover: Ändert sich nach einem Tippen das Layout, meldet
// der Browser unter dem ruhenden Mauszeiger von sich aus ein pointerover vom Typ mouse (Review von #152).
// pruefeTooltips() ist für die Tests der App.

import { t } from './language.ts';
import { esc } from './format.ts';

/**
 * Erklärungen eines Abschnitts: heading Selektor der Überschrift (h2 oder summary), intro Einleitungssatz,
 * ids Element-IDs der Bedienelemente, hilfe Anker der passenden Stelle der Hilfeseite (am Ende der Erklärungen
 * „Mehr in der Hilfe“, #114); `{modus}` darin steht für den Modus beim Aufklappen (Anker eines Bereichs der Hilfeseite:
 * `{modus}-<id>`).
 */
export type Section = { heading: string, intro?: string, ids: string[], help?: string };
/** Element mit Tooltip (data-tip), auch in SVG. */
export type WithTip = HTMLElement | SVGElement;
/**
 * Texte der Hilfen (HTML) je Element-ID. hilfeModus: Kennung des Modus, der gerade gezeigt wird (für `{modus}` in
 * `Abschnitt.hilfe`; ohne: der Platzhalter wird leer).
 */
export type HelpTexts = { tips?: Record<string, string>, sections?: Section[], labels?: Record<string, string>,
  helpMode?: () => string };

/**
 * Höchstlänge eines Tooltips in Zeichen (ohne Auszeichnung). Richtwert der Regel ist ein Satz (Leitfaden Abschn. 5.3,
 * Entscheidung Thomas, 9.11.2026, #114); geprüft wird nur die Länge, Ausführlicheres gehört ins ⓘ und auf die Hilfeseite.
 */
export const TIP_MAX = 120;
/** Höchstlänge eines Tooltips, den die App als Ausnahme nennt (`laenger` in `pruefeTooltips`, Leitfaden 5.3). */
export const TIP_MAX_EXCEPTION = 160;

/**
 * Tags, die als Bedienelement einen Tooltip brauchen (mit id; input ausser type="hidden"). Attributwerte in
 * Anführungszeichen dürfen `>` enthalten. Ein HTML-Kommentar wird als Ganzes gefunden und übergangen (ohne Tag).
 */
const CONTROL = /<!--[\s\S]*?-->|<(button|input|select|textarea|a)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
/** Wert eines Attributs (in Anführungszeichen oder ohne), nicht eines gleich endenden wie data-id. */
const attributeName = (attrs: string, name: string) => {
  const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3]) : undefined;
};

/**
 * Prüft die Tooltips einer App, für ihre Tests: Jedes Bedienelement mit id in `html` (button, input, select,
 * textarea, a) hat einen Eintrag in `tips`, ausser es steht in `ohne` (Ausnahmen nach Leitfaden 5.3: selbsterklärende
 * Links, Schliessen „×“, Export-Knöpfe mit Text). Jede Ausnahme muss im HTML vorkommen und darf keinen Tooltip haben,
 * damit die Liste nicht veraltet. Ein Element mit Tooltip hat kein `title` (der Browser zeigte sonst zwei). Kein Tooltip
 * ist länger als `max` Zeichen (ohne Auszeichnung; Entitäten und Zeichen mit Querstrich als eines). Elemente ohne id,
 * Elemente in Kommentaren und solche, die die App erst im Code erzeugt (`setTip`), sieht diese Prüfung nicht.
 * Ausnahmen der Länge (Leitfaden 5.3) nennt `laenger`: Sie dürfen bis `TIP_MAX_AUSNAHME` Zeichen haben und müssen länger
 * als `max` sein, damit die Liste nicht veraltet.
 * Rückgabe: Liste der Fehler (leer, wenn alles stimmt).
 * @param html Inhalt von index.html
 * @param tips Texte der Tooltips je id (TIPS der App)
 */
export function checkTooltips(html: string, tips: Record<string, string>, { without: without = [], max = TIP_MAX, longer = [] }: { without?: string[], max?: number, longer?: string[] } = {}): string[] {
  const f: string[] = [];
  const ids: Set<string> = new Set();
  for (const [, tag, attrs] of html.matchAll(CONTROL)) {
    if (tag === undefined) continue; // Kommentar
    const id = attributeName(attrs, 'id');
    if (!id || attributeName(attrs, 'type')?.toLowerCase() === 'hidden') continue;
    ids.add(id);
    if (!(id in tips) && !without.includes(id)) f.push(`${tag.toLowerCase()}#${id}: kein Tooltip`);
    if (id in tips && attributeName(attrs, 'title') !== undefined) f.push(`${tag.toLowerCase()}#${id}: title und Tooltip (title entfernen)`);
  }
  for (const id of without) {
    if (!ids.has(id)) f.push(`${id}: Ausnahme, aber kein Bedienelement mit dieser id im HTML`);
    if (id in tips) f.push(`${id}: Ausnahme, hat aber einen Tooltip`);
  }
  for (const [id, text] of Object.entries(tips)) {
    // nur zum Zählen: Tags wiederholt entfernen, bis nichts mehr zu entfernen ist (wie ohneHTML in walkthrough.ts), dann
    // verbliebene spitze Klammern; Entitäten zählen als ein Zeichen, kombinierende Zeichen (x̄) nicht extra
    let t = text;
    for (let alt = ''; alt !== t;) { alt = t; t = t.replace(/<[^<>]*>/g, ''); }
    const n = [...t.replace(/[<>]/g, '').replace(/&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/gi, '_').replace(/\p{M}/gu, '')].length;
    const limit = longer.includes(id) ? TIP_MAX_EXCEPTION : max;
    if (n > limit) f.push(`${id}: Tooltip mit ${n} Zeichen, länger als ${limit}`);
    else if (longer.includes(id) && n <= max) f.push(`${id}: Ausnahme der Länge, aber nur ${n} Zeichen (aus „laenger“ streichen)`);
  }
  for (const id of longer) if (!(id in tips)) f.push(`${id}: Ausnahme der Länge ohne Tooltip`);
  return f;
}

let cfg: Required<HelpTexts> = { tips: {}, sections: [], labels: {}, helpMode: () => '' };
let tipEl: HTMLElement | null = null;
let tipFor: WithTip | null = null;
let tipDesc: Element | null = null;
let showTimer: ReturnType<typeof setTimeout> | undefined;
/** Element, dessen Tooltip nach der Verzögerung erscheinen soll. */
let planned: WithTip | null = null;
// Ob Tooltips erscheinen, entscheidet das zuletzt benutzte Gerät, nicht das primäre Zeigegerät des Browsers
// (Media Query): Laptops mit Touchscreen melden unter Windows oft `pointer: coarse`, auch mit angeschlossener Maus
// (#114). Maus: Tooltip beim Überfahren; Tastatur: beim Fokus; Tippen auf dem Touchscreen: keiner.
/** Kam die letzte Zeigerbewegung von einer Maus? */
let mouse: boolean = false;
/** Wurde seit dem letzten Tippen oder Klicken die Tastatur benutzt? */
let keyboard: boolean = false;

/**
 * Element, an dem der Tooltip einer ID erscheint (bei Eingaben die ganze Zeile).
 */
function anchorOf(id: string): HTMLElement | null {
  const el = document.getElementById(id);
  if (!el) return null;
  return el.matches('input, select, output') ? el.closest('.check, .range, .field') || el : el;
}

/**
 * Tooltip-Text eines Elements setzen (auch für dynamisch erzeugte Buttons). HTML erlaubt.
 */
export function setTip(el: WithTip | null, html: string) {
  if (!el) return;
  el.dataset.tip = html;
  el.removeAttribute('title'); // sonst zwei Tooltips
}

/**
 * Tooltip über (sonst unter) dem Bereich below an der Stelle x zeigen.
 */
function place(tipEl: HTMLElement, x: number, y: number, below: { top: number, bottom: number }) {
  const r = tipEl.getBoundingClientRect();
  const m = 8;
  const left = Math.min(Math.max(m, x - r.width / 2), window.innerWidth - r.width - m);
  let top = below.top - r.height - 10;
  if (top < m) top = below.bottom + 10;
  tipEl.style.left = `${left}px`;
  tipEl.style.top = `${top}px`;
}

/**
 * Tooltip an einem Element zeigen; die Beschreibung erhält das bediente Element (bei Fokus das Eingabefeld).
 */
function showFor(el: WithTip, desc: Element = el) {
  if (!tipEl) return;
  tipFor = el;
  tipDesc = desc;
  tipEl.innerHTML = el.dataset.tip ?? '';
  tipEl.hidden = false;
  desc.setAttribute('aria-describedby', 'tip');
  const b = el.getBoundingClientRect();
  place(tipEl, b.left + b.width / 2, b.top, b);
}

/**
 * Tooltip an einer Bildschirmposition zeigen (z. B. über einem Pol).
 */
export function showTipAt(html: string, x: number, y: number) {
  if (!tipEl || !mouse) return;
  clearTimeout(showTimer);
  tipFor = null;
  tipEl.innerHTML = html;
  tipEl.hidden = false;
  place(tipEl, x, y, { top: y - 6, bottom: y + 14 });
}

export function hideTip() {
  clearTimeout(showTimer);
  planned = null;
  if (!tipEl) return;
  tipEl.hidden = true;
  if (tipDesc) tipDesc.removeAttribute('aria-describedby');
  tipFor = null; tipDesc = null;
}

/**
 * Element mit Tooltip, in dem ein Ereignis stattfand (das Ziel ist bei Zeiger und Fokus immer ein Element).
 */
const tipVon = (target_: EventTarget | null) => ((target_ as Element).closest('[data-tip]') as WithTip | null);

function buildHelpBox(sec: Section) {
  const box = document.createElement('div');
  box.className = 'helpbox';
  const rows = sec.ids.map((id) => {
    const a = anchorOf(id);
    if (!a || a.closest('[hidden]')) return '';
    // cfg.labels: HTML der App; sonst der sichtbare Text des Bedienelements, als Text maskiert
    const lab = cfg.labels[id] || esc((a.querySelector('label') || a).textContent.trim().replace(/\s+/g, ' ').replace(/\d[\d.,]*\s*°?$/, '').trim());
    return `<dt>${lab}</dt><dd>${cfg.tips[id]}</dd>`;
  }).join('');
  // Verweis auf die Hilfeseite (#114), mit dem Modus in diesem Moment; ohne Modus auf den Anfang der Seite statt auf
  // einen Anker, den es nicht gibt
  const mode = cfg.helpMode();
  const anchor = sec.help && (!sec.help.includes('{mode}') || mode) ? `#${encodeURIComponent(sec.help.replace('{mode}', mode))}` : '';
  const mehr = sec.help ? t(`<p class="help-reference"><a href="${esc(`help.html${anchor}`)}">Mehr in der Hilfe</a></p>`, `<p class="help-reference"><a href="${esc(`help.html${anchor}`)}">More in Help</a></p>`) : '';
  box.innerHTML = `${sec.intro ? `<p>${sec.intro}</p>` : ''}${rows ? `<dl>${rows}</dl>` : ''}${mehr}`;
  return box;
}

/**
 * Hängt das ⓘ an das letzte Wort eines Titels, in einem Element, das nicht umbricht (`.nobr`): Bricht der Titel um,
 * steht das ⓘ mit dem letzten Wort in der neuen Zeile, nie allein (Bedingung Thomas, #140). Endet der Titel mit einem
 * Element (z. B. einem Symbol), wird dieses als Ganzes mit dem ⓘ zusammengehalten; der Titel einer `summary` steht
 * deshalb als Text darin, nicht ganz in einem Element (sonst bräche er nicht mehr um).
 */
function pin(title: HTMLElement, btn: HTMLElement) {
  const nobr = document.createElement('span');
  nobr.className = 'nobr';
  let lastItem = title.lastChild;
  // Leerraum und Kommentare am Ende überspringen
  while (lastItem && (lastItem.nodeType === Node.COMMENT_NODE || (lastItem.nodeType === Node.TEXT_NODE && !lastItem.textContent?.trim()))) {
    const before_ = lastItem.previousSibling;
    lastItem.remove();
    lastItem = before_;
  }
  if (lastItem && lastItem.nodeType === Node.TEXT_NODE) {
    const text = (lastItem as Text);
    const t = text.data.trimEnd();
    const i = t.search(/\S+$/);
    text.data = t.slice(0, i);
    nobr.append(t.slice(i));
    if (!text.data) text.remove();
  } else if (lastItem) nobr.append(lastItem);
  nobr.append(btn);
  title.append(nobr);
}

/**
 * Tooltips und ⓘ-Erklärungen einrichten.
 * tips: Tooltip-Text (HTML) je Element-ID; bei Eingabefeldern erscheint er an der ganzen Zeile (.check, .range, .field).
 * sections: je Abschnitt { heading: Selektor der Überschrift (h2 oder summary), intro?: Einleitungssatz, ids: [Element-IDs] }.
 * labels: Beschriftung je ID in der ⓘ-Erklärung, wo der Text des Elements nicht passt.
 */
export function initHelp({ tips = {}, sections = [], labels = {}, helpMode = () => '' }: HelpTexts = {}) {
  cfg = { tips, sections, labels, helpMode };
  const tip = document.createElement('div');
  tip.id = 'tip';
  tip.className = 'tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.appendChild(tip);
  tipEl = tip;
  for (const [id, text] of Object.entries(tips)) setTip(anchorOf(id), text);

  // Laptop: Maus (verzögert) und Tastaturfokus. Das Gerät zählt je Ereignis, nicht die Media Query.
  const device = (e: PointerEvent) => {
    mouse = e.pointerType === 'mouse';
    // für CSS (.only-fine, .only-coarse, Touch-Ziele): nur bei einem Wechsel schreiben
    const pointer = mouse ? 'mouse' : 'touch';
    const d = document.documentElement.dataset;
    if (d.pointer !== pointer) d.pointer = pointer;
  };
  document.addEventListener('pointerdown', (e) => { device(e); keyboard = false; }, true);
  document.addEventListener('keydown', () => { keyboard = true; }, true);
  /** Tooltip eines Elements nach der Verzögerung zeigen, wenn er nicht schon steht oder geplant ist. */
  const plan = (el: WithTip | null) => {
    if (el === tipFor || el === planned) return;
    hideTip();
    if (!el) return;
    planned = el;
    showTimer = setTimeout(() => { planned = null; showFor(el); }, 450);
  };
  document.addEventListener('pointermove', (e) => { device(e); if (mouse) plan(tipVon(e.target)); }, true);
  // kein Wechsel des Geräts hier (oben); nach einem Tippen erscheint ein Tooltip erst, wenn die Maus sich bewegt
  document.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && mouse) plan(tipVon(e.target)); });
  document.addEventListener('pointerout', (e) => {
    const el = tipVon(e.target);
    if (el && !el.contains((e.relatedTarget as Node | null))) hideTip();
  });
  document.addEventListener('focusin', (e) => {
    const target_ = (e.target as Element);
    const el = tipVon(target_);
    if (el && target_.matches(':focus-visible') && (mouse || keyboard)) showFor(el, target_);
  });
  document.addEventListener('focusout', hideTip);
  document.addEventListener('pointerdown', hideTip, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
  window.addEventListener('scroll', hideTip, true);

  // ⓘ an den Abschnittsüberschriften klappt die Erklärungen des Abschnitts auf (auf allen Geräten, #140)
  for (const sec of sections) {
    const h = document.querySelector(sec.heading);
    if (!h) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'infobtn';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', t('Erklärungen zu diesem Abschnitt', 'Explanations for this section'));
    setTip(btn, t('Erklärungen zu diesem Abschnitt ein- und ausklappen.', 'Show or hide the explanations for this section.'));
    btn.innerHTML = '<span aria-hidden="true">i</span>';
    let box: HTMLElement | null = null;
    let openedByHelp = false;
    const details = h.closest('details');
    // Ein Abschnitt, den die Erklärung aufklappt, wird beim Schliessen wieder zugeklappt und nicht gemerkt
    // (data-quiet: ein toggle-Listener der App, der offene Abschnitte merkt, soll diese Änderung nicht speichern).
    const setOpenQuietly = (open: boolean) => { if (details && details.open !== open) { details.dataset.quiet = '1'; details.open = open; } };
    btn.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation(); // Klick auf ⓘ in <summary>: nicht als Auf-/Zuklappen werten
      if (box) {
        box.remove(); box = null; btn.setAttribute('aria-expanded', 'false');
        if (details && openedByHelp) setOpenQuietly(false);
        openedByHelp = false;
        return;
      }
      // Die Erklärungen beziehen sich auf die Bedienelemente; der Abschnitt wird daher vorübergehend aufgeklappt
      if (details && !details.open) { openedByHelp = true; setOpenQuietly(true); }
      box = buildHelpBox(sec);
      h.after(box);
      btn.setAttribute('aria-expanded', 'true');
    });
    if (h.tagName === 'SUMMARY') {
      // Titel (ohne .sumhint) in einem eigenen Element, das ⓘ fest am letzten Wort (#140)
      const title = document.createElement('span');
      title.className = 'sumTitle';
      const notes_ = [...h.childNodes].filter((n) => n instanceof Element && n.classList.contains('sumhint'));
      title.append(...[...h.childNodes].filter((n) => !notes_.includes(n)));
      pin(title, btn);
      const label = document.createElement('span');
      label.className = 'sumlabel';
      label.append(title, ...notes_);
      h.append(label);
    } else h.append(btn);
  }
}
