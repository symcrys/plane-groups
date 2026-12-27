// Geprüfte Helfer für Elemente der Seite (js/seite.ts), mit einer kleinen Nachbildung des DOM.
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
  feld: new HTMLInputElement_(), wahl: new HTMLSelectElement_(), los: new HTMLButtonElement_(),
  mehr: new HTMLDetailsElement_(), info: new HTMLElement_(), bild: new SVGSVGElement_(),
};
const sel: Record<string, Element_[]> = { '.zeile': [new HTMLElement_(), new HTMLElement_()], '.leer': [], '.bild': [new SVGSVGElement_()] };
g.document = {
  getElementById: (id: string) => ids[id] ?? null,
  querySelector: (s: string) => (sel[s] ?? [])[0] ?? null,
  querySelectorAll: (s: string) => sel[s] ?? [],
};

/** Nachgebildete Art als Art des DOM (nur für die Typprüfung). */
const art = (k: unknown) => (k as new () => Element);

const { byId_, $, input_, selection, button, section, graphic, element, elements, resetAllSettings } = await import('../js/seite.ts');

test('Elemente nach ID: richtige Art wird zurückgegeben', () => {
  assert.equal(input_('feld'), ids.feld);
  assert.equal(selection('wahl'), ids.wahl);
  assert.equal(button('los'), ids.los);
  assert.equal(section('mehr'), ids.mehr);
  assert.equal(graphic('bild'), ids.bild);
  assert.equal($('info'), ids.info);
  assert.equal($('feld'), ids.feld, 'ein Eingabefeld ist auch ein HTML-Element');
});

test('Elemente nach ID: fehlendes Element oder falsche Art wirft einen Fehler mit der ID', () => {
  assert.throws(() => $('gibtsnicht'), /#gibtsnicht fehlt/);
  assert.throws(() => input_('los'), /#los ist HTMLButtonElement_, erwartet HTMLInputElement_/);
  assert.throws(() => $('bild'), /#bild ist SVGSVGElement_, erwartet HTMLElement_/);
  assert.throws(() => graphic('info'), /#info ist HTMLElement_, erwartet SVGSVGElement_$/);
  assert.equal(byId_('los', art(HTMLButtonElement_)), ids.los);
  assert.throws(() => byId_('los', art(HTMLSelectElement_)), /#los ist HTMLButtonElement_, erwartet HTMLSelectElement_$/);
});

test('Gleicher Name, andere Art (anderes Fenster oder Dokument): Meldung sagt es', () => {
  const foreign = class HTMLInputElement {};
  ids.fremd = (new foreign() as Element_);
  assert.throws(() => input_('fremd'), /ist HTMLInputElement, erwartet HTMLInputElement_$/);
  g.HTMLInputElement = class HTMLInputElement extends HTMLElement_ {};
  try {
    assert.throws(() => input_('fremd'), /ist HTMLInputElement, erwartet HTMLInputElement \(aus einem anderen Fenster oder Dokument\)/);
  } finally { g.HTMLInputElement = HTMLInputElement_; delete ids.fremd; }
});

test('Elemente zum Selektor: geprüft, elemente() erlaubt eine leere Liste', () => {
  assert.equal(element('.zeile'), sel['.zeile'][0]);
  assert.throws(() => element('.leer'), /Kein Element zu \.leer/);
  assert.throws(() => element('.bild'), /zu \.bild ist SVGSVGElement_, erwartet HTMLElement_$/);
  assert.equal(element('.bild', art(SVGSVGElement_)), sel['.bild'][0]);
  assert.deepEqual(elements('.zeile'), sel['.zeile']);
  assert.ok(Array.isArray(elements('.zeile')));
  assert.equal(elements('.leer').length, 0);
  assert.throws(() => elements('.bild'), /zu \.bild ist SVGSVGElement_, erwartet HTMLElement_$/);
  assert.equal(elements('.bild', art(SVGSVGElement_)).length, 1);
  assert.throws(() => elements('.zeile', art(HTMLButtonElement_)), /zu \.zeile ist HTMLElement_, erwartet HTMLButtonElement_$/);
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
  const storage: Map<string, string> = new Map([['app-zustand', '{}'], ['app-intro', 'a'], ['app-quiz', '{}'], ['app-quiz-lauf', '1'], ['app-experimente', '{}'], ['app-experimente-alt', '{}'],
    ['andere-zustand', '{}'], ['app', 'x'], ['appx-zustand', '{}']]);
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
    const stays = ['app-quiz', 'app-quiz-lauf', 'app-experimente', 'andere-zustand', 'app', 'appx-zustand'];
    assert.deepEqual([...storage.keys()], stays, 'Quiz, Experimente, andere Apps und Einträge ohne „app-“ bleiben');
    assert.deepEqual(goals, ['/app/?sw'], 'ohne Hash, Suchteil bleibt');
    storage.set('app-abschnitte', '[]'); // die App speichert beim Verlassen noch etwas
    onLeave.forEach((f) => f());
    assert.deepEqual([...storage.keys()], stays);
  });
  // Gesperrter Speicher: Schon der Zugriff auf localStorage wirft (SecurityError) bzw. removeItem wirft.
  // Kein Fehler, trotzdem neu laden.
  for (const localStorage of [{ get() { throw new Error('gesperrt'); } },
    { value: { length: 1, key: () => 'app-zustand', removeItem: () => { throw new Error('gesperrt'); } } }]) {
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
