// Geprüfte Helfer für Elemente der Seite (js/page.ts), mit einer kleinen Nachbildung des DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';

// Nur die Arten, die die Helfer prüfen; die Nachbildung ersetzt den Browser.
class Element_ {}
class HTMLElement_ extends Element_ {}
class HTMLInputElement_ extends HTMLElement_ {}
class HTMLSelectElement_ extends HTMLElement_ {}
class HTMLButtonElement_ extends HTMLElement_ {}
class HTMLDetailsElement_ extends HTMLElement_ {}
class SVGSVGElement_ extends Element_ {}
const g: Record<string, unknown> = globalThis;
Object.assign(g, {
  HTMLElement: HTMLElement_, HTMLInputElement: HTMLInputElement_, HTMLSelectElement: HTMLSelectElement_,
  HTMLButtonElement: HTMLButtonElement_, HTMLDetailsElement: HTMLDetailsElement_, SVGSVGElement: SVGSVGElement_,
});
const ids: Record<string, Element_> = {
  field: new HTMLInputElement_(), choice: new HTMLSelectElement_(), go: new HTMLButtonElement_(),
  more: new HTMLDetailsElement_(), info: new HTMLElement_(), image: new SVGSVGElement_(),
};
const sel: Record<string, Element_[]> = { '.line': [new HTMLElement_(), new HTMLElement_()], '.empty': [], '.image': [new SVGSVGElement_()] };
g.document = {
  getElementById: (id: string) => ids[id] ?? null,
  querySelector: (s: string) => (sel[s] ?? [])[0] ?? null,
  querySelectorAll: (s: string) => sel[s] ?? [],
};

/** Nachgebildete Art als Art des DOM (nur für die Typprüfung). */
const art = (k: unknown) => (k as new () => Element);

const { byId_, $, input_, selection, button, section, graphic, element, elements, resetAllSettings } = await import('../js/page.ts');

test('Elemente nach ID: richtige Art wird zurückgegeben', () => {
  assert.equal(input_('field'), ids.field);
  assert.equal(selection('choice'), ids.choice);
  assert.equal(button('go'), ids.go);
  assert.equal(section('more'), ids.more);
  assert.equal(graphic('image'), ids.image);
  assert.equal($('info'), ids.info);
  assert.equal($('field'), ids.field, 'ein Eingabefeld ist auch ein HTML-Element');
});

test('Elemente nach ID: fehlendes Element oder falsche Art wirft einen Fehler mit der ID', () => {
  assert.throws(() => $('noSuch'), /#gibtsnicht fehlt/);
  assert.throws(() => input_('go'), /#los ist HTMLButtonElement_, erwartet HTMLInputElement_/);
  assert.throws(() => $('image'), /#bild ist SVGSVGElement_, erwartet HTMLElement_/);
  assert.throws(() => graphic('info'), /#info ist HTMLElement_, erwartet SVGSVGElement_$/);
  assert.equal(byId_('go', art(HTMLButtonElement_)), ids.go);
  assert.throws(() => byId_('go', art(HTMLSelectElement_)), /#los ist HTMLButtonElement_, erwartet HTMLSelectElement_$/);
});

test('Gleicher Name, andere Art (anderes Fenster oder Dokument): Meldung sagt es', () => {
  const foreign = class HTMLInputElement {};
  ids.foreign = (new foreign() as Element_);
  assert.throws(() => input_('foreign'), /ist HTMLInputElement, erwartet HTMLInputElement_$/);
  g.HTMLInputElement = class HTMLInputElement extends HTMLElement_ {};
  try {
    assert.throws(() => input_('foreign'), /ist HTMLInputElement, erwartet HTMLInputElement \(aus einem anderen Fenster oder Dokument\)/);
  } finally { g.HTMLInputElement = HTMLInputElement_; delete ids.foreign; }
});

test('Elemente zum Selektor: geprüft, elemente() erlaubt eine leere Liste', () => {
  assert.equal(element('.line'), sel['.line'][0]);
  assert.throws(() => element('.empty'), /Kein Element zu \.leer/);
  assert.throws(() => element('.image'), /zu \.bild ist SVGSVGElement_, erwartet HTMLElement_$/);
  assert.equal(element('.image', art(SVGSVGElement_)), sel['.image'][0]);
  assert.deepEqual(elements('.line'), sel['.line']);
  assert.ok(Array.isArray(elements('.line')));
  assert.equal(elements('.empty').length, 0);
  assert.throws(() => elements('.image'), /zu \.bild ist SVGSVGElement_, erwartet HTMLElement_$/);
  assert.equal(elements('.image', art(SVGSVGElement_)).length, 1);
  assert.throws(() => elements('.line', art(HTMLButtonElement_)), /zu \.zeile ist HTMLElement_, erwartet HTMLButtonElement_$/);
});

/**
 * Globale Eigenschaften für einen Test ersetzen und danach wiederherstellen; über Beschreibungen, weil Node
 * (ab Version 25) localStorage selbst als Eigenschaft mit Getter mitbringt.
 */
function withGlobals(fresh_: Record<string, PropertyDescriptor>, f: () => void) {
  const alt = Object.fromEntries(Object.keys(fresh_).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  for (const [k, d] of Object.entries(fresh_)) Object.defineProperty(globalThis, k, { configurable: true, ...d });
  try { f(); } finally {
    for (const [k, d] of Object.entries(alt)) {
      if (d) Object.defineProperty(globalThis, k, d); else delete g[k];
    }
  }
}

test('Alle Einstellungen zurücksetzen: löscht die Einträge der App ausser dem Lernstand (Quiz, Experimente), lädt ohne Hash neu, löscht beim Verlassen nochmals', () => {
  const storage: Map<string, string> = new Map([['app-appState', '{}'], ['app-intro', 'a'], ['app-quiz', '{}'], ['app-quiz-run', '1'], ['app-experiments', '{}'], ['app-experiments-alt', '{}'],
    ['other-appState', '{}'], ['app', 'x'], ['appx-appState', '{}']]);
  const replica = {
    get length() { return storage.size; },
    key: (i: number) => [...storage.keys()][i] ?? null,
    removeItem: (k: string) => { storage.delete(k); },
  };
  const onLeave: (() => void)[] = [];
  const goals: string[] = [];
  withGlobals({
    localStorage: { value: replica },
    window: { value: { addEventListener: (typ: string, f: () => void) => { if (typ === 'pagehide') onLeave.push(f); } } },
    location: { value: { pathname: '/app/', search: '?sw', hash: '#m=a', replace: (z: string) => { goals.push(z); } } },
  }, () => {
    resetAllSettings('app');
    const stays = ['app-quiz', 'app-quiz-run', 'app-experiments', 'other-appState', 'app', 'appx-appState'];
    assert.deepEqual([...storage.keys()], stays, 'Quiz, Experimente, andere Apps und Einträge ohne „app-“ bleiben');
    assert.deepEqual(goals, ['/app/?sw'], 'ohne Hash, Suchteil bleibt');
    storage.set('app-sections', '[]'); // die App speichert beim Verlassen noch etwas
    onLeave.forEach((f) => f());
    assert.deepEqual([...storage.keys()], stays);
  });
  // Gesperrter Speicher: Schon der Zugriff auf localStorage wirft (SecurityError) bzw. removeItem wirft.
  // Kein Fehler, trotzdem neu laden.
  for (const localStorage of [{ get() { throw new Error('locked'); } },
    { value: { length: 1, key: () => 'app-appState', removeItem: () => { throw new Error('locked'); } } }]) {
    withGlobals({
      localStorage,
      window: { value: { addEventListener: () => {} } },
      location: { value: { pathname: '/app/', search: '', replace: (z: string) => { goals.push(z); } } },
    }, () => {
      const previous = goals.length;
      assert.doesNotThrow(() => resetAllSettings('app'));
      assert.equal(goals.length, previous + 1);
    });
  }
});
