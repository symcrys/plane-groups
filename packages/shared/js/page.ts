// Kleine Helfer für alle Seiten einer App (App, Skript, Quiz): Elemente der Seite, Versionsnummer eintragen,
// gehaltene Eingabetaste, „Alle Einstellungen zurücksetzen“, Offline-Betrieb, Bildexport (Knopf mit Menü), Moduswahl als Tabs.

// ------------------------------------------------------------------ Elemente der Seite
// Die Typprüfung kennt das HTML nicht. Die Helfer prüfen deshalb zur Laufzeit, ob das Element da ist und die
// erwartete Art hat, und werfen sonst einen Fehler, der die ID bzw. den Selektor nennt: Ein Fehler im HTML fällt
// so beim ersten Zugriff auf und nicht erst später an anderer Stelle. Gleiche Aufgabe, gleicher Name in allen Apps.
// Die Helfer suchen in der ganzen Seite; Suchen innerhalb eines Elements (z. B. einer Abbildung) bleiben in der Datei.

import { t } from './language.ts';

/**
 * Fehler für ein Element der falschen Art. Gleicher Name, aber andere Art: das Element stammt aus einem anderen
 * Fenster oder Dokument (z. B. einem iframe), dort gelten eigene Arten.
 */
const wrongKind = (where_: string, el: Element, art: { name: string }) => new Error(`${where_} ist ${el.constructor.name}, erwartet ${art.name}`
  + (el.constructor.name === art.name ? ' (aus einem anderen Fenster oder Dokument)' : ''));

/**
 * Element der Seite nach ID, geprüft auf die erwartete Art.
 * @param art erwartete Art, z. B. HTMLInputElement
 */
export function byId_<T extends Element = HTMLElement>(id: string, art: { new (): T }): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Element #${id} fehlt`);
  if (!(el instanceof art)) throw wrongKind(`Element #${id}`, el, art);
  return el;
}
/** HTML-Element nach ID. */
export const $ = (id: string) => byId_(id, HTMLElement);
/** Eingabefeld (input) nach ID. */
export const input_ = (id: string) => byId_(id, HTMLInputElement);
/** Auswahlfeld (select) nach ID. */
export const selection = (id: string) => byId_(id, HTMLSelectElement);
/** Knopf (button) nach ID. */
export const button = (id: string) => byId_(id, HTMLButtonElement);
/** Aufklappbarer Abschnitt (details) nach ID. */
export const section = (id: string) => byId_(id, HTMLDetailsElement);
/** SVG-Grafik (svg) nach ID. */
export const graphic = (id: string) => byId_(id, SVGSVGElement);

/**
 * Erstes Element der Seite zum Selektor, geprüft auf die erwartete Art (ohne Angabe: HTML-Element).
 */
export function element<T extends Element = HTMLElement>(sel: string, art: { new (): T } = ((HTMLElement as unknown) as { new (): T })): T {
  const el = document.querySelector(sel);
  if (!el) throw new Error(`Kein Element zu ${sel}`);
  if (!(el instanceof art)) throw wrongKind(`Element zu ${sel}`, el, art);
  return el;
}
/**
 * Alle Elemente der Seite zum Selektor (auch keins), jedes geprüft auf die erwartete Art (ohne Angabe: HTML-Element).
 */
export function elements<T extends Element = HTMLElement>(sel: string, art: { new (): T } = ((HTMLElement as unknown) as { new (): T })): T[] {
  const list = [...document.querySelectorAll(sel)];
  for (const el of list) if (!(el instanceof art)) throw wrongKind(`Element zu ${sel}`, el, art);
  return (list as T[]);
}

/** Versionsnummer in alle Elemente mit data-version schreiben. */
export function insertVersion(version: string) {
  document.querySelectorAll('[data-version]').forEach((el) => { el.textContent = version; });
}

// ------------------------------------------------------------------ Tastatur

/**
 * Eine gehaltene Eingabetaste wirkt nur auf das Element, auf dem sie gedrückt wurde (Leitfaden Abschn. 5.4): Geht der
 * Fokus dabei weiter, etwa von einer Antwort auf „Weiter“ oder von einem Knopf, der sich sperrt, löst die Wiederholung
 * der Taste das neue Element nicht aus. Einmal je Seite aufrufen; im Quiz tut es initQuiz. Verhindert wird, was der
 * Browser auslöst; ein eigener keydown-Handler für die Eingabetaste muss `defaultPrevented` selbst beachten.
 */
export function limitEnterKey() {
  let pressed: EventTarget | null = null;
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (!e.repeat) pressed = e.target;
    else if (e.target !== pressed) e.preventDefault();
  }, true);
}

// ------------------------------------------------------------------ Alle Einstellungen zurücksetzen

/**
 * „Alle Einstellungen zurücksetzen“ (Leitfaden Abschn. 5.2): löscht im Speicher des Browsers alle Einträge, die mit
 * „<praefix>-“ beginnen, ausser dem Lernstand (Quiz „<praefix>-quiz…“, Experimente „<praefix>-experimente“) und der
 * gewählten Sprache („<praefix>-language“),
 * und lädt die Seite ohne Hash neu. So ist der
 * Startzustand sicher erreicht, auch für Zustand und Einträge, die die App später dazubekommt, und die
 * Erste-Schritte-Karte erscheint wieder. Andere Apps derselben Adresse (manganite.github.io) haben eigene Präfixe.
 * Was die App beim Verlassen der Seite bis pagehide noch speichert, löscht pagehide wieder; danach (visibilitychange,
 * unload) darf sie nicht speichern.
 * @param prefix Präfix der App, z. B. 'stereo' (Leitfaden Abschn. 5.2)
 */
export function resetAllSettings(prefix: string) {
  const owned = prefix + '-', quiz = prefix + '-quiz', experiments = prefix + '-experimente'; // Lernstand bleibt
  const remove_ = () => {
    try {
      const way = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        // die gewählte Sprache ist keine Einstellung der Ansicht und bleibt
        if (k !== null && k.startsWith(owned) && !k.startsWith(quiz) && k !== experiments && k !== owned + 'language') way.push(k);
      }
      for (const k of way) localStorage.removeItem(k);
    } catch { /* ohne Speicher weiter */ }
  };
  remove_();
  window.addEventListener('pagehide', remove_);
  location.replace(location.pathname + location.search);
}

// ------------------------------------------------------------------ Offline-Betrieb

/**
 * Service Worker anmelden (Offline-Betrieb, z. B. im Hörsaal ohne WLAN). Nur über HTTPS (GitHub Pages);
 * mit lokal: true auch lokal, wenn die Adresse ?sw enthält (zum Testen).
 * neuLaden: Übernimmt eine neue Version die Seite, lädt sie einmal neu (die App selbst; Skript und Quiz nicht).
 */
export function offline({ file = 'sw.js', local = false, reloadPage = false }: { file?: string, local?: boolean, reloadPage?: boolean } = {}) {
  if (!('serviceWorker' in navigator)) return;
  if (!(location.protocol === 'https:' || (local && new URLSearchParams(location.search).has('sw')))) return;
  if (reloadPage) {
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !reloaded) { reloaded = true; location.reload(); }
    });
  }
  navigator.serviceWorker.register(file).catch(() => { /* ohne Offline-Betrieb weiter */ });
}

// ------------------------------------------------------------------ Bildexport: ein Knopf mit Menü

/**
 * Ein Eintrag des Export-Menüs. tun läuft noch in der Klick-Behandlung (Safari verlangt das für die Zwischenablage);
 * scheitert es (Fehler oder abgelehntes Promise), zeigt der Knopf kurz „Nicht möglich“, sonst erfolg, falls angegeben.
 */
export type ExportEntry = { text: string, tun: () => (void | Promise<unknown>), success?: string };

/**
 * Export als ein Knopf mit Menü (Leitfaden Abschn. 4 und 5.1; Muster „Menu Button“ der WAI-ARIA Authoring
 * Practices): Der Knopf (in einem Element .tools.export) öffnet ein Menü mit den Einträgen, z. B. Kopieren, SVG, PNG.
 * Tastatur: Enter, Leertaste oder Pfeil ab öffnen auf dem ersten Eintrag, Pfeil auf auf dem letzten; im Menü Pfeile
 * (mit Umlauf), Pos1 und Ende; Esc schliesst und gibt den Fokus dem Knopf zurück, Tab schliesst. Ein Klick ausserhalb
 * schliesst ebenso. Rückmeldung („Kopiert“, „Nicht möglich“) kurz im Text des Knopfs, weil das Menü dann zu ist, und
 * für Screenreader in einer Statusmeldung; der Name des Knopfs (aria-label) bleibt dabei die Beschriftung.
 * Einmal je Knopf aufrufen (das Menü lebt so lange wie die Seite). Das Menü hängt unter dem Knopf in der Tafel, die mit
 * overflow: hidden abschneidet: für wenige Einträge gedacht, wie die drei des Bildexports.
 * @param button Knopf mit id und nur Text als Inhalt (die Rückmeldung ersetzt ihn kurz); das Menü
 *   entsteht als nächstes Geschwister (id: <knopf-id>-menue)
 * @param entryList mindestens einer
 */
export function exportMenu(button: HTMLButtonElement, entryList: ExportEntry[]): { menu: HTMLElement, close_: () => void } {
  if (!button.id) throw new Error('exportMenue: der Knopf braucht eine id');
  if (button.hasAttribute('aria-controls')) throw new Error(`exportMenue: #${button.id} hat schon ein Menü`);
  if (!entryList.length) throw new Error('exportMenue: keine Einträge');
  const menu = document.createElement('div');
  menu.className = 'exportmenue';
  menu.id = `${button.id}-menue`;
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-labelledby', button.id);
  menu.hidden = true;
  const points = entryList.map((e) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    b.tabIndex = -1;
    b.textContent = e.text;
    return b;
  });
  menu.append(...points);
  const status = document.createElement('span');
  status.className = 'sr';
  status.setAttribute('role', 'status');
  button.after(menu, status);
  button.setAttribute('aria-haspopup', 'menu');
  button.setAttribute('aria-controls', menu.id);
  button.setAttribute('aria-expanded', 'false');

  const labelling = button.textContent ?? '';
  button.setAttribute('aria-label', labelling);
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Rückmeldung im Text des Knopfs und als Statusmeldung, nach 1,6 s wieder die Beschriftung. */
  const report = (text: string) => {
    clearTimeout(timer);
    button.textContent = text;
    status.textContent = text;
    timer = setTimeout(() => { button.textContent = labelling; status.textContent = ''; }, 1600);
  };
  const opened = () => !menu.hidden;
  const focusEl = (i: number) => points[(i + points.length) % points.length]?.focus();
  /** @param i Eintrag, der den Fokus bekommt */
  const open_ = (i: number = 0) => {
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    // rechtsbündig unter dem Knopf; reicht der Platz links nicht (Knopf am Anfang einer Zeile), linksbündig, damit die
    // Tafel (overflow: hidden) nichts abschneidet
    menu.classList.remove('links');
    const frame = (button.closest('.panel') ?? document.documentElement).getBoundingClientRect();
    if (menu.getBoundingClientRect().left < frame.left) menu.classList.add('links');
    focusEl(i);
  };
  const close_ = () => {
    if (!opened()) return;
    menu.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  };

  button.addEventListener('click', () => { if (opened()) close_(); else open_(); });
  button.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      open_(e.key === 'ArrowDown' ? 0 : -1);
    }
  });
  menu.addEventListener('keydown', (e) => {
    const i = points.findIndex((b) => b === document.activeElement);
    const target_: Record<string, number> = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: -1 };
    if (e.key in target_) { e.preventDefault(); focusEl(target_[e.key]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close_(); button.focus(); }
    else if (e.key === 'Tab') close_();
  });
  // Fokus verlässt Knopf und Menü (z. B. Klick oder Tippen anderswo): schliessen
  menu.addEventListener('focusout', (e) => {
    const after_ = (e.relatedTarget as Node | null);
    if (after_ && (menu.contains(after_) || after_ === button)) return;
    if (after_) close_();
  });
  document.addEventListener('pointerdown', (e) => {
    const t = (e.target as Node);
    if (opened() && !menu.contains(t) && !button.contains(t)) close_();
  });
  points.forEach((b, i) => b.addEventListener('click', () => {
    close_();
    button.focus();
    const { tun, success } = entryList[i];
    let result: void | Promise<unknown>;
    try { result = tun(); } catch { report(t('Nicht möglich', 'Not possible')); return; }
    Promise.resolve(result).then(() => { if (success) report(success); }, () => report(t('Nicht möglich', 'Not possible')));
  }));
  return { menu, close_ };
}

/** Datei herunterladen (Bildexport). */
export function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/**
 * PNG in die Zwischenablage (Bildexport; fügt sich in Folien als Bild ein). Aufruf noch in der Klick-Behandlung: Safari
 * verlangt das, und das PNG geht deshalb als Promise an ClipboardItem. png erzeugt es erst, wenn die Zwischenablage da
 * ist (sonst bliebe ein Fehler beim Erzeugen unbehandelt).
 */
export function toClipboard(png: () => Promise<Blob>) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') return Promise.reject(new Error('keine Zwischenablage für Bilder'));
  return navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]);
}

// ------------------------------------------------------------------ Moduswahl als Tabs

/**
 * Moduswahl als vollständiges Tab-Muster (WAI-ARIA Authoring Practices, Tabs mit automatischer Aktivierung;
 * Leitfaden Abschn. 5.4): Knöpfe mit role="tab" in einem Element mit role="tablist", ein gemeinsames
 * Element mit role="tabpanel" für den Inhalt. Pfeiltasten links/rechts (mit Umlauf), Pos1 und Ende wählen
 * den nächsten nicht gesperrten Tab und lösen seinen click aus; die App reagiert wie bisher im click.
 * Nur der gewählte Tab ist im Fokus-Ablauf (tabindex); ist er gesperrt, der erste freie. Die App ruft
 * markieren(id) überall dort auf, wo ein Moduswechsel durchläuft (auch beim Laden aus Link oder Speicher),
 * statt aria-selected selbst zu setzen, und ruft modusTabs vor dem ersten Moduswechsel auf.
 * @param list Element mit role="tablist"
 * @param content Element mit role="tabpanel" (braucht eine id; nicht das <main>, sonst fehlt die
 *   Hauptlandmarke)
 */
export function modeTabs(list: HTMLElement, content: HTMLElement): { markIt: (id: string) => void } {
  const tabs = ([...list.querySelectorAll('[role="tab"]')] as HTMLButtonElement[]);
  if (!content.id) throw new Error('modusTabs: das Element mit role="tabpanel" braucht eine id');
  for (const t of tabs) t.setAttribute('aria-controls', content.id);
  const markIt = (id: string) => {
    const selected = tabs.find((t) => t.id === id);
    if (!selected) throw new Error(`modusTabs: kein Tab mit der id „${id}“`);
    // im Fokus-Ablauf: der gewählte Tab, wenn er gesperrt ist der erste freie
    const focusEl = selected.disabled ? (tabs.find((t) => !t.disabled) ?? selected) : selected;
    for (const t of tabs) {
      t.setAttribute('aria-selected', String(t === selected));
      t.tabIndex = t === focusEl ? 0 : -1;
    }
    content.setAttribute('aria-labelledby', id);
  };
  list.addEventListener('keydown', (ev) => {
    const e = (ev as KeyboardEvent);
    if (e.altKey || e.ctrlKey || e.metaKey) return; // z. B. Alt+Pfeil links: zurück im Browser
    const free = tabs.filter((t) => !t.disabled);
    const i = free.findIndex((t) => t === document.activeElement);
    if (i < 0 || !free.length) return;
    const target_: Record<string, number> = { ArrowRight: (i + 1) % free.length, ArrowLeft: (i - 1 + free.length) % free.length, Home: 0, End: free.length - 1 };
    if (!(e.key in target_)) return;
    e.preventDefault();
    const t = free[target_[e.key]];
    t.focus();
    if (t.getAttribute('aria-selected') !== 'true') t.click();
  });
  const selected = tabs.find((t) => t.getAttribute('aria-selected') === 'true') ?? tabs[0];
  if (selected) markIt(selected.id);
  return { markIt };
}
