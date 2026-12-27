// Steuerung der App: Zustand, Bedienelemente, Zeichnen der Tafeln, Kenndaten.

// Schriften für den Bildexport: Der Build setzt die Adresse der gebauten Datei ein
import { initLanguage, searchWithoutLanguage, t } from 'crystallography-shared/js/language.ts';
import sans400 from 'crystallography-shared/fonts/ibm-plex-sans-latin-400-normal.woff2?url';
import sans400kursiv from 'crystallography-shared/fonts/ibm-plex-sans-latin-400-italic.woff2?url';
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
import { setUpFrame } from './frame.ts';
import { setUpUnit } from './unit.ts';
import { aeHTML, coordHTML, opHTML, posHTML, symbolHTML, numberText, coordText, decimal, directionsLegend } from './text.ts';
import { stereoLink, stereoNote } from './references.ts';
import { stepHTML } from './steps.ts';
import { schoenfliesHTML, CONWAY, CONWAY_NOTE } from './symbols.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { Colors, View, Explanation, VisibleRotationPoint, VisibleLine } from './drawing.ts';
import type { Group } from './symmetry.ts';
import type { ToggleField } from './state.ts';
import type { ElementSpec } from './derivation-text.ts';

initLanguage(); // vor allem, was Texte der Seite liest oder setzt

// Elemente der Seite (index.html) über die geprüften Helfer aus packages/shared/js/page.ts
// ($, eingabe, knopf, element, elemente, grafik)
const REPO = 'https://github.com/symcrys/plane-groups';
// Touch nach dem zuletzt benutzten Gerät (`data-zeiger` aus help.ts, Leitfaden 5.2), vor der ersten Eingabe nach der Media Query
const coarseMq = window.matchMedia('(pointer: coarse)');
const coarse = { get matches() { const g = document.documentElement.dataset.pointer; return g ? g === 'touch' : coarseMq.matches; } };

// ------------------------------------------------------------------ Zustand
const STORAGE = 'plane-groups-appState';
let stored: unknown = null;
try { stored = JSON.parse(localStorage.getItem(STORAGE) || 'null'); } catch { /* ohne Speicher weiter */ }
// Speicher und Link durch dieselben Prüfungen (state.ts, Leitfaden Abschn. 5.2)
const z = fromStorage(stored);
if (location.hash.length > 1) applyHash(z, location.hash); // Link hat Vorrang

let lastHash = '';
let hashActive = location.hash.length > 1;
let basisHash: string | null = null;
function store_() {
  try { localStorage.setItem(STORAGE, JSON.stringify(storageState(z))); } catch { /* ignorieren */ }
  try {
    const h = hashOf(z);
    if (basisHash === null) basisHash = h;
    if (!hashActive && h === basisHash) return; // ohne Hash geöffnet: erst eine Änderung schreibt ihn
    hashActive = true;
    if (h !== lastHash) { lastHash = h; history.replaceState(null, '', location.pathname + location.search + h); }
  } catch { /* z. B. in eingebetteten Vorschauen */ }
}
window.addEventListener('hashchange', () => { if (location.hash !== lastHash) location.reload(); });

// ------------------------------------------------------------------ Farben
const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
const colors = (): Colors => ({
  paper: css('paper'), ink: css('ink'), muted: css('muted'), line: css('line'), accent: css('accent'), accent2: css('accent2'),
  upper: css('upper'), crystal: css('crystal'), dir: [css('dir1'), css('dir2'), css('dir3')],
  fc3: css('fc3'), fc4: css('fc4'),
});

// ------------------------------------------------------------------ Bildexport (immer hell)
let lightEl: HTMLSpanElement | null = null;
/** Farben des hellen Modus, auch wenn die Seite dunkel ist (Bildexport immer hell, wie in der Stereo-App). */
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
    paper: g('paper'), ink: g('ink'), muted: g('muted'), line: g('line'), accent: g('accent'), accent2: g('accent2'),
    upper: g('upper'), crystal: g('crystal'), dir: [g('dir1'), g('dir2'), g('dir3')], fc3: g('fc3'), fc4: g('fc4'),
  };
}
/** Tafel A oder B als eigenständiges SVG in den hellen Farben. */
function imageSVG(panel: string) {
  const f = lightColors();
  let content;
  if (z.mode !== 'group') content = sUI.image(f, panel);
  else content = panel === 'a' ? panelA(z.group, z, f, { phase }).svg : panelB(z.group, z, f).svg;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520" width="520" height="520">${content}</svg>`;
}
/** Dateiname ohne Endung, z. B. p4gm-symmetriegeruest oder struktur-graphen-muster. */
function imageName(panel: string) {
  const was = z.mode === 'structure' ? `structure-${z.structure.preset && likePreset(z.structure) ? z.structure.preset : 'custom'}` : z.mode === 'design' ? `design-${z.design.group}` : z.group;
  const part = panel === 'b' ? 'pattern' : z.mode === 'structure' ? 'structure' : z.mode === 'design' ? 'design' : 'symmetryFramework';
  return `${was}-${part}`;
}
/** Schriften als data:-URLs, damit sie im gerasterten SVG wirken (ein Bild lädt keine fremden Dateien). */
let fontCss: Promise<string> | null = null;
function embeddedFonts(): Promise<string> {
  if (!fontCss) {
    const files = [['IBM Plex Sans', '400', 'normal', sans400], ['IBM Plex Sans', '400', 'italic', sans400kursiv],
      ['IBM Plex Sans', '600', 'normal', sans600], ['Source Serif 4', '500', 'normal', serif500]];
    fontCss = Promise.all(files.map(async ([fam, w, st, file]) => {
      const answer = await fetch(file);
      if (!answer.ok) throw new Error(t(`Schrift ${fam} ${w} ${st}: ${answer.status}`, `Font ${fam} ${w} ${st}: ${answer.status}`));
      const blob = await answer.blob();
      const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
      return `@font-face{font-family:'${fam}';font-style:${st};font-weight:${w};src:url(${url}) format('woff2');}`;
    })).then((x) => x.join('')).catch(() => {
      // ohne Schriften weiter (Ersatzschriften), beim nächsten Export neuer Versuch
      fontCss = null;
      return '';
    });
  }
  return fontCss;
}
/**
 * SVG-Text als PNG (2048 px). Den Text vor dem ersten await erzeugen, damit das Bild die Ansicht beim Klick zeigt.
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
/** Export je Tafel als ein Knopf mit Menü (packages/shared/js/page.ts, Leitfaden Abschn. 4). Das Bild entsteht beim Klick, damit es die Ansicht dann zeigt. */
function exportButtons() {
  for (const panel of ['a', 'b']) {
    exportMenu(button(`export-${panel}`), [
      { text: t('Kopieren (PNG)', 'Copy (PNG)'), run: () => { const svg = imageSVG(panel); return toClipboard(() => imagePNG(svg)); }, success: t('Kopiert', 'Copied') },
      { text: t('SVG-Datei speichern', 'Save SVG file'), run: () => download(new Blob([imageSVG(panel)], { type: 'image/svg+xml' }), `${imageName(panel)}.svg`) },
      { text: t('PNG-Datei speichern', 'Save PNG file'), run: async () => { const svg = imageSVG(panel); const name = `${imageName(panel)}.png`; download(await imagePNG(svg), name); } },
    ]);
  }
}

// ------------------------------------------------------------------ Gruppenwahl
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

// ------------------------------------------------------------------ Bedienelemente abgleichen
const systemNow = () => planeGroup(z.group).system;
/** „Herkunft der Elemente“ wirkt: gewählt und mit Symmetrieelementen (ohne diese ruht es, bleibt aber gewählt). */
const derivationActive = () => z.derivation && z.elements;
/** Grund, wenn Füllen und Zoom ruhen (erklaerend in drawing.ts). */
const WHILE_EXPLAINING = t('solange „Schritt für Schritt“, der Aufbau oder „Herkunft der Elemente“ aktiv ist', 'while “Step by step”, the build-up or “Origin of the elements” is active');
/**
 * Erklärungen in Tafel A (#162, Leitfaden Abschn. 5.1): Auswahl „Schritt für Schritt“, „Aufbau aus Erzeugenden“ oder
 * „Herkunft der Elemente“ im Kopf, höchstens eine (Thomas, 13.11.2026), die Leiste unter der Zeichnung. Eine gewählte
 * Erklärung, die gerade nicht wirken kann, bleibt gewählt und ruht; die Leiste nennt den Grund (Leitfaden Abschn. 5.2).
 */
function syncExplanation() {
  const g = groupOf(z.group);
  const maxS = derivation(g).maxDepth;
  if (z.buildUp > maxS) z.buildUp = maxS;
  const nSteps = g.ordering + 1; // N Operationen der ITA-Liste, dann die Gittertranslationen
  if (z.step > nSteps) z.step = nSteps;
  const stepReason = !z.object ? t('nur mit „Objekt in allgemeiner Lage“', 'only with “Object in general position”') : '';
  const buildUpReason = !z.elements ? t('nur mit „Symmetrieelemente“', 'only with “Symmetry elements”') : maxS === 0 ? t('p1 hat ausser den Translationen keine Symmetrieelemente', 'p1 has no symmetry elements other than the translations') : '';
  const derivationReason = !z.elements ? t('nur mit „Symmetrieelemente“', 'only with “Symmetry elements”') : '';
  const ks = button('explain-step'); const ka = button('explain-buildUp'); const kh = button('explain-derivation');
  ks.setAttribute('aria-pressed', String(z.step > 0));
  ka.setAttribute('aria-pressed', String(z.buildUp > 0));
  kh.setAttribute('aria-pressed', String(z.derivation));
  // gesperrt, solange nicht wählbar; eine gewählte bleibt frei, damit man sie abwählen kann
  ks.disabled = !z.object && z.step === 0;
  ka.disabled = buildUpReason !== '' && z.buildUp === 0;
  kh.disabled = derivationReason !== '' && !z.derivation;
  // Leiste: Stand der gewählten Erklärung oder der Grund, warum sie ruht
  const bar_ = $('explain-bar');
  const active = z.mode === 'group' && (z.step > 0 || z.buildUp > 0 || z.derivation);
  bar_.hidden = !active;
  if (!active) return;
  const isStep = z.step > 0;
  const isDerivation = z.derivation;
  const reason = isDerivation ? derivationReason : isStep ? stepReason : buildUpReason;
  const name = isDerivation ? t('Herkunft der Elemente', 'Origin of the elements') : isStep ? t('Schritt für Schritt', 'Step by step') : t('Aufbau aus Erzeugenden', 'Build from generators');
  // „Herkunft der Elemente“: Hinweis bzw. das gewählte Element, Abspielen wiederholt seinen Ablauf (Wahl Thomas)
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
  const ende = isStep ? nSteps : maxS;
  const level = isStep ? z.step : z.buildUp;
  button('explain-back').disabled = !!reason || level <= 1;
  button('explain-forward').disabled = !!reason || level >= ende;
  button('explain-play').disabled = !!reason;
}

function syncControls() {
  input_('opt-elements').checked = z.elements;
  input_('opt-object').checked = z.object;
  input_('opt-au').checked = z.au;
  input_('opt-cells').checked = z.cells === 2;
  // Einrasten: Schalter in Tafel A für alle Modi (#130); in „Ebenengruppen“ ruht er ohne Objekt (Grund in der Legende)
  $('tool-snap').setAttribute('aria-pressed', String(z.snap));
  button('tool-snap').disabled = z.mode === 'group' && !z.object;
  input_('opt-orbit').checked = z.orbit;
  input_('opt-orbit').disabled = !z.object;
  element('#row-orbit .why').textContent = z.object ? '' : t('nur mit „Objekt in allgemeiner Lage“', 'only with “Object in general position”');
  elements('#seg-form button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.form === z.form)));
  input_('v-colors').checked = z.colors;
  syncExplanation();
  document.body.classList.toggle('derivation', derivationActive());
  // Erklärungen (Schritt für Schritt, Aufbau, Herkunft der Elemente): der Zoom von Tafel A ruht und kommt beim
  // Verlassen zurück
  const calm = zoomIdle();
  zoom?.reconcile();
  // Füllen: wirkt, wo es eine Gruppe gibt; in „Gitter und Basis“ die bestimmte, ohne Basis also keine, im Entwurf die gewählte
  const determined = z.mode !== 'group' ? sUI.determined() : null;
  const fillReason = z.mode !== 'group' ? (determined ? '' : t('nur mit bestimmter Ebenengruppe (die Basis ist leer)', 'only with a determined plane group (the basis is empty)')) : calm ? t(`ruht, ${WHILE_EXPLAINING}`, `paused ${WHILE_EXPLAINING}`) : '';
  input_('opt-fill').checked = z.aeFill;
  input_('opt-fill').disabled = fillReason !== '';
  element('#row-fill .why').textContent = fillReason;
  input_('v-pattern-el').checked = z.patternElements;
  input_('v-wallpaper').checked = z.wallpaper;
  input_('v-pattern-el').disabled = z.wallpaper;
  // Objekt
  const p = z.point.map(mod1);
  for (const [k, i] of ([['x', 0], ['y', 1]] as [string, number][])) {
    input_(`obj-${k}`).value = String(p[i]);
    input_(`obj-${k}`).disabled = !z.object;
    $(`obj-${k}-out`).textContent = numberText(p[i]);
  }
  input_('obj-size').value = String(z.objectSize);
  input_('obj-size').disabled = !z.object;
  $('obj-size-out').textContent = `${decimal(z.objectSize, 2)} ×`;
  $('obj-why').textContent = z.object ? '' : t('Nur mit „Objekt in allgemeiner Lage“.', 'Only with “Object in general position”.');
  button('reset-object').disabled = !z.object;
  // Gitter: die freien Parameter des Systems, im Bereich GITTER_BEREICH
  const sys = systemNow();
  const latticeP = z.lattice[sys];
  for (const k of (['ba', 'gamma'] as ('ba' | 'gamma')[])) {
    const [lo, hi] = LATTICE_RANGE[k];
    input_(`lat-${k}`).min = String(lo); input_(`lat-${k}`).max = String(hi);
    input_(`lat-${k}`).value = String(latticeP[k]);
    input_(`lat-${k}`).disabled = !FREE[sys].includes(k);
    $(`lat-${k}-out`).textContent = k === 'ba' ? decimal(latticeP.ba, 2) : `${decimal(latticeP.gamma, 1)}°`;
  }
  // unter gesperrten Reglern nur der Grund in einem Halbsatz, die Erklärung im ⓘ (Leitfaden Abschn. 5.2, #162)
  $('lat-why').innerHTML = LATTICE_FIXED[sys];
  button('reset-lattice').disabled = FREE[sys].length === 0;
}

// ------------------------------------------------------------------ Zeichnen
let viewA: View | null = null;
/** Massstab des Objekts in Tafel A (tafelA, objektMassstab), für den Treffer beim Ziehen. */
let scaleObjectA = 1;
/** Zoom von Tafel A ruht: in „Ebenengruppen“ während einer Erklärung (erklaerend in drawing.ts). */
const zoomIdle = () => z.mode === 'group' && explaining(z);
/** Ansicht von Tafel A, die beim Ziehen des Objekts stehen bleibt, bis man loslässt. */
let fixedA: View | null = null;
/** Tafel A der Gruppe; Mitte des Ausschnitts aus z.ausschnitt, sonst das Objekt. */
function panelANow(f: Colors) {
  const a = panelA(z.group, z, f, { phase, centre: z.viewport.group, fixed: drag ? fixedA : null });
  scaleObjectA = a.scaleObject;
  return a;
}
/** Zoom und Verschieben der Tafeln (zoom.ts), eingerichtet in init(). */
let zoom: ReturnType<typeof setUpZoom> | null = null;
/** Breite / Höhe des Felds von Tafel B: im Vollbild und vergrössert nicht quadratisch, das Muster füllt es. */
let fieldB = 1;
const sUI = structureUI({ z, colors: colors, update: () => update(), svgPunkt: (e) => svgPunkt(e), coarse, fieldB: () => fieldB });
new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  if (!width || !height) return;
  const field = Math.round((width / height) * 100) / 100;
  if (field !== fieldB) { fieldB = field; update(); }
}).observe(graphic('image-b'));
let explanation: Explanation | null = null;
let phase = 3;
/** Name von Tafel A je Modus, mit der Bedienung über die Tastatur (zoom.ts). */
const NAME_A = { group: t('Symmetriegerüst der Elementarzelle', 'Symmetry diagram of the unit cell'), structure: t('Struktur: gegebene und konventionelle Zelle', 'Structure: given and conventional cell'), design: t('Entwurf in der Elementarzelle', 'Design in the unit cell') };
function draw() {
  graphic('image-a').setAttribute('aria-label', t(`${NAME_A[z.mode]}; mit Zoom verschieben die Pfeiltasten den Ausschnitt, + und − zoomen`, `${NAME_A[z.mode]}; when zoomed, the arrow keys move the view, + and − zoom`));
  if (z.mode !== 'group') { viewA = null; $('sub-a').textContent = z.mode === 'structure' ? t('gegebene und konventionelle Zelle', 'given and conventional cell') : t('Elementarzelle', 'unit cell'); sUI.draw(); return; }
  const f = colors();
  const a = panelANow(f);
  viewA = a.view;
  explanation = a.explanation;
  // unbekanntes Element (z. B. aus einem alten Link): verwerfen und die Bedienung neu abgleichen, die es
  // sonst noch als laufende Erklärung zählt (Füllen und Zoom ruhen)
  if (z.explain && derivationActive() && !explanation) { z.explain = null; update(); }
  graphic('image-a').innerHTML = a.svg;
  const b = panelB(z.group, z, f, { field: fieldB });
  graphic('image-b').setAttribute('viewBox', b.viewBox);
  graphic('image-b').innerHTML = b.svg;
  $('sub-a').textContent = z.cells === 2 ? t('2 × 2 Elementarzellen', '2 × 2 unit cells') : t('Elementarzelle', 'unit cell');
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
    const kinds = new Set(el.lines.map((l) => l.art));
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
  if (explanation?.art === 'copy') {
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.fc3}"></i>V, Vorbild</span>`, `<span class="lg"><i class="sw" style="background:${f.fc3}"></i>V, model</span>`));
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.fc4}"></i>t, Gittertranslation</span>`, `<span class="lg"><i class="sw" style="background:${f.fc4}"></i>t, lattice translation</span>`));
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent}"></i>Element von C</span>`, `<span class="lg"><i class="sw" style="background:${f.accent}"></i>element of C</span>`));
  } else if (explanation) {
    if (!explanation.generators) items.push(t(`<span class="lg"><i class="sw" style="background:${f.fc3}"></i>B, zuerst</span>`, `<span class="lg"><i class="sw" style="background:${f.fc3}"></i>B, first</span>`));
    items.push(`<span class="lg"><i class="sw" style="background:${f.fc4}"></i>${explanation.generators ? 'C' : t('A, dann', 'A, then')}</span>`);
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent}"></i>Element von C</span>`, `<span class="lg"><i class="sw" style="background:${f.accent}"></i>element of C</span>`));
  }
  // dass Füllen und Zoom ruhen, zeigen die gesperrten Knöpfe; den Grund für „Füllen“ nennt die Seitenleiste
  if (!z.object) items.push(t(`<span class="lg hint">Einrasten${z.step > 0 ? '' : ' und „Schritt für Schritt“'} nur mit „Objekt in allgemeiner Lage“</span>`, `<span class="lg hint">Snapping${z.step > 0 ? '' : ' and “Step by step”'} only with “Object in general position”</span>`));
  // Grund gesperrter Erklärungen, die nicht gewählt sind (gewählte nennen ihn in der Leiste; Leitfaden Abschn. 5.2)
  if (!z.elements) {
    const locked = [z.buildUp > 0 ? '' : t('„Aufbau aus Erzeugenden“', '“Build from generators”'), z.derivation ? '' : t('„Herkunft der Elemente“', '“Origin of the elements”')].filter(Boolean);
    if (locked.length) items.push(t(`<span class="lg hint">${locked.join(' und ')} nur mit „Symmetrieelemente“</span>`, `<span class="lg hint">${locked.join(' and ')} only with “Symmetry elements”</span>`));
  }
  else if (derivation(groupOf(z.group)).maxDepth === 0 && z.buildUp === 0) items.push(t('<span class="lg hint">„Aufbau aus Erzeugenden“: p1 hat ausser den Translationen keine Symmetrieelemente</span>', '<span class="lg hint">“Build from generators”: p1 has no symmetry elements other than the translations</span>'));
  // bei „Herkunft der Elemente“ sagt die Leiste unter der Zeichnung, was ein Klick tut
  if (!derivationActive() && z.object) items.push(t(`<span class="lg hint"><span class="only-fine">Objekt ziehen oder Stelle anklicken</span><span class="only-coarse">Objekt ziehen oder Stelle antippen</span></span>`, `<span class="lg hint"><span class="only-fine">Drag the object or click a position</span><span class="only-coarse">Drag the object or tap a position</span></span>`));
  $('legend').innerHTML = items.join('');
}

// ------------------------------------------------------------------ Kenndaten

/** Ursprung als HTML: Text aus URSPRUNG (die Symbole m und g nach einem Leerzeichen kursiv, nicht das g in „beliebig“) oder Lage. */
const originHTML = (u: string) => (ORIGIN[u] ? ORIGIN[u].replace(/ ([mg])\b/g, ' <i>$1</i>') : `${t('auf', 'on')} ${posHTML(u)}`);
/** Bedingungen der asymmetrischen Einheit als Knöpfe: Tafel A zeigt, wo sie erfüllt sind. */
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

/** Wohin der Fokus in den Kenndaten geht, wenn der gemerkte Knopf nach dem Neuzeichnen fehlt. */
const FOCUS_FALLBACK: Record<string, string[]> = {
  'data-au-part-clear': ['#content [data-au-part]'], 'data-explain': ['#content [data-explain-close]'],
  // am Telefon kann Tafel A mit dem Menü „Erklärung“ verborgen sein
  'data-explain-close': ['#explain-derivation', '#m-explanation > summary', '#content [data-explain]'],
};
/**
 * Fokus in den Kenndaten merken (über die Daten-Attribute des Knopfs), damit er ein Neuzeichnen übersteht: Selektoren
 * des Knopfs und seines Ersatzes.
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
  // Lage des Objekts
  const p = l.point;
  const coord = coordText(p);
  const fg = ['keiner', 'einer', 'zwei'][l.degreesOfFreedom];
  const posBox = !z.object ? '' : l.general
    ? t(`<div class="posBox"><strong>Allgemeine Lage ${g.wyckoff[0].n}<span class="wy">${l.letter}</span></strong>, Objekt bei ${coord}
      <p>Keine Operation ausser der Identität hält das Objekt fest (Lagesymmetrie 1). Deshalb erscheint es ${l.multiplicity}-mal je Elementarzelle, so oft wie die Gruppe Operationen je Zelle hat.</p></div>`, `<div class="posBox"><strong>General position ${g.wyckoff[0].n}<span class="wy">${l.letter}</span></strong>, object at ${coord}
      <p>No operation other than the identity leaves the object in place (site symmetry 1). That is why it appears ${l.multiplicity} times per unit cell, as often as the group has operations per cell.</p></div>`)
    : t(`<div class="posBox"><strong>Spezielle Lage ${l.multiplicity}<span class="wy">${l.letter}</span>, Lagesymmetrie ${posHTML(l.symbol)}</strong>, Objekt bei ${coord}
      <p>Das Objekt liegt auf einem Symmetrieelement. ${g.ordering / l.multiplicity} der ${g.ordering} Operationen je Zelle halten es fest; deshalb fallen je ${g.ordering / l.multiplicity} Bilder zusammen, und es bleiben ${g.ordering}/${g.ordering / l.multiplicity} = ${l.multiplicity} Stellen je Zelle. Freie Parameter: ${fg}. Ein Objekt, das hier sitzen soll, muss selbst mindestens die Symmetrie ${posHTML(l.symbol)} haben; das Fähnchen hat keine, darum überlagert es sich mit seinen Bildern.</p></div>`, `<div class="posBox"><strong>Special position ${l.multiplicity}<span class="wy">${l.letter}</span>, site symmetry ${posHTML(l.symbol)}</strong>, object at ${coord}
      <p>The object lies on a symmetry element. ${g.ordering / l.multiplicity} of the ${g.ordering} operations per cell leave it in place; so ${g.ordering / l.multiplicity} images coincide at a time, and ${g.ordering}/${g.ordering / l.multiplicity} = ${l.multiplicity} sites per cell remain. Free parameters: ${fg}. An object that is to sit here must itself have at least the symmetry ${posHTML(l.symbol)}; the flag has none, so it overlaps with its images.</p></div>`);
  // Operationen
  // Schritt für Schritt: Kasten und die Zeile der aktuellen Operation
  const stepOn = stepActs(z);
  const sd = stepOn ? stepData(g, startPlace(z.point, z.cells), z.step) : null;
  const current = sd && !sd.translations ? sd.k - 1 : -1;
  const stepBox = sd ? `<div class="explainBox stepBox" id="stepBox">${stepHTML(g, sd, l)}</div>` : '';
  // Aufbau aus Erzeugenden: Erklärung des Schritts (die Leiste unter Tafel A schaltet durch, #162)
  const maxBuildUp = derivation(g).maxDepth;
  const buildUpBox = z.buildUp > 0 && z.elements && maxBuildUp > 0 ? t(`<div class="explainBox" id="buildUpBox"><h3>Aufbau aus Erzeugenden, Schritt ${z.buildUp} von ${maxBuildUp}</h3><p>${z.buildUp === 1
    ? `Die Erzeugenden nach den International Tables (${g.generatorNo.map((i) => `(${i})`).join(', ')}) mit ihren Kopien durch das Gitter.`
    : 'Neu hinzugekommen sind die hervorgehobenen Elemente. Sie folgen aus Verknüpfungen mit den Elementen der früheren Schritte; „Herkunft der Elemente“ zeigt, aus welchen.'}</p></div>`, `<div class="explainBox" id="buildUpBox"><h3>Build from generators, step ${z.buildUp} of ${maxBuildUp}</h3><p>${z.buildUp === 1
    ? `The generators as in the International Tables (${g.generatorNo.map((i) => `(${i})`).join(', ')}) with their copies by the lattice.`
    : 'The highlighted elements are new. They follow from combinations with the elements of the earlier steps; “Origin of the elements” shows from which ones.'}</p></div>`) : '';
  const coordinates = g.wyckoff[0].coord; // allgemeine Lage: die Operationen in Koordinatenschreibweise
  const opsRows = (texts: string[], z0?: string, offset_: number = 0) => coordinates.map((k, i) => `<tr${i + offset_ === current ? ' class="active"' : ''}><td class="num">(${i + 1})</td><td>${coordHTML(k)}${z0 ? ` + (${z0})` : ''}</td><td>${opHTML(texts[i])}</td></tr>`).join('');
  const opsTable = (rows: string) => t(`<div class="tabwrap"><table class="itatab"><thead><tr><th>Nr.</th><th>Koordinaten</th><th>Operation</th></tr></thead><tbody>${rows}</tbody></table></div>`, `<div class="tabwrap"><table class="itatab"><thead><tr><th>No.</th><th>Coordinates</th><th>Operation</th></tr></thead><tbody>${rows}</tbody></table></div>`);
  const ops = opsRows(g.opsText);
  // lange Listen stehen in zwei Spalten: bei zentrierter Zelle je Block eine, sonst je die Hälfte
  const rows = ops.split('</tr>').filter(Boolean).map((r) => `${r}</tr>`);
  const columns = centred
    ? [t(`<tr class="centering"><td colspan="3">für (0, 0)+</td></tr>${ops}`, `<tr class="centering"><td colspan="3">for (0, 0)+</td></tr>${ops}`), t(`<tr class="centering"><td colspan="3">für (½, ½)+</td></tr>${opsRows((g.centrText as string[]), '½, ½', coordinates.length)}`, `<tr class="centering"><td colspan="3">for (½, ½)+</td></tr>${opsRows((g.centrText as string[]), '½, ½', coordinates.length)}`)]
    : rows.length > 4 ? [rows.slice(0, Math.ceil(rows.length / 2)).join(''), rows.slice(Math.ceil(rows.length / 2)).join('')] : [ops];
  const opsTab = columns.length > 1 ? `<div class="pair">${columns.map(opsTable).join('')}</div>` : opsTable(columns[0]);
  // Wyckoff-Lagen
  const wyRows = g.wyckoff.map((w) => {
    return `<tr${w.b === l.letter && z.object ? ' class="active"' : ''}><td class="num">${w.n} <span class="wy">${w.b}</span></td><td>${posHTML(w.sym)}</td>
      <td><div class="coords">${w.coord.map(coordHTML).join('')}</div></td>
      <td><button class="place" type="button" data-wy="${w.b}" ${z.object ? '' : 'disabled'} data-tip="${t('Objekt auf diese Lage setzen.', 'Put the object at this position.')}">${t('setzen', 'set')}</button></td></tr>`;
  }).join('');
  const wyTab = t(`<div class="tabwrap"><table class="itatab"><thead><tr><th>Lage</th><th>Lagesymmetrie</th><th>Koordinaten${centred ? ' (0, 0)+ (½, ½)+' : ''}</th><th></th></tr></thead><tbody>${wyRows}</tbody></table></div>`, `<div class="tabwrap"><table class="itatab"><thead><tr><th>Position</th><th>Site symmetry</th><th>Coordinates${centred ? ' (0, 0)+ (½, ½)+' : ''}</th><th></th></tr></thead><tbody>${wyRows}</tbody></table></div>`);
  const pgLink = `<a href="${stereoLink(d).replace(/&/g, '&amp;')}" target="_blank" rel="noopener" data-tip="${stereoNote(d)}">${symbolHTML(d.pointGroup)}</a>`;
  const focusEl = rememberFocus();
  $('info').innerHTML = t(`
    <div class="info-head">
      <div class="hm-big">${symbolHTML(d.symbol)}</div>
      <div class="hm-meta"><span>Ebenengruppe Nr. ${d.no} · ${SYSTEMS[d.system].name}</span><span>International Tables, Vol. A, S. ${d.page}${d.no === 17 ? '–109' : ''}</span></div>
    </div>
    ${explanation ? `<div class="explainBox" id="explainBox">${explanationHTML(g, explanation, metric(z.lattice[d.system]), phase)}</div>`
    : derivationActive() ? `<div class="explainBox" id="explainBox"><h3>Herkunft der Elemente</h3><p>Ein Symmetrieelement im Symmetriegerüst oder hier wählen: Es erscheint, aus welchen zwei Operationen es folgt.</p>${elementList(g)}</div>` : ''}
    ${stepBox}${buildUpBox}
    ${explanation ? '' : posBox}
    <dl class="facts">
      <div><dt>Vollständiges Symbol</dt><dd>${symbolHTML(d.lang)}</dd></div>
      <div><dt>Kristallsystem</dt><dd>${SYSTEMS[d.system].name}</dd></div>
      <div><dt>Bravais-Gitter</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Punktgruppe</dt><dd>${pgLink} <span class="muted" title="Schoenflies-Symbol der Punktgruppe">(${schoenfliesHTML(d.pointGroup)})</span></dd></div>
      <div><dt><a class="notes-term" href="notes.html#conway">Signatur nach Conway</a></dt><dd title="${CONWAY_NOTE}">${CONWAY[d.symbol]}</dd></div>
      <div><dt>Operationen je Zelle</dt><dd class="num">${g.ordering}</dd></div>
      <div><dt>Ursprung</dt><dd>${originHTML(d.origin)}</dd></div>
      <div class="wide"><dt>Asymmetrische Einheit</dt><dd>${aeConditions(g)}</dd></div>
    </dl>
    <details class="explain"><summary>Erläuterungen</summary>
      <p class="note">Aufbau wie eine Seite in den International Tables for Crystallography, Vol. A, Part 6. Koordinaten in Bruchteilen von <i>a</i> und <i>b</i>; <span class="ov"><i>x</i></span> steht für −<i>x</i>. Die Lagesymmetrie ist orientiert: Die erste Stelle nennt die Drehung, die zweite und dritte die Spiegellinien, deren Normale in der jeweiligen Blickrichtung liegt; ein Punkt heisst „keine“.</p>
      <p class="note">Punktgruppe ${pgLink} (${pg.ordering} Operationen): die Operationen ohne ihren Translationsanteil. Die 10 Punktgruppen der Ebene entsprechen den 10 polaren Punktgruppen im Raum: Drehachsen stehen senkrecht auf der Ebene, Spiegelebenen enthalten ihre Normale. ${['1', 'm'].includes(d.pointGroup) ? 'Der Link öffnet in der App „Stereographische Projektion“ das Symmetriegerüst dieser Punktgruppe mit Blick entlang c.' : 'Der Link öffnet in der App „Stereographische Projektion“ das Pedion, eine einzelne Kristallfläche, mit Blick senkrecht auf die Fläche: Ihr Muster hat genau die Punktgruppe der Ebene.'}</p>
      <p class="note">In Klammern hinter der Punktgruppe steht ihr Symbol nach Schoenflies (für die Ebenengruppen selbst geben die International Tables keines an). Die Signatur nach Conway (Orbifold-Symbol, Conway, Burgiel und Goodman-Strauss, <i>The Symmetries of Things</i>) beschreibt dieselbe Symmetrie mit vier Merkmalen: * steht für Spiegellinien, Ziffern vor dem * für Drehpunkte, die auf keiner Spiegellinie liegen, Ziffern nach einem * für Schnittpunkte von Spiegellinien (Zahl der Linien), × dafür, dass man eine spiegelbildliche Kopie erreicht, ohne eine Spiegellinie zu überqueren, und o dafür, dass es nur Translationen gibt.</p>
    </details>`, `
    <div class="info-head">
      <div class="hm-big">${symbolHTML(d.symbol)}</div>
      <div class="hm-meta"><span>Plane group No. ${d.no} · ${SYSTEMS[d.system].name}</span><span>International Tables, Vol. A, p. ${d.page}${d.no === 17 ? '–109' : ''}</span></div>
    </div>
    ${explanation ? `<div class="explainBox" id="explainBox">${explanationHTML(g, explanation, metric(z.lattice[d.system]), phase)}</div>`
    : derivationActive() ? `<div class="explainBox" id="explainBox"><h3>Origin of the elements</h3><p>Choose a symmetry element in the symmetry diagram or here: it shows from which two operations it follows.</p>${elementList(g)}</div>` : ''}
    ${stepBox}${buildUpBox}
    ${explanation ? '' : posBox}
    <dl class="facts">
      <div><dt>Full symbol</dt><dd>${symbolHTML(d.lang)}</dd></div>
      <div><dt>Crystal system</dt><dd>${SYSTEMS[d.system].name}</dd></div>
      <div><dt>Bravais lattice</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Point group</dt><dd>${pgLink} <span class="muted" title="Schoenflies symbol of the point group">(${schoenfliesHTML(d.pointGroup)})</span></dd></div>
      <div><dt><a class="notes-term" href="notes.html#conway">Conway signature</a></dt><dd title="${CONWAY_NOTE}">${CONWAY[d.symbol]}</dd></div>
      <div><dt>Operations per cell</dt><dd class="num">${g.ordering}</dd></div>
      <div><dt>Origin</dt><dd>${originHTML(d.origin)}</dd></div>
      <div class="wide"><dt>Asymmetric unit</dt><dd>${aeConditions(g)}</dd></div>
    </dl>
    <details class="explain"><summary>Explanations</summary>
      <p class="note">Laid out like a page of the International Tables for Crystallography, Vol. A, Part 6. Coordinates in fractions of <i>a</i> and <i>b</i>; <span class="ov"><i>x</i></span> stands for −<i>x</i>. The site symmetry is oriented: the first position gives the rotation, the second and third the mirror lines whose normal lies along the respective viewing direction; a dot means “none”.</p>
      <p class="note">Point group ${pgLink} (${pg.ordering} operations): the operations without their translation parts. The 10 point groups of the plane correspond to the 10 polar point groups in space: rotation axes are perpendicular to the plane, mirror planes contain its normal. ${['1', 'm'].includes(d.pointGroup) ? 'In the app “Stereographic Projection” the link opens the symmetry diagram of this point group, viewed along c.' : 'In the app “Stereographic Projection” the link opens the pedion, a single crystal face, viewed perpendicular to the face: its pattern has exactly the point group of the plane.'}</p>
      <p class="note">The symbol in brackets after the point group is its Schoenflies symbol (for the plane groups themselves the International Tables give none). The Conway signature (orbifold symbol; Conway, Burgiel and Goodman-Strauss, <i>The Symmetries of Things</i>) describes the same symmetry with four features: * stands for mirror lines, digits before the * for rotation points that lie on no mirror line, digits after a * for intersections of mirror lines (number of lines), × for the fact that a mirror-image copy is reached without crossing a mirror line, and o for the fact that there are only translations.</p>
    </details>`);
  $('card-ops').innerHTML = t(`<h2>Symmetrieoperationen</h2>${opsTab}
    <p class="note">Erzeugende: ${g.generatorNo.length ? g.generatorNo.map((i) => `(${i})`).join(', ') : 'nur'} ${g.generatorNo.length ? 'und die' : 'die'} Gittertranslationen <i>t</i>(1, 0), <i>t</i>(0, 1)${centred ? ' sowie <i>t</i>(½, ½)' : ''}.</p>`, `<h2>Symmetry operations</h2>${opsTab}
    <p class="note">Generators: ${g.generatorNo.length ? g.generatorNo.map((i) => `(${i})`).join(', ') : 'only'} ${g.generatorNo.length ? 'and the' : 'the'} lattice translations <i>t</i>(1, 0), <i>t</i>(0, 1)${centred ? ' as well as <i>t</i>(½, ½)' : ''}.</p>`);
  $('card-positions').innerHTML = t(`<h2>Lagen (Wyckoff-Lagen)</h2>${wyTab}`, `<h2>Positions (Wyckoff positions)</h2>${wyTab}`);
  focusOn(focusEl.map((sel) => document.querySelector(sel)));
}

// ------------------------------------------------------------------ Objekt setzen und ziehen
function setPoint(p: Vec2, { snapping = z.snap && z.object, tolerancePx = coarse.matches ? 14 : 9 }: { snapping?: boolean, tolerancePx?: number } = {}) {
  let q = p;
  if (snapping && viewA) {
    const M = metric(z.lattice[systemNow()]);
    const shorter = Math.min(Math.hypot(...M.a), Math.hypot(...M.b));
    const tol = tolerancePx / (viewA.s * shorter);
    const l = pos(groupOf(z.group), p, tol);
    // eingerasteter Punkt in derselben Zelle wie p
    q = [l.point[0] + Math.round(p[0] - l.point[0]), l.point[1] + Math.round(p[1] - l.point[1])];
  }
  const n = z.cells;
  z.point = (q.map((v) => Math.min(Math.max(v, 0), n - 1e-9)) as Vec2);
  update();
}

/**
 * Bildpunkt (viewBox einer Tafel, ohne Angabe Tafel A) unter dem Zeiger.
 */
function svgPunkt(e: { clientX: number, clientY: number }, svg: SVGSVGElement = graphic('image-a')): Vec2 {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const q = pt.matrixTransform((svg.getScreenCTM() as DOMMatrix).inverse());
  return [q.x, q.y];
}
function nearObject(e: TouchEvent | MouseEvent) {
  if (!z.object || !viewA) return false;
  const q = viewA.toImage(startPlace(z.point, z.cells));
  const t = (e as TouchEvent).touches;
  const s = svgPunkt(t ? t[0] : (e as MouseEvent));
  const w = graphic('image-a').getBoundingClientRect().width;
  const r = coarse.matches ? Math.max(24, 26 * (520 / (w || 520))) : 22;
  // nahe am Fuss oder auf dem Objekt (im Gitter festgelegt, oft viel grösser als der Kreis um den Fuss)
  const [x0, y0, x1, y1] = OBJECT_OUTLINE; const dx = (s[0] - q[0]) / scaleObjectA; const dy = (s[1] - q[1]) / scaleObjectA;
  return Math.hypot(s[0] - q[0], s[1] - q[1]) < r || (dx >= x0 && dx <= x1 && dy >= y0 && dy <= y1);
}
/** Die in Tafel A sichtbaren Elemente (drawing.ts), mit dem aktuellen Schritt im Aufbau. */
const visibleElements = (g: Group, n: number = z.cells) => visible(g, n, z.buildUp);

/** Element unter dem Zeiger wählen (Drehpunkte vor Linien), sonst die Auswahl aufheben. */
function selectElement(e: PointerEvent) {
  if (!viewA) return;
  const s = svgPunkt(e);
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

/** Knöpfe für die sichtbaren Elemente der Zelle, eines je Klasse modulo Gitter (auch für die Tastatur). */
function elementList(g: Group) {
  const el = visibleElements(g, 1);
  const seen = new Set();
  const buttons = [];
  // an einem Drehpunkt jede sichtbare Zähligkeit (im Aufbau z. B. 3 und 2 am selben Punkt)
  const single = el.rotationPoints.flatMap((d) => (d.orders ?? [d.n]).map((n) => ({ ...d, n })));
  for (const e of [...single, ...el.lines]) {
    const k = classKeys(g, e);
    if (seen.has(k)) continue;
    seen.add(k);
    const d: ElementSpec = 'direction' in e ? { type: e.art, point: e.point, direction: e.direction } : { type: 'rot', n: e.n, point: e.point };
    buttons.push(`<li><button class="linkbtn" type="button" data-explain="${elementKey(e)}">${elementName(d)}</button></li>`);
  }
  return `<ul class="elemList">${buttons.join('')}</ul>`;
}

/** Schritte der Erklärung nacheinander zeigen (0 → 3). */
let walkthrough: ReturnType<typeof setTimeout> | undefined;
/** Schritt für Schritt abspielen: alle Operationen nacheinander, zuletzt die Gittertranslationen. */
let stepWalkthrough: ReturnType<typeof setTimeout> | undefined;
function stopSteps() { clearTimeout(stepWalkthrough); stepWalkthrough = undefined; }
function playSteps() {
  stopSteps();
  z.step = 1;
  update();
  const ende = groupOf(z.group).ordering + 1;
  const next_ = () => {
    // ruht „Schritt für Schritt“ inzwischen (Objekt aus) oder ist es abgewählt, nicht unsichtbar weiterzählen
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
/** Beim Ziehen: Fuss des Objekts minus Zeiger (Bildpunkte), damit das Objekt nicht zum Zeiger springt. */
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
    // zweiter Finger: Zoom (zoom.ts); Leertaste + Ziehen: verschieben
    if (!e.isPrimary || zoom?.gesture()) return;
    if (zoom?.spaceKey() && zoom.beginMove(e)) return;
    if (z.mode !== 'group') { if (sUI.down(e) === 'empty') zoom?.beginMove(e); return; }
    if (derivationActive()) { selectElement(e); return; }
    if (!z.object) return;
    start = [e.clientX, e.clientY];
    if (e.pointerType === 'mouse' || nearObject(e)) {
      drag = true; fixedA = viewA;
      svg.setPointerCapture(e.pointerId);
      const sp = svgPunkt(e); const foot = (viewA as View).toImage(startPlace(z.point, z.cells));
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
    const s0 = (start as Vec2); // beim Ziehen gesetzt
    if (!moved && Math.hypot(e.clientX - s0[0], e.clientY - s0[1]) < 3) return;
    moved = true;
    const sp = svgPunkt(e);
    setPoint((viewA as View).fromImage([sp[0] + offset_[0], sp[1] + offset_[1]]));
  });
  // nach dem Ziehen neu zeichnen: Mit Zoom folgt der Ausschnitt dem losgelassenen Objekt (ohne eigene Mitte)
  const releaseAll = (e: PointerEvent) => {
    if (zoom?.endMove(e)) return;
    const was = drag; drag = false; fixedA = null; sUI.up();
    if (was && z.zoomA > 1) update();
  };
  svg.addEventListener('pointerup', releaseAll);
  svg.addEventListener('pointercancel', releaseAll);
  // Touch: Antippen setzt das Objekt an die Stelle
  svg.addEventListener('click', (e) => {
    if (z.mode !== 'group' || (derivationActive()) || !z.object || (e as PointerEvent).pointerType === 'mouse' || moved || drag) return;
    const p = (viewA as View).fromImage(svgPunkt(e));
    if (p.every((v) => v >= -0.02 && v <= z.cells + 0.02)) setPoint(p);
  });
}

// ------------------------------------------------------------------ Ablauf
let planned = false;
/** Erste Schritte des aktiven Modus zeigen, wenn er neu ist (gesetzt in init). */
let syncIntro = () => {};
/** Ansicht der Einheiten (nach dem Start eingerichtet). */
let unit: ReturnType<typeof setUpUnit> | null = null;

/**
 * Knöpfe, die sich mit ihrer eigenen Handlung sperren können, und wohin der Fokus dann geht: auf den ersten freien,
 * sichtbaren der Liste (Leitfaden Abschn. 5.4). Ausdrücklich gewählt, damit nie „alles löschen“ den Fokus erbt.
 */
const FOCUS_NEXT: Record<string, string[]> = {
  'zoom-a-in': ['zoom-a-out'], 'zoom-a-out': ['zoom-a-in'], 'zoom-a-fit': ['zoom-a-in'],
  'zoom-b-in': ['zoom-b-out'], 'zoom-b-out': ['zoom-b-in'], 'zoom-b-fit': ['zoom-b-in'],
  'explain-forward': ['explain-back', 'explain-close'], 'explain-back': ['explain-forward', 'explain-close'],
  'e-forward': ['e-back'], 'e-back': ['e-forward'],
  's-remove': ['undo'], 'motifs-remove': ['undo'], 'strokes-remove': ['undo'],
  undo: ['s-tool-shift'], 's-tool-erase': ['s-tool-shift'], 's-reset': ['s-preset'],
};

/** Fokus auf das erste freie, sichtbare Element der Liste. */
function focusOn(goals: (Element | null)[]) {
  for (const target_ of goals) {
    if (!(target_ instanceof HTMLElement || target_ instanceof SVGElement) || target_.matches(':disabled') || !target_.getClientRects().length) continue;
    target_.focus({ preventScroll: true });
    // In einem zugeklappten Menü hat ein Element Masse, nimmt den Fokus aber nicht: dann das nächste
    if (document.activeElement === target_) return;
  }
}

/** Ziele zu einem Knopf aus FOKUS_WEITER. */
const continueFrom = (id: string) => (FOCUS_NEXT[id] ?? []).map((i) => document.getElementById(i));

/** Hat f den Knopf mit dem Fokus gesperrt, geht der Fokus weiter (FOKUS_WEITER), statt auf <body> zu fallen. */
function withFocus(f: () => void) {
  const a = document.activeElement;
  f();
  if (a instanceof HTMLButtonElement && a.disabled) focusOn(continueFrom(a.id));
}

function update() {
  withFocus(() => { unit?.reconcile(); syncControls(); sUI.reconcile(); });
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
    if (z.group !== b.dataset.g) { z.explain = null; z.aeParts = []; stopSteps(); if (z.step > 0) z.step = 1; } // Abspielen rechnet mit der Zahl der Schritte der alten Gruppe
    z.group = (b.dataset.g as string); // jeder Knopf trägt data-g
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
      z.lattice[systemNow()][k] = degrees(v); // grad() kennzeichnet nur
      update();
    });
  }
  // zurücksetzen: Startmetrik des Systems
  $('reset-lattice').addEventListener('click', () => { const s = systemNow(); z.lattice[s] = { ...LATTICE_START[s] }; update(); });
  // Alle Einträge „ebenen-…“ im Speicher ausser denen des Quiz löschen, ohne Hash neu laden (Leitfaden Abschn. 5.2)
  $('reset-all').addEventListener('click', () => resetAllSettings('plane-groups'));
  // Kenndaten und die Karten darunter
  $('content').addEventListener('click', (e) => {
    const target_ = (e.target as Element);
    /** Knopf oder Link der Kenndaten, in dem der Klick lag. */
    const nextEntry = (sel: string) => (target_.closest(sel) as HTMLElement | null);
    // Kenndaten „Gitter und Basis“: die gefundene Gruppe im Modus „Ebenengruppen“ öffnen
    const eg = nextEntry('[data-to-group]');
    if (eg) {
      z.mode = 'group'; z.group = (eg.dataset.toGroup as string); z.explain = null; z.aeParts = []; z.step = 0;
      update(); window.scrollTo({ top: 0 });
      focusOn([$('tab-group'), document.getElementById('image-a')]); // der Knopf ist mit den Kenndaten verschwunden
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
  // Erklärungen in Tafel A (#162): höchstens eine, ein zweiter Klick wählt ab
  /** Alle Erklärungen aus, auch das gewählte Element und laufende Abläufe. */
  const explanationsOff = () => { stopSteps(); clearTimeout(walkthrough); phase = 3; z.step = 0; z.buildUp = 0; z.derivation = false; z.explain = null; };
  $('explain-step').addEventListener('click', () => { const an = z.step === 0; explanationsOff(); if (an) z.step = 1; update(); });
  $('explain-buildUp').addEventListener('click', () => { const an = z.buildUp === 0; explanationsOff(); if (an) z.buildUp = 1; update(); });
  $('explain-derivation').addEventListener('click', () => { const an = !z.derivation; explanationsOff(); z.derivation = an; update(); });
  /** @param d Schritt der gewählten Erklärung um d ändern */
  const explainStep = (d: number) => {
    stopSteps();
    if (z.step > 0) z.step = Math.min(groupOf(z.group).ordering + 1, Math.max(1, z.step + d));
    else if (z.buildUp > 0) z.buildUp = Math.min(derivation(groupOf(z.group)).maxDepth, Math.max(1, z.buildUp + d));
    update();
  };
  $('explain-back').addEventListener('click', () => explainStep(-1));
  $('explain-forward').addEventListener('click', () => explainStep(1));
  $('explain-play').addEventListener('click', () => { if (z.derivation) play(); else playSteps(); });
  // ×: die Leiste verschwindet, der Fokus geht an das Menü „Erklärung“ (die Auswahl darin ist zugeklappt)
  $('explain-close').addEventListener('click', () => {
    explanationsOff(); update();
    focusOn([document.querySelector('#m-explanation > summary'), document.getElementById('image-a')]);
  });
  setUpPointer();
  zoom = setUpZoom({ z, viewA: () => (z.mode === 'group' ? viewA : sUI.viewA()), paused: zoomIdle, update, svgPunkt });
  // Telefon: eine Tafel oben, Umschalter
  const showPanel = (fig: string) => {
    document.body.dataset.fig = fig;
    elements('.figswitch button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.fig === fig)));
  };
  elements('.figswitch button').forEach((b) => b.addEventListener('click', () => showPanel(b.dataset.fig ?? 'a')));
  // Erste Schritte je Modus: beim ersten Aufruf eines Modus, wegklickbar; nicht für den Modus, in dem ein Link die
  // App öffnet (für die Sitzung, nicht gespeichert). Gespeichert: die gesehenen Modi (introGesehen in state.ts).
  // „?“ führt zur Hilfeseite (help.html), dort stehen sie als Anleitung.
  const INTRO = 'plane-groups-intro';
  let seen: Set<string> = new Set();
  try { seen = introSeen(localStorage.getItem(INTRO)); } catch { /* ohne Speicher weiter */ }
  const viaLink: Set<string> = new Set(location.hash.length > 1 ? [z.mode] : []);
  /** Gibt es Erste Schritte für den Modus? („Muster entwerfen“ bekommt sie mit 4c.) */
  const hasIntro = () => FIRST_STEPS.some((a) => a.mode === z.mode);
  const intro = (an: boolean) => {
    const show = an && !z.unit; // in einer Einheit führt die Einheit selbst
    $('intro').hidden = !show; if (!show) firstSteps.list(); else if (window.matchMedia('(min-width: 720px)').matches) section('m-practise').open = true;
  };
  const closeIntro = () => {
    const withFocusInside = $('intro').contains(document.activeElement);
    intro(false);
    // die Karte ist weg, darunter beginnen die Experimente
    if (withFocusInside) focusOn([document.querySelector('#sec-experiments > summary'), document.querySelector('#m-practise > summary')]);
    seen.add(z.mode);
    try { localStorage.setItem(INTRO, [...seen].join(',')); } catch { /* ohne Speicher weiter */ }
  };
  let introMode: string | null = location.hash.length > 1 ? z.mode : null;
  // Erste Schritte (kurz, zur Bedienung) und Experimente (eigener Abschnitt) mit derselben Mechanik
  // (packages/shared/js/walkthrough.ts): Handlungen setzen den Zustand über die Link-Adresse; am Telefon zeigt die App
  // danach die Tafel mit dem Symmetriegerüst bzw. der Struktur
  // Handlungen aus Experimenten, Skript und Fragen: Die gezeigte Einheit bleibt.
  const applyTo = (h: string) => { const e = z.unit; applyHash(z, h); z.unit = e; showPanel('a'); update(); };
  const urlState = () => hashOf(z);
  const notesUrl = (anchor: string) => `notes.html#${anchor}`;
  const acts = {
    add: () => { sUI.setTool('add'); showPanel('a'); update(); },
    experiments: () => { section('m-practise').open = true; const d = section('sec-experiments'); d.open = true; d.scrollIntoView({ block: 'nearest' }); },
  };
  const firstSteps = walkthroughCard($('walkthrough'), FIRST_STEPS, { applyTo, urlState, acts, notesUrl, list: false, onCompletion: () => closeIntro() });
  // Reihenfolge nach den Kapiteln des Skripts (EXPERIMENTE in src/help-data.ts, gleich auf der Hilfeseite), gegliedert nach KAPITEL
  const experiments = walkthroughCard($('experiments'), EXPERIMENTS, { applyTo, urlState, acts, notesUrl, storage: 'plane-groups-experiments', chapter: CHAPTERS });
  firstSteps.mode(z.mode); experiments.mode(z.mode);
  syncIntro = () => {
    if (z.mode === introMode) return;
    introMode = z.mode;
    firstSteps.mode(z.mode); experiments.mode(z.mode);
    intro(hasIntro() && !seen.has(z.mode) && !viaLink.has(z.mode));
  };
  $('intro-close').addEventListener('click', closeIntro);
  // Von der Hilfeseite: „In der App ausprobieren“ startet ein Experiment (index.html?experiment=<id>#…)
  // (in den Modus des Experiments wechseln und die Erste Schritte schliessen, die ohne Hash sonst zugleich erschienen)
  experimentFromUrl(experiments, EXPERIMENTS, {
    selectMode: (m) => { if (m === 'group' || m === 'structure' || m === 'design') { z.mode = m; update(); } },
    closeFirstSteps: () => intro(false),
    open_: acts.experiments,
  });
  $('copy-link').addEventListener('click', () => {
    const url = location.origin + location.pathname + searchWithoutLanguage(location.search) + hashOf(z);
    navigator.clipboard?.writeText(url);
  });
  setUpFrame(update);
  unit = setUpUnit({ z, applyTo, urlState, acts, update: () => update() });
  initHelp({ tips: TIPS, sections: SECTIONS, labels: LABELS, helpMode: () => z.mode });
  for (const b of elements('.figswitch button')) { const t = FIG_TIPS[(b.dataset.fig as 'a' | 'b')]; if (t) setTip(b, t); }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', update);
  $('app-version').innerHTML = `<a href="${REPO}">Version ${VERSION}</a>`;
  update();
}

init();
limitEnterKey();
offline({ local: true, reloadPage: true });
