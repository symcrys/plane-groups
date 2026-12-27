// Browserlauf für den Modus „Muster entwerfen“ (#136; vorher „Symmetrie festhalten“, #121): bedient die App wie ein
// Mensch (Klicks, Ziehen mit der Maus) und prüft Zustand, Link-Adresse, Kenndaten und Konsole. Die Rechnung prüfen die
// Tests ohne Browser (tests/orbits.test.ts, tests/roundtrip.test.ts); hier geht es um die Bedienung.
//
//   node tools/check-design.ts   (nach npm run build: prüft die gebaute App in dist/)
//
// Braucht Playwright mit Chromium (npm install --no-save playwright && npx playwright install chromium);
// ein anderes Chromium mit CHROMIUM_PFAD=<Pfad>. Ende mit Code 1, wenn eine Prüfung scheitert.

import { createRequire } from 'node:module';
import { preset } from '../src/presets.ts';
import { startState, applyHash } from '../src/state.ts';
import { structurePanelA, fixedDetermination } from '../src/structure.ts';
import { writtenOut } from '../src/orbits.ts';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { server } from 'crystallography-shared/tools/server.ts';
import { missingTooltips } from 'crystallography-shared/tools/check-tooltips.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(import.meta.url);
const { chromium }: typeof import('playwright') = require('playwright');

const error: string[] = [];
const check_ = (ok: boolean, was: string) => { console.log(`${ok ? '✓' : '✗'} ${was}`); if (!ok) error.push(was); };

const srv = await server(join(ROOT, 'dist'));
const basis = `http://127.0.0.1:${(srv.address() as import('node:net').AddressInfo).port}/`;
const chrome = process.env.CHROMIUM_PFAD;
const browser = await chromium.launch(chrome ? { executablePath: chrome } : {});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
// die Prüfungen lesen die deutschen Texte
await ctx.addInitScript(() => { (globalThis as { LANGUAGE_OVERRIDE?: string }).LANGUAGE_OVERRIDE = 'de'; });
const page = await ctx.newPage();
const console_: string[] = [];
page.on('pageerror', (e) => console_.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') console_.push(m.text()); });

/** Link öffnen (neu laden, damit der Zustand aus der Adresse kommt). */
async function open_(hash: string) {
  await page.goto(`${basis}index.html${hash}`);
  await page.waitForSelector('#image-a *', { state: 'attached' });
  await page.waitForTimeout(300);
}
/** Kurzer Text der Seite. */
const text = (sel: string) => page.locator(sel).first().innerText();
// Die Zoomknöpfe zeigen sich erst mit dem Tastaturfokus; deshalb werden sie mit der Eingabetaste bedient.
/** Aktuelle Link-Adresse. */
const urlState = () => page.evaluate(() => decodeURIComponent(location.hash));

/**
 * Bildschirmkoordinaten einer Lage p (Bruchkoordinaten der gegebenen Zelle) in Tafel A, aus derselben Ansicht, die
 * die App zeichnet (strukturTafelA mit dem Zustand aus der Adresse).
 */
async function screen(p: [number, number]): Promise<{ x: number, y: number }> {
  // die Ansicht der App hier nachrechnen (dieselben Module), im Browser nur noch in Bildschirmkoordinaten umsetzen
  const z = startState(); applyHash(z, await page.evaluate(() => location.hash));
  const e = z.design;
  const colors = (new Proxy({}, { get: () => '#000' }) as any);
  const { view } = structurePanelA(writtenOut(e), { elements: e.elements, cell: true, au: e.au, bonds: false, colors: false }, colors, null, null, fixedDetermination(e));
  const b = view.toImage(p);
  return page.evaluate((q) => {
    const svg = (document.querySelector('#image-a') as SVGSVGElement);
    // die Tafel ins Fenster holen: Je nach Länge der Seite scrollt sie beim Öffnen
    svg.scrollIntoView({ block: 'center' });
    const pt = new DOMPoint(q[0], q[1]).matrixTransform((svg.getScreenCTM() as DOMMatrix));
    return { x: pt.x, y: pt.y };
  }, b);
}

try {
  // 1. Leerer Entwurf: Hinweis, Werkzeug „Hinzufügen“ schon gewählt
  await open_('#m=design&g=p4mm');
  check_((await text('#info')).includes('Der Entwurf ist leer'), 'Leerer Entwurf: Kenndaten sagen es');
  check_(await page.locator('#s-tool-add').getAttribute('aria-pressed') === 'true', 'Leerer Entwurf: Werkzeug „Hinzufügen“ gewählt');

  // 2. Motiv setzen: ein Klick in die Zelle erzeugt acht Bilder in p4mm
  const target_ = await screen([0.3, 0.2]);
  await page.mouse.click(target_.x, target_.y);
  await page.waitForTimeout(300);
  check_((await urlState()).includes('basis='), 'Klick: Vertreter in der Adresse');
  check_(/\b8\b/.test(await text('#info table')), 'Klick: Kenndaten nennen 8 Bilder je Zelle');

  // 3. Wahl von p6mm: Gitter hexagonal, Gruppe in der Adresse, Vertreter bleibt
  await page.locator('#e-picker .pgb[data-g="p6mm"]').click();
  await page.waitForTimeout(250);
  const a3 = await urlState();
  check_(a3.includes('g=p6mm') && a3.includes('basis='), 'Gruppe p6mm: Adresse mit Gruppe und Vertreter');
  check_(await page.locator('#s-ba').isDisabled() && await page.locator('#s-gamma').isDisabled(), 'Gruppe p6mm: Gitterregler gesperrt');

  // 4. Bild eines Fähnchens greifen und auf den Drehpunkt in der Zellmitte ziehen (Review #134, Befund 1)
  await open_('#m=design&g=p4mm&basis=flag,0,3/10,1/5,0');
  // Bild unter der Spiegelung (x, −y) bei (0,3; 0,8): nicht der Vertreter
  const from = await screen([0.3, 0.8]);
  await page.mouse.click(from.x, from.y);
  await page.waitForTimeout(150);
  check_((await text('#s-basis-title')).includes('Bahn 1 von 1'), 'Bild gewählt: Titel nennt die Bahn');
  check_(await page.locator('#s-mirror').isChecked(), 'Bild gewählt: Regler zeigen das Bild (gespiegelt)');
  const after_ = await screen([0.5, 0.5]);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + after_.x) / 2, (from.y + after_.y) / 2, { steps: 5 });
  await page.mouse.move(after_.x, after_.y, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const a4 = await urlState();
  check_(/basis=fahne,0,1\/2,1\/2,/.test(a4), 'Ziehen: Vertreter rastet auf (½, ½) ein');
  check_((await text('#info')).includes('Überlagerte Bilder'), 'Kenndaten: Bilder überlagert (Fähnchen auf dem Drehpunkt)');

  // 5. Neu laden ergibt denselben Zustand
  await page.reload(); await page.waitForTimeout(400);
  check_(await urlState() === a4 && (await text('#info')).includes('Überlagerte Bilder'), 'Neu laden: gleicher Zustand');

  // 6. Übergang aus „Gitter und Basis“ mit Umstellung (Flechtverband: andere Zelle); die Wahl „Bindungen“ geht mit
  await open_('#m=structure&p=weave&sbonds=0');
  await page.locator('#s-next').click(); // in den Kenndaten (#162)
  await page.waitForTimeout(300);
  check_((await urlState()).includes('m=entwurf&g=p4gm') && (await text('#info')).includes('rotated'), 'Flechtverband: p4gm, Umstellung in den Kenndaten');
  check_(await page.locator('#tab-design').getAttribute('aria-selected') === 'true', 'Übergang: Tab „Muster entwerfen“ gewählt');
  check_(!(await page.locator('#e-bonds').isChecked()) && (await urlState()).includes('bonds=0'), 'Übergang: „Bindungen aus“ wird übernommen');

  // 7. Zeichnen und Radieren im Entwurf: Striche mit allen Operationen, Farbe der Atomsorte, Rückgängig, Alle Striche löschen
  await open_('#m=design&g=p4mm');
  const strokes = () => page.locator('#image-a g.strokes path').count();
  const strokesB = () => page.locator('#image-b g.strokes path').count();
  check_(await page.locator('#s-tool-draw').isVisible() && await page.locator('#strokes-remove').isVisible() && await page.locator('#strokes-remove').isDisabled(), 'Zeichnen: Werkzeug und „Alle Striche löschen“ in der Tafel, gesperrt ohne Striche');
  await page.locator('#s-tool-erase').isDisabled().then((d) => check_(d, 'Radieren gesperrt, solange es keine Striche gibt'));
  await page.locator('#s-farbe button[data-color="2"]').click();
  await page.locator('#s-tool-draw').click();
  const z0 = await screen([0.15, 0.2]); const z1 = await screen([0.35, 0.3]);
  await page.mouse.move(z0.x, z0.y); await page.mouse.down();
  await page.mouse.move((z0.x + z1.x) / 2, (z0.y + z1.y) / 2, { steps: 6 }); await page.mouse.move(z1.x, z1.y, { steps: 6 });
  await page.mouse.up(); await page.waitForTimeout(300);
  const nA = await strokes();
  check_(nA >= 8 && await strokesB() >= 8, `Strich erscheint mit allen 8 Operationen von p4mm (Tafel A: ${nA}, Muster: ${await strokesB()})`);
  const colorsA = await page.locator('#image-a g.strokes path').evaluateAll((l) => [...new Set(l.map((e) => e.getAttribute('stroke')))]);
  check_(colorsA.length === 1, `alle Kopien in einer Farbe, auch Spiegelbilder (${colorsA.join(', ')})`);
  check_(!(await urlState()).includes('strokes'), 'Striche stehen nicht in der Link-Adresse');
  check_(await page.locator('#s-tool-draw').getAttribute('aria-pressed') === 'true', 'Zeichnen gewählt, die Werkzeuge schliessen sich aus');
  // Radieren mitten durch den Strich teilt ihn
  await page.locator('#s-tool-erase').click();
  check_(await page.locator('#s-tool-draw').getAttribute('aria-pressed') === 'false', 'Radieren wählt Zeichnen ab');
  const centre = await screen([0.25, 0.25]);
  await page.mouse.move(centre.x, centre.y); await page.mouse.down(); await page.mouse.move(centre.x + 1, centre.y + 1, { steps: 2 }); await page.mouse.up();
  await page.waitForTimeout(300);
  const nR = await strokes();
  check_(nR > nA, `Radieren teilt den Strich an allen Kopien (${nA} → ${nR} Pfade)`);
  check_(await page.locator('#image-a g.strokes path').evaluateAll((l) => new Set(l.map((e) => e.getAttribute('stroke'))).size) === 1, 'Teile behalten ihre Farbe');
  await page.locator('#undo').click(); await page.waitForTimeout(200);
  check_(await strokes() === nA, 'Rückgängig holt das Radieren zurück');
  // Motive und Striche zugleich
  await page.locator('#s-tool-add').click();
  const m = await screen([0.7, 0.6]); await page.mouse.click(m.x, m.y); await page.waitForTimeout(300);
  check_((await urlState()).includes('basis=') && await strokes() === nA, 'Motiv und Striche nebeneinander');
  // Die Wahl einer Gruppe behält den Verlauf (Thomas, 12.11.2026)
  await page.locator('#e-picker [data-g="p4"]').click(); await page.waitForTimeout(300);
  check_(await page.locator('#undo').isEnabled(), 'Wahl einer Gruppe: Rückgängig bleibt frei');
  await page.locator('#undo').click(); await page.waitForTimeout(200);
  check_(!(await urlState()).includes('basis=') && /[&#]g=p4(&|$)/.test(await urlState()), 'Rückgängig nach der Wahl einer Gruppe nimmt das Motiv zurück, die Gruppe bleibt');
  check_(await strokes() > 0, 'die Striche bleiben');
  await page.locator('#e-picker [data-g="p4mm"]').click(); await page.waitForTimeout(300);
  await page.mouse.click(m.x, m.y); await page.waitForTimeout(300);
  // Striche überstehen Neuladen (Speicher) und den Wechsel der Gruppe
  await page.reload(); await page.waitForTimeout(400);
  check_(await strokes() === nA, 'Neu laden: Striche aus dem Speicher');
  await page.locator('#e-picker [data-g="p4gm"]').click(); await page.waitForTimeout(300);
  check_(await strokes() >= 8, 'Wechsel der Gruppe behält die Striche (neu vervielfältigt)');
  await page.locator('#strokes-remove').click(); await page.waitForTimeout(200);
  check_(await strokes() === 0 && (await urlState()).includes('basis='), 'Alle Striche löschen (die Motive bleiben)');
  await page.locator('#undo').click(); await page.waitForTimeout(200);
  check_(await strokes() >= 8, 'Rückgängig holt die gelöschten Striche zurück');
  await page.locator('#tab-group').click(); await page.waitForTimeout(200);
  check_(await page.locator('#s-tool-draw').isHidden() && await page.locator('#undo').isHidden(), '„Ebenengruppen“ hat kein Zeichnen und kein Rückgängig');
  await page.locator('#m-share > summary').click();
  check_(await page.locator('#tool-snap').isVisible() && await page.locator('#zoom-a-in').count() === 1 && await page.locator('#export-a').isVisible(), '„Ebenengruppen“: Einrasten und Zoom in Tafel A, Export unter „Teilen“');
  await page.keyboard.press('Escape');

  // 7a. Rückgängig für Motive (#130): Hinzufügen, Ziehen und „Alle Motive löschen“ zurücknehmen; Einrasten als Schalter
  await open_('#m=structure&p=triangle1');
  const basisUrl = async () => (await urlState()).match(/basis=([^&]*)/)?.[1] ?? '';
  check_(await page.locator('#undo').isDisabled(), 'Rückgängig gesperrt, solange nichts geändert ist');
  await page.locator('#s-tool-add').click();
  const n1 = await screen([0.6, 0.4]); await page.mouse.click(n1.x, n1.y); await page.waitForTimeout(250);
  const afterAdd = await basisUrl();
  check_(afterAdd !== '' && await page.locator('#undo').isEnabled(), 'Hinzufügen: Rückgängig frei');
  await page.locator('#motifs-remove').click(); await page.waitForTimeout(250);
  check_(await page.locator('#motifs-remove').isDisabled(), 'Alle Motive löschen: danach gesperrt');
  await page.locator('#undo').click(); await page.waitForTimeout(250);
  check_(await basisUrl() === afterAdd, 'Rückgängig holt die gelöschten Motive zurück');
  await page.locator('#undo').click(); await page.waitForTimeout(250);
  check_(!(await urlState()).includes('basis=') && await page.locator('#undo').isDisabled(), 'Rückgängig nimmt auch das Hinzufügen zurück (wieder die Vorgabe)');
  await page.locator('#tool-snap').click(); await page.waitForTimeout(200);
  check_(await page.locator('#tool-snap').getAttribute('aria-pressed') === 'false' && (await urlState()).includes('rast=0'), 'Einrasten aus: aria-pressed und rast=0 in allen Modi');
  await page.locator('#tool-snap').click(); await page.waitForTimeout(200);
  // Eigenschaften, die das Motiv nicht hat, fehlen (Leitfaden 5.2)
  await page.locator('#s-tool-add').click();
  await page.locator('#s-motiv [data-motif="square"]').click(); await page.waitForTimeout(200);
  check_(await page.locator('#s-mirror').isHidden() && await page.locator('#s-joint').isHidden(), 'Quadrat: „Gespiegelt“ und „Mit Fuge“ fehlen');
  await page.locator('#s-motiv [data-motif="flag"]').click(); await page.waitForTimeout(200);
  check_(await page.locator('#s-mirror').isVisible() && await page.locator('#s-joint').isHidden(), 'Fähnchen: „Gespiegelt“ da, „Mit Fuge“ fehlt');
  // Keine Schritte ohne Wirkung (Review PR #158): Klick zum Wählen bei Lagen ausserhalb der Zelle, dieselbe Farbe nochmals
  await open_('#m=structure&p=a488');
  await page.locator('#s-tool-shift').click();
  // ein Motiv, dessen Lage in der Vorgabe ausserhalb der Zelle liegt, an seinem Bild in der Zelle antippen
  const outside = preset('a488')?.basis.find((b) => b.p.some((v) => v < 0 || v >= 1));
  const posOutside = outside ? outside.p.map((v) => v - Math.floor(v)) : null;
  check_(posOutside !== null, 'a488 hat eine Lage ausserhalb der Zelle (Voraussetzung)');
  if (posOutside) { const t = await screen((posOutside as [number, number])); await page.mouse.click(t.x, t.y); await page.waitForTimeout(250); }
  check_((await text('#s-basis-title')).startsWith('Gewähltes Motiv'), `Klick wählt ein Motiv (${await text('#s-basis-title')})`);
  check_(await page.locator('#undo').isDisabled() && !(await urlState()).includes('basis='), 'Klick zum Wählen: kein Schritt, die Vorgabe bleibt');
  await open_('#m=design&g=p4gm&basis=flag,0,0.2,0.3,30');
  await page.locator('#s-tool-shift').click();
  const f1 = await screen([0.2, 0.3]); await page.mouse.click(f1.x, f1.y); await page.waitForTimeout(250);
  await page.locator('#s-farbe button[data-color="0"]').click(); await page.waitForTimeout(200);
  check_(await page.locator('#undo').isDisabled(), 'Dieselbe Farbe nochmals: kein Schritt');
  // Drehung per Tastatur trotz Einrasten
  await page.locator('#s-angle').focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  check_(await page.locator('#s-angle').inputValue() !== '30', `Drehung per Tastatur mit Einrasten (${await page.locator('#s-angle').inputValue()}°)`);
  // Export als Knopf mit Menü
  await page.locator('#m-share > summary').click();
  await page.locator('#export-b').click(); await page.waitForTimeout(150);
  check_(await page.locator('#export-b-menu [role="menuitem"]').count() === 3 && await page.locator('#export-b-menu').isVisible(), 'Export-Menü der Tafel B mit drei Einträgen');
  await page.keyboard.press('Escape');

  // 8. Bindungen (nächste Nachbarn) im Entwurf: Schalter, Linien zwischen Atomen, Adresse
  await open_('#m=design&g=p4mm&basis=atom,0,1/10,1/5,0');
  const bondsA = () => page.locator('#image-a path[stroke-width="1.6"]').count();
  check_(await page.locator('#e-bonds').isChecked() && await bondsA() === 1, 'Bindungen: standardmässig an, Linien zwischen den Atomen');
  await page.locator('#e-bonds').uncheck(); await page.waitForTimeout(200);
  check_(await bondsA() === 0 && (await urlState()).includes('bonds=0'), 'Bindungen aus: keine Linien, bind=0 in der Adresse');
  await page.reload(); await page.waitForTimeout(400);
  check_(!(await page.locator('#e-bonds').isChecked()), 'Bindungen aus überstehen das Neuladen');

  // 9. Regler der Motivgrösse: logarithmisch, Mitte = Geometrisches Mittel von 0,02 und 1
  await open_('#m=design&g=p4mm');
  await page.locator('#s-size').evaluate((el) => { (el as HTMLInputElement).value = '125'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(200);
  check_((await text('#s-size-out')) === '0,141', `Grösse: Reglermitte ergibt 0,141 (${await text('#s-size-out')})`);
  check_(await page.locator('#s-size').inputValue() === '125', 'Grösse: Regler bleibt stehen');

  // 10. Ziegel: Schalter „Mit Fuge“ (nur beim Ziegel wählbar), Adresse trägt „f“
  await open_('#m=design&g=p2mm&basis=brick,0,1/2,1/2,0,0.25');
  await page.locator('#s-tool-shift').click();
  const centre10 = await screen([0.5, 0.5]); await page.mouse.click(centre10.x, centre10.y); await page.waitForTimeout(250);
  check_(await page.locator('#s-joint').isVisible() && !(await page.locator('#s-joint').isChecked()), 'Ziegel gewählt: „Mit Fuge“ da, aus');
  await page.locator('#s-joint').check(); await page.waitForTimeout(250);
  check_((await urlState()).includes('brick,0,1/2,1/2,0,0.25,f'), 'Mit Fuge: „f“ in der Adresse');
  await page.locator('#s-motiv [data-motif="island"]').click(); await page.waitForTimeout(250);
  check_(await page.locator('#s-joint').isHidden() && !(await urlState()).includes(',f'), 'Anderes Motiv: Schalter fehlt, „f“ entfällt');

  // 11. Zoom und Verschieben (#162): Knöpfe, Mausrad um den Zeiger, Leertaste + Ziehen, Pfeiltasten, ins Leere ziehen,
  // Tafel B, Ruhe während einer Erklärung, Mitte nur im Speicher, zwei Finger
  /** Mitte eines Elements in Tafel A auf dem Bildschirm. */
  const posIn = (sel: string) => page.locator(`#image-a ${sel}`).first().evaluate((el) => { const b = el.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  const distance = (a: { x: number, y: number }, b: { x: number, y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
  await open_('#m=group&g=p4');
  await page.locator('#image-a').scrollIntoViewIfNeeded();
  await page.locator('#zoom-a-in').press('Enter'); await page.locator('#zoom-a-in').press('Enter'); await page.waitForTimeout(200);
  check_((await urlState()).includes('zoomA=1.563') && (await text('#zoom-a-value')) === '156 %', `Zoom: + zweimal ergibt 156 % (${await urlState()})`);
  await page.locator('#zoom-a-fit').press('Enter'); await page.waitForTimeout(200);
  check_(!(await urlState()).includes('zoomA') && await page.locator('#zoom-a-fit').isDisabled(), 'Zoom: Einpassen zeigt wieder die ganze Zeichnung');
  const o0 = await posIn('.initial');
  await page.mouse.move(o0.x, o0.y); await page.mouse.wheel(0, -400); await page.waitForTimeout(300);
  const o1 = await posIn('.initial');
  check_((await urlState()).includes('zoomA=') && distance(o0, o1) < 2, `Mausrad: vergrössert um den Zeiger (Objekt bleibt unter dem Zeiger, ${distance(o0, o1).toFixed(1)} px)`);
  const oBefore = await posIn('.initial');
  const fl = ((await page.locator('#image-a').boundingBox()) as { x: number, y: number, width: number, height: number });
  await page.mouse.move(fl.x + 100, fl.y + 100); await page.keyboard.down(' ');
  await page.mouse.down(); await page.mouse.move(fl.x + 160, fl.y + 140, { steps: 4 }); await page.mouse.up(); await page.keyboard.up(' ');
  await page.waitForTimeout(250);
  const oAfter = await posIn('.initial');
  check_(Math.abs(oAfter.x - oBefore.x - 60) < 3 && Math.abs(oAfter.y - oBefore.y - 40) < 3 && (await urlState()).includes('x=0.12'), `Leertaste + Ziehen verschiebt den Ausschnitt, nicht das Objekt (${(oAfter.x - oBefore.x).toFixed(0)}, ${(oAfter.y - oBefore.y).toFixed(0)})`);
  await page.locator('#image-a').focus(); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(250);
  const oLeft = await posIn('.initial');
  check_(oLeft.x - oAfter.x > 20 && Math.abs(oLeft.y - oAfter.y) < 2, 'Pfeiltaste verschiebt den Ausschnitt');
  await page.reload(); await page.waitForTimeout(400);
  const oNew = await posIn('.initial');
  check_(distance(oNew, oLeft) < 2 && !/centre|viewport/.test(await urlState()), 'Neu laden: gleicher Ausschnitt (Mitte im Speicher, nicht im Link)');
  await open_('#m=group&g=p4&zoomA=2&step=2');
  check_(await page.locator('#zoom-a-in').isDisabled() && (await text('#zoom-a-value')) === '100 %', 'Zoom ruht während „Schritt für Schritt“');
  await open_('#m=design&g=p4mm&basis=atom,0,1/10,1/5,0&zoomA=2');
  await page.locator('#s-tool-shift').click(); await page.waitForTimeout(250);
  const e0 = await posIn('.conv-cell');
  const ra = ((await page.locator('#image-a').boundingBox()) as { x: number, y: number, width: number, height: number });
  const empty = { x: ra.x + ra.width * 0.8, y: ra.y + ra.height * 0.8 }; // ohne Motiv (das Atom liegt bei 1/10, 1/5)
  await page.mouse.move(empty.x, empty.y); await page.mouse.down(); await page.mouse.move(empty.x - 50, empty.y + 30, { steps: 4 }); await page.mouse.up();
  await page.waitForTimeout(250);
  const e1 = await posIn('.conv-cell');
  check_(Math.abs(e1.x - e0.x + 50) < 3 && Math.abs(e1.y - e0.y - 30) < 3, `Entwurf: Ziehen ins Leere verschiebt den Ausschnitt (${(e1.x - e0.x).toFixed(0)}, ${(e1.y - e0.y).toFixed(0)})`);
  // Leertaste + Ziehen auch beim Zeichnen, wenn ein Knopf den Fokus hat (Review): verschiebt, zeichnet nicht
  await page.locator('#s-tool-draw').click(); await page.locator('#zoom-a-in').press('Enter'); await page.waitForTimeout(250);
  const s0 = await strokes(); const k0 = await posIn('.conv-cell');
  await page.mouse.move(empty.x, empty.y); await page.keyboard.down(' ');
  await page.mouse.down(); await page.mouse.move(empty.x + 40, empty.y - 20, { steps: 4 }); await page.mouse.up(); await page.keyboard.up(' ');
  await page.waitForTimeout(250);
  const k1 = await posIn('.conv-cell');
  check_(await strokes() === s0 && Math.abs(k1.x - k0.x - 40) < 3 && Math.abs(k1.y - k0.y + 20) < 3, `Zeichnen + Leertaste: verschiebt, kein Strich (${(k1.x - k0.x).toFixed(0)}, ${(k1.y - k0.y).toFixed(0)})`);
  await page.locator('#zoom-b-in').press('Enter'); await page.waitForTimeout(200);
  const b = ((await page.locator('#image-b').boundingBox()) as { x: number, y: number, width: number, height: number });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.wheel(0, -200); await page.waitForTimeout(250);
  const zb = Number((await urlState()).match(/zoomB=([\d.]+)/)?.[1]);
  check_(zb > 1.25 && !(await urlState()).includes('&zoom='), `Tafel B: + und Mausrad vergrössern das Muster (zoomB=${zb})`);
  check_(await page.locator('#v-zoom').count() === 0, 'Kein Regler „Vergrösserung“ mehr in der Seitenleiste');
  // zwei Finger auf Tafel A (Touch über CDP): auseinander = grösser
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
  check_(za > 1.8 && za < 2.2, `Zwei Finger: Abstand verdoppelt ergibt Zoom 2 (${za})`);
  await tctx.close();

  // 12. Erklärungen in Tafel A (#162): „Schritt für Schritt“, Aufbau und „Herkunft der Elemente“ schliessen sich aus
  // (Thomas, 13.11.2026); bei „Herkunft“ zeigt die Leiste Hinweis bzw. Element, Abspielen und ×
  await open_('#m=group&g=p4mm&build=2');
  /** Erklärung über das Menü in Tafel A wählen. */
  const explanation = async (id: string) => { await page.locator('#m-explanation > summary').click(); await page.locator(`#${id}`).click(); };
  await explanation('explain-derivation'); await page.waitForTimeout(250);
  const ah = await urlState();
  check_(ah.includes('derivation=1') && !ah.includes('buildUp='), 'Herkunft gewählt: Aufbau abgewählt');
  check_(await page.locator('#explain-derivation').getAttribute('aria-pressed') === 'true' && await page.locator('#explain-buildUp').getAttribute('aria-pressed') === 'false', 'Herkunft gewählt: nur ihr Knopf gedrückt');
  check_(await page.locator('#explain-bar').isVisible() && await page.locator('#explain-forward').isHidden() && await page.locator('#explain-play').isDisabled(), 'Herkunft ohne Element: Leiste mit Hinweis, ohne ◀ ▶, Abspielen gesperrt');
  await page.locator('#info [data-explain]').first().click(); await page.waitForTimeout(400);
  check_((await urlState()).includes('explain=') && (await text('#explain-snapshot')).startsWith('Herkunft:') && await page.locator('#explain-play').isEnabled(), 'Element gewählt: Leiste nennt es, Abspielen frei');
  await explanation('explain-step'); await page.waitForTimeout(250);
  const as = await urlState();
  check_(as.includes('step=1') && !as.includes('derivation=') && !as.includes('explain='), 'Schritt für Schritt gewählt: Herkunft und Element abgewählt');
  await page.locator('#explain-close').click(); await page.waitForTimeout(250);
  check_(await page.locator('#explain-bar').isHidden() && await page.evaluate(() => !!document.activeElement?.closest('#m-explanation')), '×: Leiste weg, Fokus auf dem Menü „Erklärung“');
  await explanation('explain-derivation'); await explanation('explain-derivation'); await page.waitForTimeout(250);
  check_(!(await urlState()).includes('derivation=') && await page.locator('#explain-bar').isHidden(), 'Zweiter Klick auf „Herkunft“ wählt ab');

  // 13. Fokus: Sperrt sich ein Knopf mit seiner eigenen Handlung, geht der Fokus auf den vorgesehenen freien
  // (Leitfaden Abschn. 5.4), auch wenn die Eingabetaste gehalten wird
  const focusEl = () => page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName || '');
  /** Knopf mit der Tastatur auslösen, bis er gesperrt ist, dann die Taste noch halten. */
  const focusAfter = async (hash: string, id: string, expected_: string, previous?: () => Promise<void>) => {
    await page.goto('about:blank'); // auch bei gleicher Adresse neu laden
    await open_(hash);
    if (previous) await previous();
    await page.locator(`#${id}`).focus();
    let n = 0;
    for (; n < 30 && await page.locator(`#${id}`).isEnabled(); n++) { await page.keyboard.down('Enter'); await page.waitForTimeout(40); }
    const afterwards = await urlState();
    for (let i = 0; i < 3; i++) { await page.keyboard.down('Enter'); await page.waitForTimeout(40); }
    await page.keyboard.up('Enter'); await page.waitForTimeout(200);
    check_(n > 0 && await page.locator(`#${id}`).isDisabled() && await focusEl() === expected_ && await urlState() === afterwards, `Fokus: ${id} gesperrt, weiter auf ${expected_} (${await focusEl()})`);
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

  // 14. Fokus: Verschwindet ein Knopf durch seine Handlung, geht der Fokus auf das, was an seiner Stelle weiterführt
  /** Kurzname des Elements mit dem Fokus. */
  const where_ = () => page.evaluate(() => {
    const a = document.activeElement;
    if (a?.matches('#sec-experiments > summary')) return 'Experimente';
    if (a?.matches('summary')) return a.parentElement?.id ?? 'summary';
    return a?.id || [...(a?.attributes ?? [])].map((x) => x.name).find((n) => n.startsWith('data-') && n !== 'data-tip') || a?.tagName || '';
  });
  /** Knopf mit gehaltener Eingabetaste auslösen. */
  const focusLost = async (hash: string, sel: string, expected_: string, was: string, previous?: () => Promise<void>) => {
    await page.goto('about:blank'); await open_(hash);
    if (previous) await previous();
    await page.locator(sel).first().focus();
    for (let i = 0; i < 4; i++) { await page.keyboard.down('Enter'); await page.waitForTimeout(60); }
    await page.keyboard.up('Enter'); await page.waitForTimeout(300);
    check_(await where_() === expected_, `Fokus: ${was}, weiter auf ${expected_} (${await where_()})`);
  };
  await focusLost('', '#intro-close', 'Experimente', '„Erste Schritte“ geschlossen', async () => {
    await page.evaluate(() => localStorage.clear()); await page.goto('about:blank'); await open_('');
  });
  await focusLost('#m=structure', '#s-next', 'tab-design', '„In ‚Muster entwerfen‘ weiterbearbeiten“');
  await focusLost('#m=structure', '#info [data-to-group]', 'tab-group', '„im Modus ‚Ebenengruppen‘ ansehen“');
  await focusLost('#m=group&g=p4mm&au=1', '[data-au-part="1"]', 'data-au-part', 'Bedingung gewählt');
  await focusLost('#m=group&g=p4mm&au=1', '[data-au-part-clear]', 'data-au-part', '„keine“ gewählt', async () => { await page.locator('[data-au-part]').first().click(); await page.waitForTimeout(200); });
  await focusLost('#m=group&g=p4mm&derivation=1', '#info [data-explain]', 'data-explain-close', 'Element der Liste gewählt');
  await focusLost('#m=group&g=p4mm&derivation=1', '#info [data-explain-close]', 'm-explanation', 'Erklärung geschlossen', async () => { await page.locator('#info [data-explain]').first().click(); await page.waitForTimeout(400); });
  await focusLost('#m=group&g=p4mm', '#explain-step', 'm-explanation', 'Erklärung im Menü gewählt', async () => { await page.locator('#m-explanation > summary').click(); });
  await focusLost('', '#m-einheiten [data-unit="2"]', 'm-units', 'Einheit gewählt', async () => { await page.locator('#m-units > summary').click(); });
  await focusLost('#m=group&g=p4&u=2', '#e-free', 'm-units', 'Einheit verlassen');

  // Tooltips aller sichtbaren Bedienelemente je Modus, auch ohne id (Leitfaden 5.3, fehlendeTooltips)
  for (const m of ['group', 'structure', 'design']) {
    await open_(`#m=${m}`);
    const missing = await missingTooltips(page);
    check_(missing.length === 0, `${m}: jedes Bedienelement hat einen Tooltip${missing.length ? ` (fehlt: ${missing.join(', ')})` : ''}`);
  }

  check_(console_.length === 0, `keine Fehler in der Konsole${console_.length ? `: ${console_.join(' | ')}` : ''}`);
} finally {
  await browser.close();
  srv.close();
}
if (error.length) { console.error(`${error.length} Prüfung(en) gescheitert`); process.exit(1); }
console.log('Alle Prüfungen bestanden');
