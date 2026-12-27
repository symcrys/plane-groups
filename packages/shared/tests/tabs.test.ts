// Mode selection as a tab pattern (modeTabs in js/page.ts, #68), with a small imitation of the DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';

class Button {
  id: string;
  disabled: boolean;
  tabIndex: number;
  clicks: number;
  attr: Record<string, string>;
  constructor(id: string, selected: boolean) {
    this.id = id; this.disabled = false; this.tabIndex = 0; this.clicks = 0;
    this.attr = { role: 'tab', 'aria-selected': String(selected) };
  }
  getAttribute(n: string) { return this.attr[n] ?? null; }
  setAttribute(n: string, w: string) { this.attr[n] = w; }
  focus() { g.document.activeElement = this; }
  click() { this.clicks++; }
}
const g: Record<string, any> = globalThis;
g.document = { activeElement: null };
const { modeTabs } = await import('../js/page.ts');

function buildUp() {
  const tabs = [new Button('tab-a', true), new Button('tab-b', false), new Button('tab-c', false)];
  let handler: ((e: { key: string, preventDefault: () => void }) => void) | null = null;
  const list = {
    querySelectorAll: () => tabs,
    addEventListener: (_t: string, f: any) => { handler = f; },
  };
  const attr: Record<string, string> = {};
  const setIt = (n: string, w: string) => { attr[n] = w; };
  const content = { id: 'content', attr, setAttribute: setIt };
  const m = modeTabs((list as any), (content as any));
  const press = (key: string, mod: Record<string, boolean> = {}) => { let way = false; (handler as any)({ key, ...mod, preventDefault: () => { way = true; } }); return way; };
  return { tabs, content: content, m, press };
}

test('tabs: aria-controls, selected tab in the focus order, panel labelled', () => {
  const { tabs, content: content } = buildUp();
  for (const t of tabs) assert.equal(t.attr['aria-controls'], 'content');
  assert.deepEqual(tabs.map((t) => t.tabIndex), [0, -1, -1]);
  assert.equal(content.attr['aria-labelledby'], 'tab-a');
});

test('tabs: arrow keys with wrap around, Home and End; disabled tabs skipped; click triggers the mode', () => {
  const { tabs, press, m } = buildUp();
  tabs[0].focus();
  assert.ok(press('ArrowRight'));
  assert.equal(g.document.activeElement, tabs[1]); assert.equal(tabs[1].clicks, 1);
  m.markIt('tab-b');
  assert.deepEqual(tabs.map((t) => t.attr['aria-selected']), ['false', 'true', 'false']);
  assert.deepEqual(tabs.map((t) => t.tabIndex), [-1, 0, -1]);
  press('End'); assert.equal(g.document.activeElement, tabs[2]);
  press('ArrowRight'); assert.equal(g.document.activeElement, tabs[0]); // wrap around
  press('ArrowLeft'); assert.equal(g.document.activeElement, tabs[2]);
  press('Home'); assert.equal(g.document.activeElement, tabs[0]);
  tabs[1].disabled = true;
  press('ArrowRight'); assert.equal(g.document.activeElement, tabs[2], 'disabled tab skipped');
  assert.ok(!press('Enter'), 'other keys stay untouched');
});

test('tabs: the tab already selected is not triggered again', () => {
  const { tabs, press } = buildUp();
  tabs[1].focus();
  press('ArrowLeft');
  assert.equal(tabs[0].clicks, 0);
});

test('tabs: edge cases (#81)', () => {
  const { tabs, content: content, press, m } = buildUp();
  assert.throws(() => m.markIt('tab-x'), /no tab/);
  m.markIt('tab-c');
  assert.equal(content.attr['aria-labelledby'], 'tab-c');
  // selected tab disabled: the first free one stays in the focus order
  tabs[2].disabled = true; m.markIt('tab-c');
  assert.deepEqual(tabs.map((t) => t.tabIndex), [0, -1, -1]);
  assert.equal(tabs[2].attr['aria-selected'], 'true');
  // Home and End skip disabled tabs
  tabs[0].focus(); assert.ok(press('End')); assert.equal(g.document.activeElement, tabs[1]);
  tabs[0].disabled = true; press('Home'); assert.equal(g.document.activeElement, tabs[1]);
  // keys with Alt, Ctrl or Cmd are left to the browser
  assert.ok(!press('ArrowLeft', { altKey: true }));
  assert.ok(!press('ArrowRight', { metaKey: true }));
  // focus not on a tab, or all disabled: nothing happens
  g.document.activeElement = null; assert.ok(!press('ArrowRight'));
  tabs[1].focus(); tabs[1].disabled = true; assert.ok(!press('ArrowRight'));
});
