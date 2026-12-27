// Export as one button with a menu in the browser (exportMenu, js/page.ts; shared guide §4 and §5.1, #130): ARIA,
// keyboard, mouse, click outside, feedback in the button, size of the touch targets. Runs in CI in the job “browser”;
// locally: node --test tests/browser/*.test.ts (Playwright with Chromium, with CHROMIUM_PATH=<path> an existing
// Chrome).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { server } from '../../tools/server.ts';

import type { Browser, BrowserContextOptions, Page } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
let srv: import('node:http').Server;
let browser: Browser;
let url = '';

before(async () => {
  srv = await server(ROOT);
  url = `http://127.0.0.1:${(srv.address() as import('node:net').AddressInfo).port}/tests/browser/export.html`;
  const chrome = process.env.CHROMIUM_PATH;
  // full Chromium as in help.test.ts: chromium-headless-shell does not apply the emulation of pointer: coarse
  browser = await chromium.launch(chrome ? { executablePath: chrome } : { channel: 'chromium' });
});
after(async () => { await browser?.close(); srv?.close(); });

/** errors of the page per page, checked in close_(). */
const ERRORS: WeakMap<Page, string[]> = new WeakMap();
async function page(o: BrowserContextOptions = {}): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 }, ...o });
  // the checks expect the German texts
  await ctx.addInitScript(() => { (globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = 'de'; });
  const p = await ctx.newPage();
  const error: string[] = [];
  ERRORS.set(p, error);
  p.on('pageerror', (e) => error.push(String(e)));
  await p.goto(url);
  await p.waitForSelector('body[data-ready]');
  return p;
}
async function close_(p: Page) {
  const error = ERRORS.get(p) ?? [];
  await p.context().close();
  assert.deepEqual(error, [], 'errors on the page');
}
const appState = (p: Page) => p.evaluate(() => {
  const k = (document.getElementById('export') as HTMLElement);
  const m = (document.getElementById('export-menu') as HTMLElement);
  return { opened: !m.hidden, expanded: k.getAttribute('aria-expanded'), focusEl: document.activeElement?.textContent ?? '', text: k.textContent };
});
const calls = (p: Page) => p.evaluate(() => ((window as unknown) as { calls: string[] }).calls.slice());

test('ARIA: button with menu, entries as menuitem, closed at first', async () => {
  const p = await page();
  const a = await p.evaluate(() => {
    const k = (document.getElementById('export') as HTMLElement);
    const m = document.getElementById(k.getAttribute('aria-controls') ?? '');
    return {
      haspopup: k.getAttribute('aria-haspopup'), expanded: k.getAttribute('aria-expanded'),
      roll: m?.getAttribute('role'), labelled: m?.getAttribute('aria-labelledby'), hidden: m?.hidden,
      entryList: [...(m?.children ?? [])].map((e) => [e.getAttribute('role'), e.getAttribute('tabindex'), e.textContent]),
    };
  });
  assert.equal(a.haspopup, 'menu');
  assert.equal(a.expanded, 'false');
  assert.equal(a.roll, 'menu');
  assert.equal(a.labelled, 'export');
  assert.equal(a.hidden, true);
  assert.deepEqual(a.entryList.map((e) => e[0]), ['menuitem', 'menuitem', 'menuitem', 'menuitem']);
  assert.deepEqual(a.entryList.map((e) => e[1]), ['-1', '-1', '-1', '-1'], 'entries not in the tab order');
  assert.equal(await p.locator('#export-menu').isVisible(), false);
  await close_(p);
});

test('mouse: open, choose an entry, feedback in the button; a click outside closes', async () => {
  const p = await page();
  await p.click('#export');
  assert.deepEqual(await appState(p), { opened: true, expanded: 'true', focusEl: 'Kopieren (PNG)', text: 'Export' });
  assert.equal(await p.locator('#export-menu').isVisible(), true);
  await p.click('text=Kopieren (PNG)');
  assert.deepEqual(await calls(p), ['copy']);
  await p.waitForFunction(() => document.getElementById('export')?.textContent === 'Kopiert');
  // the name of the button stays, the feedback is also in the status message (screen reader)
  assert.deepEqual(await p.evaluate(() => [document.getElementById('export')?.getAttribute('aria-label'),
    document.querySelector('#export-menu + [role="status"]')?.textContent]), ['Export', 'Kopiert']);
  const z = await appState(p);
  assert.equal(z.opened, false);
  assert.equal(z.expanded, 'false');
  await p.waitForFunction(() => document.getElementById('export')?.textContent === 'Export', null, { timeout: 3000 });
  // rejected promise and immediate error: “Not possible”
  await p.click('#export');
  await p.click('text=PNG-Datei speichern');
  await p.waitForFunction(() => document.getElementById('export')?.textContent === 'Nicht möglich');
  await p.click('#export');
  await p.click('text=Wirft');
  assert.equal((await appState(p)).text, 'Nicht möglich');
  // a click outside closes without triggering anything; another click on the button closes too
  await p.click('#export');
  await p.mouse.click(700, 500);
  assert.equal((await appState(p)).opened, false);
  await p.click('#export');
  await p.click('#export');
  assert.equal((await appState(p)).opened, false);
  assert.deepEqual(await calls(p), ['copy', 'png']);
  await close_(p);
});

test('keyboard: arrows, Home, End, Enter, Esc, Tab', async () => {
  const p = await page();
  await p.focus('#export');
  await p.keyboard.press('ArrowDown');
  assert.equal((await appState(p)).focusEl, 'Kopieren (PNG)');
  await p.keyboard.press('ArrowUp');
  assert.equal((await appState(p)).focusEl, 'Wirft', 'wrap around upwards');
  await p.keyboard.press('ArrowDown');
  assert.equal((await appState(p)).focusEl, 'Kopieren (PNG)', 'wrap around downwards');
  await p.keyboard.press('End');
  assert.equal((await appState(p)).focusEl, 'Wirft');
  await p.keyboard.press('Home');
  await p.keyboard.press('ArrowDown');
  assert.equal((await appState(p)).focusEl, 'SVG-Datei speichern');
  await p.keyboard.press('Enter');
  assert.deepEqual(await calls(p), ['svg']);
  let z = await appState(p);
  assert.equal(z.opened, false);
  assert.equal(z.focusEl, 'Export', 'focus back on the button');
  // arrow up opens on the last entry, Esc closes and returns the focus
  await p.keyboard.press('ArrowUp');
  assert.equal((await appState(p)).focusEl, 'Wirft');
  await p.keyboard.press('Escape');
  z = await appState(p);
  assert.deepEqual([z.opened, z.expanded, z.focusEl], [false, 'false', 'Export']);
  // space opens, Tab closes and moves on
  await p.keyboard.press(' ');
  assert.equal((await appState(p)).focusEl, 'Kopieren (PNG)');
  await p.keyboard.press('Tab');
  z = await appState(p);
  assert.equal(z.opened, false);
  assert.equal(z.focusEl, 'Zweites', 'next control');
  assert.deepEqual(await calls(p), ['svg']);
  await close_(p);
});

test('touch (pointer: coarse): button, entries and icon button at least 40 px', async () => {
  const p = await page({ hasTouch: true, isMobile: true });
  assert.equal(await p.evaluate(() => matchMedia('(pointer: coarse)').matches), true, 'precondition of the test');
  await p.tap('#export');
  assert.equal((await appState(p)).opened, true);
  const dims = await p.evaluate(() => [...document.querySelectorAll('#export, #export-menu button, #loupe')]
    .map((e) => { const r = e.getBoundingClientRect(); return [e.id || e.textContent, Math.round(r.width), Math.round(r.height)]; }));
  for (const [name, b, h] of dims) {
    assert.ok(Number(h) >= 40, `${name}: height ${h}`);
    if (name === 'loupe') assert.ok(Number(b) >= 40, `${name}: width ${b}`);
  }
  // tapping outside closes
  await p.tap('svg');
  assert.equal((await appState(p)).opened, false);
  await close_(p);
});

test('button at the start of a line: menu aligned left, inside the panel', async () => {
  const p = await page();
  const pos = async () => p.evaluate(() => {
    const t = (document.querySelector('.panel') as HTMLElement).getBoundingClientRect();
    const m = (document.getElementById('export-menu') as HTMLElement).getBoundingClientRect();
    return { inside_: m.left >= t.left && m.right <= t.right };
  });
  await p.click('#export');
  assert.equal((await pos()).inside_, true, 'button on the right in the header');
  await p.keyboard.press('Escape');
  // narrower panel, title across the whole first row: magnifier and button start the second row, on the left there is
  // no room for the right-aligned menu
  await p.evaluate(() => {
    (document.querySelector('.panel') as HTMLElement).style.width = '300px';
    (document.querySelector('.panel-head .t') as HTMLElement).style.flexBasis = '100%';
    (document.querySelector('.panel-head') as HTMLElement).style.justifyContent = 'flex-start';
  });
  await p.click('#export');
  assert.equal((await pos()).inside_, true, 'button at the start of a line');
  assert.equal(await p.evaluate(() => document.getElementById('export-menu')?.classList.contains('links')), true);
  await close_(p);
});

test('two menus on one page, Shift+Tab, click on another control', async () => {
  const p = await page();
  const opened = () => p.evaluate(() => ['export-menu', 'export2-menu'].map((id) => !document.getElementById(id)?.hidden));
  await p.click('#export');
  assert.deepEqual(await opened(), [true, false]);
  await p.click('#export2');
  assert.deepEqual(await opened(), [false, true], 'the other one closes');
  await p.keyboard.press('Enter');
  assert.deepEqual(await calls(p), ['second']);
  // Shift+Tab in the menu: closes, focus on the button
  await p.focus('#export');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Shift+Tab');
  assert.deepEqual(await opened(), [false, false]);
  assert.equal(await p.evaluate(() => document.activeElement?.id), 'export');
  // a click on another control closes
  await p.click('#export');
  await p.click('#loupe');
  assert.deepEqual(await opened(), [false, false]);
  // a second menu for the same button and an empty one are errors
  assert.match(await p.evaluate(() => {
    const { exportMenu } = ((window as unknown) as { exportMenu: typeof import('../../js/page.ts').exportMenu });
    const k = (document.getElementById('export') as HTMLButtonElement);
    try { exportMenu(k, [{ text: 'x', run: () => {} }]); return 'kein Fehler'; } catch (e) { return String(e); }
  }), /already has a menu/);
  await close_(p);
});
