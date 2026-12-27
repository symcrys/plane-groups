// Steuerung der App: Zustand, Bedienelemente, Zeichnen der Tafeln, Kenndaten.

// Schriften für den Bildexport: Der Build setzt die Adresse der gebauten Datei ein
import { initLanguage, searchWithoutLanguage, t } from 'kristallographie-gemeinsam/js/language.ts';
import sans400 from 'kristallographie-gemeinsam/fonts/ibm-plex-sans-latin-400-normal.woff2?url';
import sans400kursiv from 'kristallographie-gemeinsam/fonts/ibm-plex-sans-latin-400-italic.woff2?url';
import sans600 from 'kristallographie-gemeinsam/fonts/ibm-plex-sans-latin-600-normal.woff2?url';
import serif500 from 'kristallographie-gemeinsam/fonts/source-serif-4-latin-500-normal.woff2?url';
import { initHelp, setTip } from 'kristallographie-gemeinsam/js/help.ts';
import { setUpZoom } from './zoom.ts';
import { walkthroughCard } from 'kristallographie-gemeinsam/js/ablauf.ts';
import { offline, limitEnterKey, resetAllSettings, $, input_, button, section, element, elements, graphic, exportMenu, download, toClipboard } from 'kristallographie-gemeinsam/js/seite.ts';
import { TIPS, SECTIONS, LABELS, FIRST_STEPS, LATTICE_FIXED, FIG_TIPS } from './hilfetexte.ts';
import { EXPERIMENTS } from './hilfe-daten.ts';
import { CHAPTERS } from './quiz-kapitel.ts';
import { experimentFromUrl } from 'kristallographie-gemeinsam/js/hilfe-seite.ts';
import { VERSION } from './version.ts';
import { PLANE_GROUPS, planeGroup, SYSTEMS, BRAVAIS, ORIGIN } from './ebenengruppen.ts';
import { group as gruppeVon, pos, mod1, pointGroup, pointOnPosition } from './symmetrie.ts';
import { panelA, panelB, OBJECT_OUTLINE, explaining, stepActs, rotSymbol, elementsInRange, visible, metric, startPlace, stepData, opNumber, degrees } from './zeichnung.ts';
import { derivation, elementKey, classKeys } from './herkunft.ts';
import { explanationHTML, elementName } from './herkunft-text.ts';
import { startState, hashOf, applyHash, FREE, LATTICE_START, LATTICE_RANGE, likePreset, fromStorage, storageState, introSeen } from './zustand.ts';
import { structureUI } from './struktur-ui.ts';
import { setUpFrame } from './rahmen.ts';
import { setUpUnit } from './einheit.ts';
import { aeHTML, coordHTML, opHTML, posHTML, symbolHTML, numberText, coordText, decimal, directionsLegend } from './text.ts';
import { stereoLink, stereoNote } from './verweise.ts';
import { stepHTML } from './schritte.ts';
import { schoenfliesHTML, CONWAY, CONWAY_NOTE } from './symbole.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Colors, View, Explanation, VisibleRotationPoint, VisibleLine } from './zeichnung.ts';
import type { Group } from './symmetrie.ts';
import type { ToggleField } from './zustand.ts';
import type { ElementSpec } from './herkunft-text.ts';

initLanguage(); // vor allem, was Texte der Seite liest oder setzt

// Elemente der Seite (index.html) über die geprüften Helfer aus pakete/gemeinsam/js/seite.ts
// ($, eingabe, knopf, element, elemente, grafik)
const REPO = 'https://github.com/symcrys/plane-groups';
// Touch nach dem zuletzt benutzten Gerät (`data-zeiger` aus help.ts, Leitfaden 5.2), vor der ersten Eingabe nach der Media Query
const coarseMq = window.matchMedia('(pointer: coarse)');
const coarse = { get matches() { const g = document.documentElement.dataset.zeiger; return g ? g === 'touch' : coarseMq.matches; } };

// ------------------------------------------------------------------ Zustand
const STORAGE = 'ebenen-zustand';
let stored: unknown = null;
try { stored = JSON.parse(localStorage.getItem(STORAGE) || 'null'); } catch { /* ohne Speicher weiter */ }
// Speicher und Link durch dieselben Prüfungen (zustand.ts, Leitfaden Abschn. 5.2)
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
  if (z.modus !== 'eg') content = sUI.bild(f, panel);
  else content = panel === 'a' ? panelA(z.gruppe, z, f, { phase }).svg : panelB(z.gruppe, z, f).svg;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520" width="520" height="520">${content}</svg>`;
}
/** Dateiname ohne Endung, z. B. p4gm-symmetriegeruest oder struktur-graphen-muster. */
function imageName(panel: string) {
  const was = z.modus === 'struktur' ? `struktur-${z.struktur.preset && likePreset(z.struktur) ? z.struktur.preset : 'eigene'}` : z.modus === 'entwurf' ? `entwurf-${z.entwurf.gruppe}` : z.gruppe;
  const part = panel === 'b' ? 'muster' : z.modus === 'struktur' ? 'struktur' : z.modus === 'entwurf' ? 'entwurf' : 'symmetriegeruest';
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
/** Export je Tafel als ein Knopf mit Menü (pakete/gemeinsam/js/seite.ts, Leitfaden Abschn. 4). Das Bild entsteht beim Klick, damit es die Ansicht dann zeigt. */
function exportButtons() {
  for (const panel of ['a', 'b']) {
    exportMenu(button(`export-${panel}`), [
      { text: t('Kopieren (PNG)', 'Copy (PNG)'), tun: () => { const svg = imageSVG(panel); return toClipboard(() => imagePNG(svg)); }, success: t('Kopiert', 'Copied') },
      { text: t('SVG-Datei speichern', 'Save SVG file'), tun: () => download(new Blob([imageSVG(panel)], { type: 'image/svg+xml' }), `${imageName(panel)}.svg`) },
      { text: t('PNG-Datei speichern', 'Save PNG file'), tun: async () => { const svg = imageSVG(panel); const name = `${imageName(panel)}.png`; download(await imagePNG(svg), name); } },
    ]);
  }
}

// ------------------------------------------------------------------ Gruppenwahl
function buildSelection() {
  const systems = [...new Set(PLANE_GROUPS.map((g) => g.system))];
  $('picker').innerHTML = systems.map((sys) => t(`<div class="sysrow"><span class="sys">${SYSTEMS[sys].name}</span><div class="btns">${
    PLANE_GROUPS.filter((g) => g.system === sys).map((g) => `<button class="pgb" type="button" data-g="${g.symbol}" aria-pressed="false" data-tip="Nr. ${g.nr}, Punktgruppe ${g.punktgruppe}">${symbolHTML(g.symbol)}</button>`).join('')
  }</div></div>`, `<div class="sysrow"><span class="sys">${SYSTEMS[sys].name}</span><div class="btns">${
    PLANE_GROUPS.filter((g) => g.system === sys).map((g) => `<button class="pgb" type="button" data-g="${g.symbol}" aria-pressed="false" data-tip="No. ${g.nr}, point group ${g.punktgruppe}">${symbolHTML(g.symbol)}</button>`).join('')
  }</div></div>`)).join('');
}
function syncSelection() {
  elements('#picker .pgb').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === z.gruppe)));
}

// ------------------------------------------------------------------ Bedienelemente abgleichen
const systemNow = () => planeGroup(z.gruppe).system;
/** „Herkunft der Elemente“ wirkt: gewählt und mit Symmetrieelementen (ohne diese ruht es, bleibt aber gewählt). */
const derivationActive = () => z.herkunft && z.elemente;
/** Grund, wenn Füllen und Zoom ruhen (erklaerend in zeichnung.ts). */
const WHILE_EXPLAINING = t('solange „Schritt für Schritt“, der Aufbau oder „Herkunft der Elemente“ aktiv ist', 'while “Step by step”, the build-up or “Origin of the elements” is active');
/**
 * Erklärungen in Tafel A (#162, Leitfaden Abschn. 5.1): Auswahl „Schritt für Schritt“, „Aufbau aus Erzeugenden“ oder
 * „Herkunft der Elemente“ im Kopf, höchstens eine (Thomas, 13.11.2026), die Leiste unter der Zeichnung. Eine gewählte
 * Erklärung, die gerade nicht wirken kann, bleibt gewählt und ruht; die Leiste nennt den Grund (Leitfaden Abschn. 5.2).
 */
function syncExplanation() {
  const g = gruppeVon(z.gruppe);
  const maxS = derivation(g).maxDepth;
  if (z.aufbau > maxS) z.aufbau = maxS;
  const nSteps = g.ordering + 1; // N Operationen der ITA-Liste, dann die Gittertranslationen
  if (z.schritt > nSteps) z.schritt = nSteps;
  const stepReason = !z.objekt ? t('nur mit „Objekt in allgemeiner Lage“', 'only with “Object in general position”') : '';
  const buildUpReason = !z.elemente ? t('nur mit „Symmetrieelemente“', 'only with “Symmetry elements”') : maxS === 0 ? t('p1 hat ausser den Translationen keine Symmetrieelemente', 'p1 has no symmetry elements other than the translations') : '';
  const derivationReason = !z.elemente ? t('nur mit „Symmetrieelemente“', 'only with “Symmetry elements”') : '';
  const ks = button('erkl-schritt'); const ka = button('erkl-aufbau'); const kh = button('erkl-herkunft');
  ks.setAttribute('aria-pressed', String(z.schritt > 0));
  ka.setAttribute('aria-pressed', String(z.aufbau > 0));
  kh.setAttribute('aria-pressed', String(z.herkunft));
  // gesperrt, solange nicht wählbar; eine gewählte bleibt frei, damit man sie abwählen kann
  ks.disabled = !z.objekt && z.schritt === 0;
  ka.disabled = buildUpReason !== '' && z.aufbau === 0;
  kh.disabled = derivationReason !== '' && !z.herkunft;
  // Leiste: Stand der gewählten Erklärung oder der Grund, warum sie ruht
  const bar_ = $('erkl-leiste');
  const active = z.modus === 'eg' && (z.schritt > 0 || z.aufbau > 0 || z.herkunft);
  bar_.hidden = !active;
  if (!active) return;
  const isStep = z.schritt > 0;
  const isDerivation = z.herkunft;
  const reason = isDerivation ? derivationReason : isStep ? stepReason : buildUpReason;
  const name = isDerivation ? t('Herkunft der Elemente', 'Origin of the elements') : isStep ? t('Schritt für Schritt', 'Step by step') : t('Aufbau aus Erzeugenden', 'Build from generators');
  // „Herkunft der Elemente“: Hinweis bzw. das gewählte Element, Abspielen wiederholt seinen Ablauf (Wahl Thomas)
  button('erkl-zurueck').hidden = isDerivation;
  button('erkl-vor').hidden = isDerivation;
  button('erkl-abspielen').hidden = !isStep && !isDerivation;
  let snapshot;
  if (reason) snapshot = `${name}: ${reason}`;
  else if (isDerivation) {
    const e = z.erkl ? derivation(g).elemente.get(z.erkl) : undefined;
    snapshot = e ? t(`Herkunft: ${elementName(e.element)}`, `Origin: ${elementName(e.element)}`)
      : t('<span class="only-fine">Element anklicken: woher es kommt</span><span class="only-coarse">Element antippen: woher es kommt</span>', '<span class="only-fine">Click an element: where it comes from</span><span class="only-coarse">Tap an element: where it comes from</span>');
  } else if (isStep) {
    const sd = stepData(g, startPlace(z.punkt, z.zellen), z.schritt);
    const was = sd.translations ? t('die Gittertranslationen', 'the lattice translations') : sd.k === 1 ? t('die Identität', 'the identity') : t(`Operation (${opNumber(sd.images[sd.images.length - 1])})`, `operation (${opNumber(sd.images[sd.images.length - 1])})`);
    snapshot = t(`Schritt <b>${z.schritt}</b> von ${nSteps}<span class="erkl-was">: ${was}</span>`, `Step <b>${z.schritt}</b> of ${nSteps}<span class="erkl-was">: ${was}</span>`);
  } else snapshot = t(`Schritt <b>${z.aufbau}</b> von ${maxS}<span class="erkl-was">: ${z.aufbau === 1 ? 'die Erzeugenden' : 'neue Elemente hervorgehoben'}</span>`, `Step <b>${z.aufbau}</b> of ${maxS}<span class="erkl-was">: ${z.aufbau === 1 ? 'the generators' : 'new elements highlighted'}</span>`);
  $('erkl-stand').innerHTML = snapshot;
  if (isDerivation) { button('erkl-abspielen').disabled = !!reason || !z.erkl; return; }
  const ende = isStep ? nSteps : maxS;
  const level = isStep ? z.schritt : z.aufbau;
  button('erkl-zurueck').disabled = !!reason || level <= 1;
  button('erkl-vor').disabled = !!reason || level >= ende;
  button('erkl-abspielen').disabled = !!reason;
}

function syncControls() {
  input_('opt-elemente').checked = z.elemente;
  input_('opt-objekt').checked = z.objekt;
  input_('opt-ae').checked = z.ae;
  input_('opt-zellen').checked = z.zellen === 2;
  // Einrasten: Schalter in Tafel A für alle Modi (#130); in „Ebenengruppen“ ruht er ohne Objekt (Grund in der Legende)
  $('werkzeug-einrasten').setAttribute('aria-pressed', String(z.einrasten));
  button('werkzeug-einrasten').disabled = z.modus === 'eg' && !z.objekt;
  input_('opt-orbit').checked = z.orbit;
  input_('opt-orbit').disabled = !z.objekt;
  element('#row-orbit .why').textContent = z.objekt ? '' : t('nur mit „Objekt in allgemeiner Lage“', 'only with “Object in general position”');
  elements('#seg-form button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.form === z.form)));
  input_('v-farben').checked = z.farben;
  syncExplanation();
  document.body.classList.toggle('herkunft', derivationActive());
  // Erklärungen (Schritt für Schritt, Aufbau, Herkunft der Elemente): der Zoom von Tafel A ruht und kommt beim
  // Verlassen zurück
  const calm = zoomIdle();
  zoom?.reconcile();
  // Füllen: wirkt, wo es eine Gruppe gibt; in „Gitter und Basis“ die bestimmte, ohne Basis also keine, im Entwurf die gewählte
  const determined = z.modus !== 'eg' ? sUI.determined() : null;
  const fillReason = z.modus !== 'eg' ? (determined ? '' : t('nur mit bestimmter Ebenengruppe (die Basis ist leer)', 'only with a determined plane group (the basis is empty)')) : calm ? t(`ruht, ${WHILE_EXPLAINING}`, `paused ${WHILE_EXPLAINING}`) : '';
  input_('opt-fuell').checked = z.aeFuell;
  input_('opt-fuell').disabled = fillReason !== '';
  element('#row-fuell .why').textContent = fillReason;
  input_('v-muster-el').checked = z.musterElemente;
  input_('v-tapete').checked = z.tapete;
  input_('v-muster-el').disabled = z.tapete;
  // Objekt
  const p = z.punkt.map(mod1);
  for (const [k, i] of ([['x', 0], ['y', 1]] as [string, number][])) {
    input_(`obj-${k}`).value = String(p[i]);
    input_(`obj-${k}`).disabled = !z.objekt;
    $(`obj-${k}-out`).textContent = numberText(p[i]);
  }
  input_('obj-groesse').value = String(z.objectSize);
  input_('obj-groesse').disabled = !z.objekt;
  $('obj-groesse-out').textContent = `${decimal(z.objectSize, 2)} ×`;
  $('obj-why').textContent = z.objekt ? '' : t('Nur mit „Objekt in allgemeiner Lage“.', 'Only with “Object in general position”.');
  button('reset-objekt').disabled = !z.objekt;
  // Gitter: die freien Parameter des Systems, im Bereich GITTER_BEREICH
  const sys = systemNow();
  const latticeP = z.gitter[sys];
  for (const k of (['ba', 'gamma'] as ('ba' | 'gamma')[])) {
    const [lo, hi] = LATTICE_RANGE[k];
    input_(`lat-${k}`).min = String(lo); input_(`lat-${k}`).max = String(hi);
    input_(`lat-${k}`).value = String(latticeP[k]);
    input_(`lat-${k}`).disabled = !FREE[sys].includes(k);
    $(`lat-${k}-out`).textContent = k === 'ba' ? decimal(latticeP.ba, 2) : `${decimal(latticeP.gamma, 1)}°`;
  }
  // unter gesperrten Reglern nur der Grund in einem Halbsatz, die Erklärung im ⓘ (Leitfaden Abschn. 5.2, #162)
  $('lat-why').innerHTML = LATTICE_FIXED[sys];
  button('reset-gitter').disabled = FREE[sys].length === 0;
}

// ------------------------------------------------------------------ Zeichnen
let viewA: View | null = null;
/** Massstab des Objekts in Tafel A (tafelA, objektMassstab), für den Treffer beim Ziehen. */
let scaleObjectA = 1;
/** Zoom von Tafel A ruht: in „Ebenengruppen“ während einer Erklärung (erklaerend in zeichnung.ts). */
const zoomIdle = () => z.modus === 'eg' && explaining(z);
/** Ansicht von Tafel A, die beim Ziehen des Objekts stehen bleibt, bis man loslässt. */
let fixedA: View | null = null;
/** Tafel A der Gruppe; Mitte des Ausschnitts aus z.ausschnitt, sonst das Objekt. */
function panelANow(f: Colors) {
  const a = panelA(z.gruppe, z, f, { phase, centre: z.ausschnitt.eg, fixed: drag ? fixedA : null });
  scaleObjectA = a.scaleObject;
  return a;
}
/** Zoom und Verschieben der Tafeln (zoom.ts), eingerichtet in init(). */
let zoom: ReturnType<typeof setUpZoom> | null = null;
/** Breite / Höhe des Felds von Tafel B: im Vollbild und vergrössert nicht quadratisch, das Muster füllt es. */
let fieldB = 1;
const sUI = structureUI({ z, farben: colors, update: () => update(), svgPunkt: (e) => svgPunkt(e), coarse, fieldB: () => fieldB });
new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  if (!width || !height) return;
  const field = Math.round((width / height) * 100) / 100;
  if (field !== fieldB) { fieldB = field; update(); }
}).observe(graphic('bild-b'));
let explanation: Explanation | null = null;
let phase = 3;
/** Name von Tafel A je Modus, mit der Bedienung über die Tastatur (zoom.ts). */
const NAME_A = { eg: t('Symmetriegerüst der Elementarzelle', 'Symmetry diagram of the unit cell'), struktur: t('Struktur: gegebene und konventionelle Zelle', 'Structure: given and conventional cell'), entwurf: t('Entwurf in der Elementarzelle', 'Design in the unit cell') };
function draw() {
  graphic('bild-a').setAttribute('aria-label', t(`${NAME_A[z.modus]}; mit Zoom verschieben die Pfeiltasten den Ausschnitt, + und − zoomen`, `${NAME_A[z.modus]}; when zoomed, the arrow keys move the view, + and − zoom`));
  if (z.modus !== 'eg') { viewA = null; $('sub-a').textContent = z.modus === 'struktur' ? t('gegebene und konventionelle Zelle', 'given and conventional cell') : t('Elementarzelle', 'unit cell'); sUI.zeichnen(); return; }
  const f = colors();
  const a = panelANow(f);
  viewA = a.view;
  explanation = a.erklaerung;
  // unbekanntes Element (z. B. aus einem alten Link): verwerfen und die Bedienung neu abgleichen, die es
  // sonst noch als laufende Erklärung zählt (Füllen und Zoom ruhen)
  if (z.erkl && derivationActive() && !explanation) { z.erkl = null; update(); }
  graphic('bild-a').innerHTML = a.svg;
  const b = panelB(z.gruppe, z, f, { feld: fieldB });
  graphic('bild-b').setAttribute('viewBox', b.viewBox);
  graphic('bild-b').innerHTML = b.svg;
  $('sub-a').textContent = z.zellen === 2 ? t('2 × 2 Elementarzellen', '2 × 2 unit cells') : t('Elementarzelle', 'unit cell');
  legend(f);
  keyData();
}

function legend(f: Colors) {
  const g = gruppeVon(z.gruppe);
  const sys = g.data.system;
  const items = [];
  const el = elementsInRange(g, 1);
  const color = (pos: number) => (z.farben ? f.dir[pos - 1] : f.ink);
  if (z.elemente) {
    const orders = [...new Set(el.drehpunkte.map((d) => d.n))].sort();
    for (const n of orders) items.push(t(`<span class="lg"><svg class="sym-icon" width="22" height="22" viewBox="0 0 22 22">${rotSymbol(n, [11, 11], color(1), f.paper)}</svg>${n}-zähliger Drehpunkt</span>`, `<span class="lg"><svg class="sym-icon" width="22" height="22" viewBox="0 0 22 22">${rotSymbol(n, [11, 11], color(1), f.paper)}</svg>${n}-fold rotation point</span>`));
    const kinds = new Set(el.lines.map((l) => l.art));
    const line = (dash: boolean) => `<svg width="24" height="10" viewBox="0 0 24 10"><line x1="1" y1="5" x2="23" y2="5" stroke="${f.ink}" stroke-width="${dash ? 2 : 2.8}" ${dash ? 'stroke-dasharray="6 4"' : 'stroke-linecap="round"'}/></svg>`;
    if (kinds.has('spiegel')) items.push(t(`<span class="lg">${line(false)}Spiegellinie</span>`, `<span class="lg">${line(false)}mirror line</span>`));
    if (kinds.has('gleit')) items.push(t(`<span class="lg">${line(true)}Gleitspiegellinie</span>`, `<span class="lg">${line(true)}glide line</span>`));
    if (z.farben) items.push(...directionsLegend(sys, el.lines, f));
  }
  if (z.objekt) {
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.upper}"></i>gleiche Händigkeit</span>`, `<span class="lg"><i class="sw" style="background:${f.upper}"></i>same handedness</span>`));
    if (g.alle.some((o) => o.R[0][0] * o.R[1][1] - o.R[0][1] * o.R[1][0] < 0)) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent2}"></i>Spiegelbild</span>`, `<span class="lg"><i class="sw" style="background:${f.accent2}"></i>mirror image</span>`));
  }
  if (z.objekt) {
    items.push(t(`<span class="lg"><svg width="20" height="20" viewBox="-10 -10 20 20"><circle r="8" fill="none" stroke="${f.accent}" stroke-width="1.6" stroke-dasharray="2.6 2.2"/></svg>Ausgangsobjekt</span>`, `<span class="lg"><svg width="20" height="20" viewBox="-10 -10 20 20"><circle r="8" fill="none" stroke="${f.accent}" stroke-width="1.6" stroke-dasharray="2.6 2.2"/></svg>original object</span>`));
  }
  if (z.ae) items.push(t(`<span class="lg"><i class="sw" style="background:${f.crystal}"></i>asymmetrische Einheit</span>`, `<span class="lg"><i class="sw" style="background:${f.crystal}"></i>asymmetric unit</span>`));
  if (!z.objekt && z.aeFuell) {
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.upper}"></i>gleiche Händigkeit</span>`, `<span class="lg"><i class="sw" style="background:${f.upper}"></i>same handedness</span>`));
    if (gruppeVon(z.gruppe).alle.some((o) => o.R[0][0] * o.R[1][1] - o.R[0][1] * o.R[1][0] < 0)) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent2}"></i>Spiegelbild</span>`, `<span class="lg"><i class="sw" style="background:${f.accent2}"></i>mirror image</span>`));
  }
  if (stepActs(z)) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent}"></i>aktuelle Operation; (n): Nummer in der Liste der Symmetrieoperationen</span>`, `<span class="lg"><i class="sw" style="background:${f.accent}"></i>current operation; (n): number in the list of symmetry operations</span>`));
  if (z.aeParts?.length) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent2};opacity:0.45"></i>gewählte Bedingungen erfüllt</span>`, `<span class="lg"><i class="sw" style="background:${f.accent2};opacity:0.45"></i>selected conditions fulfilled</span>`));
  if (z.elemente && z.aufbau > 0) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent2};opacity:0.5"></i>neu in Schritt ${z.aufbau}</span>`, `<span class="lg"><i class="sw" style="background:${f.accent2};opacity:0.5"></i>new in step ${z.aufbau}</span>`));
  if (explanation?.art === 'kopie') {
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.fc3}"></i>V, Vorbild</span>`, `<span class="lg"><i class="sw" style="background:${f.fc3}"></i>V, model</span>`));
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.fc4}"></i>t, Gittertranslation</span>`, `<span class="lg"><i class="sw" style="background:${f.fc4}"></i>t, lattice translation</span>`));
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent}"></i>Element von C</span>`, `<span class="lg"><i class="sw" style="background:${f.accent}"></i>element of C</span>`));
  } else if (explanation) {
    if (!explanation.generators) items.push(t(`<span class="lg"><i class="sw" style="background:${f.fc3}"></i>B, zuerst</span>`, `<span class="lg"><i class="sw" style="background:${f.fc3}"></i>B, first</span>`));
    items.push(`<span class="lg"><i class="sw" style="background:${f.fc4}"></i>${explanation.generators ? 'C' : t('A, dann', 'A, then')}</span>`);
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent}"></i>Element von C</span>`, `<span class="lg"><i class="sw" style="background:${f.accent}"></i>element of C</span>`));
  }
  // dass Füllen und Zoom ruhen, zeigen die gesperrten Knöpfe; den Grund für „Füllen“ nennt die Seitenleiste
  if (!z.objekt) items.push(t(`<span class="lg hint">Einrasten${z.schritt > 0 ? '' : ' und „Schritt für Schritt“'} nur mit „Objekt in allgemeiner Lage“</span>`, `<span class="lg hint">Snapping${z.schritt > 0 ? '' : ' and “Step by step”'} only with “Object in general position”</span>`));
  // Grund gesperrter Erklärungen, die nicht gewählt sind (gewählte nennen ihn in der Leiste; Leitfaden Abschn. 5.2)
  if (!z.elemente) {
    const locked = [z.aufbau > 0 ? '' : t('„Aufbau aus Erzeugenden“', '“Build from generators”'), z.herkunft ? '' : t('„Herkunft der Elemente“', '“Origin of the elements”')].filter(Boolean);
    if (locked.length) items.push(t(`<span class="lg hint">${locked.join(' und ')} nur mit „Symmetrieelemente“</span>`, `<span class="lg hint">${locked.join(' and ')} only with “Symmetry elements”</span>`));
  }
  else if (derivation(gruppeVon(z.gruppe)).maxDepth === 0 && z.aufbau === 0) items.push(t('<span class="lg hint">„Aufbau aus Erzeugenden“: p1 hat ausser den Translationen keine Symmetrieelemente</span>', '<span class="lg hint">“Build from generators”: p1 has no symmetry elements other than the translations</span>'));
  // bei „Herkunft der Elemente“ sagt die Leiste unter der Zeichnung, was ein Klick tut
  if (!derivationActive() && z.objekt) items.push(t(`<span class="lg hint"><span class="only-fine">Objekt ziehen oder Stelle anklicken</span><span class="only-coarse">Objekt ziehen oder Stelle antippen</span></span>`, `<span class="lg hint"><span class="only-fine">Drag the object or click a position</span><span class="only-coarse">Drag the object or tap a position</span></span>`));
  $('legend').innerHTML = items.join('');
}

// ------------------------------------------------------------------ Kenndaten

/** Ursprung als HTML: Text aus URSPRUNG (die Symbole m und g nach einem Leerzeichen kursiv, nicht das g in „beliebig“) oder Lage. */
const originHTML = (u: string) => (ORIGIN[u] ? ORIGIN[u].replace(/ ([mg])\b/g, ' <i>$1</i>') : `${t('auf', 'on')} ${posHTML(u)}`);
/** Bedingungen der asymmetrischen Einheit als Knöpfe: Tafel A zeigt, wo sie erfüllt sind. */
function aeConditions(g: Group) {
  const parts = g.aeConditions.map((b) => b.text);
  const choice = z.aeParts ?? [];
  const buttons = parts.map((part, i) => t(`<button type="button" class="aeteil" data-aeteil="${i}" aria-pressed="${choice.includes(i)}" data-tip="Zeigen, wo diese Bedingung erfüllt ist.">${aeHTML(part)}</button>`, `<button type="button" class="aeteil" data-aeteil="${i}" aria-pressed="${choice.includes(i)}" data-tip="Show where this condition is fulfilled.">${aeHTML(part)}</button>`)).join('<span class="sep">;</span> ');
  const note_ = !choice.length
    ? t('Bedingung antippen: Das Symmetriegerüst zeigt, wo sie erfüllt ist.', 'Tap a condition: the symmetry diagram shows where it is fulfilled.')
    : choice.length === parts.length
      ? t('Alle Bedingungen zusammen: Das ist die asymmetrische Einheit.', 'All conditions together: that is the asymmetric unit.')
      : t(`Schattiert: wo ${choice.length === 1 ? 'diese Bedingung' : 'diese Bedingungen zusammen'} erfüllt ${choice.length === 1 ? 'ist' : 'sind'}. Weitere antippen, bis alle gewählt sind.`, `Shaded: where ${choice.length === 1 ? 'this condition is' : 'these conditions together are'} fulfilled${choice.length === 1 ? '' : ''}. Tap further ones until all are selected.`);
  return `<span class="aeteile">${buttons}</span><span class="note aehinweis">${note_}${choice.length ? t(' <button type="button" class="linkbtn" data-aeteil-aus data-tip="Auswahl der Bedingungen aufheben.">keine</button>', ' <button type="button" class="linkbtn" data-aeteil-aus data-tip="Clear the selected conditions.">none</button>') : ''}</span>`;
}

/** Wohin der Fokus in den Kenndaten geht, wenn der gemerkte Knopf nach dem Neuzeichnen fehlt. */
const FOCUS_FALLBACK: Record<string, string[]> = {
  'data-aeteil-aus': ['#inhalt [data-aeteil]'], 'data-erkl': ['#inhalt [data-erkl-zu]'],
  // am Telefon kann Tafel A mit dem Menü „Erklärung“ verborgen sein
  'data-erkl-zu': ['#erkl-herkunft', '#m-erklaerung > summary', '#inhalt [data-erkl]'],
};
/**
 * Fokus in den Kenndaten merken (über die Daten-Attribute des Knopfs), damit er ein Neuzeichnen übersteht: Selektoren
 * des Knopfs und seines Ersatzes.
 */
function rememberFocus(): string[] {
  const a = document.activeElement;
  if (!a || !$('inhalt').contains(a)) return [];
  for (const attr of ['data-phase', 'data-abspielen', 'data-erkl-zu', 'data-erkl', 'data-wy', 'data-aeteil', 'data-aeteil-aus']) {
    if (a.hasAttribute(attr)) return [`#inhalt [${attr}${a.getAttribute(attr) ? `="${CSS.escape(a.getAttribute(attr) as string)}"` : ''}]`, ...(FOCUS_FALLBACK[attr] ?? [])];
  }
  return [];
}

function keyData() {
  const g = gruppeVon(z.gruppe);
  const d = g.data;
  const pg = pointGroup(g);
  const l = pos(g, z.punkt);
  const centred = g.centr.length > 1;
  // Lage des Objekts
  const p = l.punkt;
  const coord = coordText(p);
  const fg = ['keiner', 'einer', 'zwei'][l.freiheitsgrade];
  const posBox = !z.objekt ? '' : l.general
    ? t(`<div class="lagebox"><strong>Allgemeine Lage ${g.wyckoff[0].n}<span class="wy">${l.letter}</span></strong>, Objekt bei ${coord}
      <p>Keine Operation ausser der Identität hält das Objekt fest (Lagesymmetrie 1). Deshalb erscheint es ${l.zaehligkeit}-mal je Elementarzelle, so oft wie die Gruppe Operationen je Zelle hat.</p></div>`, `<div class="lagebox"><strong>General position ${g.wyckoff[0].n}<span class="wy">${l.letter}</span></strong>, object at ${coord}
      <p>No operation other than the identity leaves the object in place (site symmetry 1). That is why it appears ${l.zaehligkeit} times per unit cell, as often as the group has operations per cell.</p></div>`)
    : t(`<div class="lagebox"><strong>Spezielle Lage ${l.zaehligkeit}<span class="wy">${l.letter}</span>, Lagesymmetrie ${posHTML(l.symbol)}</strong>, Objekt bei ${coord}
      <p>Das Objekt liegt auf einem Symmetrieelement. ${g.ordering / l.zaehligkeit} der ${g.ordering} Operationen je Zelle halten es fest; deshalb fallen je ${g.ordering / l.zaehligkeit} Bilder zusammen, und es bleiben ${g.ordering}/${g.ordering / l.zaehligkeit} = ${l.zaehligkeit} Stellen je Zelle. Freie Parameter: ${fg}. Ein Objekt, das hier sitzen soll, muss selbst mindestens die Symmetrie ${posHTML(l.symbol)} haben; das Fähnchen hat keine, darum überlagert es sich mit seinen Bildern.</p></div>`, `<div class="lagebox"><strong>Special position ${l.zaehligkeit}<span class="wy">${l.letter}</span>, site symmetry ${posHTML(l.symbol)}</strong>, object at ${coord}
      <p>The object lies on a symmetry element. ${g.ordering / l.zaehligkeit} of the ${g.ordering} operations per cell leave it in place; so ${g.ordering / l.zaehligkeit} images coincide at a time, and ${g.ordering}/${g.ordering / l.zaehligkeit} = ${l.zaehligkeit} sites per cell remain. Free parameters: ${fg}. An object that is to sit here must itself have at least the symmetry ${posHTML(l.symbol)}; the flag has none, so it overlaps with its images.</p></div>`);
  // Operationen
  // Schritt für Schritt: Kasten und die Zeile der aktuellen Operation
  const stepOn = stepActs(z);
  const sd = stepOn ? stepData(g, startPlace(z.punkt, z.zellen), z.schritt) : null;
  const current = sd && !sd.translations ? sd.k - 1 : -1;
  const stepBox = sd ? `<div class="erklaerbox schrittbox" id="schrittbox">${stepHTML(g, sd, l)}</div>` : '';
  // Aufbau aus Erzeugenden: Erklärung des Schritts (die Leiste unter Tafel A schaltet durch, #162)
  const maxAufbau = derivation(g).maxDepth;
  const buildUpBox = z.aufbau > 0 && z.elemente && maxAufbau > 0 ? t(`<div class="erklaerbox" id="aufbaubox"><h3>Aufbau aus Erzeugenden, Schritt ${z.aufbau} von ${maxAufbau}</h3><p>${z.aufbau === 1
    ? `Die Erzeugenden nach den International Tables (${g.generatorNo.map((i) => `(${i})`).join(', ')}) mit ihren Kopien durch das Gitter.`
    : 'Neu hinzugekommen sind die hervorgehobenen Elemente. Sie folgen aus Verknüpfungen mit den Elementen der früheren Schritte; „Herkunft der Elemente“ zeigt, aus welchen.'}</p></div>`, `<div class="erklaerbox" id="aufbaubox"><h3>Build from generators, step ${z.aufbau} of ${maxAufbau}</h3><p>${z.aufbau === 1
    ? `The generators as in the International Tables (${g.generatorNo.map((i) => `(${i})`).join(', ')}) with their copies by the lattice.`
    : 'The highlighted elements are new. They follow from combinations with the elements of the earlier steps; “Origin of the elements” shows from which ones.'}</p></div>`) : '';
  const coordinates = g.wyckoff[0].koord; // allgemeine Lage: die Operationen in Koordinatenschreibweise
  const opsRows = (texts: string[], z0?: string, offset_: number = 0) => coordinates.map((k, i) => `<tr${i + offset_ === current ? ' class="aktiv"' : ''}><td class="num">(${i + 1})</td><td>${coordHTML(k)}${z0 ? ` + (${z0})` : ''}</td><td>${opHTML(texts[i])}</td></tr>`).join('');
  const opsTable = (rows: string) => t(`<div class="tabwrap"><table class="itatab"><thead><tr><th>Nr.</th><th>Koordinaten</th><th>Operation</th></tr></thead><tbody>${rows}</tbody></table></div>`, `<div class="tabwrap"><table class="itatab"><thead><tr><th>No.</th><th>Coordinates</th><th>Operation</th></tr></thead><tbody>${rows}</tbody></table></div>`);
  const ops = opsRows(g.opsText);
  // lange Listen stehen in zwei Spalten: bei zentrierter Zelle je Block eine, sonst je die Hälfte
  const rows = ops.split('</tr>').filter(Boolean).map((r) => `${r}</tr>`);
  const columns = centred
    ? [t(`<tr class="zent"><td colspan="3">für (0, 0)+</td></tr>${ops}`, `<tr class="zent"><td colspan="3">for (0, 0)+</td></tr>${ops}`), t(`<tr class="zent"><td colspan="3">für (½, ½)+</td></tr>${opsRows((g.centrText as string[]), '½, ½', coordinates.length)}`, `<tr class="zent"><td colspan="3">for (½, ½)+</td></tr>${opsRows((g.centrText as string[]), '½, ½', coordinates.length)}`)]
    : rows.length > 4 ? [rows.slice(0, Math.ceil(rows.length / 2)).join(''), rows.slice(Math.ceil(rows.length / 2)).join('')] : [ops];
  const opsTab = columns.length > 1 ? `<div class="paar">${columns.map(opsTable).join('')}</div>` : opsTable(columns[0]);
  // Wyckoff-Lagen
  const wyRows = g.wyckoff.map((w) => {
    return `<tr${w.b === l.letter && z.objekt ? ' class="aktiv"' : ''}><td class="num">${w.n} <span class="wy">${w.b}</span></td><td>${posHTML(w.sym)}</td>
      <td><div class="koords">${w.koord.map(coordHTML).join('')}</div></td>
      <td><button class="setzen" type="button" data-wy="${w.b}" ${z.objekt ? '' : 'disabled'} data-tip="${t('Objekt auf diese Lage setzen.', 'Put the object at this position.')}">${t('setzen', 'set')}</button></td></tr>`;
  }).join('');
  const wyTab = t(`<div class="tabwrap"><table class="itatab"><thead><tr><th>Lage</th><th>Lagesymmetrie</th><th>Koordinaten${centred ? ' (0, 0)+ (½, ½)+' : ''}</th><th></th></tr></thead><tbody>${wyRows}</tbody></table></div>`, `<div class="tabwrap"><table class="itatab"><thead><tr><th>Position</th><th>Site symmetry</th><th>Coordinates${centred ? ' (0, 0)+ (½, ½)+' : ''}</th><th></th></tr></thead><tbody>${wyRows}</tbody></table></div>`);
  const pgLink = `<a href="${stereoLink(d).replace(/&/g, '&amp;')}" target="_blank" rel="noopener" data-tip="${stereoNote(d)}">${symbolHTML(d.punktgruppe)}</a>`;
  const focusEl = rememberFocus();
  $('info').innerHTML = t(`
    <div class="info-head">
      <div class="hm-big">${symbolHTML(d.symbol)}</div>
      <div class="hm-meta"><span>Ebenengruppe Nr. ${d.nr} · ${SYSTEMS[d.system].name}</span><span>International Tables, Vol. A, S. ${d.page}${d.nr === 17 ? '–109' : ''}</span></div>
    </div>
    ${explanation ? `<div class="erklaerbox" id="erklaerbox">${explanationHTML(g, explanation, metric(z.gitter[d.system]), phase)}</div>`
    : derivationActive() ? `<div class="erklaerbox" id="erklaerbox"><h3>Herkunft der Elemente</h3><p>Ein Symmetrieelement im Symmetriegerüst oder hier wählen: Es erscheint, aus welchen zwei Operationen es folgt.</p>${elementList(g)}</div>` : ''}
    ${stepBox}${buildUpBox}
    ${explanation ? '' : posBox}
    <dl class="facts">
      <div><dt>Vollständiges Symbol</dt><dd>${symbolHTML(d.lang)}</dd></div>
      <div><dt>Kristallsystem</dt><dd>${SYSTEMS[d.system].name}</dd></div>
      <div><dt>Bravais-Gitter</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Punktgruppe</dt><dd>${pgLink} <span class="muted" title="Schoenflies-Symbol der Punktgruppe">(${schoenfliesHTML(d.punktgruppe)})</span></dd></div>
      <div><dt><a class="skript-term" href="skript.html#conway">Signatur nach Conway</a></dt><dd title="${CONWAY_NOTE}">${CONWAY[d.symbol]}</dd></div>
      <div><dt>Operationen je Zelle</dt><dd class="num">${g.ordering}</dd></div>
      <div><dt>Ursprung</dt><dd>${originHTML(d.origin)}</dd></div>
      <div class="wide"><dt>Asymmetrische Einheit</dt><dd>${aeConditions(g)}</dd></div>
    </dl>
    <details class="explain"><summary>Erläuterungen</summary>
      <p class="note">Aufbau wie eine Seite in den International Tables for Crystallography, Vol. A, Part 6. Koordinaten in Bruchteilen von <i>a</i> und <i>b</i>; <span class="ov"><i>x</i></span> steht für −<i>x</i>. Die Lagesymmetrie ist orientiert: Die erste Stelle nennt die Drehung, die zweite und dritte die Spiegellinien, deren Normale in der jeweiligen Blickrichtung liegt; ein Punkt heisst „keine“.</p>
      <p class="note">Punktgruppe ${pgLink} (${pg.ordering} Operationen): die Operationen ohne ihren Translationsanteil. Die 10 Punktgruppen der Ebene entsprechen den 10 polaren Punktgruppen im Raum: Drehachsen stehen senkrecht auf der Ebene, Spiegelebenen enthalten ihre Normale. ${['1', 'm'].includes(d.punktgruppe) ? 'Der Link öffnet in der App „Stereographische Projektion“ das Symmetriegerüst dieser Punktgruppe mit Blick entlang c.' : 'Der Link öffnet in der App „Stereographische Projektion“ das Pedion, eine einzelne Kristallfläche, mit Blick senkrecht auf die Fläche: Ihr Muster hat genau die Punktgruppe der Ebene.'}</p>
      <p class="note">In Klammern hinter der Punktgruppe steht ihr Symbol nach Schoenflies (für die Ebenengruppen selbst geben die International Tables keines an). Die Signatur nach Conway (Orbifold-Symbol, Conway, Burgiel und Goodman-Strauss, <i>The Symmetries of Things</i>) beschreibt dieselbe Symmetrie mit vier Merkmalen: * steht für Spiegellinien, Ziffern vor dem * für Drehpunkte, die auf keiner Spiegellinie liegen, Ziffern nach einem * für Schnittpunkte von Spiegellinien (Zahl der Linien), × dafür, dass man eine spiegelbildliche Kopie erreicht, ohne eine Spiegellinie zu überqueren, und o dafür, dass es nur Translationen gibt.</p>
    </details>`, `
    <div class="info-head">
      <div class="hm-big">${symbolHTML(d.symbol)}</div>
      <div class="hm-meta"><span>Plane group No. ${d.nr} · ${SYSTEMS[d.system].name}</span><span>International Tables, Vol. A, p. ${d.page}${d.nr === 17 ? '–109' : ''}</span></div>
    </div>
    ${explanation ? `<div class="erklaerbox" id="erklaerbox">${explanationHTML(g, explanation, metric(z.gitter[d.system]), phase)}</div>`
    : derivationActive() ? `<div class="erklaerbox" id="erklaerbox"><h3>Origin of the elements</h3><p>Choose a symmetry element in the symmetry diagram or here: it shows from which two operations it follows.</p>${elementList(g)}</div>` : ''}
    ${stepBox}${buildUpBox}
    ${explanation ? '' : posBox}
    <dl class="facts">
      <div><dt>Full symbol</dt><dd>${symbolHTML(d.lang)}</dd></div>
      <div><dt>Crystal system</dt><dd>${SYSTEMS[d.system].name}</dd></div>
      <div><dt>Bravais lattice</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Point group</dt><dd>${pgLink} <span class="muted" title="Schoenflies symbol of the point group">(${schoenfliesHTML(d.punktgruppe)})</span></dd></div>
      <div><dt><a class="skript-term" href="skript.html#conway">Conway signature</a></dt><dd title="${CONWAY_NOTE}">${CONWAY[d.symbol]}</dd></div>
      <div><dt>Operations per cell</dt><dd class="num">${g.ordering}</dd></div>
      <div><dt>Origin</dt><dd>${originHTML(d.origin)}</dd></div>
      <div class="wide"><dt>Asymmetric unit</dt><dd>${aeConditions(g)}</dd></div>
    </dl>
    <details class="explain"><summary>Explanations</summary>
      <p class="note">Laid out like a page of the International Tables for Crystallography, Vol. A, Part 6. Coordinates in fractions of <i>a</i> and <i>b</i>; <span class="ov"><i>x</i></span> stands for −<i>x</i>. The site symmetry is oriented: the first position gives the rotation, the second and third the mirror lines whose normal lies along the respective viewing direction; a dot means “none”.</p>
      <p class="note">Point group ${pgLink} (${pg.ordering} operations): the operations without their translation parts. The 10 point groups of the plane correspond to the 10 polar point groups in space: rotation axes are perpendicular to the plane, mirror planes contain its normal. ${['1', 'm'].includes(d.punktgruppe) ? 'In the app “Stereographic Projection” the link opens the symmetry diagram of this point group, viewed along c.' : 'In the app “Stereographic Projection” the link opens the pedion, a single crystal face, viewed perpendicular to the face: its pattern has exactly the point group of the plane.'}</p>
      <p class="note">The symbol in brackets after the point group is its Schoenflies symbol (for the plane groups themselves the International Tables give none). The Conway signature (orbifold symbol; Conway, Burgiel and Goodman-Strauss, <i>The Symmetries of Things</i>) describes the same symmetry with four features: * stands for mirror lines, digits before the * for rotation points that lie on no mirror line, digits after a * for intersections of mirror lines (number of lines), × for the fact that a mirror-image copy is reached without crossing a mirror line, and o for the fact that there are only translations.</p>
    </details>`);
  $('karte-ops').innerHTML = t(`<h2>Symmetrieoperationen</h2>${opsTab}
    <p class="note">Erzeugende: ${g.generatorNo.length ? g.generatorNo.map((i) => `(${i})`).join(', ') : 'nur'} ${g.generatorNo.length ? 'und die' : 'die'} Gittertranslationen <i>t</i>(1, 0), <i>t</i>(0, 1)${centred ? ' sowie <i>t</i>(½, ½)' : ''}.</p>`, `<h2>Symmetry operations</h2>${opsTab}
    <p class="note">Generators: ${g.generatorNo.length ? g.generatorNo.map((i) => `(${i})`).join(', ') : 'only'} ${g.generatorNo.length ? 'and the' : 'the'} lattice translations <i>t</i>(1, 0), <i>t</i>(0, 1)${centred ? ' as well as <i>t</i>(½, ½)' : ''}.</p>`);
  $('karte-lagen').innerHTML = t(`<h2>Lagen (Wyckoff-Lagen)</h2>${wyTab}`, `<h2>Positions (Wyckoff positions)</h2>${wyTab}`);
  focusOn(focusEl.map((sel) => document.querySelector(sel)));
}

// ------------------------------------------------------------------ Objekt setzen und ziehen
function setPoint(p: Vec2, { snapping = z.einrasten && z.objekt, tolerancePx = coarse.matches ? 14 : 9 }: { snapping?: boolean, tolerancePx?: number } = {}) {
  let q = p;
  if (snapping && viewA) {
    const M = metric(z.gitter[systemNow()]);
    const shorter = Math.min(Math.hypot(...M.a), Math.hypot(...M.b));
    const tol = tolerancePx / (viewA.s * shorter);
    const l = pos(gruppeVon(z.gruppe), p, tol);
    // eingerasteter Punkt in derselben Zelle wie p
    q = [l.punkt[0] + Math.round(p[0] - l.punkt[0]), l.punkt[1] + Math.round(p[1] - l.punkt[1])];
  }
  const n = z.zellen;
  z.punkt = (q.map((v) => Math.min(Math.max(v, 0), n - 1e-9)) as Vec2);
  update();
}

/**
 * Bildpunkt (viewBox einer Tafel, ohne Angabe Tafel A) unter dem Zeiger.
 */
function svgPunkt(e: { clientX: number, clientY: number }, svg: SVGSVGElement = graphic('bild-a')): Vec2 {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const q = pt.matrixTransform((svg.getScreenCTM() as DOMMatrix).inverse());
  return [q.x, q.y];
}
function nearObject(e: TouchEvent | MouseEvent) {
  if (!z.objekt || !viewA) return false;
  const q = viewA.toImage(startPlace(z.punkt, z.zellen));
  const t = (e as TouchEvent).touches;
  const s = svgPunkt(t ? t[0] : (e as MouseEvent));
  const w = graphic('bild-a').getBoundingClientRect().width;
  const r = coarse.matches ? Math.max(24, 26 * (520 / (w || 520))) : 22;
  // nahe am Fuss oder auf dem Objekt (im Gitter festgelegt, oft viel grösser als der Kreis um den Fuss)
  const [x0, y0, x1, y1] = OBJECT_OUTLINE; const dx = (s[0] - q[0]) / scaleObjectA; const dy = (s[1] - q[1]) / scaleObjectA;
  return Math.hypot(s[0] - q[0], s[1] - q[1]) < r || (dx >= x0 && dx <= x1 && dy >= y0 && dy <= y1);
}
/** Die in Tafel A sichtbaren Elemente (zeichnung.ts), mit dem aktuellen Schritt im Aufbau. */
const visibleElements = (g: Group, n: number = z.zellen) => visible(g, n, z.aufbau);

/** Element unter dem Zeiger wählen (Drehpunkte vor Linien), sonst die Auswahl aufheben. */
function selectElement(e: PointerEvent) {
  if (!viewA) return;
  const s = svgPunkt(e);
  const g = gruppeVon(z.gruppe);
  const el = visibleElements(g);
  const w = graphic('bild-a').getBoundingClientRect().width || 520;
  const r = (coarse.matches ? 22 : 12) * (520 / w);
  let best: { dist: number, el: VisibleRotationPoint | VisibleLine } | null = null;
  for (const d of el.drehpunkte) {
    const q = viewA.toImage(d.punkt);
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
  z.erkl = best ? elementKey(best.el) : null;
  if (z.erkl) { stopSteps(); play(); } else update();
}

/** Knöpfe für die sichtbaren Elemente der Zelle, eines je Klasse modulo Gitter (auch für die Tastatur). */
function elementList(g: Group) {
  const el = visibleElements(g, 1);
  const seen = new Set();
  const buttons = [];
  // an einem Drehpunkt jede sichtbare Zähligkeit (im Aufbau z. B. 3 und 2 am selben Punkt)
  const single = el.drehpunkte.flatMap((d) => (d.orders ?? [d.n]).map((n) => ({ ...d, n })));
  for (const e of [...single, ...el.lines]) {
    const k = classKeys(g, e);
    if (seen.has(k)) continue;
    seen.add(k);
    const d: ElementSpec = 'richtung' in e ? { typ: e.art, punkt: e.punkt, richtung: e.richtung } : { typ: 'dreh', n: e.n, punkt: e.punkt };
    buttons.push(`<li><button class="linkbtn" type="button" data-erkl="${elementKey(e)}">${elementName(d)}</button></li>`);
  }
  return `<ul class="elemliste">${buttons.join('')}</ul>`;
}

/** Schritte der Erklärung nacheinander zeigen (0 → 3). */
let walkthrough: ReturnType<typeof setTimeout> | undefined;
/** Schritt für Schritt abspielen: alle Operationen nacheinander, zuletzt die Gittertranslationen. */
let stepWalkthrough: ReturnType<typeof setTimeout> | undefined;
function stopSteps() { clearTimeout(stepWalkthrough); stepWalkthrough = undefined; }
function playSteps() {
  stopSteps();
  z.schritt = 1;
  update();
  const ende = gruppeVon(z.gruppe).ordering + 1;
  const next_ = () => {
    // ruht „Schritt für Schritt“ inzwischen (Objekt aus) oder ist es abgewählt, nicht unsichtbar weiterzählen
    if (z.schritt === 0 || z.schritt >= ende || !stepActs(z)) { stepWalkthrough = undefined; return; }
    z.schritt += 1;
    update();
    stepWalkthrough = setTimeout(next_, z.schritt === ende - 1 ? 1500 : 1100);
  };
  stepWalkthrough = setTimeout(next_, 1100);
}

function play() {
  clearTimeout(walkthrough);
  phase = 0;
  update();
  const next_ = () => {
    if (phase >= 3 || !z.erkl) return;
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
  const svg = graphic('bild-a');
  svg.addEventListener('touchstart', (e) => {
    if (z.modus !== 'eg') { sUI.touchstart(e); return; }
    if (nearObject(e)) e.preventDefault();
  }, { passive: false });
  svg.addEventListener('pointerdown', (e) => {
    moved = false;
    // zweiter Finger: Zoom (zoom.ts); Leertaste + Ziehen: verschieben
    if (!e.isPrimary || zoom?.gesture()) return;
    if (zoom?.leertaste() && zoom.beginMove(e)) return;
    if (z.modus !== 'eg') { if (sUI.down(e) === 'leer') zoom?.beginMove(e); return; }
    if (derivationActive()) { selectElement(e); return; }
    if (!z.objekt) return;
    start = [e.clientX, e.clientY];
    if (e.pointerType === 'mouse' || nearObject(e)) {
      drag = true; fixedA = viewA;
      svg.setPointerCapture(e.pointerId);
      const sp = svgPunkt(e); const foot = (viewA as View).toImage(startPlace(z.punkt, z.zellen));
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
    if (z.modus !== 'eg' || (derivationActive()) || !z.objekt || (e as PointerEvent).pointerType === 'mouse' || moved || drag) return;
    const p = (viewA as View).fromImage(svgPunkt(e));
    if (p.every((v) => v >= -0.02 && v <= z.zellen + 0.02)) setPoint(p);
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
  'zoom-a-ein': ['zoom-a-aus'], 'zoom-a-aus': ['zoom-a-ein'], 'zoom-a-passen': ['zoom-a-ein'],
  'zoom-b-ein': ['zoom-b-aus'], 'zoom-b-aus': ['zoom-b-ein'], 'zoom-b-passen': ['zoom-b-ein'],
  'erkl-vor': ['erkl-zurueck', 'erkl-schliessen'], 'erkl-zurueck': ['erkl-vor', 'erkl-schliessen'],
  'e-vor': ['e-zurueck'], 'e-zurueck': ['e-vor'],
  's-entfernen': ['rueckgaengig'], 'motive-loeschen': ['rueckgaengig'], 'striche-loeschen': ['rueckgaengig'],
  rueckgaengig: ['s-werkzeug-verschieben'], 's-werkzeug-radieren': ['s-werkzeug-verschieben'], 's-zuruecksetzen': ['s-vorgabe'],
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
  z.punkt = pointOnPosition(gruppeVon(z.gruppe), b, z.punkt);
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
    if (z.gruppe !== b.dataset.g) { z.erkl = null; z.aeParts = []; stopSteps(); if (z.schritt > 0) z.schritt = 1; } // Abspielen rechnet mit der Zahl der Schritte der alten Gruppe
    z.gruppe = (b.dataset.g as string); // jeder Knopf trägt data-g
    update();
  });
  bindToggle('opt-elemente', 'elemente');
  bindToggle('opt-objekt', 'objekt');
  bindToggle('opt-ae', 'ae');
  bindToggle('opt-orbit', 'orbit');
  bindToggle('v-farben', 'farben');
  bindToggle('v-muster-el', 'musterElemente');
  bindToggle('v-tapete', 'tapete');
  $('opt-zellen').addEventListener('change', () => {
    z.zellen = input_('opt-zellen').checked ? 2 : 1;
    if (z.zellen === 1) z.punkt = (z.punkt.map(mod1) as Vec2);
    update();
  });
  elements('#seg-form button').forEach((b) => b.addEventListener('click', () => { z.form = (b.dataset.form as string); update(); }));
  for (const [k, i] of ([['x', 0], ['y', 1]] as [string, number][])) {
    $(`obj-${k}`).addEventListener('input', () => {
      const p: Vec2 = [...z.punkt]; p[i] = Number(input_(`obj-${k}`).value);
      setPoint(p, { snapping: false });
    });
  }
  $('reset-objekt').addEventListener('click', () => { z.punkt = startState().punkt; z.objectSize = 1; update(); });
  $('obj-groesse').addEventListener('input', () => { z.objectSize = Number(input_('obj-groesse').value); update(); });
  for (const k of (['ba', 'gamma'] as ('ba' | 'gamma')[])) {
    $(`lat-${k}`).addEventListener('input', () => {
      const v = Number(input_(`lat-${k}`).value);
      z.gitter[systemNow()][k] = degrees(v); // grad() kennzeichnet nur
      update();
    });
  }
  // zurücksetzen: Startmetrik des Systems
  $('reset-gitter').addEventListener('click', () => { const s = systemNow(); z.gitter[s] = { ...LATTICE_START[s] }; update(); });
  // Alle Einträge „ebenen-…“ im Speicher ausser denen des Quiz löschen, ohne Hash neu laden (Leitfaden Abschn. 5.2)
  $('reset-alles').addEventListener('click', () => resetAllSettings('ebenen'));
  // Kenndaten und die Karten darunter
  $('inhalt').addEventListener('click', (e) => {
    const target_ = (e.target as Element);
    /** Knopf oder Link der Kenndaten, in dem der Klick lag. */
    const nextEntry = (sel: string) => (target_.closest(sel) as HTMLElement | null);
    // Kenndaten „Gitter und Basis“: die gefundene Gruppe im Modus „Ebenengruppen“ öffnen
    const eg = nextEntry('[data-zu-eg]');
    if (eg) {
      z.modus = 'eg'; z.gruppe = (eg.dataset.zuEg as string); z.erkl = null; z.aeParts = []; z.schritt = 0;
      update(); window.scrollTo({ top: 0 });
      focusOn([$('tab-eg'), document.getElementById('bild-a')]); // der Knopf ist mit den Kenndaten verschwunden
      return;
    }
    const b = nextEntry('.setzen');
    if (b) setWyckoff((b.dataset.wy as string));
    const at = nextEntry('[data-aeteil]');
    if (at) {
      const i = Number(at.dataset.aeteil); const choice = new Set(z.aeParts ?? []);
      if (choice.has(i)) choice.delete(i); else choice.add(i);
      z.aeParts = [...choice].sort((u, v) => u - v);
      update();
    }
    if (nextEntry('[data-aeteil-aus]')) { z.aeParts = []; update(); }
    const ph = nextEntry('[data-phase]');
    if (ph) { clearTimeout(walkthrough); phase = Number(ph.dataset.phase); update(); }
    if (nextEntry('[data-abspielen]')) play();
    if (nextEntry('[data-erkl-zu]')) { clearTimeout(walkthrough); z.erkl = null; phase = 3; update(); }
    const choice = nextEntry('[data-erkl]');
    if (choice) { z.erkl = (choice.dataset.erkl as string); stopSteps(); play(); }
  });
  $('opt-fuell').addEventListener('change', () => { z.aeFuell = input_('opt-fuell').checked; update(); });
  // Erklärungen in Tafel A (#162): höchstens eine, ein zweiter Klick wählt ab
  /** Alle Erklärungen aus, auch das gewählte Element und laufende Abläufe. */
  const explanationsOff = () => { stopSteps(); clearTimeout(walkthrough); phase = 3; z.schritt = 0; z.aufbau = 0; z.herkunft = false; z.erkl = null; };
  $('erkl-schritt').addEventListener('click', () => { const an = z.schritt === 0; explanationsOff(); if (an) z.schritt = 1; update(); });
  $('erkl-aufbau').addEventListener('click', () => { const an = z.aufbau === 0; explanationsOff(); if (an) z.aufbau = 1; update(); });
  $('erkl-herkunft').addEventListener('click', () => { const an = !z.herkunft; explanationsOff(); z.herkunft = an; update(); });
  /** @param d Schritt der gewählten Erklärung um d ändern */
  const explainStep = (d: number) => {
    stopSteps();
    if (z.schritt > 0) z.schritt = Math.min(gruppeVon(z.gruppe).ordering + 1, Math.max(1, z.schritt + d));
    else if (z.aufbau > 0) z.aufbau = Math.min(derivation(gruppeVon(z.gruppe)).maxDepth, Math.max(1, z.aufbau + d));
    update();
  };
  $('erkl-zurueck').addEventListener('click', () => explainStep(-1));
  $('erkl-vor').addEventListener('click', () => explainStep(1));
  $('erkl-abspielen').addEventListener('click', () => { if (z.herkunft) play(); else playSteps(); });
  // ×: die Leiste verschwindet, der Fokus geht an das Menü „Erklärung“ (die Auswahl darin ist zugeklappt)
  $('erkl-schliessen').addEventListener('click', () => {
    explanationsOff(); update();
    focusOn([document.querySelector('#m-erklaerung > summary'), document.getElementById('bild-a')]);
  });
  setUpPointer();
  zoom = setUpZoom({ z, viewA: () => (z.modus === 'eg' ? viewA : sUI.viewA()), paused: zoomIdle, update, svgPunkt });
  // Telefon: eine Tafel oben, Umschalter
  const showPanel = (fig: string) => {
    document.body.dataset.fig = fig;
    elements('.figswitch button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.fig === fig)));
  };
  elements('.figswitch button').forEach((b) => b.addEventListener('click', () => showPanel(b.dataset.fig ?? 'a')));
  // Erste Schritte je Modus: beim ersten Aufruf eines Modus, wegklickbar; nicht für den Modus, in dem ein Link die
  // App öffnet (für die Sitzung, nicht gespeichert). Gespeichert: die gesehenen Modi (introGesehen in zustand.ts).
  // „?“ führt zur Hilfeseite (hilfe.html), dort stehen sie als Anleitung.
  const INTRO = 'ebenen-intro';
  let seen: Set<string> = new Set();
  try { seen = introSeen(localStorage.getItem(INTRO)); } catch { /* ohne Speicher weiter */ }
  const viaLink: Set<string> = new Set(location.hash.length > 1 ? [z.modus] : []);
  /** Gibt es Erste Schritte für den Modus? („Muster entwerfen“ bekommt sie mit 4c.) */
  const hasIntro = () => FIRST_STEPS.some((a) => a.modus === z.modus);
  const intro = (an: boolean) => {
    const show = an && !z.unit; // in einer Einheit führt die Einheit selbst
    $('intro').hidden = !show; if (!show) firstSteps.liste(); else if (window.matchMedia('(min-width: 720px)').matches) section('m-ueben').open = true;
  };
  const closeIntro = () => {
    const withFocusInside = $('intro').contains(document.activeElement);
    intro(false);
    // die Karte ist weg, darunter beginnen die Experimente
    if (withFocusInside) focusOn([document.querySelector('#sec-experimente > summary'), document.querySelector('#m-ueben > summary')]);
    seen.add(z.modus);
    try { localStorage.setItem(INTRO, [...seen].join(',')); } catch { /* ohne Speicher weiter */ }
  };
  let introMode: string | null = location.hash.length > 1 ? z.modus : null;
  // Erste Schritte (kurz, zur Bedienung) und Experimente (eigener Abschnitt) mit derselben Mechanik
  // (pakete/gemeinsam/js/ablauf.ts): Handlungen setzen den Zustand über die Link-Adresse; am Telefon zeigt die App
  // danach die Tafel mit dem Symmetriegerüst bzw. der Struktur
  // Handlungen aus Experimenten, Skript und Fragen: Die gezeigte Einheit bleibt.
  const applyTo = (h: string) => { const e = z.unit; applyHash(z, h); z.unit = e; showPanel('a'); update(); };
  const urlState = () => hashOf(z);
  const notesUrl = (anchor: string) => `skript.html#${anchor}`;
  const acts = {
    hinzufuegen: () => { sUI.setTool('hinzufuegen'); showPanel('a'); update(); },
    experimente: () => { section('m-ueben').open = true; const d = section('sec-experimente'); d.open = true; d.scrollIntoView({ block: 'nearest' }); },
  };
  const firstSteps = walkthroughCard($('ablauf'), FIRST_STEPS, { applyTo, urlState, acts, notesUrl, liste: false, onCompletion: () => closeIntro() });
  // Reihenfolge nach den Kapiteln des Skripts (EXPERIMENTE in src/hilfe-daten.ts, gleich auf der Hilfeseite), gegliedert nach KAPITEL
  const experiments = walkthroughCard($('experimente'), EXPERIMENTS, { applyTo, urlState, acts, notesUrl, speicher: 'ebenen-experimente', kapitel: CHAPTERS });
  firstSteps.modus(z.modus); experiments.modus(z.modus);
  syncIntro = () => {
    if (z.modus === introMode) return;
    introMode = z.modus;
    firstSteps.modus(z.modus); experiments.modus(z.modus);
    intro(hasIntro() && !seen.has(z.modus) && !viaLink.has(z.modus));
  };
  $('intro-close').addEventListener('click', closeIntro);
  // Von der Hilfeseite: „In der App ausprobieren“ startet ein Experiment (index.html?experiment=<id>#…)
  // (in den Modus des Experiments wechseln und die Erste Schritte schliessen, die ohne Hash sonst zugleich erschienen)
  experimentFromUrl(experiments, EXPERIMENTS, {
    selectMode: (m) => { if (m === 'eg' || m === 'struktur' || m === 'entwurf') { z.modus = m; update(); } },
    closeFirstSteps: () => intro(false),
    open_: acts.experimente,
  });
  $('copy-link').addEventListener('click', () => {
    const url = location.origin + location.pathname + searchWithoutLanguage(location.search) + hashOf(z);
    navigator.clipboard?.writeText(url);
  });
  setUpFrame(update);
  unit = setUpUnit({ z, applyTo, urlState, acts, update: () => update() });
  initHelp({ tips: TIPS, sections: SECTIONS, labels: LABELS, helpMode: () => z.modus });
  for (const b of elements('.figswitch button')) { const t = FIG_TIPS[(b.dataset.fig as 'a' | 'b')]; if (t) setTip(b, t); }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', update);
  $('app-version').innerHTML = `<a href="${REPO}">Version ${VERSION}</a>`;
  update();
}

init();
limitEnterKey();
offline({ local: true, reloadPage: true });
