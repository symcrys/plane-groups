// Tooltips and ⓘ in the browser (js/help.ts, #114, #140): mouse, keyboard, touchscreen and switching between them, also
// on a device whose browser reports the touchscreen as primary pointing device (pointer: coarse, e.g. a laptop with a
// touchscreen under Windows); the ⓘ on all devices, without wrapping alone. Runs in CI in the job “browser”; locally:
// node --test tests/browser/*.test.ts (Playwright with Chromium, with CHROMIUM_PATH=<path> an existing Chrome).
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
  url = `http://127.0.0.1:${(srv.address() as import('node:net').AddressInfo).port}/tests/browser/help.html`;
  const chrome = process.env.CHROMIUM_PATH;
  // full Chromium in the new headless mode: chromium-headless-shell (default) does not apply the emulation of pointer:
  // coarse, the precondition of the third test (found in CI)
  browser = await chromium.launch(chrome ? { executablePath: chrome } : { channel: 'chromium' });
});
after(async () => { await browser?.close(); srv?.close(); });

/** errors of the page per page, checked in close_(). */
const ERRORS: WeakMap<Page, string[]> = new WeakMap();
/** new page with the test data. */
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
/** Close the page; errors of the page make the test fail. */
async function close_(p: Page) {
  const error = ERRORS.get(p) ?? [];
  await p.context().close();
  assert.deepEqual(error, [], 'errors on the page');
}
/** Is the tooltip visible, and with which text? */
const tip = (p: Page) => p.evaluate(() => { const t = document.getElementById('tip'); return t && !t.hidden ? t.textContent : null; });
/** Visible? */
const visible = (p: Page, sel: string) => p.locator(sel).isVisible();
/** Centre of an element. */
const centre = async (p: Page, sel: string) => { const b = await p.locator(sel).boundingBox(); if (!b) throw new Error(sel); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
/** Mouse over an element. */
const hover_ = async (p: Page, sel: string) => { const m = await centre(p, sel); await p.mouse.move(m.x - 30, m.y - 40); await p.mouse.move(m.x, m.y, { steps: 3 }); };
/** Wait until the tooltip appears (delay 450 ms). */
const awaitTip = (p: Page) => p.waitForFunction(() => document.getElementById('tip')?.hidden === false, null, { timeout: 3000 });

/** Height of a touch target (#135). */
const targetHeight = async (p: Page) => Math.round((await p.locator('#link-button').boundingBox())?.height ?? 0);
/** Width of the first ⓘ. */
const infoWidth = async (p: Page) => Math.round((await p.locator('.infobtn').first().boundingBox())?.width ?? 0);

test('laptop with mouse: tooltip on hover, texts for the mouse, ⓘ with a small hit area (#140)', async () => {
  const p = await page();
  assert.equal(await visible(p, '#fine'), true);
  assert.equal(await visible(p, '#coarse'), false);
  assert.equal(await visible(p, '#h-a .infobtn'), true);
  assert.equal(await infoWidth(p), 28);
  // the ⓘ has a tooltip of its own (shared guide §5.3)
  await hover_(p, '#sect-lang .infobtn');
  await awaitTip(p);
  assert.match(String(await tip(p)), /Erklärungen zu diesem Bereich/);
  // open with the mouse: introduction and tooltips of the section
  await p.click('#sect-lang .infobtn');
  assert.match(await p.locator('#sect-lang .helpbox').innerText(), /Einleitung des Abschnitts\.[\s\S]*Tooltip 2\.[\s\S]*Mehr in der Hilfe/);
  // reference to the help page with the mode when opening (#114); without `help` no reference
  assert.equal(await p.locator('#sect-lang .helpbox .help-reference a').getAttribute('href'), 'help.html#a-lang');
  await p.click('#sect-lang .infobtn');
  await p.evaluate(() => { document.body.dataset.mode = 'b'; });
  await p.click('#sect-lang .infobtn');
  assert.equal(await p.locator('#sect-lang .helpbox .help-reference a').getAttribute('href'), 'help.html#b-lang');
  // without a mode to the start of the help page instead of an anchor “-lang” that does not exist
  await p.click('#sect-lang .infobtn');
  await p.evaluate(() => { document.body.dataset.mode = ''; });
  await p.click('#sect-lang .infobtn');
  assert.equal(await p.locator('#sect-lang .helpbox .help-reference a').getAttribute('href'), 'help.html');
  await p.click('#h-a .infobtn');
  assert.equal(await p.locator('#h-a + .helpbox .help-reference, #h-a ~ .helpbox .help-reference').count(), 0);
  await hover_(p, '#button');
  await awaitTip(p);
  assert.equal(await tip(p), 'Tooltip des Knopfs.');
  assert.equal(await p.evaluate(() => document.documentElement.dataset.pointer), 'mouse');
  await close_(p);
});

test('keyboard: tooltip on focus, also after tapping on the touchscreen', async () => {
  const p = await page({ hasTouch: true });
  // in the order, the ⓘ comes before the button
  for (let i = 0; i < 4 && await p.evaluate(() => document.activeElement?.id) !== 'button'; i++) await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => document.activeElement?.id), 'button');
  assert.equal(await tip(p), 'Tooltip des Knopfs.');
  await p.tap('#field');
  assert.equal(await tip(p), null, 'typing into a field: no tooltip');
  await p.keyboard.press('Shift+Tab');
  assert.equal(await tip(p), 'Tooltip des Knopfs.', 'then the keyboard again');
  await close_(p);
});

test('touchscreen as primary pointing device (pointer: coarse): tapping without, mouse with tooltip (#114)', async () => {
  const p = await page({ hasTouch: true, isMobile: true });
  assert.equal(await p.evaluate(() => matchMedia('(pointer: coarse)').matches), true, 'precondition of the test');
  // before any input the media query decides
  assert.equal(await visible(p, '#coarse'), true);
  assert.equal(await visible(p, '#fine'), false);
  await p.tap('#button');
  await p.waitForTimeout(700); // longer than the delay of 450 ms: none may appear
  assert.equal(await tip(p), null);
  assert.equal(await p.evaluate(() => document.documentElement.dataset.pointer), 'touch');
  // the same page with a mouse: tooltip and texts for the mouse, although the browser reports pointer: coarse
  assert.equal(await infoWidth(p), 40);
  assert.ok(await targetHeight(p) >= 40, 'touch target 40 px');
  await hover_(p, '#field');
  await awaitTip(p);
  assert.equal(await tip(p), 'Tooltip des Felds.');
  assert.equal(await p.evaluate(() => document.documentElement.dataset.pointer), 'mouse');
  assert.equal(await visible(p, '#fine'), true);
  assert.equal(await visible(p, '#coarse'), false);
  assert.equal(await infoWidth(p), 28, 'small ⓘ with the mouse although pointer: coarse');
  assert.ok(await targetHeight(p) < 40, 'small targets with the mouse although pointer: coarse (#135)');
  await close_(p);
});

test('laptop with touchscreen that reports hover: hover: after tapping texts for touch and large ⓘ', async () => {
  // The emulation of Chromium always reports hover: none with a touchscreen; therefore a page without a touchscreen and
  // a pointer event of type touch, as such a laptop triggers it when tapped.
  const p = await page();
  assert.equal(await p.evaluate(() => matchMedia('(hover: hover)').matches), true, 'precondition of the test');
  assert.ok(await targetHeight(p) < 40, 'targets for the mouse before tapping');
  await p.dispatchEvent('#h-a', 'pointerdown', { pointerType: 'touch', bubbles: true });
  assert.equal(await infoWidth(p), 40);
  assert.ok(await targetHeight(p) >= 40, 'touch targets after tapping although pointer: fine (#135)');
  assert.equal(await visible(p, '#coarse'), true);
  assert.equal(await visible(p, '#fine'), false);
  // with the mouse afterwards: texts for the mouse, the ⓘ small again, it opens the explanations
  await p.click('#h-a .infobtn');
  assert.equal(await p.evaluate(() => document.documentElement.dataset.pointer), 'mouse');
  assert.equal(await visible(p, '#fine'), true);
  assert.equal(await infoWidth(p), 28);
  assert.ok(await targetHeight(p) < 40);
  assert.match(await p.locator('.helpbox').innerText(), /Tooltip des Knopfs/);
  await close_(p);
});

test('tapping with a resting mouse: touch stays, also if the layout changes under the pointer (review #152)', async () => {
  // After a tap the targets get larger and the layout shifts; Chromium then reports a pointerover of type mouse under
  // the resting mouse pointer. That must not switch back to “mouse”.
  for (const o of [{}, { hasTouch: true }]) {
    const p = await page(o);
    const r = ((await p.locator('#sect-lang > summary').boundingBox()) as { x: number, y: number, width: number });
    await p.mouse.move(r.x + r.width / 2, r.y + 2);
    await p.waitForTimeout(100);
    const previous = await p.evaluate(() => document.querySelector('#sect-lang > summary')?.getBoundingClientRect().top);
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 880, y: 590 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(300);
    const later_ = await p.evaluate(() => document.querySelector('#sect-lang > summary')?.getBoundingClientRect().top);
    assert.ok((later_ ?? 0) > (previous ?? 0), 'precondition: the layout has moved under the pointer');
    assert.equal(await p.evaluate(() => document.documentElement.dataset.pointer), 'touch', JSON.stringify(o));
    assert.ok(await targetHeight(p) >= 40);
    await p.waitForTimeout(600);
    assert.equal(await tip(p), null, 'no tooltip without movement of the mouse');
    // once the mouse moves again, it counts
    await hover_(p, '#button');
    await awaitTip(p);
    assert.equal(await p.evaluate(() => document.documentElement.dataset.pointer), 'mouse');
    await close_(p);
  }
});

test('ⓘ never breaks alone into a new line, with mouse and touch (#140)', async () => {
  for (const o of [{}, { hasTouch: true, isMobile: true }]) {
    const p = await page(o);
    const r = await p.evaluate(() => [...document.querySelectorAll('details.sect > summary')].map((s) => {
      const btn = (s.querySelector('.infobtn') as Element);
      const b = btn.getBoundingClientRect();
      // line of the last character before the ⓘ
      const word = (btn.previousSibling as Node);
      const rg = document.createRange();
      rg.selectNodeContents(word);
      const z = [...rg.getClientRects()].at(-1);
      return {
        title: s.querySelector('.sumTitle')?.textContent,
        note_: s.querySelector('.sumlabel > .sumhint')?.textContent,
        rows: (() => {
          const t = document.createRange();
          t.selectNodeContents((s.querySelector('.sumTitle') as Node));
          return new Set([...t.getClientRects()].map((q) => Math.round(q.bottom))).size;
        })(),
        sameRow: !!z && b.top + b.height / 2 > z.top && b.top + b.height / 2 < z.bottom,
        symbol: word instanceof Element ? word.id : '',
      };
    }));
    assert.equal(r.length, 2);
    for (const x of r) assert.equal(x.sameRow, true, `ⓘ on a line of its own: ${x.title}`);
    // title unchanged (the ⓘ has no text except “i”), note outside the title
    assert.equal(r[0].title, 'Symmetrie und allgemeine Lagei');
    assert.equal(r[0].note_, 'Gerüst, Objekt');
    assert.ok(r[0].rows >= 2, 'precondition: the title wraps');
    // if the title ends with an element, it stays with the ⓘ
    assert.equal(r[1].symbol, 'symbol');
    assert.ok(r[1].rows >= 2, 'precondition: this title wraps too');
    await close_(p);
  }
});

test('ⓘ of a heading that is rendered again, per mode, over the content', async () => {
  const p = await page();
  const box = p.locator('#drawn .helpbox');
  const render = (title: string) => p.evaluate((t) => { (document.querySelector('#drawn') as Element).innerHTML = `<div class="head"><span>${t}</span></div>`; }, title);
  await p.click('#drawn .infobtn');
  assert.equal(await box.locator('p').count(), 3);
  assert.equal(await p.locator('#now').innerText(), 'Gezeichnet');
  // rendered again: ⓘ and explanations are back, with what they read from the page now
  await render('Neu');
  assert.equal(await p.locator('#now').innerText(), 'Neu');
  assert.equal(await p.locator('#drawn .infobtn').getAttribute('aria-expanded'), 'true');
  // closed by Escape and by a click elsewhere
  await p.keyboard.press('Escape');
  assert.equal(await box.count(), 0);
  await p.click('#drawn .infobtn');
  await p.click('#fine');
  assert.equal(await box.count(), 0);
  // another mode: its own explanations; a mode without any has no ⓘ
  await p.evaluate(() => { document.body.dataset.mode = 'b'; });
  await p.click('#drawn .infobtn');
  assert.match(await box.innerText(), /Im Modus b\./);
  await p.click('#drawn .infobtn');
  await p.evaluate(() => { document.body.dataset.mode = 'c'; });
  await render('Ohne');
  assert.equal(await visible(p, '#drawn .infobtn'), false);
  await close_(p);
});
