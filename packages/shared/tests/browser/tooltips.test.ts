// Tooltips in the browser (#114): the check helper for the apps (tools/check-tooltips.ts) and tooltips on disabled
// buttons in Chromium, Firefox and WebKit (Safari), as far as these browsers are installed; a browser that cannot be
// started is skipped with the reason. In CI: Chromium and Firefox in the job “browser” (Ubuntu), WebKit in the job
// “webkit” (macOS, where WebKit starts without packages from apt). Locally: node --test tests/browser/*.test.ts.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';
import { server } from '../../tools/server.ts';
import { missingTooltips } from '../../tools/check-tooltips.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
let srv: import('node:http').Server;
let url = '';
before(async () => {
  srv = await server(ROOT);
  url = `http://127.0.0.1:${(srv.address() as import('node:net').AddressInfo).port}/tests/browser/help.html`;
});
after(() => { srv?.close(); });

const startRun = (art: import('playwright').BrowserType) => art === chromium
  ? chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chromium' })
  : art.launch();

test('missingTooltips: reports only controls without tooltip that are no exception', async () => {
  const b = await startRun(chromium);
  try {
    const p = await b.newPage();
    await p.goto(url);
    await p.waitForSelector('body[data-ready]');
    // not reported: buttons with a tooltip (also disabled, without id, created in code, in sections), link, experiment
    // (checked in the area #tip-probe; the other cards of the test page serve other tests)
    const inRange = (l: string[]) => l.filter((x) => x.includes('#tip-probe'));
    assert.deepEqual(inRange(await missingTooltips(p)), ['button in #tip-probe „Fehlt“']);
    assert.deepEqual(inRange(await missingTooltips(p, { without: ['[data-kind="b"]'] })), []);
  } finally { await b.close(); }
});

for (const [name, art] of ([['Chromium', chromium], ['Firefox', firefox], ['WebKit (Safari)', webkit]] as const)) {
  test(`tooltip on a locked button with the mouse: ${name}`, async (t) => {
    let b: import('playwright').Browser;
    try { b = await startRun(art); } catch (e) {
      t.skip(`${name} lässt sich nicht starten: ${String(e).split('\n').slice(0, 4).join(' ')}`);
      return;
    }
    try {
      const p = await b.newPage();
      await p.goto(url);
      await p.waitForSelector('body[data-ready]');
      const box = ((await p.locator('#locked').boundingBox()) as { x: number, y: number, width: number, height: number });
      await p.mouse.move(box.x - 20, box.y - 20);
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
      await p.waitForFunction(() => document.getElementById('tip')?.hidden === false, null, { timeout: 3000 }).catch(() => {});
      assert.equal(await p.evaluate(() => document.getElementById('tip')?.hidden === false ? document.getElementById('tip')?.textContent : null), 'Tooltip des gesperrten Knopfs.');
    } finally { await b.close(); }
  });
}
