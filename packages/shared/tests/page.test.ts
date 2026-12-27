// Checked helpers for elements of the page (js/page.ts), with a small imitation of the DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';

// Only the kinds that the helpers check; the imitation replaces the browser.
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

/** Imitated kind as a kind of the DOM (for the type check only). */
const kind = (k: unknown) => (k as new () => Element);

const { byId_, $, input_, selection, button, section, graphic, element, elements, resetAllSettings } = await import('../js/page.ts');

test('elements by ID: the right kind is returned', () => {
  assert.equal(input_('field'), ids.field);
  assert.equal(selection('choice'), ids.choice);
  assert.equal(button('go'), ids.go);
  assert.equal(section('more'), ids.more);
  assert.equal(graphic('image'), ids.image);
  assert.equal($('info'), ids.info);
  assert.equal($('field'), ids.field, 'an input field is also an HTML element');
});

test('elements by ID: a missing element or the wrong kind throws an error with the ID', () => {
  assert.throws(() => $('noSuch'), /#noSuch is missing/);
  assert.throws(() => input_('go'), /#go is HTMLButtonElement_, expected HTMLInputElement_/);
  assert.throws(() => $('image'), /#image is SVGSVGElement_, expected HTMLElement_/);
  assert.throws(() => graphic('info'), /#info is HTMLElement_, expected SVGSVGElement_$/);
  assert.equal(byId_('go', kind(HTMLButtonElement_)), ids.go);
  assert.throws(() => byId_('go', kind(HTMLSelectElement_)), /#go is HTMLButtonElement_, expected HTMLSelectElement_$/);
});

test('same name, other kind (other window or document): the message says so', () => {
  const foreign = class HTMLInputElement {};
  ids.foreign = (new foreign() as Element_);
  assert.throws(() => input_('foreign'), /is HTMLInputElement, expected HTMLInputElement_$/);
  g.HTMLInputElement = class HTMLInputElement extends HTMLElement_ {};
  try {
    assert.throws(() => input_('foreign'), /is HTMLInputElement, expected HTMLInputElement \(from another window or document\)/);
  } finally { g.HTMLInputElement = HTMLInputElement_; delete ids.foreign; }
});

test('elements for the selector: checked, elements() allows an empty list', () => {
  assert.equal(element('.line'), sel['.line'][0]);
  assert.throws(() => element('.empty'), /No element for \.empty/);
  assert.throws(() => element('.image'), /for \.image is SVGSVGElement_, expected HTMLElement_$/);
  assert.equal(element('.image', kind(SVGSVGElement_)), sel['.image'][0]);
  assert.deepEqual(elements('.line'), sel['.line']);
  assert.ok(Array.isArray(elements('.line')));
  assert.equal(elements('.empty').length, 0);
  assert.throws(() => elements('.image'), /for \.image is SVGSVGElement_, expected HTMLElement_$/);
  assert.equal(elements('.image', kind(SVGSVGElement_)).length, 1);
  assert.throws(() => elements('.line', kind(HTMLButtonElement_)), /for \.line is HTMLElement_, expected HTMLButtonElement_$/);
});

/**
 * Replace global properties for one test and restore them afterwards; via descriptors, because Node (from version 25)
 * brings localStorage itself as a property with a getter.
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

test('reset all settings: deletes the entries of the app except the learning progress (quiz, experiments), reloads without hash, deletes again on leaving', () => {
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
    window: { value: { addEventListener: (type: string, f: () => void) => { if (type === 'pagehide') onLeave.push(f); } } },
    location: { value: { pathname: '/app/', search: '?sw', hash: '#m=a', replace: (z: string) => { goals.push(z); } } },
  }, () => {
    resetAllSettings('app');
    const stays = ['app-quiz', 'app-quiz-run', 'app-experiments', 'other-appState', 'app', 'appx-appState'];
    assert.deepEqual([...storage.keys()], stays, 'quiz, experiments, other apps and entries without “app-” stay');
    assert.deepEqual(goals, ['/app/?sw'], 'without hash, the search part stays');
    storage.set('app-sections', '[]'); // the app still stores something when leaving
    onLeave.forEach((f) => f());
    assert.deepEqual([...storage.keys()], stays);
  });
  // Blocked storage: even accessing localStorage throws (SecurityError), or removeItem throws. No error, reload anyway.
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
