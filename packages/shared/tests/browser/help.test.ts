// Tooltips und ⓘ im Browser (js/help.ts, #114, #140): Maus, Tastatur, Touchscreen und der Wechsel zwischen ihnen, auch auf
// einem Gerät, dessen Browser den Touchscreen als primäres Zeigegerät meldet (pointer: coarse, z. B. Laptop mit
// Touchscreen unter Windows); das ⓘ auf allen Geräten, ohne allein umzubrechen. Läuft in der CI im Job „browser“; lokal: node --test tests/browser/*.test.ts (Playwright mit Chromium, mit
// CHROMIUM_PATH=<Pfad> ein vorhandener Chrome).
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
  // volles Chromium im neuen Headless-Modus: chromium-headless-shell (Vorgabe) übernimmt die Emulation von pointer:
  // coarse nicht, die Voraussetzung des dritten Tests (in der CI festgestellt)
  browser = await chromium.launch(chrome ? { executablePath: chrome } : { channel: 'chromium' });
});
after(async () => { await browser?.close(); srv?.close(); });

/** Fehler der Seite je Seite, geprüft in schliessen(). */
const ERRORS: WeakMap<Page, string[]> = new WeakMap();
/** Neue Seite mit den Testdaten. */
async function page(o: BrowserContextOptions = {}): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 }, ...o });
  // die Prüfungen erwarten die deutschen Texte
  await ctx.addInitScript(() => { (globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = 'de'; });
  const p = await ctx.newPage();
  const error: string[] = [];
  ERRORS.set(p, error);
  p.on('pageerror', (e) => error.push(String(e)));
  await p.goto(url);
  await p.waitForSelector('body[data-ready]');
  return p;
}
/** Seite schliessen; Fehler der Seite lassen den Test scheitern. */
async function close_(p: Page) {
  const error = ERRORS.get(p) ?? [];
  await p.context().close();
  assert.deepEqual(error, [], 'Fehler auf der Seite');
}
/** Ist der Tooltip sichtbar, und mit welchem Text? */
const tip = (p: Page) => p.evaluate(() => { const t = document.getElementById('tip'); return t && !t.hidden ? t.textContent : null; });
/** Sichtbar? */
const visible = (p: Page, sel: string) => p.locator(sel).isVisible();
/** Mitte eines Elements. */
const centre = async (p: Page, sel: string) => { const b = await p.locator(sel).boundingBox(); if (!b) throw new Error(sel); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
/** Maus über ein Element. */
const hover_ = async (p: Page, sel: string) => { const m = await centre(p, sel); await p.mouse.move(m.x - 30, m.y - 40); await p.mouse.move(m.x, m.y, { steps: 3 }); };
/** Warten, bis der Tooltip erscheint (Verzögerung 450 ms). */
const awaitTip = (p: Page) => p.waitForFunction(() => document.getElementById('tip')?.hidden === false, null, { timeout: 3000 });

/** Höhe eines Touch-Ziels (#135). */
const targetHeight = async (p: Page) => Math.round((await p.locator('#link-button').boundingBox())?.height ?? 0);
/** Breite des ersten ⓘ. */
const infoWidth = async (p: Page) => Math.round((await p.locator('.infobtn').first().boundingBox())?.width ?? 0);

test('Laptop mit Maus: Tooltip beim Überfahren, Texte für die Maus, ⓘ mit kleiner Trefferfläche (#140)', async () => {
  const p = await page();
  assert.equal(await visible(p, '#fine'), true);
  assert.equal(await visible(p, '#coarse'), false);
  assert.equal(await visible(p, '#h-a .infobtn'), true);
  assert.equal(await infoWidth(p), 28);
  // das ⓘ hat selbst einen Tooltip (Leitfaden 5.3)
  await hover_(p, '#sect-lang .infobtn');
  await awaitTip(p);
  assert.match(String(await tip(p)), /Erklärungen zu diesem Abschnitt/);
  // mit der Maus aufklappen: Einleitung und Tooltips des Abschnitts
  await p.click('#sect-lang .infobtn');
  assert.match(await p.locator('#sect-lang .helpbox').innerText(), /Einleitung des Abschnitts\.[\s\S]*Tooltip 2\.[\s\S]*Mehr in der Hilfe/);
  // Verweis auf die Hilfeseite mit dem Modus beim Aufklappen (#114); ohne `hilfe` kein Verweis
  assert.equal(await p.locator('#sect-lang .helpbox .help-reference a').getAttribute('href'), 'help.html#a-lang');
  await p.click('#sect-lang .infobtn');
  await p.evaluate(() => { document.body.dataset.mode = 'b'; });
  await p.click('#sect-lang .infobtn');
  assert.equal(await p.locator('#sect-lang .helpbox .help-reference a').getAttribute('href'), 'help.html#b-lang');
  // ohne Modus auf den Anfang der Hilfeseite statt auf einen Anker „-lang“, den es nicht gibt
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

test('Tastatur: Tooltip beim Fokus, auch nach Tippen auf den Touchscreen', async () => {
  const p = await page({ hasTouch: true });
  // das ⓘ kommt in der Reihenfolge vor dem Knopf
  for (let i = 0; i < 4 && await p.evaluate(() => document.activeElement?.id) !== 'button'; i++) await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => document.activeElement?.id), 'button');
  assert.equal(await tip(p), 'Tooltip des Knopfs.');
  await p.tap('#field');
  assert.equal(await tip(p), null, 'Tippen in ein Feld: kein Tooltip');
  await p.keyboard.press('Shift+Tab');
  assert.equal(await tip(p), 'Tooltip des Knopfs.', 'danach wieder die Tastatur');
  await close_(p);
});

test('Touchscreen als primäres Zeigegerät (pointer: coarse): Tippen ohne, Maus mit Tooltip (#114)', async () => {
  const p = await page({ hasTouch: true, isMobile: true });
  assert.equal(await p.evaluate(() => matchMedia('(pointer: coarse)').matches), true, 'Voraussetzung des Tests');
  // vor jeder Eingabe entscheidet die Media Query
  assert.equal(await visible(p, '#coarse'), true);
  assert.equal(await visible(p, '#fine'), false);
  await p.tap('#button');
  await p.waitForTimeout(700); // länger als die Verzögerung von 450 ms: es darf keiner erscheinen
  assert.equal(await tip(p), null);
  assert.equal(await p.evaluate(() => document.documentElement.dataset.pointer), 'touch');
  // dieselbe Seite mit einer Maus: Tooltip und Texte für die Maus, obwohl der Browser pointer: coarse meldet
  assert.equal(await infoWidth(p), 40);
  assert.ok(await targetHeight(p) >= 40, 'Touch-Ziel 40 px');
  await hover_(p, '#field');
  await awaitTip(p);
  assert.equal(await tip(p), 'Tooltip des Felds.');
  assert.equal(await p.evaluate(() => document.documentElement.dataset.pointer), 'mouse');
  assert.equal(await visible(p, '#fine'), true);
  assert.equal(await visible(p, '#coarse'), false);
  assert.equal(await infoWidth(p), 28, 'mit der Maus kleines ⓘ, obwohl pointer: coarse');
  assert.ok(await targetHeight(p) < 40, 'mit der Maus kleine Ziele, obwohl pointer: coarse (#135)');
  await close_(p);
});

test('Laptop mit Touchscreen, der hover: hover meldet: nach dem Tippen Texte für Touch und grosses ⓘ', async () => {
  // Die Emulation von Chromium meldet mit Touchscreen immer hover: none; deshalb eine Seite ohne Touchscreen und ein
  // Zeigerereignis vom Typ touch, wie es ein solcher Laptop beim Tippen auslöst.
  const p = await page();
  assert.equal(await p.evaluate(() => matchMedia('(hover: hover)').matches), true, 'Voraussetzung des Tests');
  assert.ok(await targetHeight(p) < 40, 'vor dem Tippen Ziele für die Maus');
  await p.dispatchEvent('#h-a', 'pointerdown', { pointerType: 'touch', bubbles: true });
  assert.equal(await infoWidth(p), 40);
  assert.ok(await targetHeight(p) >= 40, 'nach dem Tippen Touch-Ziele, obwohl pointer: fine (#135)');
  assert.equal(await visible(p, '#coarse'), true);
  assert.equal(await visible(p, '#fine'), false);
  // mit der Maus danach: Texte für die Maus, das ⓘ wieder klein, es klappt die Erklärungen auf
  await p.click('#h-a .infobtn');
  assert.equal(await p.evaluate(() => document.documentElement.dataset.pointer), 'mouse');
  assert.equal(await visible(p, '#fine'), true);
  assert.equal(await infoWidth(p), 28);
  assert.ok(await targetHeight(p) < 40);
  assert.match(await p.locator('.helpbox').innerText(), /Tooltip des Knopfs/);
  await close_(p);
});

test('Tippen bei ruhender Maus: Touch bleibt, auch wenn das Layout unter dem Zeiger wechselt (Review #152)', async () => {
  // Nach dem Tippen werden die Ziele grösser und das Layout verschiebt sich; Chromium meldet dann unter dem ruhenden
  // Mauszeiger ein pointerover vom Typ mouse. Das darf nicht auf „maus“ zurückschalten.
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
    assert.ok((later_ ?? 0) > (previous ?? 0), 'Voraussetzung: das Layout hat sich unter dem Zeiger verschoben');
    assert.equal(await p.evaluate(() => document.documentElement.dataset.pointer), 'touch', JSON.stringify(o));
    assert.ok(await targetHeight(p) >= 40);
    await p.waitForTimeout(600);
    assert.equal(await tip(p), null, 'kein Tooltip ohne Bewegung der Maus');
    // bewegt sich die Maus wieder, gilt sie
    await hover_(p, '#button');
    await awaitTip(p);
    assert.equal(await p.evaluate(() => document.documentElement.dataset.pointer), 'mouse');
    await close_(p);
  }
});

test('ⓘ bricht nie allein in eine neue Zeile, mit Maus und Touch (#140)', async () => {
  for (const o of [{}, { hasTouch: true, isMobile: true }]) {
    const p = await page(o);
    const r = await p.evaluate(() => [...document.querySelectorAll('details.sect > summary')].map((s) => {
      const btn = (s.querySelector('.infobtn') as Element);
      const b = btn.getBoundingClientRect();
      // Zeile des letzten Zeichens vor dem ⓘ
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
    for (const x of r) assert.equal(x.sameRow, true, `ⓘ in eigener Zeile: ${x.title}`);
    // Titel unverändert (das ⓘ hat keinen Text ausser „i“), Hinweis ausserhalb des Titels
    assert.equal(r[0].title, 'Symmetrie und allgemeine Lagei');
    assert.equal(r[0].note_, 'Gerüst, Objekt');
    assert.ok(r[0].rows >= 2, 'Voraussetzung: der Titel bricht um');
    // endet der Titel mit einem Element, bleibt es beim ⓘ
    assert.equal(r[1].symbol, 'symbol');
    assert.ok(r[1].rows >= 2, 'Voraussetzung: auch dieser Titel bricht um');
    await close_(p);
  }
});
