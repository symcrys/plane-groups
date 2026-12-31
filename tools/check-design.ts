// Browser run for the design mode (#136; before “keep symmetry”, #121): operates the app like a person (clicks,
// dragging with the mouse) and checks state, link address, key data and console. The calculation is checked by the
// tests without a browser (tests/orbits.test.ts, tests/roundtrip.test.ts); here it is about the operation.
//
//   node tools/check-design.ts   (after npm run build: checks the built app in dist/)
//
// Needs Playwright with Chromium (npm install --no-save playwright && npx playwright install chromium); another
// Chromium with CHROMIUM_PATH=<path>. Ends with code 1 if a check fails.

import { createRequire } from 'node:module';
import { preset } from '../src/presets.ts';
import { startState, applyHash } from '../src/state.ts';
import { structurePanelA, fixedDetermination } from '../src/structure.ts';
import { writtenOut } from '../src/orbits.ts';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { server } from '@symcrys/app-kit/tools/server.js';
import { missingTooltips } from '@symcrys/app-kit/tools/check-tooltips.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(import.meta.url);
const { chromium }: typeof import('playwright') = require('playwright');

const errors: string[] = [];
const check_ = (ok: boolean, label: string) => { console.log(`${ok ? '✓' : '✗'} ${label}`); if (!ok) errors.push(label); };

const srv = await server(join(ROOT, 'dist'));
const basis = `http://127.0.0.1:${(srv.address() as import('node:net').AddressInfo).port}/`;
const chrome = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(chrome ? { executablePath: chrome } : {});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
// the checks read the German texts
await ctx.addInitScript(() => { (globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = 'de'; });
const page = await ctx.newPage();
const console_: string[] = [];
page.on('pageerror', (e) => console_.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') console_.push(m.text()); });

/** Open a link (reload so that the state comes from the address). */
async function open_(hash: string) {
  await page.goto(`${basis}index.html${hash}`);
  await page.waitForSelector('#image-a *', { state: 'attached' });
  await page.waitForTimeout(300);
}
/** Short text of the page. */
const text = (sel: string) => page.locator(sel).first().innerText();
// The zoom buttons only show with keyboard focus; therefore they are operated with the Enter key.
/** Choose the group of the design in its menu. */
async function chooseGroup(g: string) {
  await page.locator('#m-design-group > summary').click();
  await page.locator(`#e-picker [data-g="${g}"]`).click();
}
/** Current link address. */
const urlState = () => page.evaluate(() => decodeURIComponent(location.hash));

/**
 * Screen coordinates of a position p (fractional coordinates of the given cell) in panel A, from the same view that
 * the app draws (structurePanelA with the state from the address).
 */
async function screen(p: [number, number]): Promise<{ x: number, y: number }> {
  // recalculate the view of the app here (the same modules), in the browser only convert into screen coordinates
  const z = startState(); applyHash(z, await page.evaluate(() => location.hash));
  const e = z.design;
  const colors = (new Proxy({}, { get: () => '#000' }) as any);
  const { view } = structurePanelA(writtenOut(e), { elements: e.elements, cell: true, au: e.au, bonds: false, colors: false }, colors, null, null, fixedDetermination(e));
  const b = view.toImage(p);
  return page.evaluate((q) => {
    const svg = (document.querySelector('#image-a') as SVGSVGElement);
    // bring the panel into the window: depending on the length of the page it scrolls on opening
    svg.scrollIntoView({ block: 'center' });
    const pt = new DOMPoint(q[0], q[1]).matrixTransform((svg.getScreenCTM() as DOMMatrix));
    return { x: pt.x, y: pt.y };
  }, b);
}

try {
  // 1. empty design: note, tool “Add” already selected
  await open_('#m=design&g=p4mm');
  check_((await text('#info')).includes('Der Entwurf ist leer'), 'empty design: the key data say so');
  check_(await page.locator('#s-tool-add').getAttribute('aria-pressed') === 'true', 'empty design: tool “Add” selected');

  // 2. place a motif: one click into the cell produces eight images in p4mm
  const target_ = await screen([0.3, 0.2]);
  await page.mouse.click(target_.x, target_.y);
  await page.waitForTimeout(300);
  check_((await urlState()).includes('basis='), 'click: representative in the address');
  check_(/\b8\b/.test(await text('#info table')), 'click: key data name 8 images per cell');

  // 3. choice of p6mm: hexagonal lattice, group in the address, representative stays
  await chooseGroup('p6mm');
  await page.waitForTimeout(250);
  const a3 = await urlState();
  check_(a3.includes('g=p6mm') && a3.includes('basis='), 'group p6mm: address with group and representative');
  check_(await page.locator('#s-ba').isDisabled() && await page.locator('#s-gamma').isDisabled(), 'group p6mm: lattice sliders locked');

  // 4. grab the image of a flag and drag it onto the rotation point in the cell centre (review #134, finding 1)
  await open_('#m=design&g=p4mm&basis=flag,0,3/10,1/5,0');
  // image under the reflection (x, −y) at (0.3, 0.8): not the representative
  const from = await screen([0.3, 0.8]);
  await page.mouse.click(from.x, from.y);
  await page.waitForTimeout(150);
  check_((await text('#s-basis-title')).includes('Bahn 1 von 1'), 'image selected: title names the orbit');
  check_(await page.locator('#s-mirror').isChecked(), 'image selected: sliders show the image (mirrored)');
  const after_ = await screen([0.5, 0.5]);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + after_.x) / 2, (from.y + after_.y) / 2, { steps: 5 });
  await page.mouse.move(after_.x, after_.y, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const a4 = await urlState();
  check_(/basis=flag,0,1\/2,1\/2,/.test(a4), 'dragging: representative snaps to (½, ½)');
  check_((await text('#info')).includes('Überlagerte Bilder'), 'key data: images overlapping (flag on the rotation point)');

  // 5. reloading gives the same state
  await page.reload(); await page.waitForTimeout(400);
  check_(await urlState() === a4 && (await text('#info')).includes('Überlagerte Bilder'), 'reload: same state');

  // 6. transition from “Lattice and basis” with conversion (basket weave: another cell); the choice “Bonds” goes along
  await open_('#m=structure&p=weave&sbonds=0');
  await page.locator('#s-next').click(); // in the key data (#162)
  await page.waitForTimeout(300);
  check_((await urlState()).includes('m=design&g=p4gm') && (await text('#info')).includes('gedreht'), 'basket weave: p4gm, conversion in the key data');
  check_(await page.locator('#tab-design').getAttribute('aria-selected') === 'true', 'transition: tab “Design a pattern” selected');
  check_(!(await page.locator('#e-bonds').isChecked()) && (await urlState()).includes('bonds=0'), 'transition: “Bonds off” is taken over');

  // 7. 7. drawing and erasing in the design: strokes with all operations, colour of the atom type, undo, delete all
  //    strokes
  await open_('#m=design&g=p4mm');
  const strokes = () => page.locator('#image-a g.strokes path').count();
  const strokesB = () => page.locator('#image-b g.strokes path').count();
  check_(await page.locator('#s-tool-draw').isVisible() && await page.locator('#strokes-remove').isVisible() && await page.locator('#strokes-remove').isDisabled(), 'drawing: tool and “Delete all strokes” in the panel, locked without strokes');
  await page.locator('#s-tool-erase').isDisabled().then((d) => check_(d, 'erasing locked as long as there are no strokes'));
  await page.locator('#s-color button[data-color="2"]').click();
  await page.locator('#s-tool-draw').click();
  const z0 = await screen([0.15, 0.2]); const z1 = await screen([0.35, 0.3]);
  await page.mouse.move(z0.x, z0.y); await page.mouse.down();
  await page.mouse.move((z0.x + z1.x) / 2, (z0.y + z1.y) / 2, { steps: 6 }); await page.mouse.move(z1.x, z1.y, { steps: 6 });
  await page.mouse.up(); await page.waitForTimeout(300);
  const nA = await strokes();
  check_(nA >= 8 && await strokesB() >= 8, `stroke appears with all 8 operations of p4mm (panel A: ${nA}, pattern: ${await strokesB()})`);
  const colorsA = await page.locator('#image-a g.strokes path').evaluateAll((l) => [...new Set(l.map((e) => e.getAttribute('stroke')))]);
  check_(colorsA.length === 1, `all copies in one colour, also mirror images (${colorsA.join(', ')})`);
  check_(!(await urlState()).includes('strokes'), 'strokes are not in the link address');
  check_(await page.locator('#s-tool-draw').getAttribute('aria-pressed') === 'true', 'drawing selected, the tools exclude each other');
  // erasing through the middle of the stroke divides it
  await page.locator('#s-tool-erase').click();
  check_(await page.locator('#s-tool-draw').getAttribute('aria-pressed') === 'false', 'erasing deselects drawing');
  const centre = await screen([0.25, 0.25]);
  await page.mouse.move(centre.x, centre.y); await page.mouse.down(); await page.mouse.move(centre.x + 1, centre.y + 1, { steps: 2 }); await page.mouse.up();
  await page.waitForTimeout(300);
  const nR = await strokes();
  check_(nR > nA, `erasing divides the stroke on all copies (${nA} → ${nR} paths)`);
  check_(await page.locator('#image-a g.strokes path').evaluateAll((l) => new Set(l.map((e) => e.getAttribute('stroke'))).size) === 1, 'parts keep their colour');
  await page.locator('#undo').click(); await page.waitForTimeout(200);
  check_(await strokes() === nA, 'undo brings the erasing back');
  // motifs and strokes together
  await page.locator('#s-tool-add').click();
  const m = await screen([0.7, 0.6]); await page.mouse.click(m.x, m.y); await page.waitForTimeout(300);
  check_((await urlState()).includes('basis=') && await strokes() === nA, 'motif and strokes side by side');
  // choosing a group keeps the history (Thomas, 12.11.2026)
  await chooseGroup('p4'); await page.waitForTimeout(300);
  check_(await page.locator('#undo').isEnabled(), 'choice of a group: undo stays available');
  await page.locator('#undo').click(); await page.waitForTimeout(200);
  check_(!(await urlState()).includes('basis=') && /[&#]g=p4(&|$)/.test(await urlState()), 'undo after the choice of a group takes back the motif, the group stays');
  check_(await strokes() > 0, 'the strokes stay');
  await chooseGroup('p4mm'); await page.waitForTimeout(300);
  await page.mouse.click(m.x, m.y); await page.waitForTimeout(300);
  // strokes survive reloading (storage) and the change of group
  await page.reload(); await page.waitForTimeout(400);
  check_(await strokes() === nA, 'reload: strokes from the storage');
  await chooseGroup('p4gm'); await page.waitForTimeout(300);
  check_(await strokes() >= 8, 'change of group keeps the strokes (multiplied anew)');
  await page.locator('#strokes-remove').click(); await page.waitForTimeout(200);
  check_(await strokes() === 0 && (await urlState()).includes('basis='), 'delete all strokes (the motifs stay)');
  await page.locator('#undo').click(); await page.waitForTimeout(200);
  check_(await strokes() >= 8, 'undo brings the deleted strokes back');
  await page.locator('#tab-group').click(); await page.waitForTimeout(200);
  check_(await page.locator('#s-tool-draw').isHidden() && await page.locator('#undo').isHidden(), '“Plane groups” has no drawing and no undo');
  await page.locator('#m-share > summary').click();
  check_(await page.locator('#tool-snap').isVisible() && await page.locator('#zoom-a-in').count() === 1 && await page.locator('#export-a').isVisible(), '“Plane groups”: snapping and zoom in panel A, export under “Share”');
  await page.keyboard.press('Escape');

  // 7a. undo for motifs (#130): take back adding, dragging and “delete all motifs”; snapping as a switch
  await open_('#m=structure&p=triangle1');
  const basisUrl = async () => (await urlState()).match(/basis=([^&]*)/)?.[1] ?? '';
  check_(await page.locator('#undo').isDisabled(), 'undo locked as long as nothing is changed');
  await page.locator('#s-tool-add').click();
  const n1 = await screen([0.6, 0.4]); await page.mouse.click(n1.x, n1.y); await page.waitForTimeout(250);
  const afterAdd = await basisUrl();
  check_(afterAdd !== '' && await page.locator('#undo').isEnabled(), 'adding: undo available');
  await page.locator('#motifs-remove').click(); await page.waitForTimeout(250);
  check_(await page.locator('#motifs-remove').isDisabled(), 'delete all motifs: locked afterwards');
  await page.locator('#undo').click(); await page.waitForTimeout(250);
  check_(await basisUrl() === afterAdd, 'undo brings the deleted motifs back');
  await page.locator('#undo').click(); await page.waitForTimeout(250);
  check_(!(await urlState()).includes('basis=') && await page.locator('#undo').isDisabled(), 'undo also takes back the adding (the preset again)');
  await page.locator('#tool-snap').click(); await page.waitForTimeout(200);
  check_(await page.locator('#tool-snap').getAttribute('aria-pressed') === 'false' && (await urlState()).includes('snap=0'), 'snapping off: aria-pressed and snap=0 in all modes');
  await page.locator('#tool-snap').click(); await page.waitForTimeout(200);
  // properties that the motif does not have are absent (shared guide 5.2)
  await page.locator('#s-tool-add').click();
  await page.locator('#s-motif [data-motif="square"]').click(); await page.waitForTimeout(200);
  check_(await page.locator('#s-mirror').isHidden() && await page.locator('#s-joint').isHidden(), 'square: “Mirrored” and “With gap” are absent');
  await page.locator('#s-motif [data-motif="flag"]').click(); await page.waitForTimeout(200);
  check_(await page.locator('#s-mirror').isVisible() && await page.locator('#s-joint').isHidden(), 'flag: “Mirrored” present, “With gap” absent');
  // no steps without effect (review PR #158): click to select for positions outside the cell, the same colour again
  await open_('#m=structure&p=a488');
  await page.locator('#s-tool-shift').click();
  // tap a motif whose position in the preset lies outside the cell on its image in the cell
  const outside = preset('a488')?.basis.find((b) => b.p.some((v) => v < 0 || v >= 1));
  const posOutside = outside ? outside.p.map((v) => v - Math.floor(v)) : null;
  check_(posOutside !== null, 'a488 has a position outside the cell (precondition)');
  if (posOutside) { const t = await screen((posOutside as [number, number])); await page.mouse.click(t.x, t.y); await page.waitForTimeout(250); }
  check_((await text('#s-basis-title')).startsWith('Gewähltes Motiv'), `click selects a motif (${await text('#s-basis-title')})`);
  check_(await page.locator('#undo').isDisabled() && !(await urlState()).includes('basis='), 'click to select: no step, the preset stays');
  await open_('#m=design&g=p4gm&basis=flag,0,0.2,0.3,30');
  await page.locator('#s-tool-shift').click();
  const f1 = await screen([0.2, 0.3]); await page.mouse.click(f1.x, f1.y); await page.waitForTimeout(250);
  await page.locator('#s-color button[data-color="0"]').click(); await page.waitForTimeout(200);
  check_(await page.locator('#undo').isDisabled(), 'the same colour again: no step');
  // rotation by keyboard despite snapping
  await page.locator('#s-angle').focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  check_(await page.locator('#s-angle').inputValue() !== '30', `rotation by keyboard with snapping (${await page.locator('#s-angle').inputValue()}°)`);
  // export as a button with menu
  await page.locator('#m-share > summary').click();
  await page.locator('#export-b').click(); await page.waitForTimeout(150);
  check_(await page.locator('#export-b-menu [role="menuitem"]').count() === 3 && await page.locator('#export-b-menu').isVisible(), 'export menu of panel B with three entries');
  await page.keyboard.press('Escape');

  // 8. bonds (nearest neighbours) in the design: switch, lines between atoms, address
  await open_('#m=design&g=p4mm&basis=atom,0,1/10,1/5,0');
  const bondsA = () => page.locator('#image-a path[stroke-width="1.6"]').count();
  check_(await page.locator('#e-bonds').isChecked() && await bondsA() === 1, 'bonds: on by default, lines between the atoms');
  await page.locator('#e-bonds').uncheck(); await page.waitForTimeout(200);
  check_(await bondsA() === 0 && (await urlState()).includes('bonds=0'), 'bonds off: no lines, bonds=0 in the address');
  await page.reload(); await page.waitForTimeout(400);
  check_(!(await page.locator('#e-bonds').isChecked()), 'bonds off survive reloading');

  // 9. slider of the motif size: logarithmic, middle = geometric mean of 0.02 and 1
  await open_('#m=design&g=p4mm');
  await page.locator('#s-size').evaluate((el) => { (el as HTMLInputElement).value = '125'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(200);
  check_((await text('#s-size-out')) === '0,141', `size: middle of the slider gives 0.141 (${await text('#s-size-out')})`);
  check_(await page.locator('#s-size').inputValue() === '125', 'size: the slider stays where it is');

  // 10. brick: switch “With gap” (only selectable for the brick), address carries “f”
  await open_('#m=design&g=p2mm&basis=brick,0,1/2,1/2,0,0.25');
  await page.locator('#s-tool-shift').click();
  const centre10 = await screen([0.5, 0.5]); await page.mouse.click(centre10.x, centre10.y); await page.waitForTimeout(250);
  check_(await page.locator('#s-joint').isVisible() && !(await page.locator('#s-joint').isChecked()), 'brick selected: “With gap” present, off');
  await page.locator('#s-joint').check(); await page.waitForTimeout(250);
  check_((await urlState()).includes('brick,0,1/2,1/2,0,0.25,f'), 'with gap: “f” in the address');
  await page.locator('#s-motif [data-motif="island"]').click(); await page.waitForTimeout(250);
  check_(await page.locator('#s-joint').isHidden() && !(await urlState()).includes(',f'), 'other motif: switch absent, “f” dropped');

  // 11. 11. zoom and pan (#162): buttons, mouse wheel about the pointer, space + drag, arrow keys, drag into empty
  //     space, panel B, no movement during an explanation, centre only in the storage, two fingers
  /** Centre of an element of panel A on the screen. */
  const posIn = (sel: string) => page.locator(`#image-a ${sel}`).first().evaluate((el) => { const b = el.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  const distance = (a: { x: number, y: number }, b: { x: number, y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
  await open_('#m=group&g=p4');
  await page.locator('#image-a').scrollIntoViewIfNeeded();
  await page.locator('#zoom-a-in').press('Enter'); await page.locator('#zoom-a-in').press('Enter'); await page.waitForTimeout(200);
  check_((await urlState()).includes('zoomA=1.563') && (await text('#zoom-a-value')) === '156 %', `zoom: + twice gives 156 % (${await urlState()})`);
  await page.locator('#zoom-a-fit').press('Enter'); await page.waitForTimeout(200);
  check_(!(await urlState()).includes('zoomA') && await page.locator('#zoom-a-fit').isDisabled(), 'zoom: fit shows the whole drawing again');
  const o0 = await posIn('.initial');
  await page.mouse.move(o0.x, o0.y); await page.mouse.wheel(0, -400); await page.waitForTimeout(300);
  const o1 = await posIn('.initial');
  check_((await urlState()).includes('zoomA=') && distance(o0, o1) < 2, `mouse wheel: enlarges about the pointer (object stays under the pointer, ${distance(o0, o1).toFixed(1)} px)`);
  const oBefore = await posIn('.initial');
  const fl = ((await page.locator('#image-a').boundingBox()) as { x: number, y: number, width: number, height: number });
  await page.mouse.move(fl.x + 100, fl.y + 100); await page.keyboard.down(' ');
  await page.mouse.down(); await page.mouse.move(fl.x + 160, fl.y + 140, { steps: 4 }); await page.mouse.up(); await page.keyboard.up(' ');
  await page.waitForTimeout(250);
  const oAfter = await posIn('.initial');
  check_(Math.abs(oAfter.x - oBefore.x - 60) < 3 && Math.abs(oAfter.y - oBefore.y - 40) < 3 && (await urlState()).includes('x=0.12'), `space + drag pans the viewport, not the object (${(oAfter.x - oBefore.x).toFixed(0)}, ${(oAfter.y - oBefore.y).toFixed(0)})`);
  await page.locator('#image-a').focus(); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(250);
  const oLeft = await posIn('.initial');
  check_(oLeft.x - oAfter.x > 20 && Math.abs(oLeft.y - oAfter.y) < 2, 'arrow key pans the viewport');
  await page.reload(); await page.waitForTimeout(400);
  const oNew = await posIn('.initial');
  check_(distance(oNew, oLeft) < 2 && !/centre|viewport/.test(await urlState()), 'reload: same viewport (centre in the storage, not in the link)');
  await open_('#m=group&g=p4&zoomA=2&step=2');
  check_(await page.locator('#zoom-a-in').isDisabled() && (await text('#zoom-a-value')) === '100 %', 'zoom rests during “Step by step”');
  await open_('#m=design&g=p4mm&basis=atom,0,1/10,1/5,0&zoomA=2');
  await page.locator('#s-tool-shift').click(); await page.waitForTimeout(250);
  const e0 = await posIn('.conv-cell');
  const ra = ((await page.locator('#image-a').boundingBox()) as { x: number, y: number, width: number, height: number });
  const empty = { x: ra.x + ra.width * 0.8, y: ra.y + ra.height * 0.8 }; // without a motif (the atom is at 1/10, 1/5)
  await page.mouse.move(empty.x, empty.y); await page.mouse.down(); await page.mouse.move(empty.x - 50, empty.y + 30, { steps: 4 }); await page.mouse.up();
  await page.waitForTimeout(250);
  const e1 = await posIn('.conv-cell');
  check_(Math.abs(e1.x - e0.x + 50) < 3 && Math.abs(e1.y - e0.y - 30) < 3, `design: dragging into empty space pans the viewport (${(e1.x - e0.x).toFixed(0)}, ${(e1.y - e0.y).toFixed(0)})`);
  // space + drag also while drawing, when a button has the focus (review): pans, does not draw
  await page.locator('#s-tool-draw').click(); await page.locator('#zoom-a-in').press('Enter'); await page.waitForTimeout(250);
  const s0 = await strokes(); const k0 = await posIn('.conv-cell');
  await page.mouse.move(empty.x, empty.y); await page.keyboard.down(' ');
  await page.mouse.down(); await page.mouse.move(empty.x + 40, empty.y - 20, { steps: 4 }); await page.mouse.up(); await page.keyboard.up(' ');
  await page.waitForTimeout(250);
  const k1 = await posIn('.conv-cell');
  check_(await strokes() === s0 && Math.abs(k1.x - k0.x - 40) < 3 && Math.abs(k1.y - k0.y + 20) < 3, `drawing + space: pans, no stroke (${(k1.x - k0.x).toFixed(0)}, ${(k1.y - k0.y).toFixed(0)})`);
  await page.locator('#zoom-b-in').press('Enter'); await page.waitForTimeout(200);
  const b = ((await page.locator('#image-b').boundingBox()) as { x: number, y: number, width: number, height: number });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.wheel(0, -200); await page.waitForTimeout(250);
  const zb = Number((await urlState()).match(/zoomB=([\d.]+)/)?.[1]);
  check_(zb > 1.25 && !(await urlState()).includes('&zoom='), `panel B: + and mouse wheel enlarge the pattern (zoomB=${zb})`);
  check_(await page.locator('#v-zoom').count() === 0, 'no slider “Magnification” in the side bar any more');
  // after zooming, the button back to the initial size is shown without keyboard focus
  await page.mouse.click(2, 2);
  check_(((await page.locator('#zoom-b-fit').boundingBox())?.width ?? 0) > 20, 'panel B zoomed: the button back to the initial size is visible');
  // two fingers on panel A (touch via CDP): apart = larger
  const tctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, serviceWorkers: 'block' });
  const tp = await tctx.newPage();
  tp.on('pageerror', (e) => console_.push(String(e)));
  await tp.goto(`${basis}index.html#m=group&g=p4&obj=0`); await tp.waitForSelector('#image-a *', { state: 'attached' }); await tp.waitForTimeout(300);
  await tp.locator('#image-a').scrollIntoViewIfNeeded();
  const tb = ((await tp.locator('#image-a').boundingBox()) as { x: number, y: number, width: number, height: number });
  const cx = tb.x + tb.width / 2; const cy = tb.y + tb.height / 2;
  const cdp = await tctx.newCDPSession(tp);
  const finger = (type: 'touchStart' | 'touchMove' | 'touchEnd', d: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }] });
  await finger('touchStart', 30); for (const d of [40, 50, 60]) await finger('touchMove', d); await finger('touchEnd', 0);
  await tp.waitForTimeout(300);
  const za = Number((await tp.evaluate(() => decodeURIComponent(location.hash))).match(/zoomA=([\d.]+)/)?.[1]);
  check_(za > 1.8 && za < 2.2, `two fingers: doubled distance gives zoom 2 (${za})`);
  await tctx.close();

  // one finger, swiped upwards on a drawing: the page scrolls, unless the finger drags, draws or pans a zoomed drawing
  for (const [device, width, height] of [['phone', 390, 664], ['tablet', 820, 1100]] as const) {
    const sctx = await browser.newContext({ viewport: { width, height }, screen: { width, height }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const sp = await sctx.newPage();
    sp.on('pageerror', (e) => console_.push(String(e)));
    const touch = await sctx.newCDPSession(sp);
    const openTouch = async (hash: string) => {
      await sp.goto('about:blank'); await sp.goto(`${basis}index.html${hash}`);
      await sp.waitForSelector('#image-a *', { state: 'attached' }); await sp.waitForTimeout(400);
    };
    /** Swipes 160 px upwards, starting at the share (x, y) of the element; returns how far the page scrolled. */
    const swipe = async (selector: string, x = 0.5, y = 0.5) => {
      const at = await sp.locator(selector).first().evaluate((e, [fx, fy]) => {
        scrollTo(0, 0);
        const r = e.getBoundingClientRect();
        if (r.y + r.height * fy > innerHeight - 20) scrollBy(0, r.y + r.height * fy - innerHeight / 2);
        const q = e.getBoundingClientRect();
        return { x: q.x + q.width * fx, y: q.y + q.height * fy, scrolled: scrollY };
      }, [x, y] as const);
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: at.y }] });
      for (let i = 1; i <= 16; i++) { await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: at.x, y: at.y - 10 * i }] }); await sp.waitForTimeout(16); }
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await sp.waitForTimeout(500);
      return await sp.evaluate(() => scrollY) - at.scrolled;
    };
    for (const hash of ['#m=group&g=p4', '#m=structure&p=triangle1', '#m=design']) {
      await openTouch(hash);
      // on an empty design the tool is “Add”, with which a finger places a motif
      if (device === 'tablet' && hash === '#m=design') await sp.locator('#s-tool-shift').click();
      const d = await swipe('#image-a', 0.06, 0.9);
      check_(d > 20, `${device}: swiping on the drawing scrolls the page (${hash}, ${d} px)`);
    }
    await openTouch('#m=group&g=p4');
    if (device === 'tablet') {
      const d = await swipe('#image-b');
      check_(d > 60, `${device}: swiping on the pattern scrolls the page (${d} px)`);
      const before = await sp.evaluate(() => location.hash);
      const drag = await swipe('#image-a circle.initial');
      const after = await sp.evaluate(() => location.hash);
      check_(drag === 0 && after !== before, `${device}: a swipe on the object drags it instead (scrolled ${drag} px)`);
      // in the derivation the object is not dragged
      await openTouch('#m=group&g=p4&derivation=1');
      const derived = await swipe('#image-a circle.initial');
      check_(derived > 20, `${device}: in the derivation a swipe on the object scrolls (${derived} px)`);
      const explained = () => sp.evaluate(() => location.hash.includes('explain='));
      await swipe('#image-a');
      const swiped = await explained();
      await sp.evaluate(() => scrollTo(0, 0));
      await sp.locator('#image-a').tap(); await sp.waitForTimeout(300);
      check_(!swiped && await explained(), `${device}: in the derivation a tap chooses an element, a swipe over it does not`);
      // “Add” places a motif, then “Select and drag” drags it; a swipe beside it scrolls and keeps the selection
      await openTouch('#m=design');
      const placed = await swipe('#image-a', 0.4, 0.7);
      const first = await sp.evaluate(() => location.hash);
      check_(placed === 0 && first.includes('basis='), `${device}: with “Add” a swipe places a motif instead (scrolled ${placed} px)`);
      await sp.locator('#s-tool-shift').click();
      const box = (await sp.locator('#image-a').boundingBox()) as { height: number };
      const dragged = await swipe('#image-a', 0.4, 0.7 - 160 / box.height);
      check_(dragged === 0 && await sp.evaluate(() => location.hash) !== first, `${device}: a swipe on a motif drags it instead (scrolled ${dragged} px)`);
      const beside = await swipe('#image-a', 0.06, 0.9);
      check_(beside > 20 && await sp.locator('#s-remove').isEnabled(), `${device}: a swipe beside the motif scrolls and keeps the selection (${beside} px)`);
      await sp.locator('#image-a').tap({ position: { x: 10, y: 10 } }); await sp.waitForTimeout(200);
      check_(await sp.locator('#s-remove').isDisabled(), `${device}: a tap on an empty spot cancels the selection`);
      await sp.locator('#s-tool-draw').click();
      const drawn = await swipe('#image-a', 0.3, 0.6);
      check_(drawn === 0 && await sp.locator('#strokes-remove').isEnabled(), `${device}: with the pen a swipe draws instead (scrolled ${drawn} px)`);
      await sp.locator('#s-tool-erase').click();
      const erased = await swipe('#image-a', 0.3, 0.6);
      check_(erased === 0, `${device}: with the eraser a swipe erases instead (scrolled ${erased} px)`);
    }
    await openTouch('#m=structure&p=triangle1&zoomA=3');
    const section = await sp.locator('#image-a').innerHTML();
    const pan = await swipe('#image-a', 0.06, 0.9);
    check_(pan === 0 && await sp.locator('#image-a').innerHTML() !== section, `${device}: a swipe on the enlarged drawing moves the section instead (scrolled ${pan} px)`);
    await sctx.close();
  }

  // 12. 12. explanations in panel A (#162): “Step by step”, build-up and “derivation of the elements” exclude each
  //     other (Thomas, 13.11.2026); for the derivation the bar shows a note or the element, play and ×
  await open_('#m=group&g=p4mm&build=2');
  /** Choose an explanation through the menu in panel A. */
  const explanation = async (id: string) => { await page.locator('#m-explanation > summary').click(); await page.locator(`#${id}`).click(); };
  await explanation('explain-derivation'); await page.waitForTimeout(250);
  const ah = await urlState();
  check_(ah.includes('derivation=1') && !ah.includes('build='), 'derivation selected: build-up deselected');
  check_(await page.locator('#explain-derivation').getAttribute('aria-pressed') === 'true' && await page.locator('#explain-buildUp').getAttribute('aria-pressed') === 'false', 'derivation selected: only its button pressed');
  check_(await page.locator('#explain-bar').isVisible() && await page.locator('#explain-forward').isHidden() && await page.locator('#explain-play').isDisabled(), 'derivation without element: bar with note, without ◀ ▶, play locked');
  await page.locator('#info [data-explain]').first().click(); await page.waitForTimeout(400);
  check_((await urlState()).includes('explain=') && (await text('#explain-snapshot')).startsWith('Herkunft:') && await page.locator('#explain-play').isEnabled(), 'element selected: bar names it, play available');
  await explanation('explain-step'); await page.waitForTimeout(250);
  const as = await urlState();
  check_(as.includes('step=1') && !as.includes('derivation=') && !as.includes('explain='), 'step by step selected: derivation and element deselected');
  await page.locator('#explain-close').click(); await page.waitForTimeout(250);
  check_(await page.locator('#explain-bar').isHidden() && await page.evaluate(() => !!document.activeElement?.closest('#m-explanation')), '×: bar gone, focus on the menu “Explanation”');
  await explanation('explain-derivation'); await explanation('explain-derivation'); await page.waitForTimeout(250);
  check_(!(await urlState()).includes('derivation=') && await page.locator('#explain-bar').isHidden(), 'second click on “derivation” deselects');

  // 13. 13. focus: if a button disables itself by its own action, the focus goes to the intended free one (shared guide
  //     §5.4), also when the Enter key is held
  const focusEl = () => page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName || '');
  /** Trigger a button with the keyboard until it is disabled, then keep holding the key. */
  const focusAfter = async (hash: string, id: string, expected_: string, previous?: () => Promise<void>) => {
    await page.goto('about:blank'); // reload also with the same address
    await open_(hash);
    if (previous) await previous();
    await page.locator(`#${id}`).focus();
    let n = 0;
    for (; n < 30 && await page.locator(`#${id}`).isEnabled(); n++) { await page.keyboard.down('Enter'); await page.waitForTimeout(40); }
    const afterwards = await urlState();
    for (let i = 0; i < 3; i++) { await page.keyboard.down('Enter'); await page.waitForTimeout(40); }
    await page.keyboard.up('Enter'); await page.waitForTimeout(200);
    check_(n > 0 && await page.locator(`#${id}`).isDisabled() && await focusEl() === expected_ && await urlState() === afterwards, `focus: ${id} locked, on to ${expected_} (${await focusEl()})`);
  };
  for (const t of ['a', 'b']) {
    await focusAfter('#m=group&g=p4', `zoom-${t}-in`, `zoom-${t}-out`);
    await focusAfter(`#m=group&g=p4&zoom${t.toUpperCase()}=1.5`, `zoom-${t}-out`, `zoom-${t}-in`);
    await focusAfter(`#m=group&g=p4&zoom${t.toUpperCase()}=1.5`, `zoom-${t}-fit`, `zoom-${t}-in`);
  }
  await focusAfter('#m=group&g=p4mm&step=1', 'explain-forward', 'explain-back');
  await focusAfter('#m=group&g=p4mm&step=3', 'explain-back', 'explain-forward');
  await focusAfter('#m=group&g=p4&u=17', 'e-forward', 'e-back');
  const withBasis = '#m=design&g=p4mm&basis=atom,0,1/10,1/5,0';
  const select = async () => { await page.locator('#s-tool-shift').click(); const q = await screen([0.1, 0.2]); await page.mouse.click(q.x, q.y); await page.waitForTimeout(200); };
  await focusAfter(withBasis, 's-remove', 'undo', select);
  await focusAfter(withBasis, 'motifs-remove', 'undo');
  await focusAfter(withBasis, 'undo', 's-tool-shift', async () => { await select(); await page.locator('#s-remove').click(); await page.waitForTimeout(200); });
  const stroke = async () => {
    await page.locator('#s-tool-draw').click();
    const [q0, q1] = [await screen([0.2, 0.3]), await screen([0.4, 0.45])];
    await page.mouse.move(q0.x, q0.y); await page.mouse.down(); await page.mouse.move(q1.x, q1.y, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(200);
  };
  await focusAfter('#m=design&g=p4mm', 'strokes-remove', 'undo', stroke);
  await focusAfter('#m=design&g=p4mm', 's-tool-erase', 's-tool-shift', async () => {
    await stroke(); await page.locator('#s-tool-erase').click(); await page.locator('#strokes-remove').click(); await page.waitForTimeout(200);
  });
  await focusAfter('#m=structure', 's-reset', 's-preset', async () => { await page.locator('#motifs-remove').click(); await page.waitForTimeout(200); });

  // 14. focus: if a button disappears through its action, the focus goes to what continues in its place
  /** Short name of the element with the focus. */
  const where_ = () => page.evaluate(() => {
    const a = document.activeElement;
    if (a?.matches('summary')) return a.parentElement?.id ?? 'summary';
    return a?.id || [...(a?.attributes ?? [])].map((x) => x.name).find((n) => n.startsWith('data-') && n !== 'data-tip') || a?.tagName || '';
  });
  /** Trigger a button with the Enter key held. */
  const focusLost = async (hash: string, sel: string, expected_: string, label: string, previous?: () => Promise<void>) => {
    await page.goto('about:blank'); await open_(hash);
    if (previous) await previous();
    await page.locator(sel).first().focus();
    for (let i = 0; i < 4; i++) { await page.keyboard.down('Enter'); await page.waitForTimeout(60); }
    await page.keyboard.up('Enter'); await page.waitForTimeout(300);
    check_(await where_() === expected_, `focus: ${label}, on to ${expected_} (${await where_()})`);
  };
  await focusLost('', '#intro-close', 'help-open', '“First steps” closed', async () => {
    await page.evaluate(() => localStorage.clear()); await page.goto('about:blank'); await open_('');
  });
  await focusLost('#m=structure', '#s-next', 'tab-design', '“continue editing in the design mode”');
  await focusLost('#m=structure', '#info [data-to-group]', 'tab-group', '“view in the plane-group mode”');
  await focusLost('#m=group&g=p4mm&au=1', '[data-au-part="1"]', 'data-au-part', 'condition chosen');
  await focusLost('#m=group&g=p4mm&au=1', '[data-au-part-clear]', 'data-au-part', '“none” chosen', async () => { await page.locator('[data-au-part]').first().click(); await page.waitForTimeout(200); });
  await focusLost('#m=group&g=p4mm&derivation=1', '#info [data-explain]', 'data-explain-close', 'list element chosen');
  await focusLost('#m=group&g=p4mm&derivation=1', '#info [data-explain-close]', 'm-explanation', 'explanation closed', async () => { await page.locator('#info [data-explain]').first().click(); await page.waitForTimeout(400); });
  await focusLost('#m=group&g=p4mm', '#explain-step', 'm-explanation', 'explanation chosen in the menu', async () => { await page.locator('#m-explanation > summary').click(); });
  await focusLost('#m=group&learn=1', '.lh-unit[data-unit="2"]', 'data-r', 'unit chosen');
  await focusLost('#m=group&g=p4&u=2', '#e-overview', 'data-unit', '“Overview” in a unit');
  await focusLost('#m=group&g=p4&u=2', '#e-explore', 'area-explore', '“Open in Explore”');

  // the two areas: start page of “Learn”, a unit and the way back
  await page.goto('about:blank'); await open_('#m=group&g=p4mm');
  const pressed = async () => [await page.locator('#area-explore').getAttribute('aria-pressed'), await page.locator('#area-learn').getAttribute('aria-pressed')].join();
  check_(await pressed() === 'true,false' && await page.locator('#learn-home').isHidden(), 'areas: a link to a group opens “Explore”');
  await page.locator('#area-learn').click(); await page.waitForTimeout(500);
  check_(await pressed() === 'false,true' && await page.locator('#content').isHidden() && await page.locator('#learn-home .lh-unit').count() === 18, 'areas: “Learn” shows the start page with the 18 units');
  check_((await urlState()).includes('learn=1'), 'areas: the link names the start page');
  await page.locator('#learn-home .lh-unit[data-unit="3"]').click(); await page.waitForTimeout(500);
  check_((await urlState()).includes('u=3') && !(await urlState()).includes('learn=1') && await page.locator('#content').isVisible(), 'areas: a unit opens from the start page');
  await page.locator('#e-overview').click(); await page.waitForTimeout(300);
  check_((await text('#learn-home .lh-go')).includes('Weiterlernen') && (await text('#learn-home .lh-go')).includes('Einheit 3'), 'areas: “Continue” leads to the last unit');
  await page.locator('#area-explore').click(); await page.waitForTimeout(300);
  check_(await pressed() === 'true,false' && !(await urlState()).includes('learn=1') && await page.locator('#picker').count() === 1, 'areas: back to “Explore”');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => localStorage.clear());
  await page.goto('about:blank'); await open_('');
  await page.locator('#menu-button').click(); await page.locator('#m-steps > summary').click(); await page.waitForTimeout(300);
  check_(await page.locator('#intro').isVisible(), 'phone: the first steps open through “Menu”');
  await page.locator('#intro-close').click(); await page.waitForTimeout(300);
  check_(await page.locator('#m-steps').isHidden(), 'phone: a closed card leaves no button');
  // narrow window: “Show in the drawing” brings the drawing into view
  await page.setViewportSize({ width: 800, height: 700 });
  await page.goto('about:blank'); await open_('#m=group&g=p4&u=3');
  const link = page.frameLocator('.e-notes iframe').locator('a[href*="#m="]').first();
  await link.waitFor({ state: 'attached' }); await page.waitForTimeout(500); await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await link.evaluate((a: HTMLElement) => a.click()); await page.waitForTimeout(900);
  const top = await page.locator('#image-a').evaluate((e) => e.getBoundingClientRect().top);
  check_(top >= 0 && top < 700, `narrow window: a link into the drawing scrolls to it (top ${Math.round(top)})`);
  // the last of the first steps closes the card and goes to the start page, with the focus
  await page.evaluate(() => localStorage.clear()); await page.goto('about:blank');
  await page.setViewportSize({ width: 1280, height: 900 }); await open_('');
  for (let i = 0; i < 3; i++) await page.locator('#walkthrough button', { hasText: /^Weiter$/ }).click();
  await page.locator('#walkthrough button', { hasText: '„Lernen“ öffnen' }).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  check_(await page.evaluate(() => document.activeElement?.className) === 'lh-go', 'first steps: the last step leads to the start page, with the focus');
  await page.locator('#area-explore').click(); await page.waitForTimeout(300);
  check_(await page.locator('#m-steps').isHidden(), 'first steps: used to the end, they are not offered again');
  await page.evaluate(() => localStorage.clear()); await page.goto('about:blank'); await open_('#m=group&g=p4');
  check_(await page.locator('#m-steps > summary').isVisible() && !(await page.locator('#intro').isVisible()), 'first steps: a link offers them without opening the sheet');
  // “Reset” lies in “☰ Menu” wherever there is one, otherwise in the line of controls
  const resetPlace = () => page.evaluate(() => document.getElementById('reset-all')!.parentElement!.className);
  for (const [width, height, place] of [[1280, 900, 'resetSlot'], [999, 900, 'headtools'], [820, 1100, 'headtools'], [1280, 500, 'headtools'], [1000, 700, 'resetSlot']] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('about:blank'); await open_('#m=group&g=p4');
    const menu = await page.locator('#menu-button').isVisible();
    if (menu) { await page.locator('#menu-button').click(); await page.waitForTimeout(300); }
    check_(menu === (place === 'headtools') && (await resetPlace()).includes(place) && await page.locator('#reset-all').isVisible(), `${width}×${height}: “Reset” ${menu ? 'in “☰ Menu”' : 'in the line of controls'}`);
  }
  await page.setViewportSize({ width: 820, height: 1100 }); await page.waitForTimeout(300);
  await page.setViewportSize({ width: 1280, height: 900 }); await page.waitForTimeout(300);
  check_((await resetPlace()).includes('resetSlot'), 'window made wide again: “Reset” back in the line of controls');
  // no “Reset” on the start page, also not in “Menu” of the phone
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('about:blank'); await open_('#m=group&learn=1');
  await page.locator('#menu-button').click(); await page.waitForTimeout(300);
  check_(await page.locator('#reset-all').isHidden(), 'phone: no “Reset” on the start page');
  await page.goto('about:blank'); await open_('#m=group&g=p4&u=3');
  const shown = async () => [await page.locator('.e-panel').isVisible(), await page.locator('#image-a').isVisible()].join();
  check_(await shown() === 'true,false', 'phone: a unit opens with its text');
  await page.locator('#e-switch [data-show="drawing"]').click(); await page.waitForTimeout(300);
  check_(await shown() === 'false,true', 'phone: the switch shows the drawing instead');
  await page.setViewportSize({ width: 1280, height: 900 });

  // unit on a wide screen: the two drawings and the reading column a third each
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('about:blank'); await open_('#m=group&g=p4&u=2');
  const widths = await page.evaluate(() => ['.p-a', '.p-b', '.e-panel'].map((s) => document.querySelector(s)!.getBoundingClientRect().width));
  check_(Math.max(...widths) - Math.min(...widths) < 2, `unit: drawings and reading column a third each (${widths.map(Math.round).join(', ')})`);

  // a unit has a toolbar of one line: overview, unit, group, the two switches and “Explore”
  for (const [width, height] of [[720, 900], [820, 1100], [1180, 750]] as const) {
    await page.setViewportSize({ width, height });
    for (const unit of [2, 3, 18]) { // lattice and basis, plane groups, design
      await page.goto('about:blank'); await open_(`#m=group&u=${unit}`);
      const line = await page.evaluate(() => { const l = document.querySelector('.line.modes')!; return { h: l.getBoundingClientRect().height, over: l.scrollWidth - l.clientWidth }; });
      check_(line.h <= 46 && line.over <= 0, `unit ${unit} at ${width} px: toolbar in one line (${Math.round(line.h)} px, ${line.over} px over)`);
    }
  }
  await page.goto('about:blank'); await open_('#m=group&g=p4&u=3');
  const visibleOf = async (ids: string[]) => (await Promise.all(ids.map(async (id) => ((await page.locator(`#${id}`).isVisible()) ? id : '')))).filter(Boolean).join();
  check_(await visibleOf(['fullscreen-on', 'm-share', 'm-lattice', 'opt-au', 'm-elements', 'm-object', 'm-au']) === '', 'unit: the further switches and menus are left to “Explore”');
  check_(await visibleOf(['m-group', 'opt-elements', 'opt-object', 'e-explore']) === 'm-group,opt-elements,opt-object,e-explore', 'unit: group, elements, object and “Explore”');

  // the choice of the unit, like that of the group
  await page.locator('#m-unit > summary').click();
  check_(await page.locator('#e-units button').count() === 18 && await page.locator('#e-units [aria-pressed="true"]').getAttribute('data-unit') === '3', 'unit: the menu lists the 18 units and marks the one shown');
  await page.locator('#e-units [data-unit="11"]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  check_((await urlState()).includes('u=11') && !(await page.locator('#m-unit').evaluate((m: HTMLDetailsElement) => m.open)) && await where_() === 'm-unit', 'unit: a choice opens the unit, closes the menu and keeps the focus');

  // ⤢: text and questions over the whole width; what acts in the drawing brings the drawings back
  const enlarged = async () => [await page.locator('.p-a').isVisible(), (await page.locator('.e-panel').boundingBox())!.width > 1000, await page.locator('#e-large').getAttribute('aria-pressed')].join();
  await page.locator('#e-large').click(); await page.waitForTimeout(400);
  check_(await enlarged() === 'false,true,true' && !(await page.locator('#m-group').isVisible()), '⤢: the reading column alone, over the whole width');
  await page.locator('#e-back').click(); await page.waitForTimeout(400);
  check_(await enlarged() === 'false,true,true', '⤢: stays from unit to unit');
  await page.locator('#e-forward').click(); await page.waitForTimeout(400);
  await page.locator('#e-tabList [data-r="tryOut"]').click(); await page.waitForTimeout(300);
  await page.locator('#e-content [data-walkthrough]').first().click(); await page.waitForTimeout(400);
  check_(await enlarged() === 'true,false,false', '⤢: an experiment started brings the drawings back');
  await page.locator('#e-large').click(); await page.waitForTimeout(300);
  await page.locator('#e-content [data-answer="0"]').click(); // guess first, then the action
  await page.locator('#e-content [data-do]').first().click(); await page.waitForTimeout(400);
  check_(await enlarged() === 'true,false,false', '⤢: an action of an experiment brings the drawings back');
  await page.goto('about:blank'); await open_('#m=group&g=p4&u=3');
  const figure = page.frameLocator('.e-notes iframe').locator('a[href*="#m="]').first();
  await figure.waitFor({ state: 'attached' });
  await page.locator('#e-large').click(); await page.waitForTimeout(300);
  await figure.evaluate((a: HTMLElement) => a.click()); await page.waitForTimeout(600);
  check_(await enlarged() === 'true,false,false', '⤢: “Show in the drawing” of the notes brings the drawings back');
  await page.locator('#e-large').click(); await page.waitForTimeout(300);
  await page.locator('#e-explore').click(); await page.waitForTimeout(400);
  check_(await page.locator('.p-a').isVisible() && await page.locator('#m-group').isVisible() && !(await page.locator('#e-explore').isVisible()), '⤢: “Explore” shows the drawings, whatever was enlarged');
  await page.goto('about:blank'); await open_('#m=group&g=p4&u=11');
  // stacked: an experiment started from the enlarged column stays in view below the returning drawings, and “Back”
  // (which changes the drawing) brings them back as well
  await page.setViewportSize({ width: 999, height: 700 });
  await page.goto('about:blank'); await open_('#m=group&u=1');
  await page.locator('#e-tabList [data-r="tryOut"]').click();
  await page.locator('#e-large').click(); await page.waitForTimeout(300);
  await page.locator('#e-content [data-walkthrough]').first().click(); await page.waitForTimeout(500);
  const question = await page.locator('#e-content .walkthrough-question').boundingBox();
  check_(await page.locator('.p-a').isVisible() && question!.y >= 0 && question!.y + question!.height <= 700, `⤢ stacked: the experiment stays in view (${Math.round(question!.y)} px)`);
  for (let i = 0; i < 2; i++) {
    await page.locator('#e-content [data-answer="0"]').click();
    await page.locator('#e-content [data-do]').first().click(); await page.waitForTimeout(400);
    if (!i) { await page.locator('#e-content [data-nav="next"]').click(); await page.waitForTimeout(300); }
  }
  await page.locator('#e-large').click(); await page.waitForTimeout(300);
  await page.locator('#e-content [data-nav="back"]').click(); await page.waitForTimeout(400);
  check_(await page.locator('.p-a').isVisible(), '⤢: “Back” in an experiment brings the drawings back');
  // the list of units stays in the window, also as a sheet
  for (const [width, height] of [[900, 480], [600, 800]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('about:blank'); await open_('#m=group&g=p4&u=3');
    await page.locator('#m-unit > summary').click(); await page.waitForTimeout(300);
    const menu = (await page.locator('#m-unit .menu').boundingBox())!;
    check_(menu.x >= 0 && menu.x + menu.width <= width + 1 && menu.y >= 0 && menu.y + menu.height <= height + 1, `unit: the list of units lies in the window at ${width} × ${height}`);
  }
  await page.setViewportSize({ width: 1180, height: 750 });
  await page.goto('about:blank'); await open_('#m=group&g=p4&u=11');
  // the tabs and the section buttons: issue #54
  const missing = await missingTooltips(page, { without: ['#e-tabList', '#e-data-tabList', '#e-sections'] });
  check_(missing.length === 0, `unit: every control has a tooltip${missing.length ? ` (missing: ${missing.join(', ')})` : ''}`);
  await page.setViewportSize({ width: 1280, height: 900 });

  // the levels of a unit: the first one preselected, keyboard, and the “level” links of the notes
  await page.evaluate(() => localStorage.clear()); await page.goto('about:blank'); await open_('#m=group&g=p4&u=2');
  await page.locator('#e-tabList [data-r="check"]').click(); await page.locator('.e-lv').waitFor();
  const levelChosen = () => page.locator('.e-lv button[aria-pressed="true"]').getAttribute('data-l');
  check_(await levelChosen() === '1', 'levels: a unit starts with the first level not yet complete');
  await page.locator('.e-lv button[data-l="2"]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  check_(await levelChosen() === '2' && await page.evaluate(() => (document.activeElement as HTMLElement)?.dataset.l) === '2', 'levels: chosen by keyboard, the focus stays on the switch');
  await page.locator('#e-tabList [data-r="read"]').click();
  const levelLink = page.frameLocator('.e-notes iframe').locator('a[href^="quiz.html"][href*="level=3"]').first();
  await levelLink.waitFor({ state: 'attached' }); await levelLink.evaluate((a: HTMLElement) => a.click()); await page.waitForTimeout(500);
  check_(await levelChosen() === '3', 'levels: “level 3” in the notes opens that level');
  // unit 6 closes chapter 3 but has no question of level 3: the link leads to the quiz of the chapter
  await page.goto('about:blank'); await open_('#m=group&u=6');
  const elsewhere = page.frameLocator('.e-notes iframe').locator('a[href="quiz.html?ch=3&level=3"]');
  await elsewhere.waitFor({ state: 'attached' });
  await Promise.all([page.waitForURL(/quiz\.html\?.*level=3/), elsewhere.evaluate((a: HTMLElement) => a.click())]);
  check_(page.url().includes('ch=3'), 'levels: a level the unit lacks opens the quiz of the chapter');

  // quiz: the chosen number of questions counts
  await page.goto(`${basis}quiz.html`); await page.waitForTimeout(500);
  await page.locator('#selection input[type="radio"][value="5"] + span').click();
  await page.locator('#go').click(); await page.waitForTimeout(300);
  check_((await text('#counter')).includes('von 5'), 'quiz: five questions chosen, five asked');

  // light or dark: the button switches, the drawing follows, the choice holds on the other pages; choosing what the
  // device shows drops the choice
  const colours = () => page.evaluate(() => ({ chosen: localStorage.getItem('plane-groups-theme'), page: getComputedStyle(document.body).backgroundColor, drawing: document.querySelector('#image-a rect')?.getAttribute('fill') ?? '' }));
  await page.emulateMedia({ colorScheme: 'light' });
  await open_('#m=group&g=p4mm');
  const light = await colours();
  await page.locator('[data-theme-switch]').click(); await page.waitForTimeout(300);
  const dark = await colours();
  check_(dark.chosen === 'dark' && dark.page !== light.page && dark.drawing !== light.drawing, 'light or dark: the button switches page and drawing');
  const printed = await page.evaluate(() => {
    window.dispatchEvent(new Event('beforeprint'));
    const fill = document.querySelector('#image-a rect')?.getAttribute('fill') ?? ''; // read at once, like the print snapshot
    window.dispatchEvent(new Event('afterprint'));
    return fill;
  });
  check_(printed === light.drawing && (await colours()).drawing === dark.drawing, 'print from dark: light drawing at once, dark again afterwards');
  await page.goto(`${basis}notes.de.html`); await page.waitForTimeout(500);
  check_((await colours()).page === dark.page, 'light or dark: the choice holds in the notes');
  await open_('#m=group&g=p4mm');
  await page.locator('[data-theme-switch]').click(); await page.waitForTimeout(300);
  const again = await colours();
  check_(again.chosen === null && again.page === light.page && again.drawing === light.drawing, 'light or dark: back to the device, nothing stored');
  await page.locator('[data-theme-switch]').click(); await page.waitForTimeout(300);
  await page.locator('#reset-all').click(); await page.waitForTimeout(600); // the second click of a double click is no answer
  await Promise.all([page.waitForEvent('load'), page.locator('#reset-all').click()]); await page.waitForTimeout(500);
  const reset = await colours();
  check_(reset.chosen === 'dark' && reset.page === dark.page, 'light or dark: “Reset” keeps the choice');
  await page.locator('[data-theme-switch]').click(); await page.waitForTimeout(300);
  // the pictures of a question in a unit follow the button (the order of the questions is random: on to one with a picture)
  await page.goto('about:blank'); await open_('#m=group&u=6');
  await page.locator('#e-tabList [data-r="check"]').click();
  await page.locator('.e-question').waitFor();
  for (let i = 0; i < 40 && !(await page.locator('.e-question svg').count()); i++) await page.locator('.e-question [data-do="next"]').click();
  const picture = () => page.locator('.e-question svg').first().innerHTML();
  const before = await picture();
  await page.locator('[data-theme-switch]').click(); await page.waitForTimeout(300);
  check_(await picture() !== before, 'light or dark: the pictures of the question in a unit follow');
  await page.locator('[data-theme-switch]').click(); await page.waitForTimeout(300);
  check_(await picture() === before, 'light or dark: and back');

  // tooltips of all visible controls per mode, also without id (shared guide 5.3, missingTooltips)
  for (const m of ['group', 'structure', 'design']) {
    await open_(`#m=${m}`);
    const missing = await missingTooltips(page);
    check_(missing.length === 0, `${m}: every control has a tooltip${missing.length ? ` (missing: ${missing.join(', ')})` : ''}`);
  }

  // ---------------------------------------------------------------- a phone (GUIDE.md, “Phone”)
  const pctx = await browser.newContext({ viewport: { width: 390, height: 664 }, screen: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await pctx.addInitScript(() => { (globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = 'de'; });
  const phone = await pctx.newPage();
  phone.on('pageerror', (e) => console_.push(String(e)));
  phone.on('console', (m) => { if (m.type() === 'error') console_.push(m.text()); });
  const visible = (sel: string) => phone.locator(sel).first().isVisible();
  await phone.goto(`${basis}index.html#m=group&g=p4gm`); await phone.waitForSelector('#image-a *', { state: 'attached' });
  check_(!(await visible('#area-learn')) && await visible('#area-notes') && await visible('#area-quiz'), 'phone: notes and quiz in place of “Learn”');
  check_((await phone.locator('#area-notes').getAttribute('href')) === 'notes.de.html', 'phone: the notes of the language');
  check_(await phone.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'phone: the header does not widen the page');
  await phone.goto('about:blank');
  await phone.goto(`${basis}index.html#m=group&u=9`); await phone.waitForURL(/notes\.de\.html#seventeen$/);
  check_(await visible('#seventeen'), 'phone: the link of a unit leads to its text');
  await phone.goto(`${basis}index.html?experiment=pos#m=group`); await phone.waitForURL(/notes\.de\.html#/);
  check_(true, 'phone: the link of an experiment leads to the text');
  await phone.goto(`${basis}quiz.html`); await phone.locator('#go').waitFor();
  check_(await visible('#levels') && !(await visible('#tally')) && await visible('#reset'), 'phone: the quiz shows no progress, but it can be deleted');
  await phone.goto(`${basis}help.html`); await phone.locator('.help-mode').first().waitFor({ state: 'attached' });
  check_(await phone.locator('.help-experiments').count() === 0, 'phone: no experiments on the help page');
  // “Explore” on a phone shows: no tools, no building, no designing; switches and options in the menu “View”
  await phone.goto('about:blank');
  await phone.goto(`${basis}index.html#m=structure&p=triangle1`); await phone.waitForSelector('#image-a *', { state: 'attached' });
  check_(!(await visible('.toolbar')) && !(await visible('.construction')) && !(await visible('#fullscreen-on')) && await phone.locator('#s-next').count() === 0, 'phone: a structure has no tools, no basis and lattice, no full screen, no transition to the design');
  check_(await visible('#s-preset') && await visible('#m-view > summary') && await visible('#m-mode > summary'), 'phone: mode, preset and “View” stand above the drawing');
  const drawing = async () => phone.locator('#image-a').innerHTML();
  const drawnBefore = await drawing();
  const box = (await phone.locator('#image-a').boundingBox()) as { x: number, y: number, width: number, height: number };
  // on the motif in the corner of the given cell, then away
  const motif = await phone.locator('#image-a polygon, #image-a path[fill]').first().boundingBox();
  await phone.mouse.move((motif?.x ?? box.x) + (motif?.width ?? 0) / 2, (motif?.y ?? box.y) + (motif?.height ?? 0) / 2);
  await phone.mouse.down(); await phone.mouse.move(box.x + box.width / 2, box.y + box.height / 3, { steps: 5 }); await phone.mouse.up();
  await phone.waitForTimeout(300);
  check_(await drawing() === drawnBefore, 'phone: dragging changes nothing in a structure');
  await phone.locator('#m-view > summary').click();
  check_(await visible('#view-list #s-elements + span') && await visible('#view-list #sec-elements') && !(await visible('#view-list #sec-object')), 'phone: “View” holds the switches and options of the mode');
  await phone.locator('#view-list #s-cell + span').click(); await phone.waitForTimeout(300);
  check_(await drawing() !== drawnBefore, 'phone: a switch in “View” works');
  await phone.locator('[data-close="m-view"]').click();
  await phone.locator('#m-mode > summary').click();
  check_(await visible('#tab-group') && await visible('#tab-structure') && !(await visible('#tab-design')), 'phone: two modes to choose');
  // a link from the notes or the quiz still shows its design
  await phone.goto('about:blank');
  await phone.goto(`${basis}index.html#m=design&g=p4gm&basis=leaf,0,0.2,0.25,0,0.19`); await phone.waitForSelector('#image-a *', { state: 'attached' });
  check_((await phone.locator('#m-mode > summary').textContent()) === 'Muster entwerfen' && !(await visible('.toolbar')) && !(await visible('#ctl-design')), 'phone: the design of a link is shown, without tools');
  // a stored design without a link: nothing to show
  await phone.goto(`${basis}index.html`); await phone.waitForSelector('#image-a *', { state: 'attached' });
  check_((await phone.locator('#m-mode > summary').textContent()) === 'Ebenengruppen', 'phone: a stored design does not open');
  for (const width of [360, 390]) {
    await phone.setViewportSize({ width, height: 664 });
    const tops = await phone.locator('#m-mode > summary, #m-group > summary, #m-view > summary').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    check_(new Set(tops).size === 1, `phone ${width}: mode, group and “View” in one line`);
  }
  // an explanation: the drawing stays at the top, its text can be read under it
  await phone.goto('about:blank');
  await phone.goto(`${basis}index.html#m=group&g=p4gm&step=2`); await phone.waitForSelector('#stepBox', { state: 'attached' });
  await phone.evaluate(() => scrollBy(0, document.getElementById('stepBox')!.getBoundingClientRect().top - innerHeight * 0.6));
  await phone.waitForTimeout(300);
  const pinned = await phone.evaluate(() => {
    const drawing = document.querySelector('.figs > .p-a')!.getBoundingClientRect();
    const text = document.getElementById('stepBox')!.getBoundingClientRect();
    return { top: Math.round(drawing.top), free: text.top >= drawing.bottom, room: innerHeight - drawing.bottom };
  });
  check_(pinned.top === 0 && pinned.free && pinned.room >= 300, `phone: an explanation is read under the drawing (top ${pinned.top}, room ${Math.round(pinned.room)})`);
  await phone.evaluate(() => scrollTo(0, 0));
  await phone.locator('#m-view > summary').click(); await phone.waitForTimeout(400);
  check_(await phone.evaluate(() => Math.abs(document.querySelector('.figs > .p-a')!.getBoundingClientRect().top) < 2), 'phone: “View” brings the drawing into sight during an explanation');
  await phone.locator('[data-close="m-view"]').click();
  // held sideways: two columns, the drawing on the left stays while the rest scrolls on the right
  for (const [width, height] of [[844, 390], [568, 320]] as const) {
    await phone.goto('about:blank');
    await phone.setViewportSize({ width, height });
    await phone.goto(`${basis}index.html#m=group&g=p4gm`); await phone.waitForSelector('#image-a *', { state: 'attached' });
    const columns = () => phone.evaluate(() => {
      const drawing = document.querySelector('.figs > .p-a')!.getBoundingClientRect();
      const text = document.getElementById('info')!.getBoundingClientRect();
      const svg = document.getElementById('image-a')!.getBoundingClientRect();
      return { top: Math.round(drawing.top), beside: text.left >= drawing.right, inView: svg.top >= 0 && svg.bottom <= innerHeight && svg.width >= 180,
        wide: document.documentElement.scrollWidth > document.documentElement.clientWidth, second: getComputedStyle(document.querySelector('.figs > .p-b')!).display };
    });
    const before = await columns();
    await phone.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await phone.waitForTimeout(300);
    const after = await columns();
    check_(before.top === 0 && after.top === 0 && before.beside && after.beside && before.inView && !before.wide && before.second === 'none',
      `phone ${width}×${height}: the drawing stays beside the scrolling column (${JSON.stringify(before)})`);
    await phone.evaluate(() => scrollTo(0, 0));
    const switchRow = () => phone.locator('#m-explanation').evaluate((e) => e.parentElement!.classList[0]);
    check_(await switchRow() === 'figs' && await visible('#m-explanation > summary'), `phone ${width}×${height}: “Explanation” stands beside the choice of the drawing`);
    for (const menu of ['m-view', 'm-group', 'm-explanation']) {
      await phone.locator(`#${menu} > summary`).click(); await phone.waitForTimeout(200);
      const sheet = await phone.locator(`#${menu} > .menu`).evaluate((e) => {
        const r = e.getBoundingClientRect();
        return { inside: r.left >= document.querySelector('.figs > .p-a')!.getBoundingClientRect().right && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1 };
      });
      check_(sheet.inside, `phone ${width}×${height}: the menu ${menu} opens beside the drawing`);
      await phone.evaluate((id) => { (document.getElementById(id) as HTMLDetailsElement).open = false; }, menu); await phone.waitForTimeout(150);
    }
    await phone.locator('.figswitch [data-fig="b"]').click(); await phone.waitForTimeout(300);
    check_(await visible('.figs > .p-b') && !(await visible('.figs > .p-a')), `phone ${width}×${height}: the pattern takes the place of the diagram`);
    // an explanation chosen from the pattern: its drawing and buttons come back, the row of the switch stays one row
    await phone.locator('#m-explanation > summary').click();
    await phone.locator('#explain-step').click(); await phone.waitForTimeout(400);
    const explaining = await phone.evaluate(() => {
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      return { row: Math.abs(box('.figswitch').top + box('.figswitch').height / 2 - box('#m-explanation').top - box('#m-explanation').height / 2) < 8,
        buttons: box('#explain-bar').height > 0 && box('#explain-bar').right <= box('.figs > .p-a').right + 1 };
    });
    check_(explaining.row && explaining.buttons, `phone ${width}×${height}: explaining, the drawing has its buttons and “Explanation” stays beside the switch (${JSON.stringify(explaining)})`);
    await phone.goto('about:blank');
    await phone.goto(`${basis}index.html#m=structure&p=triangle1`); await phone.waitForSelector('#image-a *', { state: 'attached' });
    await phone.locator('#m-mode > summary').click();
    const tabs = await phone.locator('#tab-group, #tab-structure').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    await phone.evaluate(() => { (document.getElementById('m-mode') as HTMLDetailsElement).open = false; });
    const preset = await phone.evaluate(() => document.getElementById('s-preset')!.getBoundingClientRect().width / document.querySelector('.bars')!.getBoundingClientRect().width);
    check_(new Set(tabs).size === 2 && preset > 0.6, `phone ${width}×${height}: modes under each other, preset over the line (${preset.toFixed(2)})`);
  }
  // sideways the header is the right column only: one line with the app icon, the areas, the menu and the sign of the
  // portal, from the smallest phones to large ones, also between the insets of a notch
  const sideInsets = await pctx.newCDPSession(phone);
  for (const [width, height, inset] of [[884, 327, 0], [667, 375, 0], [568, 320, 0], [852, 393, 59], [812, 375, 50]] as const) {
    await phone.goto('about:blank');
    await phone.setViewportSize({ width, height });
    await sideInsets.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: inset ? { left: inset, right: inset, bottom: 21 } : {} } as never);
    await phone.goto(`${basis}index.html?lang=de#m=group&g=p4gm`); await phone.waitForSelector('#image-a *', { state: 'attached' });
    const header = await phone.evaluate(() => Math.round(document.querySelector('header')!.getBoundingClientRect().height));
    const sign = await phone.locator('a[data-portal-link]').evaluate((e) => {
      const a = e.getBoundingClientRect();
      const menu = document.getElementById('menu-button')!.getBoundingClientRect();
      return { width: Math.round(a.width), free: a.left >= menu.right && a.right <= innerWidth };
    });
    check_(header <= 60 && sign.width >= 40 && sign.free, `phone ${width}×${height}${inset ? ' with a notch' : ''}, German: header in one line with the sign (${header}, ${JSON.stringify(sign)})`);
  }
  await sideInsets.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: {} } as never);
  await sideInsets.detach();
  // notch and home bar: a sheet keeps its content clear of them
  await phone.setViewportSize({ width: 844, height: 390 });
  const insets = await pctx.newCDPSession(phone);
  await insets.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: { left: 47, right: 47, bottom: 21 } } as never);
  await phone.goto('about:blank');
  await phone.goto(`${basis}index.html#m=group&g=p4gm`); await phone.waitForSelector('#image-a *', { state: 'attached' });
  await phone.locator('#m-view > summary').click(); await phone.waitForTimeout(300);
  const clear = await phone.locator('[data-close="m-view"]').evaluate((e) => innerWidth - e.getBoundingClientRect().right);
  check_(clear >= 47, `phone sideways with a notch: “Close” stands clear of it (${Math.round(clear)})`);
  await insets.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: {} } as never);
  await insets.detach();
  await phone.setViewportSize({ width: 390, height: 664 }); await phone.waitForTimeout(300);
  check_(await phone.evaluate(() => !document.documentElement.hasAttribute('data-sideways') && document.getElementById('m-explanation')!.parentElement!.classList.contains('headerButtons')
    && document.getElementById('v-wallpaper')!.closest('label')!.parentElement!.classList.contains('headerButtons')), 'phone upright again: one column, the menus back in their place');
  await phone.setViewportSize({ width: 568, height: 320 });
  for (const [page_, ready] of [['notes.de.html', '#seventeen'], ['quiz.html', '#go'], ['help.html', '.help-mode']] as const) {
    await phone.goto(`${basis}${page_}`); await phone.locator(ready).first().waitFor({ state: 'attached' }); await phone.waitForTimeout(300);
    check_(await phone.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth && !document.querySelector('dialog[open]')), `phone sideways: ${page_} is read as upright`);
  }
  await phone.setViewportSize({ width: 390, height: 664 });
  // a foldable opened after loading stays a phone: nothing leaves the page
  await phone.goto('about:blank');
  await phone.goto(`${basis}index.html#m=structure&p=triangle1`); await phone.waitForSelector('#image-a *', { state: 'attached' });
  await phone.setViewportSize({ width: 840, height: 1000 }); await phone.waitForTimeout(400);
  check_(await phone.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth) && await visible('#s-preset'), 'phone unfolded: the line of controls wraps');
  check_(!(await visible('#m-share > summary')) && !(await visible('.p-a [data-large]')), 'phone unfolded: still no “Share” and no single drawing');
  await phone.setViewportSize({ width: 390, height: 664 });
  // a tablet held upright and a narrow window with a mouse are no phones
  const uctx = await browser.newContext({ viewport: { width: 744, height: 1133 }, screen: { width: 744, height: 1133 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  for (const [c, name] of [[uctx, 'tablet upright'], [ctx, 'narrow window with a mouse']] as const) {
    const q = await c.newPage();
    if (c === ctx) await q.setViewportSize({ width: 390, height: 844 });
    await q.goto(`${basis}index.html#m=group&u=9`); await q.waitForSelector('#image-a *', { state: 'attached' });
    check_(q.url().includes('u=9') && await q.locator('#area-learn').isVisible() && await q.locator('#area-notes').isHidden() && await q.evaluate(() => !document.documentElement.hasAttribute('data-sideways') && !document.documentElement.hasAttribute('data-phone')), `${name}: the whole app, no phone`);
    await q.setViewportSize({ width: c === ctx ? 844 : 1133, height: c === ctx ? 390 : 744 }); await q.waitForTimeout(300);
    check_(await q.evaluate(() => !document.documentElement.hasAttribute('data-sideways')), `${name} turned: no columns of a phone`);
    await q.close();
  }

  check_(console_.length === 0, `no errors in the console${console_.length ? `: ${console_.join(' | ')}` : ''}`);
} finally {
  await browser.close();
  srv.close();
}
if (errors.length) { console.error(`${errors.length} check(s) failed`); process.exit(1); }
console.log('All checks passed');
