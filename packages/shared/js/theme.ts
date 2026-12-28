// Light or dark: the pages follow the device until one of the two is chosen with a button [data-theme-switch]. Choosing
// what the device shows anyway drops the choice, so that the page follows the device again. The choice is stored as
// "<data-app>-theme" (<html data-app="…">) and put on <html data-theme="…">. So that no page flashes in the other
// colours, a script in the head of every page sets the attribute before the styles are applied. Print is always light:
// the styles keep the dark colours to the screen, and drawings are drawn again in the light colours while printing.

import { t } from './language.ts';

export type Theme = 'light' | 'dark';

const isTheme = (v: unknown): v is Theme => v === 'light' || v === 'dark';

/** Name of the storage entry of the choice. */
export const themeKey = (): string => {
  const app = document.documentElement.dataset.app;
  return app ? `${app}-theme` : 'theme';
};

const deviceDark = () => window.matchMedia('(prefers-color-scheme: dark)');
const deviceTheme = (): Theme => (deviceDark().matches ? 'dark' : 'light');
const chosenTheme = (): Theme | null => {
  const v = document.documentElement.dataset.theme;
  return isTheme(v) ? v : null;
};

const CHANGE = 'themechange';

/** Call `redraw` whenever the colours change: by the button or by the device. For drawings that read the colours. */
export function onThemeChange(redraw: () => void) {
  window.addEventListener(CHANGE, redraw);
  deviceDark().addEventListener('change', redraw);
}

/** The colour of the browser frame: that of the chosen theme, otherwise each meta keeps its own. */
function frameColour(theme: Theme | null) {
  const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"][media]')];
  for (const m of metas) m.dataset.own ??= m.content;
  const chosen = theme ? metas.find((m) => m.media.includes(theme)) : undefined;
  for (const m of metas) m.content = (chosen ?? m).dataset.own ?? m.content;
}

/** Text of the buttons: what a click does. */
function label() {
  const action = (chosenTheme() ?? deviceTheme()) === 'dark' ? t('Helle Darstellung', 'Light mode') : t('Dunkle Darstellung', 'Dark mode');
  for (const button of document.querySelectorAll<HTMLElement>('[data-theme-switch]')) {
    button.setAttribute('aria-label', action);
    button.setAttribute(button.hasAttribute('data-tip') ? 'data-tip' : 'title', action);
    const name = button.querySelector('.themeName');
    if (name) name.textContent = action;
  }
}

function apply(theme: Theme | null) {
  if (theme) document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
  frameColour(theme);
  label();
}

function stored(): Theme | null {
  try {
    const v = localStorage.getItem(themeKey());
    return isTheme(v) ? v : null;
  } catch { return chosenTheme(); } // without storage the choice lasts as long as the page
}

/** Call once per page, after initLanguage. */
export function initTheme() {
  apply(stored());
  for (const button of document.querySelectorAll('[data-theme-switch]')) {
    button.addEventListener('click', () => {
      const next: Theme = (chosenTheme() ?? deviceTheme()) === 'dark' ? 'light' : 'dark';
      const choice = next === deviceTheme() ? null : next;
      try {
        if (choice) localStorage.setItem(themeKey(), choice);
        else localStorage.removeItem(themeKey());
      } catch { /* go on without storage */ }
      apply(choice);
      window.dispatchEvent(new Event(CHANGE));
    });
  }
  deviceDark().addEventListener('change', label);
  // drawings carry their colours, so print styles alone do not reach them
  let printing: { chosen: Theme | null } | null = null;
  window.addEventListener('beforeprint', () => {
    if (printing || (chosenTheme() ?? deviceTheme()) === 'light') return;
    printing = { chosen: chosenTheme() };
    apply('light');
    window.dispatchEvent(new Event(CHANGE));
  });
  window.addEventListener('afterprint', () => {
    if (!printing) return;
    apply(printing.chosen);
    printing = null;
    window.dispatchEvent(new Event(CHANGE));
  });
  // chosen on another page meanwhile: another tab, or “back” to a page that the browser has kept
  const again = () => {
    const theme = stored();
    if (theme === chosenTheme()) return;
    apply(theme);
    window.dispatchEvent(new Event(CHANGE));
  };
  window.addEventListener('storage', again);
  window.addEventListener('pageshow', again);
}
