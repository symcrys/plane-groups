// Language of the pages: English (main language) or German. It is fixed while a page is open; switching stores the
// choice and reloads. So texts can be written where they are used, both languages side by side: t('German', 'English').
//
// Order: override for tests and tools (globalThis.LANGUAGE_OVERRIDE), then ?lang=de|en in the address (stored), then the
// stored choice, else English. The storage name is "<data-app>-language" (<html data-app="…">).

export type Language = 'en' | 'de';

const isLanguage = (v: unknown): v is Language => v === 'en' || v === 'de';

/** Name of the storage entry of the choice; empty without a page. */
export const languageKey = (): string => {
  const app = globalThis.document?.documentElement?.dataset?.app;
  return app ? `${app}-language` : 'language';
};

function store(lang: Language) {
  try { globalThis.localStorage?.setItem(languageKey(), lang); } catch { /* go on without storage */ }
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
  return 'en';
}

export const LANG: Language = detect();

/** The text of the current language. */
export const t = <T>(de: T, en: T): T => (LANG === 'de' ? de : en);

/** Attributes of static HTML that have a German variant in data-de-<name>. */
const ATTRIBUTES = ['title', 'aria-label', 'data-tip', 'placeholder', 'content', 'alt', 'lang'];

/**
 * Put the German texts of a static page in place. The HTML is written in English; German stands next to it in data-de
 * (text), data-de-html (with markup) and data-de-<attribute>.
 */
function translate(root: Document) {
  root.documentElement.lang = LANG;
  if (LANG !== 'de') return;
  for (const el of root.querySelectorAll('[data-de]')) el.textContent = el.getAttribute('data-de');
  for (const el of root.querySelectorAll('[data-de-html]')) el.innerHTML = el.getAttribute('data-de-html') ?? '';
  for (const name of ATTRIBUTES) {
    for (const el of root.querySelectorAll(`[data-de-${name}]`)) el.setAttribute(name, el.getAttribute(`data-de-${name}`) ?? '');
  }
}

/** Address of the current page without ?lang, on another file if given. */
function address(file?: string) {
  const u = new URL(globalThis.location.href);
  u.searchParams.delete('lang');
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
  for (const button of document.querySelectorAll('[data-lang-switch]')) {
    button.addEventListener('click', () => {
      store(LANG === 'de' ? 'en' : 'de');
      if (other) location.assign(address(other));
      else if (new URLSearchParams(location.search).has('lang')) location.replace(address());
      else location.reload();
    });
  }
}
