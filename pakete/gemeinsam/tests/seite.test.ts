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

const { nachId, $, eingabe, auswahl, knopf, abschnitt, grafik, element, elemente, alleEinstellungenZuruecksetzen } = await import('../js/seite.ts');

test('Elemente nach ID: richtige Art wird zurückgegeben', () => {
  assert.equal(eingabe('feld'), ids.feld);
  assert.equal(auswahl('wahl'), ids.wahl);
  assert.equal(knopf('los'), ids.los);
  assert.equal(abschnitt('mehr'), ids.mehr);
  assert.equal(grafik('bild'), ids.bild);
  assert.equal($('info'), ids.info);
  assert.equal($('feld'), ids.feld, 'ein Eingabefeld ist auch ein HTML-Element');
});

test('Elemente nach ID: fehlendes Element oder falsche Art wirft einen Fehler mit der ID', () => {
  assert.throws(() => $('gibtsnicht'), /#gibtsnicht fehlt/);
  assert.throws(() => eingabe('los'), /#los ist HTMLButtonElement_, erwartet HTMLInputElement_/);
  assert.throws(() => $('bild'), /#bild ist SVGSVGElement_, erwartet HTMLElement_/);
  assert.throws(() => grafik('info'), /#info ist HTMLElement_, erwartet SVGSVGElement_$/);
  assert.equal(nachId('los', art(HTMLButtonElement_)), ids.los);
  assert.throws(() => nachId('los', art(HTMLSelectElement_)), /#los ist HTMLButtonElement_, erwartet HTMLSelectElement_$/);
});

test('Gleicher Name, andere Art (anderes Fenster oder Dokument): Meldung sagt es', () => {
  const fremd = class HTMLInputElement {};
  ids.fremd = (new fremd() as Element_);
  assert.throws(() => eingabe('fremd'), /ist HTMLInputElement, erwartet HTMLInputElement_$/);
  g.HTMLInputElement = class HTMLInputElement extends HTMLElement_ {};
  try {
    assert.throws(() => eingabe('fremd'), /ist HTMLInputElement, erwartet HTMLInputElement \(aus einem anderen Fenster oder Dokument\)/);
  } finally { g.HTMLInputElement = HTMLInputElement_; delete ids.fremd; }
});

test('Elemente zum Selektor: geprüft, elemente() erlaubt eine leere Liste', () => {
  assert.equal(element('.zeile'), sel['.zeile'][0]);
  assert.throws(() => element('.leer'), /Kein Element zu \.leer/);
  assert.throws(() => element('.bild'), /zu \.bild ist SVGSVGElement_, erwartet HTMLElement_$/);
  assert.equal(element('.bild', art(SVGSVGElement_)), sel['.bild'][0]);
  assert.deepEqual(elemente('.zeile'), sel['.zeile']);
  assert.ok(Array.isArray(elemente('.zeile')));
  assert.equal(elemente('.leer').length, 0);
  assert.throws(() => elemente('.bild'), /zu \.bild ist SVGSVGElement_, erwartet HTMLElement_$/);
  assert.equal(elemente('.bild', art(SVGSVGElement_)).length, 1);
  assert.throws(() => elemente('.zeile', art(HTMLButtonElement_)), /zu \.zeile ist HTMLElement_, erwartet HTMLButtonElement_$/);
});

/**
 * Globale Eigenschaften für einen Test ersetzen und danach wiederherstellen; über Beschreibungen, weil Node
 * (ab Version 25) localStorage selbst als Eigenschaft mit Getter mitbringt.
 */
function mitGlobalen(neu: Record<string, PropertyDescriptor>, f: () => void) {
  const alt = Object.fromEntries(Object.keys(neu).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  for (const [k, d] of Object.entries(neu)) Object.defineProperty(globalThis, k, { configurable: true, ...d });
  try { f(); } finally {
    for (const [k, d] of Object.entries(alt)) {
      if (d) Object.defineProperty(globalThis, k, d); else delete g[k];
    }
  }
}

test('Alle Einstellungen zurücksetzen: löscht die Einträge der App ausser dem Lernstand (Quiz, Experimente), lädt ohne Hash neu, löscht beim Verlassen nochmals', () => {
  const speicher: Map<string, string> = new Map([['app-zustand', '{}'], ['app-intro', 'a'], ['app-quiz', '{}'], ['app-quiz-lauf', '1'], ['app-experimente', '{}'], ['app-experimente-alt', '{}'],
    ['andere-zustand', '{}'], ['app', 'x'], ['appx-zustand', '{}']]);
  const nachgebildet = {
    get length() { return speicher.size; },
    key: (i: number) => [...speicher.keys()][i] ?? null,
    removeItem: (k: string) => { speicher.delete(k); },
  };
  const beimVerlassen: (() => void)[] = [];
  const ziele: string[] = [];
  mitGlobalen({
    localStorage: { value: nachgebildet },
    window: { value: { addEventListener: (typ: string, f: () => void) => { if (typ === 'pagehide') beimVerlassen.push(f); } } },
    location: { value: { pathname: '/app/', search: '?sw', hash: '#m=a', replace: (z: string) => { ziele.push(z); } } },
  }, () => {
    alleEinstellungenZuruecksetzen('app');
    const bleibt = ['app-quiz', 'app-quiz-lauf', 'app-experimente', 'andere-zustand', 'app', 'appx-zustand'];
    assert.deepEqual([...speicher.keys()], bleibt, 'Quiz, Experimente, andere Apps und Einträge ohne „app-“ bleiben');
    assert.deepEqual(ziele, ['/app/?sw'], 'ohne Hash, Suchteil bleibt');
    speicher.set('app-abschnitte', '[]'); // die App speichert beim Verlassen noch etwas
    beimVerlassen.forEach((f) => f());
    assert.deepEqual([...speicher.keys()], bleibt);
  });
  // Gesperrter Speicher: Schon der Zugriff auf localStorage wirft (SecurityError) bzw. removeItem wirft.
  // Kein Fehler, trotzdem neu laden.
  for (const localStorage of [{ get() { throw new Error('gesperrt'); } },
    { value: { length: 1, key: () => 'app-zustand', removeItem: () => { throw new Error('gesperrt'); } } }]) {
    mitGlobalen({
      localStorage,
      window: { value: { addEventListener: () => {} } },
      location: { value: { pathname: '/app/', search: '', replace: (z: string) => { ziele.push(z); } } },
    }, () => {
      const vorher = ziele.length;
      assert.doesNotThrow(() => alleEinstellungenZuruecksetzen('app'));
      assert.equal(ziele.length, vorher + 1);
    });
  }
});
