// Language of the pages: English (main language) or German. It is fixed while a page is open; switching stores the
// choice and reloads. So texts can be written where they are used, both languages side by side: t('German', 'English').
//
// Order: override for tests and tools (globalThis.LANGUAGE_OVERRIDE), then ?lang=de|en in the address (stored), then the
// stored choice, else English. A page with its own file per language (<html data-other="…">) keeps its language instead
// as long as nothing was chosen, so that a shared link to it stays what it is. The storage name is
// "<data-app>-language" (<html data-app="…">).

export type Language = 'en' | 'de';

const isLanguage = (v: unknown): v is Language => v === 'en' || v === 'de';

/** Name of the storage entry of the choice; empty without a page. */
export const languageKey = (): string => {
  const app = globalThis.document?.documentElement?.dataset?.app;
  return app ? `${app}-language` : 'language';
};

/** Remember the choice; false if the browser gives no storage. */
function store(lang: Language): boolean {
  try { globalThis.localStorage.setItem(languageKey(), lang); return true; } catch { return false; }
}

function detect(): Language {
  const fixed = (globalThis as { LANGUAGE_OVERRIDE?: unknown }).LANGUAGE_OVERRIDE;
  if (isLanguage(fixed)) return fixed;
  if (!globalThis.document) return 'en';
  const fromAddress = new URLSearchParams(globalThis.location?.search ?? '').get('lang');
  if (isLanguage(fromAddress)) { store(fromAddress); return fromAddress; }
  try {
    const stored = globalThis.localStorage.getItem(languageKey());
    if (isLanguage(stored)) return stored;
  } catch { /* go on without storage */ }
  const html = globalThis.document.documentElement;
  return html?.dataset?.other && isLanguage(html.lang) ? html.lang : 'en';
}

export const LANG: Language = detect();

/** The text of the current language. */
export const t = <T>(de: T, en: T): T => (LANG === 'de' ? de : en);

/** Attributes of static HTML that have a German variant in data-de-<name>. */
const ATTRIBUTES = ['title', 'aria-label', 'data-tip', 'placeholder', 'content', 'alt', 'lang'];

/**
 * Put the German texts of a static page in place. The HTML is written in English; German stands next to it in data-de
 * (text) and data-de-<attribute>.
 */
function translate(root: Document) {
  root.documentElement.lang = LANG;
  if (LANG !== 'de') return;
  for (const el of root.querySelectorAll('[data-de]')) el.textContent = el.getAttribute('data-de');
  for (const name of ATTRIBUTES) {
    for (const el of root.querySelectorAll(`[data-de-${name}]`)) el.setAttribute(name, el.getAttribute(`data-de-${name}`) ?? '');
  }
}

/** The query of an address without ?lang, for links that others open with their own choice. */
export function searchWithoutLanguage(search: string): string {
  const p = new URLSearchParams(search);
  if (!p.has('lang')) return search;
  p.delete('lang');
  const rest = p.toString();
  return rest ? `?${rest}` : '';
}

/** Address of the current page without ?lang (or with the given one), on another file if given. */
function address(file?: string, lang?: Language) {
  const u = new URL(globalThis.location.href);
  u.search = searchWithoutLanguage(u.search);
  if (lang) u.searchParams.set('lang', lang);
  if (file) u.pathname = u.pathname.replace(/[^/]*$/, file);
  return u.href;
}

/**
 * Call once per page. Pages with their own file per language name the other one in <html data-other="…">; they forward
 * to it if the chosen language differs. All others get their German texts put in place. Buttons [data-lang-switch]
 * switch the language.
 */
export function initLanguage() {
  if (!globalThis.document) return;
  const html = document.documentElement;
  const other = html.dataset.other;
  if (other && html.lang !== LANG) { location.replace(address(other)); return; }
  if (!other) translate(document);
  // Leaving the German page for the app keeps German. English is the default anyway, so nothing is stored for it: a
  // shared link to the German page would otherwise forward to English from then on.
  else if (LANG === 'de') document.addEventListener('click', (e) => {
    const href = (e.target as Element).closest?.('a[href]')?.getAttribute('href') ?? '';
    if (/^(index|quiz|hilfe)\.html/.test(href)) store(LANG);
  }, true);
  for (const button of document.querySelectorAll('[data-lang-switch]')) {
    button.addEventListener('click', () => {
      const next: Language = LANG === 'de' ? 'en' : 'de';
      // without storage the address has to carry the choice
      const param = store(next) ? undefined : next;
      if (other) location.assign(address(other, param));
      else if (param || new URLSearchParams(location.search).has('lang')) location.replace(address(undefined, param));
      else location.reload();
    });
  }
}
