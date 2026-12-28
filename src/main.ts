// Control of the app: state, controls, drawing of the panels, key data.

// Fonts for the image export: the build inserts the address of the built file
import { initLanguage, searchWithoutLanguage, t } from 'crystallography-shared/js/language.ts';
import { initTheme, onThemeChange } from 'crystallography-shared/js/theme.ts';
import sans400 from 'crystallography-shared/fonts/ibm-plex-sans-latin-400-normal.woff2?url';
import sans400italic from 'crystallography-shared/fonts/ibm-plex-sans-latin-400-italic.woff2?url';
import sans600 from 'crystallography-shared/fonts/ibm-plex-sans-latin-600-normal.woff2?url';
import serif500 from 'crystallography-shared/fonts/source-serif-4-latin-500-normal.woff2?url';
import { initHelp, setTip } from 'crystallography-shared/js/help.ts';
import { setUpZoom } from './zoom.ts';
import { walkthroughCard } from 'crystallography-shared/js/walkthrough.ts';
import { offline, limitEnterKey, resetAllSettings, $, input_, button, section, element, elements, graphic, exportMenu, download, toClipboard } from 'crystallography-shared/js/page.ts';
import { TIPS, SECTIONS, LABELS, FIRST_STEPS, LATTICE_FIXED, FIG_TIPS } from './help-texts.ts';
import { EXPERIMENTS } from './help-data.ts';
import { CHAPTERS } from './quiz-chapters.ts';
import { experimentFromUrl } from 'crystallography-shared/js/help-page.ts';
import { VERSION } from './version.ts';
import { PLANE_GROUPS, planeGroup, SYSTEMS, BRAVAIS, ORIGIN } from './plane-groups.ts';
import { group as groupOf, pos, mod1, pointGroup, pointOnPosition } from './symmetry.ts';
import { panelA, panelB, OBJECT_OUTLINE, explaining, stepActs, rotSymbol, elementsInRange, visible, metric, startPlace, stepData, opNumber, degrees } from './drawing.ts';
import { derivation, elementKey, classKeys } from './derivation.ts';
import { explanationHTML, elementName } from './derivation-text.ts';
import { startState, hashOf, applyHash, FREE, LATTICE_START, LATTICE_RANGE, likePreset, fromStorage, storageState, introSeen } from './state.ts';
import { structureUI } from './structure-ui.ts';
import { setUpFrame, confirmTwice, diagramAlone, openUnasked } from './frame.ts';
import { setUpUnit } from './unit.ts';
import { aeHTML, coordHTML, opHTML, posHTML, symbolHTML, numberText, coordText, decimal, directionsLegend } from './text.ts';
import { stepHTML } from './steps.ts';
import { corePatterson } from './core.ts';
import { schoenfliesHTML, CONWAY, CONWAY_NOTE, PATTERSON_NOTE } from './symbols.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { Colors, View, Explanation, VisibleRotationPoint, VisibleLine } from './drawing.ts';
import type { Group } from './symmetry.ts';
import type { ToggleField } from './state.ts';
import type { ElementSpec } from './derivation-text.ts';

initLanguage(); // before everything that reads or sets texts of the page
initTheme();

// Elements of the page (index.html) through the checked helpers from packages/shared/js/page.ts ($, input_, button,
// element, elements, graphic)
const REPO = 'https://github.com/symcrys/plane-groups';
// Touch by the device used last (`data-pointer` from help.ts, guide 5.2), before the first input by the media query
const coarseMq = window.matchMedia('(pointer: coarse)');
const coarse = { get matches() { const g = document.documentElement.dataset.pointer; return g ? g === 'touch' : coarseMq.matches; } };

// ------------------------------------------------------------------ state
const STORAGE = 'plane-groups-appState';
let stored: unknown = null;
try { stored = JSON.parse(localStorage.getItem(STORAGE) || 'null'); } catch { /* go on without storage */ }
// Storage and link through the same checks (state.ts, shared guide §5.2)
const z = fromStorage(stored);
if (location.hash.length > 1) applyHash(z, location.hash); // the link takes precedence

let lastHash = '';
let hashActive = location.hash.length > 1;
let basisHash: string | null = null;
function store_() {
  try { localStorage.setItem(STORAGE, JSON.stringify(storageState(z))); } catch { /* ignore */ }
  try {
    const h = hashOf(z);
    if (basisHash === null) basisHash = h;
    if (!hashActive && h === basisHash) return; // opened without hash: only a change writes it
    hashActive = true;
    if (h !== lastHash) { lastHash = h; history.replaceState(null, '', location.pathname + location.search + h); }
  } catch { /* e.g. in embedded previews */ }
}
window.addEventListener('hashchange', () => { if (location.hash !== lastHash) location.reload(); });

// ------------------------------------------------------------------ colours
const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
const colors = (): Colors => ({
  paper: css('paper'), ink: css('ink'), muted: css('muted'), line: css('line'), field: css('field'), accent: css('accent'), accent2: css('accent2'),
  upper: css('upper'), crystal: css('crystal'), dir: [css('dir1'), css('dir2'), css('dir3')],
  fc3: css('fc3'), fc4: css('fc4'),
});

// ------------------------------------------------------------------ image export (always light)
let lightEl: HTMLSpanElement | null = null;
/** Colours of light mode even if the page is dark (image export always light, as in the stereo app). */
function lightColors(): Colors {
  if (!lightEl || !lightEl.isConnected) {
    lightEl = document.createElement('span');
    lightEl.className = 'theme-light';
    lightEl.hidden = true;
    document.body.appendChild(lightEl);
  }
  const s = getComputedStyle(lightEl);
  const g = (name: string) => s.getPropertyValue(`--${name}`).trim();
  return {
    paper: g('paper'), ink: g('ink'), muted: g('muted'), line: g('line'), field: g('field'), accent: g('accent'), accent2: g('accent2'),
    upper: g('upper'), crystal: g('crystal'), dir: [g('dir1'), g('dir2'), g('dir3')], fc3: g('fc3'), fc4: g('fc4'),
  };
}
/** Panel A or B as a standalone SVG in the light colours. */
function imageSVG(panel: string) {
  const f = lightColors();
  let content;
  if (z.mode !== 'group') content = sUI.image(f, panel);
  else content = panel === 'a' ? panelA(z.group, z, f, { phase }).svg : panelB(z.group, z, f).svg;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520" width="520" height="520">${content}</svg>`;
}
/** File name without extension, e.g. p4gm-symmetriegeruest or struktur-graphen-muster. */
function imageName(panel: string) {
  const was = z.mode === 'structure' ? `structure-${z.structure.preset && likePreset(z.structure) ? z.structure.preset : 'custom'}` : z.mode === 'design' ? `design-${z.design.group}` : z.group;
  const part = panel === 'b' ? 'pattern' : z.mode === 'structure' ? 'structure' : z.mode === 'design' ? 'design' : 'symmetryFramework';
  return `${was}-${part}`;
}
/** Fonts as data: URLs, so that they take effect in the rasterised SVG (an image loads no foreign files). */
let fontCss: Promise<string> | null = null;
function embeddedFonts(): Promise<string> {
  if (!fontCss) {
    const files = [['IBM Plex Sans', '400', 'normal', sans400], ['IBM Plex Sans', '400', 'italic', sans400italic],
      ['IBM Plex Sans', '600', 'normal', sans600], ['Source Serif 4', '500', 'normal', serif500]];
    fontCss = Promise.all(files.map(async ([fam, w, st, file]) => {
      const answer = await fetch(file);
      if (!answer.ok) throw new Error(t(`Schrift ${fam} ${w} ${st}: ${answer.status}`, `Font ${fam} ${w} ${st}: ${answer.status}`));
      const blob = await answer.blob();
      const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
      return `@font-face{font-family:'${fam}';font-style:${st};font-weight:${w};src:url(${url}) format('woff2');}`;
    })).then((x) => x.join('')).catch(() => {
      // continue without fonts (fallback fonts), a new attempt at the next export
      fontCss = null;
      return '';
    });
  }
  return fontCss;
}
/**
 * SVG text as PNG (2048 px). Create the text before the first await, so that the image shows the view at the click.
 */
async function imagePNG(svgText: string): Promise<Blob> {
  const px = 2048;
  const css = await embeddedFonts();
  const text = svgText.replace('width="520" height="520">', `width="${px}" height="${px}"><style>${css}</style>`);
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text); });
  const cv = document.createElement('canvas');
  cv.width = cv.height = px;
  (cv.getContext('2d') as CanvasRenderingContext2D).drawImage(img, 0, 0, px, px);
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error(t('PNG fehlgeschlagen', 'PNG failed')))), 'image/png'));
}
/** Export per panel as one button with a menu (packages/shared/js/page.ts, shared guide §4). The image is made on the
 * click, so that it shows the view at that moment. */
function exportButtons() {
  for (const panel of ['a', 'b']) {
    exportMenu(button(`export-${panel}`), [
      { text: t('Kopieren (PNG)', 'Copy (PNG)'), run: () => { const svg = imageSVG(panel); return toClipboard(() => imagePNG(svg)); }, success: t('Kopiert', 'Copied') },
      { text: t('SVG-Datei speichern', 'Save SVG file'), run: () => download(new Blob([imageSVG(panel)], { type: 'image/svg+xml' }), `${imageName(panel)}.svg`) },
      { text: t('PNG-Datei speichern', 'Save PNG file'), run: async () => { const svg = imageSVG(panel); const name = `${imageName(panel)}.png`; download(await imagePNG(svg), name); } },
    ]);
  }
}

// ------------------------------------------------------------------ choice of group
function buildSelection() {
  const systems = [...new Set(PLANE_GROUPS.map((g) => g.system))];
  $('picker').innerHTML = systems.map((sys) => t(`<div class="sysrow"><span class="sys">${SYSTEMS[sys].name}</span><div class="btns">${
    PLANE_GROUPS.filter((g) => g.system === sys).map((g) => `<button class="pgb" type="button" data-g="${g.symbol}" aria-pressed="false" data-tip="Nr. ${g.no}, Punktgruppe ${g.pointGroup}">${symbolHTML(g.symbol)}</button>`).join('')
  }</div></div>`, `<div class="sysrow"><span class="sys">${SYSTEMS[sys].name}</span><div class="btns">${
    PLANE_GROUPS.filter((g) => g.system === sys).map((g) => `<button class="pgb" type="button" data-g="${g.symbol}" aria-pressed="false" data-tip="No. ${g.no}, point group ${g.pointGroup}">${symbolHTML(g.symbol)}</button>`).join('')
  }</div></div>`)).join('');
}
function syncSelection() {
  elements('#picker .pgb').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === z.group)));
}

// ------------------------------------------------------------------ synchronise the controls
const systemNow = () => planeGroup(z.group).system;
/** “Origin of the elements” is in effect: chosen and with symmetry elements (without them it rests but stays chosen). */
const derivationActive = () => z.derivation && z.elements;
/** Reason if fill and zoom rest (calm in drawing.ts). */
const WHILE_EXPLAINING = t('solange „Schritt für Schritt“, der Aufbau oder „Herkunft der Elemente“ aktiv ist', 'while “Step by step”, the build-up or “Origin of the elements” is active');
/**
 * Explanations in panel A (#162, shared guide §5.1): choice of “step by step”, “build-up from generators” or “origin
 * of the elements” in the header, at most one (Thomas, 13.11.2026), the bar below the drawing. A chosen explanation
 * that cannot take effect at the moment stays chosen and rests; the bar names the reason (shared guide §5.2).
 */
function syncExplanation() {
  const g = groupOf(z.group);
  const maxS = derivation(g).maxDepth;
  if (z.buildUp > maxS) z.buildUp = maxS;
  const nSteps = g.order + 1; // N operations of the ITA list, then the lattice translations
  if (z.step > nSteps) z.step = nSteps;
  const stepReason = !z.object ? t('nur mit „Objekt“', 'only with “Object”') : '';
  const buildUpReason = !z.elements ? t('nur mit „Elemente“', 'only with “Elements”') : maxS === 0 ? t('p1 hat ausser den Translationen keine Symmetrieelemente', 'p1 has no symmetry elements other than the translations') : '';
  const derivationReason = !z.elements ? t('nur mit „Elemente“', 'only with “Elements”') : '';
  const ks = button('explain-step'); const ka = button('explain-buildUp'); const kh = button('explain-derivation');
  ks.setAttribute('aria-pressed', String(z.step > 0));
  ka.setAttribute('aria-pressed', String(z.buildUp > 0));
  kh.setAttribute('aria-pressed', String(z.derivation));
  // locked while not selectable; a chosen one stays free so that it can be deselected
  ks.disabled = !z.object && z.step === 0;
  ka.disabled = buildUpReason !== '' && z.buildUp === 0;
  kh.disabled = derivationReason !== '' && !z.derivation;
  // bar: state of the chosen explanation or the reason why it rests
  const bar_ = $('explain-bar');
  const active = z.mode === 'group' && (z.step > 0 || z.buildUp > 0 || z.derivation);
  bar_.hidden = !active;
  if (!active) return;
  const isStep = z.step > 0;
  const isDerivation = z.derivation;
  const reason = isDerivation ? derivationReason : isStep ? stepReason : buildUpReason;
  const name = isDerivation ? t('Herkunft der Elemente', 'Origin of the elements') : isStep ? t('Schritt für Schritt', 'Step by step') : t('Aufbau aus Erzeugenden', 'Build from generators');
  // “Origin of the elements”: note or the chosen element, play repeats its sequence (choice of Thomas)
  button('explain-back').hidden = isDerivation;
  button('explain-forward').hidden = isDerivation;
  button('explain-play').hidden = !isStep && !isDerivation;
  let snapshot;
  if (reason) snapshot = `${name}: ${reason}`;
  else if (isDerivation) {
    const e = z.explain ? derivation(g).elements.get(z.explain) : undefined;
    snapshot = e ? t(`Herkunft: ${elementName(e.element)}`, `Origin: ${elementName(e.element)}`)
      : t('<span class="only-fine">Element anklicken: woher es kommt</span><span class="only-coarse">Element antippen: woher es kommt</span>', '<span class="only-fine">Click an element: where it comes from</span><span class="only-coarse">Tap an element: where it comes from</span>');
  } else if (isStep) {
    const sd = stepData(g, startPlace(z.point, z.cells), z.step);
    const was = sd.translations ? t('die Gittertranslationen', 'the lattice translations') : sd.k === 1 ? t('die Identität', 'the identity') : t(`Operation (${opNumber(sd.images[sd.images.length - 1])})`, `operation (${opNumber(sd.images[sd.images.length - 1])})`);
    snapshot = t(`Schritt <b>${z.step}</b> von ${nSteps}<span class="explain-was">: ${was}</span>`, `Step <b>${z.step}</b> of ${nSteps}<span class="explain-was">: ${was}</span>`);
  } else snapshot = t(`Schritt <b>${z.buildUp}</b> von ${maxS}<span class="explain-was">: ${z.buildUp === 1 ? 'die Erzeugenden' : 'neue Elemente hervorgehoben'}</span>`, `Step <b>${z.buildUp}</b> of ${maxS}<span class="explain-was">: ${z.buildUp === 1 ? 'the generators' : 'new elements highlighted'}</span>`);
  $('explain-snapshot').innerHTML = snapshot;
  if (isDerivation) { button('explain-play').disabled = !!reason || !z.explain; return; }
  const end = isStep ? nSteps : maxS;
  const level = isStep ? z.step : z.buildUp;
  button('explain-back').disabled = !!reason || level <= 1;
  button('explain-forward').disabled = !!reason || level >= end;
  button('explain-play').disabled = !!reason;
}

function syncControls() {
  input_('opt-elements').checked = z.elements;
  input_('opt-object').checked = z.object;
  input_('opt-au').checked = z.au;
  input_('opt-cells').checked = z.cells === 2;
  // Snapping: switch in panel A for all modes (#130); in “plane groups” it rests without object (reason in the legend)
  $('tool-snap').setAttribute('aria-pressed', String(z.snap));
  button('tool-snap').disabled = z.mode === 'group' && !z.object;
  input_('opt-orbit').checked = z.orbit;
  input_('opt-orbit').disabled = !z.object;
  element('#row-orbit .why').textContent = z.object ? '' : t('nur mit „Objekt“', 'only with “Object”');
  elements('#seg-form button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.form === z.form)));
  input_('v-colors').checked = z.colors;
  syncExplanation();
  document.body.classList.toggle('derivation', derivationActive());
  // Explanations (step by step, build-up, origin of the elements): the zoom of panel A rests and comes back on leaving
  const calm = zoomIdle();
  zoom?.reconcile();
  // Fill: takes effect where there is a group; in “lattice and basis” the determined one, thus none without basis, in
  // the design the chosen one
  const determined = z.mode !== 'group' ? sUI.determined() : null;
  const fillReason = z.mode !== 'group' ? (determined ? '' : t('nur mit bestimmter Ebenengruppe (die Basis ist leer)', 'only with a determined plane group (the basis is empty)')) : calm ? t(`ruht, ${WHILE_EXPLAINING}`, `paused ${WHILE_EXPLAINING}`) : '';
  input_('opt-fill').checked = z.aeFill;
  input_('opt-fill').disabled = fillReason !== '';
  element('#row-fill .why').textContent = fillReason;
  input_('v-pattern-el').checked = z.patternElements;
  input_('v-wallpaper').checked = z.wallpaper;
  input_('v-pattern-el').disabled = z.wallpaper;
  element('#row-pattern-el .why').textContent = z.wallpaper ? t('nicht bei „Tapete“', 'not with “Wallpaper”') : '';
  // object
  const p = z.point.map(mod1);
  for (const [k, i] of ([['x', 0], ['y', 1]] as [string, number][])) {
    input_(`obj-${k}`).value = String(p[i]);
    input_(`obj-${k}`).disabled = !z.object;
    $(`obj-${k}-out`).textContent = numberText(p[i]);
  }
  input_('obj-size').value = String(z.objectSize);
  input_('obj-size').disabled = !z.object;
  $('obj-size-out').textContent = `${decimal(z.objectSize, 2)} ×`;
  $('obj-why').textContent = z.object ? '' : t('Nur mit „Objekt“.', 'Only with “Object”.');
  button('reset-object').disabled = !z.object;
  // Lattice: the free parameters of the system, in the range LATTICE_RANGE
  const sys = systemNow();
  const latticeP = z.lattice[sys];
  for (const k of (['ba', 'gamma'] as ('ba' | 'gamma')[])) {
    const [lo, hi] = LATTICE_RANGE[k];
    input_(`lat-${k}`).min = String(lo); input_(`lat-${k}`).max = String(hi);
    input_(`lat-${k}`).value = String(latticeP[k]);
    input_(`lat-${k}`).disabled = !FREE[sys].includes(k);
    $(`lat-${k}-out`).textContent = k === 'ba' ? decimal(latticeP.ba, 2) : `${decimal(latticeP.gamma, 1)}°`;
  }
  // below locked sliders only the reason in a half sentence, the explanation in the ⓘ (shared guide §5.2, #162)
  $('lat-why').innerHTML = LATTICE_FIXED[sys];
  button('reset-lattice').disabled = FREE[sys].length === 0;
}

// ------------------------------------------------------------------ drawing
let viewA: View | null = null;
/** Scale of the object in panel A (panelA, objectScale), for the hit when dragging. */
let scaleObjectA = 1;
/** Zoom of panel A rests: in “plane groups” during an explanation (calm in drawing.ts). */
const zoomIdle = () => z.mode === 'group' && explaining(z);
/** View of panel A that stays put while dragging the object until you let go. */
let fixedA: View | null = null;
/** Panel A of the group; centre of the section from z.viewport, otherwise the object. */
function panelANow(f: Colors) {
  const a = panelA(z.group, z, f, { phase, centre: z.viewport.group, fixed: drag ? fixedA : null });
  scaleObjectA = a.scaleObject;
  return a;
}
/** Zoom and pan of the panels (zoom.ts), set up in init(). */
let zoom: ReturnType<typeof setUpZoom> | null = null;
/** Width / height of the field of panel B: not square in full screen and enlarged, the pattern fills it. */
let fieldB = 1;
const sUI = structureUI({ z, colors: colors, update: () => update(), svgPoint: (e) => svgPoint(e), coarse, fieldB: () => fieldB });
new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  if (!width || !height) return;
  const field = Math.round((width / height) * 100) / 100;
  if (field !== fieldB) { fieldB = field; update(); }
}).observe(graphic('image-b'));
// the list of operations is laid out for the width of its card (joinHalves)
let opsWidth = 0;
new ResizeObserver(([entry]) => {
  const width = Math.round(entry.contentRect.width);
  // 0 while hidden, where nothing can be measured: lay out again as soon as it shows
  const changed = width && width !== opsWidth;
  opsWidth = width;
  if (changed) update();
}).observe($('card-ops'));
let explanation: Explanation | null = null;
let phase = 3;
/** Name of panel A per mode, with the operation by keyboard (zoom.ts). */
const NAME_A = { group: t('Symmetriegerüst der Elementarzelle', 'Symmetry diagram of the unit cell'), structure: t('Struktur: gegebene und konventionelle Zelle', 'Structure: given and conventional cell'), design: t('Entwurf in der Elementarzelle', 'Design in the unit cell') };
function draw() {
  graphic('image-a').setAttribute('aria-label', t(`${NAME_A[z.mode]}; mit Zoom verschieben die Pfeiltasten den Ausschnitt, + und − zoomen`, `${NAME_A[z.mode]}; when zoomed, the arrow keys move the view, + and − zoom`));
  if (z.mode !== 'group') { viewA = null; $('sub-a').textContent = z.mode === 'structure' ? t('gegebene und konventionelle Zelle', 'given and conventional cell') : t('Elementarzelle', 'unit cell'); sUI.draw(); return; }
  const f = colors();
  const a = panelANow(f);
  viewA = a.view;
  explanation = a.explanation;
  // unknown element (e.g. from an old link): discard and synchronise the controls again, which would otherwise still
  // count it as a running explanation (fill and zoom rest)
  if (z.explain && derivationActive() && !explanation) { z.explain = null; update(); }
  graphic('image-a').innerHTML = a.svg;
  const b = panelB(z.group, z, f, { field: fieldB });
  graphic('image-b').setAttribute('viewBox', b.viewBox);
  graphic('image-b').innerHTML = b.svg;
  $('sub-a').textContent = ''; // “2 × 2” next to it says how many cells are shown
  legend(f);
  keyData();
}

function legend(f: Colors) {
  const g = groupOf(z.group);
  const sys = g.data.system;
  const items = [];
  const el = elementsInRange(g, 1);
  const color = (pos: number) => (z.colors ? f.dir[pos - 1] : f.ink);
  if (z.elements) {
    const orders = [...new Set(el.rotationPoints.map((d) => d.n))].sort();
    for (const n of orders) items.push(t(`<span class="lg"><svg class="sym-icon" width="22" height="22" viewBox="0 0 22 22">${rotSymbol(n, [11, 11], color(1), f.paper)}</svg>${n}-zähliger Drehpunkt</span>`, `<span class="lg"><svg class="sym-icon" width="22" height="22" viewBox="0 0 22 22">${rotSymbol(n, [11, 11], color(1), f.paper)}</svg>${n}-fold rotation point</span>`));
    const kinds = new Set(el.lines.map((l) => l.kind));
    const line = (dash: boolean) => `<svg width="24" height="10" viewBox="0 0 24 10"><line x1="1" y1="5" x2="23" y2="5" stroke="${f.ink}" stroke-width="${dash ? 2 : 2.8}" ${dash ? 'stroke-dasharray="6 4"' : 'stroke-linecap="round"'}/></svg>`;
    if (kinds.has('mirror')) items.push(t(`<span class="lg">${line(false)}Spiegellinie</span>`, `<span class="lg">${line(false)}mirror line</span>`));
    if (kinds.has('glide')) items.push(t(`<span class="lg">${line(true)}Gleitspiegellinie</span>`, `<span class="lg">${line(true)}glide line</span>`));
    if (z.colors) items.push(...directionsLegend(sys, el.lines, f));
  }
  if (z.object) {
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.upper}"></i>gleiche Händigkeit</span>`, `<span class="lg"><i class="sw" style="background:${f.upper}"></i>same handedness</span>`));
    if (g.all.some((o) => o.R[0][0] * o.R[1][1] - o.R[0][1] * o.R[1][0] < 0)) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent2}"></i>Spiegelbild</span>`, `<span class="lg"><i class="sw" style="background:${f.accent2}"></i>mirror image</span>`));
  }
  if (z.object) {
    items.push(t(`<span class="lg"><svg width="20" height="20" viewBox="-10 -10 20 20"><circle r="8" fill="none" stroke="${f.accent}" stroke-width="1.6" stroke-dasharray="2.6 2.2"/></svg>Ausgangsobjekt</span>`, `<span class="lg"><svg width="20" height="20" viewBox="-10 -10 20 20"><circle r="8" fill="none" stroke="${f.accent}" stroke-width="1.6" stroke-dasharray="2.6 2.2"/></svg>original object</span>`));
  }
  if (z.au) items.push(t(`<span class="lg"><i class="sw" style="background:${f.crystal}"></i>asymmetrische Einheit</span>`, `<span class="lg"><i class="sw" style="background:${f.crystal}"></i>asymmetric unit</span>`));
  if (!z.object && z.aeFill) {
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.upper}"></i>gleiche Händigkeit</span>`, `<span class="lg"><i class="sw" style="background:${f.upper}"></i>same handedness</span>`));
    if (groupOf(z.group).all.some((o) => o.R[0][0] * o.R[1][1] - o.R[0][1] * o.R[1][0] < 0)) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent2}"></i>Spiegelbild</span>`, `<span class="lg"><i class="sw" style="background:${f.accent2}"></i>mirror image</span>`));
  }
  if (stepActs(z)) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent}"></i>aktuelle Operation; (n): Nummer in der Liste der Symmetrieoperationen</span>`, `<span class="lg"><i class="sw" style="background:${f.accent}"></i>current operation; (n): number in the list of symmetry operations</span>`));
  if (z.aeParts?.length) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent2};opacity:0.45"></i>gewählte Bedingungen erfüllt</span>`, `<span class="lg"><i class="sw" style="background:${f.accent2};opacity:0.45"></i>selected conditions fulfilled</span>`));
  if (z.elements && z.buildUp > 0) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent2};opacity:0.5"></i>neu in Schritt ${z.buildUp}</span>`, `<span class="lg"><i class="sw" style="background:${f.accent2};opacity:0.5"></i>new in step ${z.buildUp}</span>`));
  if (explanation?.kind === 'copy') {
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.fc3}"></i>V, Vorbild</span>`, `<span class="lg"><i class="sw" style="background:${f.fc3}"></i>V, model</span>`));
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.fc4}"></i>t, Gittertranslation</span>`, `<span class="lg"><i class="sw" style="background:${f.fc4}"></i>t, lattice translation</span>`));
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent}"></i>Element von C</span>`, `<span class="lg"><i class="sw" style="background:${f.accent}"></i>element of C</span>`));
  } else if (explanation) {
    if (!explanation.generators) items.push(t(`<span class="lg"><i class="sw" style="background:${f.fc3}"></i>B, zuerst</span>`, `<span class="lg"><i class="sw" style="background:${f.fc3}"></i>B, first</span>`));
    items.push(`<span class="lg"><i class="sw" style="background:${f.fc4}"></i>${explanation.generators ? 'C' : t('A, dann', 'A, then')}</span>`);
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent}"></i>Element von C</span>`, `<span class="lg"><i class="sw" style="background:${f.accent}"></i>element of C</span>`));
  }
  // the locked buttons show that fill and zoom rest; the menu of the asymmetric unit names the reason for “fill”
  if (!z.object) items.push(t(`<span class="lg hint">Einrasten${z.step > 0 ? '' : ' und „Schritt für Schritt“'} nur mit „Objekt“</span>`, `<span class="lg hint">Snapping${z.step > 0 ? '' : ' and “Step by step”'} only with “Object”</span>`));
  // reason of locked explanations that are not chosen (chosen ones name it in the bar; shared guide §5.2)
  if (!z.elements) {
    const locked = [z.buildUp > 0 ? '' : t('„Aufbau aus Erzeugenden“', '“Build from generators”'), z.derivation ? '' : t('„Herkunft der Elemente“', '“Origin of the elements”')].filter(Boolean);
    if (locked.length) items.push(t(`<span class="lg hint">${locked.join(' und ')} nur mit „Elemente“</span>`, `<span class="lg hint">${locked.join(' and ')} only with “Elements”</span>`));
  }
  else if (derivation(groupOf(z.group)).maxDepth === 0 && z.buildUp === 0) items.push(t('<span class="lg hint">„Aufbau aus Erzeugenden“: p1 hat ausser den Translationen keine Symmetrieelemente</span>', '<span class="lg hint">“Build from generators”: p1 has no symmetry elements other than the translations</span>'));
  // with “origin of the elements” the bar below the drawing says what a click does
  if (!derivationActive() && z.object) items.push(t(`<span class="lg hint"><span class="only-fine">Objekt ziehen oder Stelle anklicken</span><span class="only-coarse">Objekt ziehen oder Stelle antippen</span></span>`, `<span class="lg hint"><span class="only-fine">Drag the object or click a position</span><span class="only-coarse">Drag the object or tap a position</span></span>`));
  $('legend').innerHTML = items.join('');
}

// ------------------------------------------------------------------ key data

/** Origin as HTML: text from ORIGIN (the symbols m and g italic after a space, not the g in an ordinary word) or
 * position. */
const originHTML = (u: string) => (ORIGIN[u] ? ORIGIN[u].replace(/ ([mg])\b/g, ' <i>$1</i>') : `${t('auf', 'on')} ${posHTML(u)}`);
/** Conditions of the asymmetric unit as buttons: panel A shows where they are fulfilled. */
function aeConditions(g: Group) {
  const parts = g.aeConditions.map((b) => b.text);
  const choice = z.aeParts ?? [];
  const buttons = parts.map((part, i) => t(`<button type="button" class="auPart" data-au-part="${i}" aria-pressed="${choice.includes(i)}" data-tip="Zeigen, wo diese Bedingung erfüllt ist.">${aeHTML(part)}</button>`, `<button type="button" class="auPart" data-au-part="${i}" aria-pressed="${choice.includes(i)}" data-tip="Show where this condition is fulfilled.">${aeHTML(part)}</button>`)).join('<span class="sep">;</span> ');
  const note_ = !choice.length
    ? t('Bedingung antippen: Das Symmetriegerüst zeigt, wo sie erfüllt ist.', 'Tap a condition: the symmetry diagram shows where it is fulfilled.')
    : choice.length === parts.length
      ? t('Alle Bedingungen zusammen: Das ist die asymmetrische Einheit.', 'All conditions together: that is the asymmetric unit.')
      : t(`Schattiert: wo ${choice.length === 1 ? 'diese Bedingung' : 'diese Bedingungen zusammen'} erfüllt ${choice.length === 1 ? 'ist' : 'sind'}. Weitere antippen, bis alle gewählt sind.`, `Shaded: where ${choice.length === 1 ? 'this condition is' : 'these conditions together are'} fulfilled${choice.length === 1 ? '' : ''}. Tap further ones until all are selected.`);
  return `<span class="auParts">${buttons}</span><span class="note auNote">${note_}${choice.length ? t(' <button type="button" class="linkbtn" data-au-part-clear data-tip="Auswahl der Bedingungen aufheben.">keine</button>', ' <button type="button" class="linkbtn" data-au-part-clear data-tip="Clear the selected conditions.">none</button>') : ''}</span>`;
}

/** Where the focus goes in the key data if the remembered button is missing after redrawing. */
const FOCUS_FALLBACK: Record<string, string[]> = {
  'data-au-part-clear': ['#content [data-au-part]'], 'data-explain': ['#content [data-explain-close]'],
  // on the phone panel A can be hidden with the menu “Explanation”
  'data-explain-close': ['#explain-derivation', '#m-explanation > summary', '#content [data-explain]'],
};
/**
 * Remember the focus in the key data (via the data attributes of the button) so that it survives a redraw: selectors
 * of the button and of its replacement.
 */
function rememberFocus(): string[] {
  const a = document.activeElement;
  if (!a || !$('content').contains(a)) return [];
  for (const attr of ['data-phase', 'data-play', 'data-explain-close', 'data-explain', 'data-wy', 'data-au-part', 'data-au-part-clear']) {
    if (a.hasAttribute(attr)) return [`#content [${attr}${a.getAttribute(attr) ? `="${CSS.escape(a.getAttribute(attr) as string)}"` : ''}]`, ...(FOCUS_FALLBACK[attr] ?? [])];
  }
  return [];
}

function keyData() {
  const g = groupOf(z.group);
  const d = g.data;
  const pg = pointGroup(g);
  const l = pos(g, z.point);
  const centred = g.centr.length > 1;
  // position of the object
  const p = l.point;
  const coord = coordText(p);
  const fg = [t('keiner', 'none'), t('einer', 'one'), t('zwei', 'two')][l.degreesOfFreedom];
  // what the chosen symbol of the object shows on a special position
  const onSpecial = z.form === 'comma'
    ? t('. Der Kreis (mit Komma für das Spiegelbild) steht für ein Objekt ohne eigene Symmetrie; darum liegen hier Bilder aufeinander.', '. The circle (with a comma for the mirror image) stands for an object without symmetry of its own; so its images lie on top of one another here.')
    : t('; das Fähnchen hat keine, darum überlagert es sich mit seinen Bildern.', '; the flag has none, so it overlaps with its images.');
  const posBox = !z.object ? '' : l.general
    ? t(`<div class="posBox"><strong>Allgemeine Lage ${g.wyckoff[0].n}<span class="wy">${l.letter}</span></strong>, Objekt bei ${coord}
      <p>Keine Operation ausser der Identität hält das Objekt fest (Lagesymmetrie 1). Deshalb erscheint es ${l.multiplicity}-mal je Elementarzelle, so oft wie die Gruppe Operationen je Zelle hat.</p></div>`, `<div class="posBox"><strong>General position ${g.wyckoff[0].n}<span class="wy">${l.letter}</span></strong>, object at ${coord}
      <p>No operation other than the identity leaves the object in place (site symmetry 1). That is why it appears ${l.multiplicity} times per unit cell, as often as the group has operations per cell.</p></div>`)
    : t(`<div class="posBox"><strong>Spezielle Lage ${l.multiplicity}<span class="wy">${l.letter}</span>, Lagesymmetrie ${posHTML(l.symbol)}</strong>, Objekt bei ${coord}
      <p>Das Objekt liegt auf einem Symmetrieelement. ${g.order / l.multiplicity} der ${g.order} Operationen je Zelle halten es fest; deshalb fallen je ${g.order / l.multiplicity} Bilder zusammen, und es bleiben ${g.order}/${g.order / l.multiplicity} = ${l.multiplicity} Stellen je Zelle. Freie Parameter: ${fg}. Ein Objekt, das hier sitzen soll, muss selbst mindestens die Symmetrie ${posHTML(l.symbol)} haben${onSpecial}</p></div>`, `<div class="posBox"><strong>Special position ${l.multiplicity}<span class="wy">${l.letter}</span>, site symmetry ${posHTML(l.symbol)}</strong>, object at ${coord}
      <p>The object lies on a symmetry element. ${g.order / l.multiplicity} of the ${g.order} operations per cell leave it in place; so ${g.order / l.multiplicity} images coincide at a time, and ${g.order}/${g.order / l.multiplicity} = ${l.multiplicity} sites per cell remain. Free parameters: ${fg}. An object that is to sit here must itself have at least the symmetry ${posHTML(l.symbol)}${onSpecial}</p></div>`);
  // operations
  // step by step: box and the line of the current operation
  const stepOn = stepActs(z);
  const sd = stepOn ? stepData(g, startPlace(z.point, z.cells), z.step) : null;
  const current = sd && !sd.translations ? sd.k - 1 : -1;
  const stepBox = sd ? `<div class="explainBox stepBox" id="stepBox">${stepHTML(g, sd, l, z.form)}</div>` : '';
  // build-up from generators: explanation of the step (the bar below panel A steps through, #162)
  const maxBuildUp = derivation(g).maxDepth;
  const buildUpBox = z.buildUp > 0 && z.elements && maxBuildUp > 0 ? t(`<div class="explainBox" id="buildUpBox"><h3>Aufbau aus Erzeugenden, Schritt ${z.buildUp} von ${maxBuildUp}</h3><p>${z.buildUp === 1
    ? `Die Erzeugenden nach den International Tables (${g.generatorNo.map((i) => `(${i})`).join(', ')}) mit ihren Kopien durch das Gitter.`
    : 'Neu hinzugekommen sind die hervorgehobenen Elemente. Sie folgen aus Verknüpfungen mit den Elementen der früheren Schritte; „Herkunft der Elemente“ zeigt, aus welchen.'}</p></div>`, `<div class="explainBox" id="buildUpBox"><h3>Build from generators, step ${z.buildUp} of ${maxBuildUp}</h3><p>${z.buildUp === 1
    ? `The generators as in the International Tables (${g.generatorNo.map((i) => `(${i})`).join(', ')}) with their copies by the lattice.`
    : 'The highlighted elements are new. They follow from combinations with the elements of the earlier steps; “Origin of the elements” shows from which ones.'}</p></div>`) : '';
  const coordinates = g.wyckoff[0].coord; // general position: where operation (n) takes the point (x, y)
  const opsRows = (texts: string[], z0?: string, offset_: number = 0) => coordinates.map((k, i) => `<tr${i + offset_ === current ? ' class="active"' : ''}><td class="num">(${i + 1})</td><td>${opHTML(texts[i])}</td><td class="effect">${coordHTML('x,y')} → ${coordHTML(k)}${z0 ? ` + (${z0})` : ''}</td></tr>`).join('');
  const opsTable = (rows: string) => t(`<div class="tabwrap"><table class="itatab"><thead><tr><th>Nr.</th><th>Operation</th><th>Wirkung auf einen Punkt</th></tr></thead><tbody>${rows}</tbody></table></div>`, `<div class="tabwrap"><table class="itatab"><thead><tr><th>No.</th><th>Operation</th><th>Effect on a point</th></tr></thead><tbody>${rows}</tbody></table></div>`);
  const ops = opsRows(g.opsText);
  // long lists are in two columns: with a centred cell one per block, otherwise half each
  const rows = ops.split('</tr>').filter(Boolean).map((r) => `${r}</tr>`);
  const columns = centred
    ? [t(`<tr class="centering"><td colspan="3">für (0, 0)+</td></tr>${ops}`, `<tr class="centering"><td colspan="3">for (0, 0)+</td></tr>${ops}`), t(`<tr class="centering"><td colspan="3">für (½, ½)+</td></tr>${opsRows((g.centrText as string[]), '½, ½', coordinates.length)}`, `<tr class="centering"><td colspan="3">for (½, ½)+</td></tr>${opsRows((g.centrText as string[]), '½, ½', coordinates.length)}`)]
    : rows.length > 4 ? [rows.slice(0, Math.ceil(rows.length / 2)).join(''), rows.slice(Math.ceil(rows.length / 2)).join('')] : [ops];
  const opsTab = columns.length > 1 ? `<div class="pair">${columns.map(opsTable).join('')}</div>` : opsTable(columns[0]);
  // Wyckoff positions
  // Each row lists equivalent points. In the general position (first row) only the identity leaves the first one in
  // place, so pair (n) belongs to operation (n) and is numbered as in the International Tables.
  const numbered = (coord: string[]) => coord.map((c, i) => `<span><span class="opno">(${i + 1})</span> ${coordHTML(c)}</span>`).join('');
  const wyRows = g.wyckoff.map((w, row) => {
    return `<tr${w.b === l.letter && z.object ? ' class="active"' : ''}><td class="num">${w.n} <span class="wy">${w.b}</span></td><td>${posHTML(w.sym)}</td>
      <td><div class="coords">${row ? w.coord.map(coordHTML).join('') : numbered(w.coord)}</div></td>
      <td><button class="place" type="button" data-wy="${w.b}" ${z.object ? '' : 'disabled'} data-tip="${t('Objekt auf diese Lage setzen.', 'Put the object at this position.')}">${t('setzen', 'set')}</button></td></tr>`;
  }).join('');
  const wyTab = t(`<div class="tabwrap"><table class="itatab"><thead><tr><th>Lage</th><th>Lagesymmetrie</th><th>Koordinaten äquivalenter Punkte${centred ? ' (0, 0)+ (½, ½)+' : ''}</th><th></th></tr></thead><tbody>${wyRows}</tbody></table></div>`, `<div class="tabwrap"><table class="itatab"><thead><tr><th>Position</th><th>Site symmetry</th><th>Coordinates of equivalent points${centred ? ' (0, 0)+ (½, ½)+' : ''}</th><th></th></tr></thead><tbody>${wyRows}</tbody></table></div>`);
  const focusEl = rememberFocus();
  $('info').innerHTML = t(`
    <div class="info-head">
      <div class="hm-big">${symbolHTML(d.symbol)}</div>
      <div class="hm-meta"><span>Ebenengruppe Nr. ${d.no} · ${SYSTEMS[d.system].name}</span></div>
    </div>
    ${explanation ? `<div class="explainBox" id="explainBox">${explanationHTML(g, explanation, metric(z.lattice[d.system]), phase, z.form)}</div>`
    : derivationActive() ? `<div class="explainBox" id="explainBox"><h3>Herkunft der Elemente</h3><p>Ein Symmetrieelement im Symmetriegerüst oder hier wählen: Es erscheint, aus welchen zwei Operationen es folgt.</p>${elementList(g)}</div>` : ''}
    ${stepBox}${buildUpBox}
    ${explanation ? '' : posBox}
    <dl class="facts pairs">
      <div><dt>Vollständiges Symbol</dt><dd>${symbolHTML(d.lang)}</dd></div>
      <div><dt>Kristallsystem</dt><dd>${SYSTEMS[d.system].name}</dd></div>
      <div><dt>Bravais-Gitter</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Punktgruppe</dt><dd>${symbolHTML(d.pointGroup)} <span class="muted" title="Schoenflies-Symbol der Punktgruppe">(${schoenfliesHTML(d.pointGroup)})</span></dd></div>
      <div><dt><a class="notes-term" href="notes.html#ita-page">Patterson-Symmetrie</a></dt><dd title="${PATTERSON_NOTE}">${symbolHTML(corePatterson(d.symbol))}</dd></div>
      <div><dt><a class="notes-term" href="notes.html#conway">Signatur nach Conway</a></dt><dd title="${CONWAY_NOTE}">${CONWAY[d.symbol]}</dd></div>
      <div><dt>Operationen je Zelle</dt><dd class="num">${g.order}</dd></div>
      <div><dt>Ursprung</dt><dd>${originHTML(d.origin)}</dd></div>
      <div class="wide"><dt>Asymmetrische Einheit</dt><dd>${aeConditions(g)}</dd></div>
    </dl>
    <details class="explain"><summary>Erläuterungen</summary>
      <p class="note">Aufbau wie eine Seite in den International Tables for Crystallography, Vol. A, Part 6. Koordinaten in Bruchteilen von <i>a</i> und <i>b</i>; <span class="ov"><i>x</i></span> steht für −<i>x</i>. Die Lagesymmetrie ist orientiert: Die erste Stelle nennt die Drehung, die zweite und dritte die Spiegellinien, deren Normale in der jeweiligen Blickrichtung liegt; ein Punkt heisst „keine“.</p>
      <p class="note">Die Liste der Symmetrieoperationen nennt zu jeder Nummer die Operation und ihre Wirkung auf einen Punkt: Operation (<i>n</i>) bringt <i>x</i>, <i>y</i> auf das <i>n</i>-te Koordinatenpaar der allgemeinen Lage${centred ? ', im zweiten Block zusätzlich um (½, ½) verschoben' : ''}.</p>
      <p class="note">Jede Zeile der Wyckoff-Lagen nennt die Koordinaten äquivalenter Punkte: Die Operationen der Lagesymmetrie lassen den ersten Punkt fest, die übrigen führen ihn auf die anderen Punkte der Zeile; Verschiebungen um die Zellvektoren zählen dabei nicht. In der allgemeinen Lage lässt ihn nur die Identität fest.${centred ? ' In dieser zentrierten Zelle steht jeder genannte Punkt auch für den um (½, ½) verschobenen.' : ''}</p>
      <p class="note">Die Patterson-Symmetrie ist die Symmetrie der Patterson-Funktion, anschaulich der Karte aller Abstandsvektoren zwischen den Atomen; sie ist wichtig für die Beugung und die Strukturbestimmung. Man erhält sie aus der Ebenengruppe, indem man in deren Symbol <i>g</i> durch <i>m</i> ersetzt und, falls er fehlt, den 2-zähligen Drehpunkt hinzunimmt; das Gitter bleibt (aus <i>p</i>2<i>gg</i> wird so <i>p</i>2<i>mm</i>, aus <i>p</i>3 wird <i>p</i>6). Gleitspiegellinien, die zwischen den Spiegellinien ohnehin entstehen, etwa in <i>c</i>2<i>mm</i>, bleiben (International Tables, Vol. A (2006), Abschn. 2.2.5).</p>
      <p class="note">Punktgruppe ${symbolHTML(d.pointGroup)} (${pg.order} Operationen): die Operationen ohne ihren Translationsanteil. Die 10 Punktgruppen der Ebene entsprechen den 10 polaren Punktgruppen im Raum: Drehachsen stehen senkrecht auf der Ebene, Spiegelebenen enthalten ihre Normale.</p>
      <p class="note">In Klammern hinter der Punktgruppe steht ihr Symbol nach Schoenflies (für die Ebenengruppen selbst geben die International Tables keines an). Die Signatur nach Conway (Orbifold-Symbol, Conway, Burgiel und Goodman-Strauss, <i>The Symmetries of Things</i>) beschreibt dieselbe Symmetrie mit vier Merkmalen: * steht für Spiegellinien, Ziffern vor dem * für Drehpunkte, die auf keiner Spiegellinie liegen, Ziffern nach einem * für Schnittpunkte von Spiegellinien (Zahl der Linien), × dafür, dass man eine spiegelbildliche Kopie erreicht, ohne eine Spiegellinie zu überqueren, und o dafür, dass es nur Translationen gibt.</p>
    </details>`, `
    <div class="info-head">
      <div class="hm-big">${symbolHTML(d.symbol)}</div>
      <div class="hm-meta"><span>Plane group No. ${d.no} · ${SYSTEMS[d.system].name}</span></div>
    </div>
    ${explanation ? `<div class="explainBox" id="explainBox">${explanationHTML(g, explanation, metric(z.lattice[d.system]), phase, z.form)}</div>`
    : derivationActive() ? `<div class="explainBox" id="explainBox"><h3>Origin of the elements</h3><p>Choose a symmetry element in the symmetry diagram or here: it shows from which two operations it follows.</p>${elementList(g)}</div>` : ''}
    ${stepBox}${buildUpBox}
    ${explanation ? '' : posBox}
    <dl class="facts pairs">
      <div><dt>Full symbol</dt><dd>${symbolHTML(d.lang)}</dd></div>
      <div><dt>Crystal system</dt><dd>${SYSTEMS[d.system].name}</dd></div>
      <div><dt>Bravais lattice</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Point group</dt><dd>${symbolHTML(d.pointGroup)} <span class="muted" title="Schoenflies symbol of the point group">(${schoenfliesHTML(d.pointGroup)})</span></dd></div>
      <div><dt><a class="notes-term" href="notes.html#ita-page">Patterson symmetry</a></dt><dd title="${PATTERSON_NOTE}">${symbolHTML(corePatterson(d.symbol))}</dd></div>
      <div><dt><a class="notes-term" href="notes.html#conway">Conway signature</a></dt><dd title="${CONWAY_NOTE}">${CONWAY[d.symbol]}</dd></div>
      <div><dt>Operations per cell</dt><dd class="num">${g.order}</dd></div>
      <div><dt>Origin</dt><dd>${originHTML(d.origin)}</dd></div>
      <div class="wide"><dt>Asymmetric unit</dt><dd>${aeConditions(g)}</dd></div>
    </dl>
    <details class="explain"><summary>Explanations</summary>
      <p class="note">Laid out like a page of the International Tables for Crystallography, Vol. A, Part 6. Coordinates in fractions of <i>a</i> and <i>b</i>; <span class="ov"><i>x</i></span> stands for −<i>x</i>. The site symmetry is oriented: the first position gives the rotation, the second and third the mirror lines whose normal lies along the respective viewing direction; a dot means “none”.</p>
      <p class="note">The list of symmetry operations gives for each number the operation and its effect on a point: operation (<i>n</i>) takes <i>x</i>, <i>y</i> to the <i>n</i>-th coordinate pair of the general position${centred ? ', in the second block additionally shifted by (½, ½)' : ''}.</p>
      <p class="note">Each row of the Wyckoff positions gives the coordinates of equivalent points: the operations of the site symmetry leave the first point in place, the others take it to the other points of the row; shifts by the cell vectors do not count. In the general position only the identity leaves it in place.${centred ? ' In this centred cell each listed point also stands for the one shifted by (½, ½).' : ''}</p>
      <p class="note">The Patterson symmetry is the symmetry of the Patterson function, in plain words of the map of all distance vectors between the atoms; it matters for diffraction and structure determination. It follows from the plane group by replacing <i>g</i> with <i>m</i> in its symbol and by adding the 2-fold rotation point if it is missing; the lattice stays the same (<i>p</i>2<i>gg</i> gives <i>p</i>2<i>mm</i>, <i>p</i>3 gives <i>p</i>6). Glide lines that arise between the mirror lines anyway, as in <i>c</i>2<i>mm</i>, remain (International Tables, Vol. A (2006), sec. 2.2.5).</p>
      <p class="note">Point group ${symbolHTML(d.pointGroup)} (${pg.order} operations): the operations without their translation parts. The 10 point groups of the plane correspond to the 10 polar point groups in space: rotation axes are perpendicular to the plane, mirror planes contain its normal.</p>
      <p class="note">The symbol in brackets after the point group is its Schoenflies symbol (for the plane groups themselves the International Tables give none). The Conway signature (orbifold symbol; Conway, Burgiel and Goodman-Strauss, <i>The Symmetries of Things</i>) describes the same symmetry with four features: * stands for mirror lines, digits before the * for rotation points that lie on no mirror line, digits after a * for intersections of mirror lines (number of lines), × for the fact that a mirror-image copy is reached without crossing a mirror line, and o for the fact that there are only translations.</p>
    </details>`);
  // the list is briefly shorter while it is made (joinHalves): keep the place to which it was scrolled
  const box = scrollBox($('card-ops')), at = box.scrollTop;
  $('card-ops').innerHTML = t(`<h2>Symmetrieoperationen</h2>${opsTab}
    <p class="note">Erzeugende: ${g.generatorNo.length ? g.generatorNo.map((i) => `(${i})`).join(', ') : 'nur'} ${g.generatorNo.length ? 'und die' : 'die'} Gittertranslationen <i>t</i>(1, 0), <i>t</i>(0, 1)${centred ? ' sowie <i>t</i>(½, ½)' : ''}.</p>`, `<h2>Symmetry operations</h2>${opsTab}
    <p class="note">Generators: ${g.generatorNo.length ? g.generatorNo.map((i) => `(${i})`).join(', ') : 'only'} ${g.generatorNo.length ? 'and the' : 'the'} lattice translations <i>t</i>(1, 0), <i>t</i>(0, 1)${centred ? ' as well as <i>t</i>(½, ½)' : ''}.</p>`);
  $('card-positions').innerHTML = t(`<h2>Lagen (Wyckoff-Lagen)</h2>${wyTab}`, `<h2>Positions (Wyckoff positions)</h2>${wyTab}`);
  joinHalves($('card-ops'));
  box.scrollTop = at;
  focusOn(focusEl.map((sel) => document.querySelector(sel)));
  if (current >= 0) showRow($('card-ops'));
}

/** Where the two halves of the list do not fit side by side, make them one table with one head. */
function joinHalves(card: HTMLElement) {
  const [a, b] = card.querySelectorAll('.pair table');
  if (!b || b.getBoundingClientRect().right <= card.querySelector('.pair')!.getBoundingClientRect().right + 0.5) return;
  a.querySelector('tbody')!.append(...b.querySelector('tbody')!.rows);
  b.closest('.tabwrap')!.remove();
}

/** What scrolls a card: itself, in a unit the field around it. */
const scrollBox = (card: HTMLElement) => card.closest<HTMLElement>('#e-data-content') ?? card;

/** Scroll the card, not the page, until its highlighted row is visible: the list can be longer than the card. */
function showRow(card: HTMLElement) {
  const row = card.querySelector('tr.active');
  if (!row?.getClientRects().length) return; // none, or in a hidden card
  const box = scrollBox(card);
  const r = row.getBoundingClientRect(), c = box.getBoundingClientRect();
  const top = c.top + row.closest('table')!.tHead!.offsetHeight; // the column heads stay above the rows
  if (r.bottom > c.bottom) box.scrollTop += r.bottom - c.bottom;
  else if (r.top < top) box.scrollTop -= top - r.top;
}

// ------------------------------------------------------------------ set and drag object
function setPoint(p: Vec2, { snapping = z.snap && z.object, tolerancePx = coarse.matches ? 14 : 9 }: { snapping?: boolean, tolerancePx?: number } = {}) {
  let q = p;
  if (snapping && viewA) {
    const M = metric(z.lattice[systemNow()]);
    const shorter = Math.min(Math.hypot(...M.a), Math.hypot(...M.b));
    const tol = tolerancePx / (viewA.s * shorter);
    const l = pos(groupOf(z.group), p, tol);
    // snapped point in the same cell as p
    q = [l.point[0] + Math.round(p[0] - l.point[0]), l.point[1] + Math.round(p[1] - l.point[1])];
  }
  const n = z.cells;
  z.point = (q.map((v) => Math.min(Math.max(v, 0), n - 1e-9)) as Vec2);
  update();
}

/**
 * Image point (viewBox of a panel, without specification panel A) below the pointer.
 */
function svgPoint(e: { clientX: number, clientY: number }, svg: SVGSVGElement = graphic('image-a')): Vec2 {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const q = pt.matrixTransform((svg.getScreenCTM() as DOMMatrix).inverse());
  return [q.x, q.y];
}
function nearObject(e: TouchEvent | MouseEvent) {
  if (!z.object || !viewA) return false;
  const q = viewA.toImage(startPlace(z.point, z.cells));
  const t = (e as TouchEvent).touches;
  const s = svgPoint(t ? t[0] : (e as MouseEvent));
  const w = graphic('image-a').getBoundingClientRect().width;
  const r = coarse.matches ? Math.max(24, 26 * (520 / (w || 520))) : 22;
  // near the foot or on the object (fixed in the lattice, often much larger than the circle around the foot)
  const [x0, y0, x1, y1] = OBJECT_OUTLINE; const dx = (s[0] - q[0]) / scaleObjectA; const dy = (s[1] - q[1]) / scaleObjectA;
  return Math.hypot(s[0] - q[0], s[1] - q[1]) < r || (dx >= x0 && dx <= x1 && dy >= y0 && dy <= y1);
}
/** The elements visible in panel A (drawing.ts), with the current step in the build-up. */
const visibleElements = (g: Group, n: number = z.cells) => visible(g, n, z.buildUp);

/** Choose the element below the pointer (rotation points before lines), otherwise cancel the selection. */
function selectElement(e: PointerEvent) {
  if (!viewA) return;
  const s = svgPoint(e);
  const g = groupOf(z.group);
  const el = visibleElements(g);
  const w = graphic('image-a').getBoundingClientRect().width || 520;
  const r = (coarse.matches ? 22 : 12) * (520 / w);
  let best: { dist: number, el: VisibleRotationPoint | VisibleLine } | null = null;
  for (const d of el.rotationPoints) {
    const q = viewA.toImage(d.point);
    const dist = Math.hypot(s[0] - q[0], s[1] - q[1]);
    if (dist < r * 1.2 && (!best || dist < best.dist)) best = { dist, el: d };
  }
  if (!best) {
    for (const l of el.lines) {
      const [p, q] = l.segment.map(viewA.toImage);
      const vx = q[0] - p[0]; const vy = q[1] - p[1]; const ll = vx * vx + vy * vy;
      const t = Math.max(0, Math.min(1, ((s[0] - p[0]) * vx + (s[1] - p[1]) * vy) / ll));
      const dist = Math.hypot(s[0] - p[0] - t * vx, s[1] - p[1] - t * vy);
      if (dist < r && (!best || dist < best.dist)) best = { dist, el: l };
    }
  }
  z.explain = best ? elementKey(best.el) : null;
  if (z.explain) { stopSteps(); play(); } else update();
}

/** Buttons for the visible elements of the cell, one per class modulo lattice (also for the keyboard). */
function elementList(g: Group) {
  const el = visibleElements(g, 1);
  const seen = new Set();
  const buttons = [];
  // at a rotation point every visible order (in the build-up e.g. 3 and 2 at the same point)
  const single = el.rotationPoints.flatMap((d) => (d.orders ?? [d.n]).map((n) => ({ ...d, n })));
  for (const e of [...single, ...el.lines]) {
    const k = classKeys(g, e);
    if (seen.has(k)) continue;
    seen.add(k);
    const d: ElementSpec = 'direction' in e ? { type: e.kind, point: e.point, direction: e.direction } : { type: 'rot', n: e.n, point: e.point };
    buttons.push(`<li><button class="linkbtn" type="button" data-explain="${elementKey(e)}">${elementName(d)}</button></li>`);
  }
  return `<ul class="elemList">${buttons.join('')}</ul>`;
}

/** Show the steps of the explanation one after another (0 → 3). */
let walkthrough: ReturnType<typeof setTimeout> | undefined;
/** Play step by step: all operations one after another, the lattice translations last. */
let stepWalkthrough: ReturnType<typeof setTimeout> | undefined;
function stopSteps() { clearTimeout(stepWalkthrough); stepWalkthrough = undefined; }
function playSteps() {
  stopSteps();
  z.step = 1;
  update();
  const ende = groupOf(z.group).order + 1;
  const next_ = () => {
    // if “step by step” rests in the meantime (object off) or is deselected, do not go on counting invisibly
    if (z.step === 0 || z.step >= ende || !stepActs(z)) { stepWalkthrough = undefined; return; }
    z.step += 1;
    update();
    stepWalkthrough = setTimeout(next_, z.step === ende - 1 ? 1500 : 1100);
  };
  stepWalkthrough = setTimeout(next_, 1100);
}

function play() {
  clearTimeout(walkthrough);
  phase = 0;
  update();
  const next_ = () => {
    if (phase >= 3 || !z.explain) return;
    phase += 1;
    update();
    walkthrough = setTimeout(next_, 1100);
  };
  walkthrough = setTimeout(next_, 900);
}

let drag = false, moved = false;
/** While dragging: foot of the object minus pointer (image points), so that the object does not jump to the pointer. */
let offset_: Vec2 = [0, 0];
let start: Vec2 | null = null;

function setUpPointer() {
  const svg = graphic('image-a');
  svg.addEventListener('touchstart', (e) => {
    if (z.mode !== 'group') { sUI.touchstart(e); return; }
    if (nearObject(e)) e.preventDefault();
  }, { passive: false });
  svg.addEventListener('pointerdown', (e) => {
    moved = false;
    // second finger: zoom (zoom.ts); space + drag: pan
    if (!e.isPrimary || zoom?.gesture()) return;
    if (zoom?.spaceKey() && zoom.beginMove(e)) return;
    if (z.mode !== 'group') { if (sUI.down(e) === 'empty') zoom?.beginMove(e); return; }
    if (derivationActive()) { selectElement(e); return; }
    if (!z.object) return;
    start = [e.clientX, e.clientY];
    if (e.pointerType === 'mouse' || nearObject(e)) {
      drag = true; fixedA = viewA;
      svg.setPointerCapture(e.pointerId);
      const sp = svgPoint(e); const foot = (viewA as View).toImage(startPlace(z.point, z.cells));
      const nearby = nearObject(e);
      offset_ = nearby ? [foot[0] - sp[0], foot[1] - sp[1]] : [0, 0];
      if (!nearby) setPoint((viewA as View).fromImage(sp));
    }
  });
  svg.addEventListener('pointermove', (e) => {
    if (zoom?.dragMove(e)) return;
    if (zoom?.gesture()) return;
    if (sUI.move(e)) return;
    if (!drag) return;
    const s0 = (start as Vec2); // set while dragging
    if (!moved && Math.hypot(e.clientX - s0[0], e.clientY - s0[1]) < 3) return;
    moved = true;
    const sp = svgPoint(e);
    setPoint((viewA as View).fromImage([sp[0] + offset_[0], sp[1] + offset_[1]]));
  });
  // redraw after dragging: with zoom the section follows the released object (without own centre)
  const releaseAll = (e: PointerEvent) => {
    if (zoom?.endMove(e)) return;
    const was = drag; drag = false; fixedA = null; sUI.up();
    if (was && z.zoomA > 1) update();
  };
  svg.addEventListener('pointerup', releaseAll);
  svg.addEventListener('pointercancel', releaseAll);
  // touch: a tap puts the object at the place
  svg.addEventListener('click', (e) => {
    if (z.mode !== 'group' || (derivationActive()) || !z.object || (e as PointerEvent).pointerType === 'mouse' || moved || drag) return;
    const p = (viewA as View).fromImage(svgPoint(e));
    if (p.every((v) => v >= -0.02 && v <= z.cells + 0.02)) setPoint(p);
  });
}

// ------------------------------------------------------------------ procedure
let planned = false;
/** Show the first steps of the active mode if it is new (set in init). */
let syncIntro = () => {};
/** view of the units (set up after the start). */
let unit: ReturnType<typeof setUpUnit> | null = null;

/**
 * Buttons that can lock themselves with their own action, and where the focus then goes: to the first free, visible
 * one of the list (shared guide §5.4). Chosen explicitly so that “delete all” never inherits the focus.
 */
const FOCUS_NEXT: Record<string, string[]> = {
  'zoom-a-in': ['zoom-a-out'], 'zoom-a-out': ['zoom-a-in'], 'zoom-a-fit': ['zoom-a-in'],
  'zoom-b-in': ['zoom-b-out'], 'zoom-b-out': ['zoom-b-in'], 'zoom-b-fit': ['zoom-b-in'],
  'explain-forward': ['explain-back', 'explain-close'], 'explain-back': ['explain-forward', 'explain-close'],
  'e-forward': ['e-back'], 'e-back': ['e-forward'],
  's-remove': ['undo'], 'motifs-remove': ['undo'], 'strokes-remove': ['undo'],
  undo: ['s-tool-shift'], 's-tool-erase': ['s-tool-shift'], 's-reset': ['s-preset'],
};

/** focus on the first free, visible element of the list. */
function focusOn(goals: (Element | null)[]) {
  for (const target_ of goals) {
    if (!(target_ instanceof HTMLElement || target_ instanceof SVGElement) || target_.matches(':disabled') || !target_.getClientRects().length) continue;
    target_.focus({ preventScroll: true });
    // in a closed menu an element has dimensions but does not take the focus: then the next one
    if (document.activeElement === target_) return;
  }
}

/** targets for a button from FOCUS_NEXT. */
const continueFrom = (id: string) => (FOCUS_NEXT[id] ?? []).map((i) => document.getElementById(i));

/** if f has locked the button with the focus, the focus moves on (FOCUS_NEXT) instead of falling to <body> */
function withFocus(f: () => void) {
  const a = document.activeElement;
  f();
  if (a instanceof HTMLButtonElement && a.disabled) focusOn(continueFrom(a.id));
}

function update() {
  withFocus(() => { unit?.reconcile(); syncControls(); sUI.reconcile(); });
  diagramAlone(z.mode === 'group' && !document.body.classList.contains('in-unit') && explaining(z), coarse.matches); // in a unit the text lies in its own box
  syncIntro();
  if (planned) return;
  planned = true;
  requestAnimationFrame(() => {
    planned = false;
    syncSelection();
    draw();
    store_();
  });
}

function setWyckoff(b: string) {
  z.point = pointOnPosition(groupOf(z.group), b, z.point);
  update();
}

function bindToggle(id: string, field: ToggleField) {
  $(id).addEventListener('change', () => { z[field] = input_(id).checked; update(); });
}

function init() {
  buildSelection();
  sUI.init();
  exportButtons();
  $('picker').addEventListener('click', (e) => {
    const b = ((e.target as Element).closest('.pgb') as HTMLElement | null);
    if (!b) return;
    if (z.group !== b.dataset.g) { z.explain = null; z.aeParts = []; stopSteps(); if (z.step > 0) z.step = 1; } // play counts with the number of steps of the old group
    z.group = (b.dataset.g as string); // every button carries data-g
    update();
  });
  bindToggle('opt-elements', 'elements');
  bindToggle('opt-object', 'object');
  bindToggle('opt-au', 'au');
  bindToggle('opt-orbit', 'orbit');
  bindToggle('v-colors', 'colors');
  bindToggle('v-pattern-el', 'patternElements');
  bindToggle('v-wallpaper', 'wallpaper');
  $('opt-cells').addEventListener('change', () => {
    z.cells = input_('opt-cells').checked ? 2 : 1;
    if (z.cells === 1) z.point = (z.point.map(mod1) as Vec2);
    update();
  });
  elements('#seg-form button').forEach((b) => b.addEventListener('click', () => { z.form = (b.dataset.form as string); update(); }));
  for (const [k, i] of ([['x', 0], ['y', 1]] as [string, number][])) {
    $(`obj-${k}`).addEventListener('input', () => {
      const p: Vec2 = [...z.point]; p[i] = Number(input_(`obj-${k}`).value);
      setPoint(p, { snapping: false });
    });
  }
  $('reset-object').addEventListener('click', () => { z.point = startState().point; z.objectSize = 1; update(); });
  $('obj-size').addEventListener('input', () => { z.objectSize = Number(input_('obj-size').value); update(); });
  for (const k of (['ba', 'gamma'] as ('ba' | 'gamma')[])) {
    $(`lat-${k}`).addEventListener('input', () => {
      const v = Number(input_(`lat-${k}`).value);
      z.lattice[systemNow()][k] = degrees(v); // degrees() only marks
      update();
    });
  }
  // reset: start metric of the system
  $('reset-lattice').addEventListener('click', () => { const s = systemNow(); z.lattice[s] = { ...LATTICE_START[s] }; update(); });
  // Delete all entries “plane-groups-…” in storage except those of the quiz, reload without hash (shared guide §5.2)
  confirmTwice(button('reset-all'), () => t('Alles löschen?', 'Delete all?'), () => resetAllSettings('plane-groups'));
  // key data and the cards below
  $('content').addEventListener('click', (e) => {
    const target_ = (e.target as Element);
    /** button or link of the key data in which the click was. */
    const nextEntry = (sel: string) => (target_.closest(sel) as HTMLElement | null);
    // key data “lattice and basis”: open the found group in mode “plane groups”
    const eg = nextEntry('[data-to-group]');
    if (eg) {
      z.mode = 'group'; z.group = (eg.dataset.toGroup as string); z.explain = null; z.aeParts = []; z.step = 0;
      update(); window.scrollTo({ top: 0 });
      focusOn([$('tab-group'), document.getElementById('image-a')]); // the button has disappeared with the key data
      return;
    }
    const b = nextEntry('.place');
    if (b) setWyckoff((b.dataset.wy as string));
    const at = nextEntry('[data-au-part]');
    if (at) {
      const i = Number(at.dataset.auPart); const choice = new Set(z.aeParts ?? []);
      if (choice.has(i)) choice.delete(i); else choice.add(i);
      z.aeParts = [...choice].sort((u, v) => u - v);
      update();
    }
    if (nextEntry('[data-au-part-clear]')) { z.aeParts = []; update(); }
    const ph = nextEntry('[data-phase]');
    if (ph) { clearTimeout(walkthrough); phase = Number(ph.dataset.phase); update(); }
    if (nextEntry('[data-play]')) play();
    if (nextEntry('[data-explain-close]')) { clearTimeout(walkthrough); z.explain = null; phase = 3; update(); }
    const choice = nextEntry('[data-explain]');
    if (choice) { z.explain = (choice.dataset.explain as string); stopSteps(); play(); }
  });
  $('opt-fill').addEventListener('change', () => { z.aeFill = input_('opt-fill').checked; update(); });
  // explanations in panel A (#162): at most one, a second click deselects
  /** All explanations off, also the chosen element and running sequences. */
  const explanationsOff = () => { stopSteps(); clearTimeout(walkthrough); phase = 3; z.step = 0; z.buildUp = 0; z.derivation = false; z.explain = null; };
  $('explain-step').addEventListener('click', () => { const an = z.step === 0; explanationsOff(); if (an) z.step = 1; update(); });
  $('explain-buildUp').addEventListener('click', () => { const an = z.buildUp === 0; explanationsOff(); if (an) z.buildUp = 1; update(); });
  $('explain-derivation').addEventListener('click', () => { const an = !z.derivation; explanationsOff(); z.derivation = an; update(); });
  /** @param d change the step of the chosen explanation by d */
  const explainStep = (d: number) => {
    stopSteps();
    if (z.step > 0) z.step = Math.min(groupOf(z.group).order + 1, Math.max(1, z.step + d));
    else if (z.buildUp > 0) z.buildUp = Math.min(derivation(groupOf(z.group)).maxDepth, Math.max(1, z.buildUp + d));
    update();
  };
  $('explain-back').addEventListener('click', () => explainStep(-1));
  $('explain-forward').addEventListener('click', () => explainStep(1));
  $('explain-play').addEventListener('click', () => { if (z.derivation) play(); else playSteps(); });
  // ×: the bar disappears, the focus goes to the menu “Explanation” (the choice in it is closed)
  $('explain-close').addEventListener('click', () => {
    explanationsOff(); update();
    focusOn([document.querySelector('#m-explanation > summary'), document.getElementById('image-a')]);
  });
  setUpPointer();
  zoom = setUpZoom({ z, viewA: () => (z.mode === 'group' ? viewA : sUI.viewA()), paused: zoomIdle, update, svgPoint });
  // phone: one panel at the top, switch
  const showPanel = (fig: string) => {
    document.body.dataset.fig = fig;
    elements('.figswitch button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.fig === fig)));
  };
  elements('.figswitch button').forEach((b) => b.addEventListener('click', () => showPanel(b.dataset.fig ?? 'a')));
  // First steps per mode: at the first visit of a mode, can be clicked away; not for the mode in which a link opens the
  // app (for the session, not stored). Stored: the modes seen (introSeen in state.ts). “?” leads to the help page
  // (help.html), where they are a guide.
  const INTRO = 'plane-groups-intro';
  let seen: Set<string> = new Set();
  try { seen = introSeen(localStorage.getItem(INTRO)); } catch { /* go on without storage */ }
  const viaLink: Set<string> = new Set(location.hash.length > 1 ? [z.mode] : []);
  /** Are there first steps for the mode? (“Design a pattern” gets them with 4c.) */
  const hasIntro = () => FIRST_STEPS.some((a) => a.mode === z.mode);
  const intro = (an: boolean) => {
    const show = an && !z.unit; // in a unit the unit itself guides
    $('intro').hidden = !show; if (!show) firstSteps.list(); else if (window.matchMedia('(min-width: 720px)').matches) openUnasked(section('m-practise'));
  };
  const closeIntro = () => {
    const withFocusInside = $('intro').contains(document.activeElement);
    intro(false);
    // the card is gone, below it the experiments begin
    if (withFocusInside) focusOn([document.querySelector('#sec-experiments > summary'), document.querySelector('#m-practise > summary')]);
    seen.add(z.mode);
    try { localStorage.setItem(INTRO, [...seen].join(',')); } catch { /* go on without storage */ }
  };
  let introMode: string | null = location.hash.length > 1 ? z.mode : null;
  // First steps (short, on the operation) and experiments (own section) with the same mechanics
  // (packages/shared/js/walkthrough.ts): actions set the state via the link address; on the phone the app then shows
  // the panel with the symmetry framework or the structure
  // Actions from experiments, notes and questions: the shown unit stays.
  const applyTo = (h: string) => { const e = z.unit; applyHash(z, h); z.unit = e; showPanel('a'); update(); };
  const urlState = () => hashOf(z);
  const notesUrl = (anchor: string) => `notes.html#${anchor}`;
  const acts = {
    add: () => { sUI.setTool('add'); showPanel('a'); update(); },
    experiments: () => { section('m-practise').open = true; const d = section('sec-experiments'); d.open = true; d.scrollIntoView({ block: 'nearest' }); },
  };
  const firstSteps = walkthroughCard($('walkthrough'), FIRST_STEPS, { applyTo, urlState, acts, notesUrl, list: false, onCompletion: () => closeIntro() });
  // order according to the chapters of the notes (EXPERIMENTS in src/help-data.ts, the same on the help page), grouped
  // by CHAPTERS
  const experiments = walkthroughCard($('experiments'), EXPERIMENTS, { applyTo, urlState, acts, notesUrl, storage: 'plane-groups-experiments', chapter: CHAPTERS });
  firstSteps.mode(z.mode); experiments.mode(z.mode);
  syncIntro = () => {
    if (z.mode === introMode) return;
    introMode = z.mode;
    firstSteps.mode(z.mode); experiments.mode(z.mode);
    intro(hasIntro() && !seen.has(z.mode) && !viaLink.has(z.mode));
  };
  $('intro-close').addEventListener('click', closeIntro);
  // From the help page: “Try in the app” starts an experiment (index.html?experiment=<id>#…)
  // (switch to the mode of the experiment and close the first steps, which would otherwise appear at the same time
  // without a hash)
  experimentFromUrl(experiments, EXPERIMENTS, {
    selectMode: (m) => { if (m === 'group' || m === 'structure' || m === 'design') { z.mode = m; update(); } },
    closeFirstSteps: () => intro(false),
    open_: acts.experiments,
  });
  let copyBack = 0;
  $('copy-link').addEventListener('click', async () => {
    const url = location.origin + location.pathname + searchWithoutLanguage(location.search) + hashOf(z);
    let done = true;
    try { await navigator.clipboard.writeText(url); } catch { done = false; } // also without a clipboard
    $('copy-link').textContent = $('copy-status').textContent = done ? t('Kopiert', 'Copied') : t('Nicht möglich', 'Not possible');
    window.clearTimeout(copyBack);
    copyBack = window.setTimeout(() => { $('copy-link').textContent = t('Link kopieren', 'Copy link'); $('copy-status').textContent = ''; }, 1600);
  });
  setUpFrame(update);
  unit = setUpUnit({ z, applyTo, urlState, acts, update: () => update() });
  initHelp({ tips: TIPS, sections: SECTIONS, labels: LABELS, helpMode: () => z.mode });
  for (const b of elements('.figswitch button')) { const t = FIG_TIPS[(b.dataset.fig as 'a' | 'b')]; if (t) setTip(b, t); }
  // draw at once, not only in the next frame: the print snapshot does not wait for it
  onThemeChange(() => { update(); draw(); });
  $('app-version').innerHTML = `<a href="${REPO}">Version ${VERSION}</a>`;
  update();
}

init();
limitEnterKey();
offline({ local: true, reloadPage: true });
