// Steuerung der App: Zustand, Bedienelemente, Zeichnen der Tafeln, Kenndaten.

// Schriften für den Bildexport: Der Build setzt die Adresse der gebauten Datei ein
import { initLanguage, searchWithoutLanguage, t } from 'kristallographie-gemeinsam/js/language.ts';
import sans400 from 'kristallographie-gemeinsam/fonts/ibm-plex-sans-latin-400-normal.woff2?url';
import sans400kursiv from 'kristallographie-gemeinsam/fonts/ibm-plex-sans-latin-400-italic.woff2?url';
import sans600 from 'kristallographie-gemeinsam/fonts/ibm-plex-sans-latin-600-normal.woff2?url';
import serif500 from 'kristallographie-gemeinsam/fonts/source-serif-4-latin-500-normal.woff2?url';
import { initHelp, setTip } from 'kristallographie-gemeinsam/js/help.ts';
import { zoomEinrichten } from './zoom.ts';
import { ablaufKarte } from 'kristallographie-gemeinsam/js/ablauf.ts';
import { offline, eingabetasteBegrenzen, alleEinstellungenZuruecksetzen, $, eingabe, knopf, abschnitt, element, elemente, grafik, exportMenue, herunterladen, inZwischenablage } from 'kristallographie-gemeinsam/js/seite.ts';
import { TIPS, SECTIONS, LABELS, ERSTE_SCHRITTE, GITTER_FEST, FIG_TIPPS } from './hilfetexte.ts';
import { EXPERIMENTE } from './hilfe-daten.ts';
import { KAPITEL } from './quiz-kapitel.ts';
import { experimentAusAdresse } from 'kristallographie-gemeinsam/js/hilfe-seite.ts';
import { VERSION } from './version.ts';
import { EBENENGRUPPEN, ebenengruppe, SYSTEME, BRAVAIS, URSPRUNG } from './ebenengruppen.ts';
import { gruppe as gruppeVon, lage, mod1, punktgruppe, punktAufLage } from './symmetrie.ts';
import { tafelA, tafelB, OBJEKT_UMRISS, erklaerend, schrittWirkt, drehSymbol, elementeImBereich, sichtbar, metrik, ausgangsstelle, schrittDaten, opNummer, grad } from './zeichnung.ts';
import { herkunft, elementSchluessel, klassenSchluessel } from './herkunft.ts';
import { erklaerungHTML, elementName } from './herkunft-text.ts';
import { startzustand, hashVon, hashAnwenden, FREI, GITTER_START, GITTER_BEREICH, wieVorgabe, ausSpeicher, speicherStand, introGesehen } from './zustand.ts';
import { strukturUI } from './struktur-ui.ts';
import { rahmenEinrichten } from './rahmen.ts';
import { einheitEinrichten } from './einheit.ts';
import { aeHTML, koordHTML, opHTML, lageHTML, symbolHTML, zahlText, koordText, dezimal, richtungenLegende } from './text.ts';
import { stereoLink, stereoHinweis } from './verweise.ts';
import { schrittHTML } from './schritte.ts';
import { schoenfliesHTML, CONWAY, CONWAY_HINWEIS } from './symbole.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Farben, Ansicht, Erklaerung, SichtbarerDrehpunkt, SichtbareLinie } from './zeichnung.ts';
import type { Gruppe } from './symmetrie.ts';
import type { Schalterfeld } from './zustand.ts';
import type { Elementangabe } from './herkunft-text.ts';

initLanguage(); // vor allem, was Texte der Seite liest oder setzt

// Elemente der Seite (index.html) über die geprüften Helfer aus pakete/gemeinsam/js/seite.ts
// ($, eingabe, knopf, element, elemente, grafik)
const REPO = 'https://github.com/symcrys/plane-groups';
// Touch nach dem zuletzt benutzten Gerät (`data-zeiger` aus help.ts, Leitfaden 5.2), vor der ersten Eingabe nach der Media Query
const coarseMq = window.matchMedia('(pointer: coarse)');
const coarse = { get matches() { const g = document.documentElement.dataset.zeiger; return g ? g === 'touch' : coarseMq.matches; } };

// ------------------------------------------------------------------ Zustand
const SPEICHER = 'ebenen-zustand';
let gespeichert: unknown = null;
try { gespeichert = JSON.parse(localStorage.getItem(SPEICHER) || 'null'); } catch { /* ohne Speicher weiter */ }
// Speicher und Link durch dieselben Prüfungen (zustand.ts, Leitfaden Abschn. 5.2)
const z = ausSpeicher(gespeichert);
if (location.hash.length > 1) hashAnwenden(z, location.hash); // Link hat Vorrang

let letzterHash = '';
let hashAktiv = location.hash.length > 1;
let basisHash: string | null = null;
function speichern() {
  try { localStorage.setItem(SPEICHER, JSON.stringify(speicherStand(z))); } catch { /* ignorieren */ }
  try {
    const h = hashVon(z);
    if (basisHash === null) basisHash = h;
    if (!hashAktiv && h === basisHash) return; // ohne Hash geöffnet: erst eine Änderung schreibt ihn
    hashAktiv = true;
    if (h !== letzterHash) { letzterHash = h; history.replaceState(null, '', location.pathname + location.search + h); }
  } catch { /* z. B. in eingebetteten Vorschauen */ }
}
window.addEventListener('hashchange', () => { if (location.hash !== letzterHash) location.reload(); });

// ------------------------------------------------------------------ Farben
const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
const farben = (): Farben => ({
  paper: css('paper'), ink: css('ink'), muted: css('muted'), line: css('line'), accent: css('accent'), accent2: css('accent2'),
  upper: css('upper'), crystal: css('crystal'), dir: [css('dir1'), css('dir2'), css('dir3')],
  fc3: css('fc3'), fc4: css('fc4'),
});

// ------------------------------------------------------------------ Bildexport (immer hell)
let hellEl: HTMLSpanElement | null = null;
/** Farben des hellen Modus, auch wenn die Seite dunkel ist (Bildexport immer hell, wie in der Stereo-App). */
function hellFarben(): Farben {
  if (!hellEl || !hellEl.isConnected) {
    hellEl = document.createElement('span');
    hellEl.className = 'theme-light';
    hellEl.hidden = true;
    document.body.appendChild(hellEl);
  }
  const s = getComputedStyle(hellEl);
  const g = (name: string) => s.getPropertyValue(`--${name}`).trim();
  return {
    paper: g('paper'), ink: g('ink'), muted: g('muted'), line: g('line'), accent: g('accent'), accent2: g('accent2'),
    upper: g('upper'), crystal: g('crystal'), dir: [g('dir1'), g('dir2'), g('dir3')], fc3: g('fc3'), fc4: g('fc4'),
  };
}
/** Tafel A oder B als eigenständiges SVG in den hellen Farben. */
function bildSVG(tafel: string) {
  const f = hellFarben();
  let inhalt;
  if (z.modus !== 'eg') inhalt = sUI.bild(f, tafel);
  else inhalt = tafel === 'a' ? tafelA(z.gruppe, z, f, { phase }).svg : tafelB(z.gruppe, z, f).svg;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520" width="520" height="520">${inhalt}</svg>`;
}
/** Dateiname ohne Endung, z. B. p4gm-symmetriegeruest oder struktur-graphen-muster. */
function bildName(tafel: string) {
  const was = z.modus === 'struktur' ? `struktur-${z.struktur.vorgabe && wieVorgabe(z.struktur) ? z.struktur.vorgabe : 'eigene'}` : z.modus === 'entwurf' ? `entwurf-${z.entwurf.gruppe}` : z.gruppe;
  const teil = tafel === 'b' ? 'muster' : z.modus === 'struktur' ? 'struktur' : z.modus === 'entwurf' ? 'entwurf' : 'symmetriegeruest';
  return `${was}-${teil}`;
}
/** Schriften als data:-URLs, damit sie im gerasterten SVG wirken (ein Bild lädt keine fremden Dateien). */
let schriftCss: Promise<string> | null = null;
function eingebetteteSchriften(): Promise<string> {
  if (!schriftCss) {
    const dateien = [['IBM Plex Sans', '400', 'normal', sans400], ['IBM Plex Sans', '400', 'italic', sans400kursiv],
      ['IBM Plex Sans', '600', 'normal', sans600], ['Source Serif 4', '500', 'normal', serif500]];
    schriftCss = Promise.all(dateien.map(async ([fam, w, st, datei]) => {
      const antwort = await fetch(datei);
      if (!antwort.ok) throw new Error(t(`Schrift ${fam} ${w} ${st}: ${antwort.status}`, `Font ${fam} ${w} ${st}: ${antwort.status}`));
      const blob = await antwort.blob();
      const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
      return `@font-face{font-family:'${fam}';font-style:${st};font-weight:${w};src:url(${url}) format('woff2');}`;
    })).then((x) => x.join('')).catch(() => {
      // ohne Schriften weiter (Ersatzschriften), beim nächsten Export neuer Versuch
      schriftCss = null;
      return '';
    });
  }
  return schriftCss;
}
/**
 * SVG-Text als PNG (2048 px). Den Text vor dem ersten await erzeugen, damit das Bild die Ansicht beim Klick zeigt.
 */
async function bildPNG(svgText: string): Promise<Blob> {
  const px = 2048;
  const css = await eingebetteteSchriften();
  const text = svgText.replace('width="520" height="520">', `width="${px}" height="${px}"><style>${css}</style>`);
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text); });
  const cv = document.createElement('canvas');
  cv.width = cv.height = px;
  (cv.getContext('2d') as CanvasRenderingContext2D).drawImage(img, 0, 0, px, px);
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error(t('PNG fehlgeschlagen', 'PNG failed')))), 'image/png'));
}
/** Export je Tafel als ein Knopf mit Menü (pakete/gemeinsam/js/seite.ts, Leitfaden Abschn. 4). Das Bild entsteht beim Klick, damit es die Ansicht dann zeigt. */
function exportKnoepfe() {
  for (const tafel of ['a', 'b']) {
    exportMenue(knopf(`export-${tafel}`), [
      { text: t('Kopieren (PNG)', 'Copy (PNG)'), tun: () => { const svg = bildSVG(tafel); return inZwischenablage(() => bildPNG(svg)); }, erfolg: t('Kopiert', 'Copied') },
      { text: t('SVG-Datei speichern', 'Save SVG file'), tun: () => herunterladen(new Blob([bildSVG(tafel)], { type: 'image/svg+xml' }), `${bildName(tafel)}.svg`) },
      { text: t('PNG-Datei speichern', 'Save PNG file'), tun: async () => { const svg = bildSVG(tafel); const name = `${bildName(tafel)}.png`; herunterladen(await bildPNG(svg), name); } },
    ]);
  }
}

// ------------------------------------------------------------------ Gruppenwahl
function baueAuswahl() {
  const systeme = [...new Set(EBENENGRUPPEN.map((g) => g.system))];
  $('picker').innerHTML = systeme.map((sys) => t(`<div class="sysrow"><span class="sys">${SYSTEME[sys].name}</span><div class="btns">${
    EBENENGRUPPEN.filter((g) => g.system === sys).map((g) => `<button class="pgb" type="button" data-g="${g.symbol}" aria-pressed="false" data-tip="Nr. ${g.nr}, Punktgruppe ${g.punktgruppe}">${symbolHTML(g.symbol)}</button>`).join('')
  }</div></div>`, `<div class="sysrow"><span class="sys">${SYSTEME[sys].name}</span><div class="btns">${
    EBENENGRUPPEN.filter((g) => g.system === sys).map((g) => `<button class="pgb" type="button" data-g="${g.symbol}" aria-pressed="false" data-tip="No. ${g.nr}, point group ${g.punktgruppe}">${symbolHTML(g.symbol)}</button>`).join('')
  }</div></div>`)).join('');
}
function auswahlAbgleichen() {
  elemente('#picker .pgb').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === z.gruppe)));
}

// ------------------------------------------------------------------ Bedienelemente abgleichen
const systemJetzt = () => ebenengruppe(z.gruppe).system;
/** „Herkunft der Elemente“ wirkt: gewählt und mit Symmetrieelementen (ohne diese ruht es, bleibt aber gewählt). */
const herkunftAktiv = () => z.herkunft && z.elemente;
/** Grund, wenn Füllen und Zoom ruhen (erklaerend in zeichnung.ts). */
const SOLANGE_ERKLAERT = t('solange „Schritt für Schritt“, der Aufbau oder „Herkunft der Elemente“ aktiv ist', 'while “Step by step”, the build-up or “Origin of the elements” is active');
/**
 * Erklärungen in Tafel A (#162, Leitfaden Abschn. 5.1): Auswahl „Schritt für Schritt“, „Aufbau aus Erzeugenden“ oder
 * „Herkunft der Elemente“ im Kopf, höchstens eine (Thomas, 13.11.2026), die Leiste unter der Zeichnung. Eine gewählte
 * Erklärung, die gerade nicht wirken kann, bleibt gewählt und ruht; die Leiste nennt den Grund (Leitfaden Abschn. 5.2).
 */
function erklaerungAbgleichen() {
  const g = gruppeVon(z.gruppe);
  const maxS = herkunft(g).maxTiefe;
  if (z.aufbau > maxS) z.aufbau = maxS;
  const nSchritte = g.ordnung + 1; // N Operationen der ITA-Liste, dann die Gittertranslationen
  if (z.schritt > nSchritte) z.schritt = nSchritte;
  const schrittGrund = !z.objekt ? t('nur mit „Objekt in allgemeiner Lage“', 'only with “Object in general position”') : '';
  const aufbauGrund = !z.elemente ? t('nur mit „Symmetrieelemente“', 'only with “Symmetry elements”') : maxS === 0 ? t('p1 hat ausser den Translationen keine Symmetrieelemente', 'p1 has no symmetry elements other than the translations') : '';
  const herkunftGrund = !z.elemente ? t('nur mit „Symmetrieelemente“', 'only with “Symmetry elements”') : '';
  const ks = knopf('erkl-schritt'); const ka = knopf('erkl-aufbau'); const kh = knopf('erkl-herkunft');
  ks.setAttribute('aria-pressed', String(z.schritt > 0));
  ka.setAttribute('aria-pressed', String(z.aufbau > 0));
  kh.setAttribute('aria-pressed', String(z.herkunft));
  // gesperrt, solange nicht wählbar; eine gewählte bleibt frei, damit man sie abwählen kann
  ks.disabled = !z.objekt && z.schritt === 0;
  ka.disabled = aufbauGrund !== '' && z.aufbau === 0;
  kh.disabled = herkunftGrund !== '' && !z.herkunft;
  // Leiste: Stand der gewählten Erklärung oder der Grund, warum sie ruht
  const leiste = $('erkl-leiste');
  const aktiv = z.modus === 'eg' && (z.schritt > 0 || z.aufbau > 0 || z.herkunft);
  leiste.hidden = !aktiv;
  if (!aktiv) return;
  const istSchritt = z.schritt > 0;
  const istHerkunft = z.herkunft;
  const grund = istHerkunft ? herkunftGrund : istSchritt ? schrittGrund : aufbauGrund;
  const name = istHerkunft ? t('Herkunft der Elemente', 'Origin of the elements') : istSchritt ? t('Schritt für Schritt', 'Step by step') : t('Aufbau aus Erzeugenden', 'Build from generators');
  // „Herkunft der Elemente“: Hinweis bzw. das gewählte Element, Abspielen wiederholt seinen Ablauf (Wahl Thomas)
  knopf('erkl-zurueck').hidden = istHerkunft;
  knopf('erkl-vor').hidden = istHerkunft;
  knopf('erkl-abspielen').hidden = !istSchritt && !istHerkunft;
  let stand;
  if (grund) stand = `${name}: ${grund}`;
  else if (istHerkunft) {
    const e = z.erkl ? herkunft(g).elemente.get(z.erkl) : undefined;
    stand = e ? t(`Herkunft: ${elementName(e.element)}`, `Origin: ${elementName(e.element)}`)
      : t('<span class="only-fine">Element anklicken: woher es kommt</span><span class="only-coarse">Element antippen: woher es kommt</span>', '<span class="only-fine">Click an element: where it comes from</span><span class="only-coarse">Tap an element: where it comes from</span>');
  } else if (istSchritt) {
    const sd = schrittDaten(g, ausgangsstelle(z.punkt, z.zellen), z.schritt);
    const was = sd.translationen ? t('die Gittertranslationen', 'the lattice translations') : sd.k === 1 ? t('die Identität', 'the identity') : t(`Operation (${opNummer(sd.bilder[sd.bilder.length - 1])})`, `operation (${opNummer(sd.bilder[sd.bilder.length - 1])})`);
    stand = t(`Schritt <b>${z.schritt}</b> von ${nSchritte}<span class="erkl-was">: ${was}</span>`, `Step <b>${z.schritt}</b> of ${nSchritte}<span class="erkl-was">: ${was}</span>`);
  } else stand = t(`Schritt <b>${z.aufbau}</b> von ${maxS}<span class="erkl-was">: ${z.aufbau === 1 ? 'die Erzeugenden' : 'neue Elemente hervorgehoben'}</span>`, `Step <b>${z.aufbau}</b> of ${maxS}<span class="erkl-was">: ${z.aufbau === 1 ? 'the generators' : 'new elements highlighted'}</span>`);
  $('erkl-stand').innerHTML = stand;
  if (istHerkunft) { knopf('erkl-abspielen').disabled = !!grund || !z.erkl; return; }
  const ende = istSchritt ? nSchritte : maxS;
  const stufe = istSchritt ? z.schritt : z.aufbau;
  knopf('erkl-zurueck').disabled = !!grund || stufe <= 1;
  knopf('erkl-vor').disabled = !!grund || stufe >= ende;
  knopf('erkl-abspielen').disabled = !!grund;
}

function bedienungAbgleichen() {
  eingabe('opt-elemente').checked = z.elemente;
  eingabe('opt-objekt').checked = z.objekt;
  eingabe('opt-ae').checked = z.ae;
  eingabe('opt-zellen').checked = z.zellen === 2;
  // Einrasten: Schalter in Tafel A für alle Modi (#130); in „Ebenengruppen“ ruht er ohne Objekt (Grund in der Legende)
  $('werkzeug-einrasten').setAttribute('aria-pressed', String(z.einrasten));
  knopf('werkzeug-einrasten').disabled = z.modus === 'eg' && !z.objekt;
  eingabe('opt-orbit').checked = z.orbit;
  eingabe('opt-orbit').disabled = !z.objekt;
  element('#row-orbit .why').textContent = z.objekt ? '' : t('nur mit „Objekt in allgemeiner Lage“', 'only with “Object in general position”');
  elemente('#seg-form button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.form === z.form)));
  eingabe('v-farben').checked = z.farben;
  erklaerungAbgleichen();
  document.body.classList.toggle('herkunft', herkunftAktiv());
  // Erklärungen (Schritt für Schritt, Aufbau, Herkunft der Elemente): der Zoom von Tafel A ruht und kommt beim
  // Verlassen zurück
  const ruhig = zoomRuht();
  zoom?.abgleichen();
  // Füllen: wirkt, wo es eine Gruppe gibt; in „Gitter und Basis“ die bestimmte, ohne Basis also keine, im Entwurf die gewählte
  const bestimmt = z.modus !== 'eg' ? sUI.bestimmt() : null;
  const fuellGrund = z.modus !== 'eg' ? (bestimmt ? '' : t('nur mit bestimmter Ebenengruppe (die Basis ist leer)', 'only with a determined plane group (the basis is empty)')) : ruhig ? t(`ruht, ${SOLANGE_ERKLAERT}`, `paused ${SOLANGE_ERKLAERT}`) : '';
  eingabe('opt-fuell').checked = z.aeFuell;
  eingabe('opt-fuell').disabled = fuellGrund !== '';
  element('#row-fuell .why').textContent = fuellGrund;
  eingabe('v-muster-el').checked = z.musterElemente;
  eingabe('v-tapete').checked = z.tapete;
  eingabe('v-muster-el').disabled = z.tapete;
  // Objekt
  const p = z.punkt.map(mod1);
  for (const [k, i] of ([['x', 0], ['y', 1]] as [string, number][])) {
    eingabe(`obj-${k}`).value = String(p[i]);
    eingabe(`obj-${k}`).disabled = !z.objekt;
    $(`obj-${k}-out`).textContent = zahlText(p[i]);
  }
  eingabe('obj-groesse').value = String(z.objGroesse);
  eingabe('obj-groesse').disabled = !z.objekt;
  $('obj-groesse-out').textContent = `${dezimal(z.objGroesse, 2)} ×`;
  $('obj-why').textContent = z.objekt ? '' : t('Nur mit „Objekt in allgemeiner Lage“.', 'Only with “Object in general position”.');
  knopf('reset-objekt').disabled = !z.objekt;
  // Gitter: die freien Parameter des Systems, im Bereich GITTER_BEREICH
  const sys = systemJetzt();
  const gi = z.gitter[sys];
  for (const k of (['ba', 'gamma'] as ('ba' | 'gamma')[])) {
    const [lo, hi] = GITTER_BEREICH[k];
    eingabe(`lat-${k}`).min = String(lo); eingabe(`lat-${k}`).max = String(hi);
    eingabe(`lat-${k}`).value = String(gi[k]);
    eingabe(`lat-${k}`).disabled = !FREI[sys].includes(k);
    $(`lat-${k}-out`).textContent = k === 'ba' ? dezimal(gi.ba, 2) : `${dezimal(gi.gamma, 1)}°`;
  }
  // unter gesperrten Reglern nur der Grund in einem Halbsatz, die Erklärung im ⓘ (Leitfaden Abschn. 5.2, #162)
  $('lat-why').innerHTML = GITTER_FEST[sys];
  knopf('reset-gitter').disabled = FREI[sys].length === 0;
}

// ------------------------------------------------------------------ Zeichnen
let ansichtA: Ansicht | null = null;
/** Massstab des Objekts in Tafel A (tafelA, objektMassstab), für den Treffer beim Ziehen. */
let massObjektA = 1;
/** Zoom von Tafel A ruht: in „Ebenengruppen“ während einer Erklärung (erklaerend in zeichnung.ts). */
const zoomRuht = () => z.modus === 'eg' && erklaerend(z);
/** Ansicht von Tafel A, die beim Ziehen des Objekts stehen bleibt, bis man loslässt. */
let festA: Ansicht | null = null;
/** Tafel A der Gruppe; Mitte des Ausschnitts aus z.ausschnitt, sonst das Objekt. */
function tafelAJetzt(f: Farben) {
  const a = tafelA(z.gruppe, z, f, { phase, mitte: z.ausschnitt.eg, fest: ziehen ? festA : null });
  massObjektA = a.massObjekt;
  return a;
}
/** Zoom und Verschieben der Tafeln (zoom.ts), eingerichtet in init(). */
let zoom: ReturnType<typeof zoomEinrichten> | null = null;
/** Breite / Höhe des Felds von Tafel B: im Vollbild und vergrössert nicht quadratisch, das Muster füllt es. */
let feldB = 1;
const sUI = strukturUI({ z, farben, aktualisieren: () => aktualisieren(), svgPunkt: (e) => svgPunkt(e), coarse, feldB: () => feldB });
new ResizeObserver(([eintrag]) => {
  const { width, height } = eintrag.contentRect;
  if (!width || !height) return;
  const feld = Math.round((width / height) * 100) / 100;
  if (feld !== feldB) { feldB = feld; aktualisieren(); }
}).observe(grafik('bild-b'));
let erklaerung: Erklaerung | null = null;
let phase = 3;
/** Name von Tafel A je Modus, mit der Bedienung über die Tastatur (zoom.ts). */
const NAME_A = { eg: t('Symmetriegerüst der Elementarzelle', 'Symmetry diagram of the unit cell'), struktur: t('Struktur: gegebene und konventionelle Zelle', 'Structure: given and conventional cell'), entwurf: t('Entwurf in der Elementarzelle', 'Design in the unit cell') };
function zeichnen() {
  grafik('bild-a').setAttribute('aria-label', t(`${NAME_A[z.modus]}; mit Zoom verschieben die Pfeiltasten den Ausschnitt, + und − zoomen`, `${NAME_A[z.modus]}; when zoomed, the arrow keys move the view, + and − zoom`));
  if (z.modus !== 'eg') { ansichtA = null; $('sub-a').textContent = z.modus === 'struktur' ? t('gegebene und konventionelle Zelle', 'given and conventional cell') : t('Elementarzelle', 'unit cell'); sUI.zeichnen(); return; }
  const f = farben();
  const a = tafelAJetzt(f);
  ansichtA = a.ansicht;
  erklaerung = a.erklaerung;
  // unbekanntes Element (z. B. aus einem alten Link): verwerfen und die Bedienung neu abgleichen, die es
  // sonst noch als laufende Erklärung zählt (Füllen und Zoom ruhen)
  if (z.erkl && herkunftAktiv() && !erklaerung) { z.erkl = null; aktualisieren(); }
  grafik('bild-a').innerHTML = a.svg;
  const b = tafelB(z.gruppe, z, f, { feld: feldB });
  grafik('bild-b').setAttribute('viewBox', b.viewBox);
  grafik('bild-b').innerHTML = b.svg;
  $('sub-a').textContent = z.zellen === 2 ? t('2 × 2 Elementarzellen', '2 × 2 unit cells') : t('Elementarzelle', 'unit cell');
  legende(f);
  kenndaten();
}

function legende(f: Farben) {
  const g = gruppeVon(z.gruppe);
  const sys = g.daten.system;
  const items = [];
  const el = elementeImBereich(g, 1);
  const farbe = (pos: number) => (z.farben ? f.dir[pos - 1] : f.ink);
  if (z.elemente) {
    const ordnungen = [...new Set(el.drehpunkte.map((d) => d.n))].sort();
    for (const n of ordnungen) items.push(t(`<span class="lg"><svg class="sym-icon" width="22" height="22" viewBox="0 0 22 22">${drehSymbol(n, [11, 11], farbe(1), f.paper)}</svg>${n}-zähliger Drehpunkt</span>`, `<span class="lg"><svg class="sym-icon" width="22" height="22" viewBox="0 0 22 22">${drehSymbol(n, [11, 11], farbe(1), f.paper)}</svg>${n}-fold rotation point</span>`));
    const arten = new Set(el.linien.map((l) => l.art));
    const linie = (dash: boolean) => `<svg width="24" height="10" viewBox="0 0 24 10"><line x1="1" y1="5" x2="23" y2="5" stroke="${f.ink}" stroke-width="${dash ? 2 : 2.8}" ${dash ? 'stroke-dasharray="6 4"' : 'stroke-linecap="round"'}/></svg>`;
    if (arten.has('spiegel')) items.push(t(`<span class="lg">${linie(false)}Spiegellinie</span>`, `<span class="lg">${linie(false)}mirror line</span>`));
    if (arten.has('gleit')) items.push(t(`<span class="lg">${linie(true)}Gleitspiegellinie</span>`, `<span class="lg">${linie(true)}glide line</span>`));
    if (z.farben) items.push(...richtungenLegende(sys, el.linien, f));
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
  if (schrittWirkt(z)) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent}"></i>aktuelle Operation; (n): Nummer in der Liste der Symmetrieoperationen</span>`, `<span class="lg"><i class="sw" style="background:${f.accent}"></i>current operation; (n): number in the list of symmetry operations</span>`));
  if (z.aeTeile?.length) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent2};opacity:0.45"></i>gewählte Bedingungen erfüllt</span>`, `<span class="lg"><i class="sw" style="background:${f.accent2};opacity:0.45"></i>selected conditions fulfilled</span>`));
  if (z.elemente && z.aufbau > 0) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent2};opacity:0.5"></i>neu in Schritt ${z.aufbau}</span>`, `<span class="lg"><i class="sw" style="background:${f.accent2};opacity:0.5"></i>new in step ${z.aufbau}</span>`));
  if (erklaerung?.art === 'kopie') {
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.fc3}"></i>V, Vorbild</span>`, `<span class="lg"><i class="sw" style="background:${f.fc3}"></i>V, model</span>`));
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.fc4}"></i>t, Gittertranslation</span>`, `<span class="lg"><i class="sw" style="background:${f.fc4}"></i>t, lattice translation</span>`));
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent}"></i>Element von C</span>`, `<span class="lg"><i class="sw" style="background:${f.accent}"></i>element of C</span>`));
  } else if (erklaerung) {
    if (!erklaerung.erzeugende) items.push(t(`<span class="lg"><i class="sw" style="background:${f.fc3}"></i>B, zuerst</span>`, `<span class="lg"><i class="sw" style="background:${f.fc3}"></i>B, first</span>`));
    items.push(`<span class="lg"><i class="sw" style="background:${f.fc4}"></i>${erklaerung.erzeugende ? 'C' : t('A, dann', 'A, then')}</span>`);
    items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent}"></i>Element von C</span>`, `<span class="lg"><i class="sw" style="background:${f.accent}"></i>element of C</span>`));
  }
  // dass Füllen und Zoom ruhen, zeigen die gesperrten Knöpfe; den Grund für „Füllen“ nennt die Seitenleiste
  if (!z.objekt) items.push(t(`<span class="lg hint">Einrasten${z.schritt > 0 ? '' : ' und „Schritt für Schritt“'} nur mit „Objekt in allgemeiner Lage“</span>`, `<span class="lg hint">Snapping${z.schritt > 0 ? '' : ' and “Step by step”'} only with “Object in general position”</span>`));
  // Grund gesperrter Erklärungen, die nicht gewählt sind (gewählte nennen ihn in der Leiste; Leitfaden Abschn. 5.2)
  if (!z.elemente) {
    const gesperrt = [z.aufbau > 0 ? '' : t('„Aufbau aus Erzeugenden“', '“Build from generators”'), z.herkunft ? '' : t('„Herkunft der Elemente“', '“Origin of the elements”')].filter(Boolean);
    if (gesperrt.length) items.push(t(`<span class="lg hint">${gesperrt.join(' und ')} nur mit „Symmetrieelemente“</span>`, `<span class="lg hint">${gesperrt.join(' and ')} only with “Symmetry elements”</span>`));
  }
  else if (herkunft(gruppeVon(z.gruppe)).maxTiefe === 0 && z.aufbau === 0) items.push(t('<span class="lg hint">„Aufbau aus Erzeugenden“: p1 hat ausser den Translationen keine Symmetrieelemente</span>', '<span class="lg hint">“Build from generators”: p1 has no symmetry elements other than the translations</span>'));
  // bei „Herkunft der Elemente“ sagt die Leiste unter der Zeichnung, was ein Klick tut
  if (!herkunftAktiv() && z.objekt) items.push(t(`<span class="lg hint"><span class="only-fine">Objekt ziehen oder Stelle anklicken</span><span class="only-coarse">Objekt ziehen oder Stelle antippen</span></span>`, `<span class="lg hint"><span class="only-fine">Drag the object or click a position</span><span class="only-coarse">Drag the object or tap a position</span></span>`));
  $('legend').innerHTML = items.join('');
}

// ------------------------------------------------------------------ Kenndaten

/** Ursprung als HTML: Text aus URSPRUNG (die Symbole m und g nach einem Leerzeichen kursiv, nicht das g in „beliebig“) oder Lage. */
const ursprungHTML = (u: string) => (URSPRUNG[u] ? URSPRUNG[u].replace(/ ([mg])\b/g, ' <i>$1</i>') : `${t('auf', 'on')} ${lageHTML(u)}`);
/** Bedingungen der asymmetrischen Einheit als Knöpfe: Tafel A zeigt, wo sie erfüllt sind. */
function aeBedingungen(g: Gruppe) {
  const teile = g.aeBedingungen.map((b) => b.text);
  const wahl = z.aeTeile ?? [];
  const knoepfe = teile.map((teil, i) => t(`<button type="button" class="aeteil" data-aeteil="${i}" aria-pressed="${wahl.includes(i)}" data-tip="Zeigen, wo diese Bedingung erfüllt ist.">${aeHTML(teil)}</button>`, `<button type="button" class="aeteil" data-aeteil="${i}" aria-pressed="${wahl.includes(i)}" data-tip="Show where this condition is fulfilled.">${aeHTML(teil)}</button>`)).join('<span class="sep">;</span> ');
  const hinweis = !wahl.length
    ? t('Bedingung antippen: Das Symmetriegerüst zeigt, wo sie erfüllt ist.', 'Tap a condition: the symmetry diagram shows where it is fulfilled.')
    : wahl.length === teile.length
      ? t('Alle Bedingungen zusammen: Das ist die asymmetrische Einheit.', 'All conditions together: that is the asymmetric unit.')
      : t(`Schattiert: wo ${wahl.length === 1 ? 'diese Bedingung' : 'diese Bedingungen zusammen'} erfüllt ${wahl.length === 1 ? 'ist' : 'sind'}. Weitere antippen, bis alle gewählt sind.`, `Shaded: where ${wahl.length === 1 ? 'this condition is' : 'these conditions together are'} fulfilled${wahl.length === 1 ? '' : ''}. Tap further ones until all are selected.`);
  return `<span class="aeteile">${knoepfe}</span><span class="note aehinweis">${hinweis}${wahl.length ? t(' <button type="button" class="linkbtn" data-aeteil-aus data-tip="Auswahl der Bedingungen aufheben.">keine</button>', ' <button type="button" class="linkbtn" data-aeteil-aus data-tip="Clear the selected conditions.">none</button>') : ''}</span>`;
}

/** Wohin der Fokus in den Kenndaten geht, wenn der gemerkte Knopf nach dem Neuzeichnen fehlt. */
const FOKUS_ERSATZ: Record<string, string[]> = {
  'data-aeteil-aus': ['#inhalt [data-aeteil]'], 'data-erkl': ['#inhalt [data-erkl-zu]'],
  // am Telefon kann Tafel A mit dem Menü „Erklärung“ verborgen sein
  'data-erkl-zu': ['#erkl-herkunft', '#m-erklaerung > summary', '#inhalt [data-erkl]'],
};
/**
 * Fokus in den Kenndaten merken (über die Daten-Attribute des Knopfs), damit er ein Neuzeichnen übersteht: Selektoren
 * des Knopfs und seines Ersatzes.
 */
function fokusMerken(): string[] {
  const a = document.activeElement;
  if (!a || !$('inhalt').contains(a)) return [];
  for (const attr of ['data-phase', 'data-abspielen', 'data-erkl-zu', 'data-erkl', 'data-wy', 'data-aeteil', 'data-aeteil-aus']) {
    if (a.hasAttribute(attr)) return [`#inhalt [${attr}${a.getAttribute(attr) ? `="${CSS.escape(a.getAttribute(attr) as string)}"` : ''}]`, ...(FOKUS_ERSATZ[attr] ?? [])];
  }
  return [];
}

function kenndaten() {
  const g = gruppeVon(z.gruppe);
  const d = g.daten;
  const pg = punktgruppe(g);
  const l = lage(g, z.punkt);
  const zentriert = g.zentr.length > 1;
  // Lage des Objekts
  const p = l.punkt;
  const koord = koordText(p);
  const fg = ['keiner', 'einer', 'zwei'][l.freiheitsgrade];
  const lagebox = !z.objekt ? '' : l.allgemein
    ? t(`<div class="lagebox"><strong>Allgemeine Lage ${g.wyckoff[0].n}<span class="wy">${l.buchstabe}</span></strong>, Objekt bei ${koord}
      <p>Keine Operation ausser der Identität hält das Objekt fest (Lagesymmetrie 1). Deshalb erscheint es ${l.zaehligkeit}-mal je Elementarzelle, so oft wie die Gruppe Operationen je Zelle hat.</p></div>`, `<div class="lagebox"><strong>General position ${g.wyckoff[0].n}<span class="wy">${l.buchstabe}</span></strong>, object at ${koord}
      <p>No operation other than the identity leaves the object in place (site symmetry 1). That is why it appears ${l.zaehligkeit} times per unit cell, as often as the group has operations per cell.</p></div>`)
    : t(`<div class="lagebox"><strong>Spezielle Lage ${l.zaehligkeit}<span class="wy">${l.buchstabe}</span>, Lagesymmetrie ${lageHTML(l.symbol)}</strong>, Objekt bei ${koord}
      <p>Das Objekt liegt auf einem Symmetrieelement. ${g.ordnung / l.zaehligkeit} der ${g.ordnung} Operationen je Zelle halten es fest; deshalb fallen je ${g.ordnung / l.zaehligkeit} Bilder zusammen, und es bleiben ${g.ordnung}/${g.ordnung / l.zaehligkeit} = ${l.zaehligkeit} Stellen je Zelle. Freie Parameter: ${fg}. Ein Objekt, das hier sitzen soll, muss selbst mindestens die Symmetrie ${lageHTML(l.symbol)} haben; das Fähnchen hat keine, darum überlagert es sich mit seinen Bildern.</p></div>`, `<div class="lagebox"><strong>Special position ${l.zaehligkeit}<span class="wy">${l.buchstabe}</span>, site symmetry ${lageHTML(l.symbol)}</strong>, object at ${koord}
      <p>The object lies on a symmetry element. ${g.ordnung / l.zaehligkeit} of the ${g.ordnung} operations per cell leave it in place; so ${g.ordnung / l.zaehligkeit} images coincide at a time, and ${g.ordnung}/${g.ordnung / l.zaehligkeit} = ${l.zaehligkeit} sites per cell remain. Free parameters: ${fg}. An object that is to sit here must itself have at least the symmetry ${lageHTML(l.symbol)}; the flag has none, so it overlaps with its images.</p></div>`);
  // Operationen
  // Schritt für Schritt: Kasten und die Zeile der aktuellen Operation
  const schrittAn = schrittWirkt(z);
  const sd = schrittAn ? schrittDaten(g, ausgangsstelle(z.punkt, z.zellen), z.schritt) : null;
  const aktuell = sd && !sd.translationen ? sd.k - 1 : -1;
  const schrittbox = sd ? `<div class="erklaerbox schrittbox" id="schrittbox">${schrittHTML(g, sd, l)}</div>` : '';
  // Aufbau aus Erzeugenden: Erklärung des Schritts (die Leiste unter Tafel A schaltet durch, #162)
  const maxAufbau = herkunft(g).maxTiefe;
  const aufbaubox = z.aufbau > 0 && z.elemente && maxAufbau > 0 ? t(`<div class="erklaerbox" id="aufbaubox"><h3>Aufbau aus Erzeugenden, Schritt ${z.aufbau} von ${maxAufbau}</h3><p>${z.aufbau === 1
    ? `Die Erzeugenden nach den International Tables (${g.erzeugendeNr.map((i) => `(${i})`).join(', ')}) mit ihren Kopien durch das Gitter.`
    : 'Neu hinzugekommen sind die hervorgehobenen Elemente. Sie folgen aus Verknüpfungen mit den Elementen der früheren Schritte; „Herkunft der Elemente“ zeigt, aus welchen.'}</p></div>`, `<div class="erklaerbox" id="aufbaubox"><h3>Build from generators, step ${z.aufbau} of ${maxAufbau}</h3><p>${z.aufbau === 1
    ? `The generators as in the International Tables (${g.erzeugendeNr.map((i) => `(${i})`).join(', ')}) with their copies by the lattice.`
    : 'The highlighted elements are new. They follow from combinations with the elements of the earlier steps; “Origin of the elements” shows from which ones.'}</p></div>`) : '';
  const koordinaten = g.wyckoff[0].koord; // allgemeine Lage: die Operationen in Koordinatenschreibweise
  const opsZeilen = (texte: string[], z0?: string, versatz: number = 0) => koordinaten.map((k, i) => `<tr${i + versatz === aktuell ? ' class="aktiv"' : ''}><td class="num">(${i + 1})</td><td>${koordHTML(k)}${z0 ? ` + (${z0})` : ''}</td><td>${opHTML(texte[i])}</td></tr>`).join('');
  const opsTabelle = (zeilen: string) => t(`<div class="tabwrap"><table class="itatab"><thead><tr><th>Nr.</th><th>Koordinaten</th><th>Operation</th></tr></thead><tbody>${zeilen}</tbody></table></div>`, `<div class="tabwrap"><table class="itatab"><thead><tr><th>No.</th><th>Coordinates</th><th>Operation</th></tr></thead><tbody>${zeilen}</tbody></table></div>`);
  const ops = opsZeilen(g.opsText);
  // lange Listen stehen in zwei Spalten: bei zentrierter Zelle je Block eine, sonst je die Hälfte
  const zeilen = ops.split('</tr>').filter(Boolean).map((r) => `${r}</tr>`);
  const spalten = zentriert
    ? [t(`<tr class="zent"><td colspan="3">für (0, 0)+</td></tr>${ops}`, `<tr class="zent"><td colspan="3">for (0, 0)+</td></tr>${ops}`), t(`<tr class="zent"><td colspan="3">für (½, ½)+</td></tr>${opsZeilen((g.zentrText as string[]), '½, ½', koordinaten.length)}`, `<tr class="zent"><td colspan="3">for (½, ½)+</td></tr>${opsZeilen((g.zentrText as string[]), '½, ½', koordinaten.length)}`)]
    : zeilen.length > 4 ? [zeilen.slice(0, Math.ceil(zeilen.length / 2)).join(''), zeilen.slice(Math.ceil(zeilen.length / 2)).join('')] : [ops];
  const opsTab = spalten.length > 1 ? `<div class="paar">${spalten.map(opsTabelle).join('')}</div>` : opsTabelle(spalten[0]);
  // Wyckoff-Lagen
  const wyZeilen = g.wyckoff.map((w) => {
    return `<tr${w.b === l.buchstabe && z.objekt ? ' class="aktiv"' : ''}><td class="num">${w.n} <span class="wy">${w.b}</span></td><td>${lageHTML(w.sym)}</td>
      <td><div class="koords">${w.koord.map(koordHTML).join('')}</div></td>
      <td><button class="setzen" type="button" data-wy="${w.b}" ${z.objekt ? '' : 'disabled'} data-tip="${t('Objekt auf diese Lage setzen.', 'Put the object at this position.')}">${t('setzen', 'set')}</button></td></tr>`;
  }).join('');
  const wyTab = t(`<div class="tabwrap"><table class="itatab"><thead><tr><th>Lage</th><th>Lagesymmetrie</th><th>Koordinaten${zentriert ? ' (0, 0)+ (½, ½)+' : ''}</th><th></th></tr></thead><tbody>${wyZeilen}</tbody></table></div>`, `<div class="tabwrap"><table class="itatab"><thead><tr><th>Position</th><th>Site symmetry</th><th>Coordinates${zentriert ? ' (0, 0)+ (½, ½)+' : ''}</th><th></th></tr></thead><tbody>${wyZeilen}</tbody></table></div>`);
  const pgLink = `<a href="${stereoLink(d).replace(/&/g, '&amp;')}" target="_blank" rel="noopener" data-tip="${stereoHinweis(d)}">${symbolHTML(d.punktgruppe)}</a>`;
  const fokus = fokusMerken();
  $('info').innerHTML = t(`
    <div class="info-head">
      <div class="hm-big">${symbolHTML(d.symbol)}</div>
      <div class="hm-meta"><span>Ebenengruppe Nr. ${d.nr} · ${SYSTEME[d.system].name}</span><span>International Tables, Vol. A, S. ${d.seite}${d.nr === 17 ? '–109' : ''}</span></div>
    </div>
    ${erklaerung ? `<div class="erklaerbox" id="erklaerbox">${erklaerungHTML(g, erklaerung, metrik(z.gitter[d.system]), phase)}</div>`
    : herkunftAktiv() ? `<div class="erklaerbox" id="erklaerbox"><h3>Herkunft der Elemente</h3><p>Ein Symmetrieelement im Symmetriegerüst oder hier wählen: Es erscheint, aus welchen zwei Operationen es folgt.</p>${elementListe(g)}</div>` : ''}
    ${schrittbox}${aufbaubox}
    ${erklaerung ? '' : lagebox}
    <dl class="facts">
      <div><dt>Vollständiges Symbol</dt><dd>${symbolHTML(d.lang)}</dd></div>
      <div><dt>Kristallsystem</dt><dd>${SYSTEME[d.system].name}</dd></div>
      <div><dt>Bravais-Gitter</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Punktgruppe</dt><dd>${pgLink} <span class="muted" title="Schoenflies-Symbol der Punktgruppe">(${schoenfliesHTML(d.punktgruppe)})</span></dd></div>
      <div><dt><a class="skript-term" href="skript.html#conway">Signatur nach Conway</a></dt><dd title="${CONWAY_HINWEIS}">${CONWAY[d.symbol]}</dd></div>
      <div><dt>Operationen je Zelle</dt><dd class="num">${g.ordnung}</dd></div>
      <div><dt>Ursprung</dt><dd>${ursprungHTML(d.ursprung)}</dd></div>
      <div class="wide"><dt>Asymmetrische Einheit</dt><dd>${aeBedingungen(g)}</dd></div>
    </dl>
    <details class="explain"><summary>Erläuterungen</summary>
      <p class="note">Aufbau wie eine Seite in den International Tables for Crystallography, Vol. A, Part 6. Koordinaten in Bruchteilen von <i>a</i> und <i>b</i>; <span class="ov"><i>x</i></span> steht für −<i>x</i>. Die Lagesymmetrie ist orientiert: Die erste Stelle nennt die Drehung, die zweite und dritte die Spiegellinien, deren Normale in der jeweiligen Blickrichtung liegt; ein Punkt heisst „keine“.</p>
      <p class="note">Punktgruppe ${pgLink} (${pg.ordnung} Operationen): die Operationen ohne ihren Translationsanteil. Die 10 Punktgruppen der Ebene entsprechen den 10 polaren Punktgruppen im Raum: Drehachsen stehen senkrecht auf der Ebene, Spiegelebenen enthalten ihre Normale. ${['1', 'm'].includes(d.punktgruppe) ? 'Der Link öffnet in der App „Stereographische Projektion“ das Symmetriegerüst dieser Punktgruppe mit Blick entlang c.' : 'Der Link öffnet in der App „Stereographische Projektion“ das Pedion, eine einzelne Kristallfläche, mit Blick senkrecht auf die Fläche: Ihr Muster hat genau die Punktgruppe der Ebene.'}</p>
      <p class="note">In Klammern hinter der Punktgruppe steht ihr Symbol nach Schoenflies (für die Ebenengruppen selbst geben die International Tables keines an). Die Signatur nach Conway (Orbifold-Symbol, Conway, Burgiel und Goodman-Strauss, <i>The Symmetries of Things</i>) beschreibt dieselbe Symmetrie mit vier Merkmalen: * steht für Spiegellinien, Ziffern vor dem * für Drehpunkte, die auf keiner Spiegellinie liegen, Ziffern nach einem * für Schnittpunkte von Spiegellinien (Zahl der Linien), × dafür, dass man eine spiegelbildliche Kopie erreicht, ohne eine Spiegellinie zu überqueren, und o dafür, dass es nur Translationen gibt.</p>
    </details>`, `
    <div class="info-head">
      <div class="hm-big">${symbolHTML(d.symbol)}</div>
      <div class="hm-meta"><span>Plane group No. ${d.nr} · ${SYSTEME[d.system].name}</span><span>International Tables, Vol. A, p. ${d.seite}${d.nr === 17 ? '–109' : ''}</span></div>
    </div>
    ${erklaerung ? `<div class="erklaerbox" id="erklaerbox">${erklaerungHTML(g, erklaerung, metrik(z.gitter[d.system]), phase)}</div>`
    : herkunftAktiv() ? `<div class="erklaerbox" id="erklaerbox"><h3>Origin of the elements</h3><p>Choose a symmetry element in the symmetry diagram or here: it shows from which two operations it follows.</p>${elementListe(g)}</div>` : ''}
    ${schrittbox}${aufbaubox}
    ${erklaerung ? '' : lagebox}
    <dl class="facts">
      <div><dt>Full symbol</dt><dd>${symbolHTML(d.lang)}</dd></div>
      <div><dt>Crystal system</dt><dd>${SYSTEME[d.system].name}</dd></div>
      <div><dt>Bravais lattice</dt><dd>${BRAVAIS[d.bravais]} (${d.bravais})</dd></div>
      <div><dt>Point group</dt><dd>${pgLink} <span class="muted" title="Schoenflies symbol of the point group">(${schoenfliesHTML(d.punktgruppe)})</span></dd></div>
      <div><dt><a class="skript-term" href="skript.html#conway">Conway signature</a></dt><dd title="${CONWAY_HINWEIS}">${CONWAY[d.symbol]}</dd></div>
      <div><dt>Operations per cell</dt><dd class="num">${g.ordnung}</dd></div>
      <div><dt>Origin</dt><dd>${ursprungHTML(d.ursprung)}</dd></div>
      <div class="wide"><dt>Asymmetric unit</dt><dd>${aeBedingungen(g)}</dd></div>
    </dl>
    <details class="explain"><summary>Explanations</summary>
      <p class="note">Laid out like a page of the International Tables for Crystallography, Vol. A, Part 6. Coordinates in fractions of <i>a</i> and <i>b</i>; <span class="ov"><i>x</i></span> stands for −<i>x</i>. The site symmetry is oriented: the first position gives the rotation, the second and third the mirror lines whose normal lies along the respective viewing direction; a dot means “none”.</p>
      <p class="note">Point group ${pgLink} (${pg.ordnung} operations): the operations without their translation parts. The 10 point groups of the plane correspond to the 10 polar point groups in space: rotation axes are perpendicular to the plane, mirror planes contain its normal. ${['1', 'm'].includes(d.punktgruppe) ? 'In the app “Stereographic Projection” the link opens the symmetry diagram of this point group, viewed along c.' : 'In the app “Stereographic Projection” the link opens the pedion, a single crystal face, viewed perpendicular to the face: its pattern has exactly the point group of the plane.'}</p>
      <p class="note">The symbol in brackets after the point group is its Schoenflies symbol (for the plane groups themselves the International Tables give none). The Conway signature (orbifold symbol; Conway, Burgiel and Goodman-Strauss, <i>The Symmetries of Things</i>) describes the same symmetry with four features: * stands for mirror lines, digits before the * for rotation points that lie on no mirror line, digits after a * for intersections of mirror lines (number of lines), × for the fact that a mirror-image copy is reached without crossing a mirror line, and o for the fact that there are only translations.</p>
    </details>`);
  $('karte-ops').innerHTML = t(`<h2>Symmetrieoperationen</h2>${opsTab}
    <p class="note">Erzeugende: ${g.erzeugendeNr.length ? g.erzeugendeNr.map((i) => `(${i})`).join(', ') : 'nur'} ${g.erzeugendeNr.length ? 'und die' : 'die'} Gittertranslationen <i>t</i>(1, 0), <i>t</i>(0, 1)${zentriert ? ' sowie <i>t</i>(½, ½)' : ''}.</p>`, `<h2>Symmetry operations</h2>${opsTab}
    <p class="note">Generators: ${g.erzeugendeNr.length ? g.erzeugendeNr.map((i) => `(${i})`).join(', ') : 'only'} ${g.erzeugendeNr.length ? 'and the' : 'the'} lattice translations <i>t</i>(1, 0), <i>t</i>(0, 1)${zentriert ? ' as well as <i>t</i>(½, ½)' : ''}.</p>`);
  $('karte-lagen').innerHTML = t(`<h2>Lagen (Wyckoff-Lagen)</h2>${wyTab}`, `<h2>Positions (Wyckoff positions)</h2>${wyTab}`);
  fokusAuf(fokus.map((sel) => document.querySelector(sel)));
}

// ------------------------------------------------------------------ Objekt setzen und ziehen
function setzePunkt(p: Vec2, { rasten = z.einrasten && z.objekt, toleranzPx = coarse.matches ? 14 : 9 }: { rasten?: boolean, toleranzPx?: number } = {}) {
  let q = p;
  if (rasten && ansichtA) {
    const M = metrik(z.gitter[systemJetzt()]);
    const kuerzer = Math.min(Math.hypot(...M.a), Math.hypot(...M.b));
    const tol = toleranzPx / (ansichtA.s * kuerzer);
    const l = lage(gruppeVon(z.gruppe), p, tol);
    // eingerasteter Punkt in derselben Zelle wie p
    q = [l.punkt[0] + Math.round(p[0] - l.punkt[0]), l.punkt[1] + Math.round(p[1] - l.punkt[1])];
  }
  const n = z.zellen;
  z.punkt = (q.map((v) => Math.min(Math.max(v, 0), n - 1e-9)) as Vec2);
  aktualisieren();
}

/**
 * Bildpunkt (viewBox einer Tafel, ohne Angabe Tafel A) unter dem Zeiger.
 */
function svgPunkt(e: { clientX: number, clientY: number }, svg: SVGSVGElement = grafik('bild-a')): Vec2 {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const q = pt.matrixTransform((svg.getScreenCTM() as DOMMatrix).inverse());
  return [q.x, q.y];
}
function naheObjekt(e: TouchEvent | MouseEvent) {
  if (!z.objekt || !ansichtA) return false;
  const q = ansichtA.zuBild(ausgangsstelle(z.punkt, z.zellen));
  const t = (e as TouchEvent).touches;
  const s = svgPunkt(t ? t[0] : (e as MouseEvent));
  const w = grafik('bild-a').getBoundingClientRect().width;
  const r = coarse.matches ? Math.max(24, 26 * (520 / (w || 520))) : 22;
  // nahe am Fuss oder auf dem Objekt (im Gitter festgelegt, oft viel grösser als der Kreis um den Fuss)
  const [x0, y0, x1, y1] = OBJEKT_UMRISS; const dx = (s[0] - q[0]) / massObjektA; const dy = (s[1] - q[1]) / massObjektA;
  return Math.hypot(s[0] - q[0], s[1] - q[1]) < r || (dx >= x0 && dx <= x1 && dy >= y0 && dy <= y1);
}
/** Die in Tafel A sichtbaren Elemente (zeichnung.ts), mit dem aktuellen Schritt im Aufbau. */
const sichtbareElemente = (g: Gruppe, n: number = z.zellen) => sichtbar(g, n, z.aufbau);

/** Element unter dem Zeiger wählen (Drehpunkte vor Linien), sonst die Auswahl aufheben. */
function elementWaehlen(e: PointerEvent) {
  if (!ansichtA) return;
  const s = svgPunkt(e);
  const g = gruppeVon(z.gruppe);
  const el = sichtbareElemente(g);
  const w = grafik('bild-a').getBoundingClientRect().width || 520;
  const r = (coarse.matches ? 22 : 12) * (520 / w);
  let best: { dist: number, el: SichtbarerDrehpunkt | SichtbareLinie } | null = null;
  for (const d of el.drehpunkte) {
    const q = ansichtA.zuBild(d.punkt);
    const dist = Math.hypot(s[0] - q[0], s[1] - q[1]);
    if (dist < r * 1.2 && (!best || dist < best.dist)) best = { dist, el: d };
  }
  if (!best) {
    for (const l of el.linien) {
      const [p, q] = l.strecke.map(ansichtA.zuBild);
      const vx = q[0] - p[0]; const vy = q[1] - p[1]; const ll = vx * vx + vy * vy;
      const t = Math.max(0, Math.min(1, ((s[0] - p[0]) * vx + (s[1] - p[1]) * vy) / ll));
      const dist = Math.hypot(s[0] - p[0] - t * vx, s[1] - p[1] - t * vy);
      if (dist < r && (!best || dist < best.dist)) best = { dist, el: l };
    }
  }
  z.erkl = best ? elementSchluessel(best.el) : null;
  if (z.erkl) { stoppeSchritte(); abspielen(); } else aktualisieren();
}

/** Knöpfe für die sichtbaren Elemente der Zelle, eines je Klasse modulo Gitter (auch für die Tastatur). */
function elementListe(g: Gruppe) {
  const el = sichtbareElemente(g, 1);
  const gesehen = new Set();
  const knoepfe = [];
  // an einem Drehpunkt jede sichtbare Zähligkeit (im Aufbau z. B. 3 und 2 am selben Punkt)
  const einzeln = el.drehpunkte.flatMap((d) => (d.ordnungen ?? [d.n]).map((n) => ({ ...d, n })));
  for (const e of [...einzeln, ...el.linien]) {
    const k = klassenSchluessel(g, e);
    if (gesehen.has(k)) continue;
    gesehen.add(k);
    const d: Elementangabe = 'richtung' in e ? { typ: e.art, punkt: e.punkt, richtung: e.richtung } : { typ: 'dreh', n: e.n, punkt: e.punkt };
    knoepfe.push(`<li><button class="linkbtn" type="button" data-erkl="${elementSchluessel(e)}">${elementName(d)}</button></li>`);
  }
  return `<ul class="elemliste">${knoepfe.join('')}</ul>`;
}

/** Schritte der Erklärung nacheinander zeigen (0 → 3). */
let ablauf: ReturnType<typeof setTimeout> | undefined;
/** Schritt für Schritt abspielen: alle Operationen nacheinander, zuletzt die Gittertranslationen. */
let schrittAblauf: ReturnType<typeof setTimeout> | undefined;
function stoppeSchritte() { clearTimeout(schrittAblauf); schrittAblauf = undefined; }
function schritteAbspielen() {
  stoppeSchritte();
  z.schritt = 1;
  aktualisieren();
  const ende = gruppeVon(z.gruppe).ordnung + 1;
  const weiter = () => {
    // ruht „Schritt für Schritt“ inzwischen (Objekt aus) oder ist es abgewählt, nicht unsichtbar weiterzählen
    if (z.schritt === 0 || z.schritt >= ende || !schrittWirkt(z)) { schrittAblauf = undefined; return; }
    z.schritt += 1;
    aktualisieren();
    schrittAblauf = setTimeout(weiter, z.schritt === ende - 1 ? 1500 : 1100);
  };
  schrittAblauf = setTimeout(weiter, 1100);
}

function abspielen() {
  clearTimeout(ablauf);
  phase = 0;
  aktualisieren();
  const weiter = () => {
    if (phase >= 3 || !z.erkl) return;
    phase += 1;
    aktualisieren();
    ablauf = setTimeout(weiter, 1100);
  };
  ablauf = setTimeout(weiter, 900);
}

let ziehen = false, bewegt = false;
/** Beim Ziehen: Fuss des Objekts minus Zeiger (Bildpunkte), damit das Objekt nicht zum Zeiger springt. */
let versatz: Vec2 = [0, 0];
let start: Vec2 | null = null;

function zeigerEinrichten() {
  const svg = grafik('bild-a');
  svg.addEventListener('touchstart', (e) => {
    if (z.modus !== 'eg') { sUI.touchstart(e); return; }
    if (naheObjekt(e)) e.preventDefault();
  }, { passive: false });
  svg.addEventListener('pointerdown', (e) => {
    bewegt = false;
    // zweiter Finger: Zoom (zoom.ts); Leertaste + Ziehen: verschieben
    if (!e.isPrimary || zoom?.geste()) return;
    if (zoom?.leertaste() && zoom.zugBeginnen(e)) return;
    if (z.modus !== 'eg') { if (sUI.down(e) === 'leer') zoom?.zugBeginnen(e); return; }
    if (herkunftAktiv()) { elementWaehlen(e); return; }
    if (!z.objekt) return;
    start = [e.clientX, e.clientY];
    if (e.pointerType === 'mouse' || naheObjekt(e)) {
      ziehen = true; festA = ansichtA;
      svg.setPointerCapture(e.pointerId);
      const sp = svgPunkt(e); const fuss = (ansichtA as Ansicht).zuBild(ausgangsstelle(z.punkt, z.zellen));
      const nahe = naheObjekt(e);
      versatz = nahe ? [fuss[0] - sp[0], fuss[1] - sp[1]] : [0, 0];
      if (!nahe) setzePunkt((ansichtA as Ansicht).vonBild(sp));
    }
  });
  svg.addEventListener('pointermove', (e) => {
    if (zoom?.zugBewegen(e)) return;
    if (zoom?.geste()) return;
    if (sUI.move(e)) return;
    if (!ziehen) return;
    const s0 = (start as Vec2); // beim Ziehen gesetzt
    if (!bewegt && Math.hypot(e.clientX - s0[0], e.clientY - s0[1]) < 3) return;
    bewegt = true;
    const sp = svgPunkt(e);
    setzePunkt((ansichtA as Ansicht).vonBild([sp[0] + versatz[0], sp[1] + versatz[1]]));
  });
  // nach dem Ziehen neu zeichnen: Mit Zoom folgt der Ausschnitt dem losgelassenen Objekt (ohne eigene Mitte)
  const loslassen = (e: PointerEvent) => {
    if (zoom?.zugEnde(e)) return;
    const war = ziehen; ziehen = false; festA = null; sUI.up();
    if (war && z.zoomA > 1) aktualisieren();
  };
  svg.addEventListener('pointerup', loslassen);
  svg.addEventListener('pointercancel', loslassen);
  // Touch: Antippen setzt das Objekt an die Stelle
  svg.addEventListener('click', (e) => {
    if (z.modus !== 'eg' || (herkunftAktiv()) || !z.objekt || (e as PointerEvent).pointerType === 'mouse' || bewegt || ziehen) return;
    const p = (ansichtA as Ansicht).vonBild(svgPunkt(e));
    if (p.every((v) => v >= -0.02 && v <= z.zellen + 0.02)) setzePunkt(p);
  });
}

// ------------------------------------------------------------------ Ablauf
let geplant = false;
/** Erste Schritte des aktiven Modus zeigen, wenn er neu ist (gesetzt in init). */
let introAbgleichen = () => {};
/** Ansicht der Einheiten (nach dem Start eingerichtet). */
let einheit: ReturnType<typeof einheitEinrichten> | null = null;

/**
 * Knöpfe, die sich mit ihrer eigenen Handlung sperren können, und wohin der Fokus dann geht: auf den ersten freien,
 * sichtbaren der Liste (Leitfaden Abschn. 5.4). Ausdrücklich gewählt, damit nie „alles löschen“ den Fokus erbt.
 */
const FOKUS_WEITER: Record<string, string[]> = {
  'zoom-a-ein': ['zoom-a-aus'], 'zoom-a-aus': ['zoom-a-ein'], 'zoom-a-passen': ['zoom-a-ein'],
  'zoom-b-ein': ['zoom-b-aus'], 'zoom-b-aus': ['zoom-b-ein'], 'zoom-b-passen': ['zoom-b-ein'],
  'erkl-vor': ['erkl-zurueck', 'erkl-schliessen'], 'erkl-zurueck': ['erkl-vor', 'erkl-schliessen'],
  'e-vor': ['e-zurueck'], 'e-zurueck': ['e-vor'],
  's-entfernen': ['rueckgaengig'], 'motive-loeschen': ['rueckgaengig'], 'striche-loeschen': ['rueckgaengig'],
  rueckgaengig: ['s-werkzeug-verschieben'], 's-werkzeug-radieren': ['s-werkzeug-verschieben'], 's-zuruecksetzen': ['s-vorgabe'],
};

/** Fokus auf das erste freie, sichtbare Element der Liste. */
function fokusAuf(ziele: (Element | null)[]) {
  for (const ziel of ziele) {
    if (!(ziel instanceof HTMLElement || ziel instanceof SVGElement) || ziel.matches(':disabled') || !ziel.getClientRects().length) continue;
    ziel.focus({ preventScroll: true });
    // In einem zugeklappten Menü hat ein Element Masse, nimmt den Fokus aber nicht: dann das nächste
    if (document.activeElement === ziel) return;
  }
}

/** Ziele zu einem Knopf aus FOKUS_WEITER. */
const weiterVon = (id: string) => (FOKUS_WEITER[id] ?? []).map((i) => document.getElementById(i));

/** Hat f den Knopf mit dem Fokus gesperrt, geht der Fokus weiter (FOKUS_WEITER), statt auf <body> zu fallen. */
function mitFokus(f: () => void) {
  const a = document.activeElement;
  f();
  if (a instanceof HTMLButtonElement && a.disabled) fokusAuf(weiterVon(a.id));
}

function aktualisieren() {
  mitFokus(() => { einheit?.abgleichen(); bedienungAbgleichen(); sUI.abgleichen(); });
  introAbgleichen();
  if (geplant) return;
  geplant = true;
  requestAnimationFrame(() => {
    geplant = false;
    auswahlAbgleichen();
    zeichnen();
    speichern();
  });
}

function wyckoffSetzen(b: string) {
  z.punkt = punktAufLage(gruppeVon(z.gruppe), b, z.punkt);
  aktualisieren();
}

function bindeSchalter(id: string, feld: Schalterfeld) {
  $(id).addEventListener('change', () => { z[feld] = eingabe(id).checked; aktualisieren(); });
}

function init() {
  baueAuswahl();
  sUI.init();
  exportKnoepfe();
  $('picker').addEventListener('click', (e) => {
    const b = ((e.target as Element).closest('.pgb') as HTMLElement | null);
    if (!b) return;
    if (z.gruppe !== b.dataset.g) { z.erkl = null; z.aeTeile = []; stoppeSchritte(); if (z.schritt > 0) z.schritt = 1; } // Abspielen rechnet mit der Zahl der Schritte der alten Gruppe
    z.gruppe = (b.dataset.g as string); // jeder Knopf trägt data-g
    aktualisieren();
  });
  bindeSchalter('opt-elemente', 'elemente');
  bindeSchalter('opt-objekt', 'objekt');
  bindeSchalter('opt-ae', 'ae');
  bindeSchalter('opt-orbit', 'orbit');
  bindeSchalter('v-farben', 'farben');
  bindeSchalter('v-muster-el', 'musterElemente');
  bindeSchalter('v-tapete', 'tapete');
  $('opt-zellen').addEventListener('change', () => {
    z.zellen = eingabe('opt-zellen').checked ? 2 : 1;
    if (z.zellen === 1) z.punkt = (z.punkt.map(mod1) as Vec2);
    aktualisieren();
  });
  elemente('#seg-form button').forEach((b) => b.addEventListener('click', () => { z.form = (b.dataset.form as string); aktualisieren(); }));
  for (const [k, i] of ([['x', 0], ['y', 1]] as [string, number][])) {
    $(`obj-${k}`).addEventListener('input', () => {
      const p: Vec2 = [...z.punkt]; p[i] = Number(eingabe(`obj-${k}`).value);
      setzePunkt(p, { rasten: false });
    });
  }
  $('reset-objekt').addEventListener('click', () => { z.punkt = startzustand().punkt; z.objGroesse = 1; aktualisieren(); });
  $('obj-groesse').addEventListener('input', () => { z.objGroesse = Number(eingabe('obj-groesse').value); aktualisieren(); });
  for (const k of (['ba', 'gamma'] as ('ba' | 'gamma')[])) {
    $(`lat-${k}`).addEventListener('input', () => {
      const v = Number(eingabe(`lat-${k}`).value);
      z.gitter[systemJetzt()][k] = grad(v); // grad() kennzeichnet nur
      aktualisieren();
    });
  }
  // zurücksetzen: Startmetrik des Systems
  $('reset-gitter').addEventListener('click', () => { const s = systemJetzt(); z.gitter[s] = { ...GITTER_START[s] }; aktualisieren(); });
  // Alle Einträge „ebenen-…“ im Speicher ausser denen des Quiz löschen, ohne Hash neu laden (Leitfaden Abschn. 5.2)
  $('reset-alles').addEventListener('click', () => alleEinstellungenZuruecksetzen('ebenen'));
  // Kenndaten und die Karten darunter
  $('inhalt').addEventListener('click', (e) => {
    const ziel = (e.target as Element);
    /** Knopf oder Link der Kenndaten, in dem der Klick lag. */
    const naechstes = (sel: string) => (ziel.closest(sel) as HTMLElement | null);
    // Kenndaten „Gitter und Basis“: die gefundene Gruppe im Modus „Ebenengruppen“ öffnen
    const eg = naechstes('[data-zu-eg]');
    if (eg) {
      z.modus = 'eg'; z.gruppe = (eg.dataset.zuEg as string); z.erkl = null; z.aeTeile = []; z.schritt = 0;
      aktualisieren(); window.scrollTo({ top: 0 });
      fokusAuf([$('tab-eg'), document.getElementById('bild-a')]); // der Knopf ist mit den Kenndaten verschwunden
      return;
    }
    const b = naechstes('.setzen');
    if (b) wyckoffSetzen((b.dataset.wy as string));
    const at = naechstes('[data-aeteil]');
    if (at) {
      const i = Number(at.dataset.aeteil); const wahl = new Set(z.aeTeile ?? []);
      if (wahl.has(i)) wahl.delete(i); else wahl.add(i);
      z.aeTeile = [...wahl].sort((u, v) => u - v);
      aktualisieren();
    }
    if (naechstes('[data-aeteil-aus]')) { z.aeTeile = []; aktualisieren(); }
    const ph = naechstes('[data-phase]');
    if (ph) { clearTimeout(ablauf); phase = Number(ph.dataset.phase); aktualisieren(); }
    if (naechstes('[data-abspielen]')) abspielen();
    if (naechstes('[data-erkl-zu]')) { clearTimeout(ablauf); z.erkl = null; phase = 3; aktualisieren(); }
    const wahl = naechstes('[data-erkl]');
    if (wahl) { z.erkl = (wahl.dataset.erkl as string); stoppeSchritte(); abspielen(); }
  });
  $('opt-fuell').addEventListener('change', () => { z.aeFuell = eingabe('opt-fuell').checked; aktualisieren(); });
  // Erklärungen in Tafel A (#162): höchstens eine, ein zweiter Klick wählt ab
  /** Alle Erklärungen aus, auch das gewählte Element und laufende Abläufe. */
  const erklaerungenAus = () => { stoppeSchritte(); clearTimeout(ablauf); phase = 3; z.schritt = 0; z.aufbau = 0; z.herkunft = false; z.erkl = null; };
  $('erkl-schritt').addEventListener('click', () => { const an = z.schritt === 0; erklaerungenAus(); if (an) z.schritt = 1; aktualisieren(); });
  $('erkl-aufbau').addEventListener('click', () => { const an = z.aufbau === 0; erklaerungenAus(); if (an) z.aufbau = 1; aktualisieren(); });
  $('erkl-herkunft').addEventListener('click', () => { const an = !z.herkunft; erklaerungenAus(); z.herkunft = an; aktualisieren(); });
  /** @param d Schritt der gewählten Erklärung um d ändern */
  const erklSchritt = (d: number) => {
    stoppeSchritte();
    if (z.schritt > 0) z.schritt = Math.min(gruppeVon(z.gruppe).ordnung + 1, Math.max(1, z.schritt + d));
    else if (z.aufbau > 0) z.aufbau = Math.min(herkunft(gruppeVon(z.gruppe)).maxTiefe, Math.max(1, z.aufbau + d));
    aktualisieren();
  };
  $('erkl-zurueck').addEventListener('click', () => erklSchritt(-1));
  $('erkl-vor').addEventListener('click', () => erklSchritt(1));
  $('erkl-abspielen').addEventListener('click', () => { if (z.herkunft) abspielen(); else schritteAbspielen(); });
  // ×: die Leiste verschwindet, der Fokus geht an das Menü „Erklärung“ (die Auswahl darin ist zugeklappt)
  $('erkl-schliessen').addEventListener('click', () => {
    erklaerungenAus(); aktualisieren();
    fokusAuf([document.querySelector('#m-erklaerung > summary'), document.getElementById('bild-a')]);
  });
  zeigerEinrichten();
  zoom = zoomEinrichten({ z, ansichtA: () => (z.modus === 'eg' ? ansichtA : sUI.ansichtA()), ruht: zoomRuht, aktualisieren, svgPunkt });
  // Telefon: eine Tafel oben, Umschalter
  const tafelZeigen = (fig: string) => {
    document.body.dataset.fig = fig;
    elemente('.figswitch button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.fig === fig)));
  };
  elemente('.figswitch button').forEach((b) => b.addEventListener('click', () => tafelZeigen(b.dataset.fig ?? 'a')));
  // Erste Schritte je Modus: beim ersten Aufruf eines Modus, wegklickbar; nicht für den Modus, in dem ein Link die
  // App öffnet (für die Sitzung, nicht gespeichert). Gespeichert: die gesehenen Modi (introGesehen in zustand.ts).
  // „?“ führt zur Hilfeseite (hilfe.html), dort stehen sie als Anleitung.
  const INTRO = 'ebenen-intro';
  let gesehen: Set<string> = new Set();
  try { gesehen = introGesehen(localStorage.getItem(INTRO)); } catch { /* ohne Speicher weiter */ }
  const ueberLink: Set<string> = new Set(location.hash.length > 1 ? [z.modus] : []);
  /** Gibt es Erste Schritte für den Modus? („Muster entwerfen“ bekommt sie mit 4c.) */
  const hatIntro = () => ERSTE_SCHRITTE.some((a) => a.modus === z.modus);
  const intro = (an: boolean) => {
    const zeigen = an && !z.einheit; // in einer Einheit führt die Einheit selbst
    $('intro').hidden = !zeigen; if (!zeigen) einstieg.liste(); else if (window.matchMedia('(min-width: 720px)').matches) abschnitt('m-ueben').open = true;
  };
  const introZu = () => {
    const mitFokusDrin = $('intro').contains(document.activeElement);
    intro(false);
    // die Karte ist weg, darunter beginnen die Experimente
    if (mitFokusDrin) fokusAuf([document.querySelector('#sec-experimente > summary'), document.querySelector('#m-ueben > summary')]);
    gesehen.add(z.modus);
    try { localStorage.setItem(INTRO, [...gesehen].join(',')); } catch { /* ohne Speicher weiter */ }
  };
  let introModus: string | null = location.hash.length > 1 ? z.modus : null;
  // Erste Schritte (kurz, zur Bedienung) und Experimente (eigener Abschnitt) mit derselben Mechanik
  // (pakete/gemeinsam/js/ablauf.ts): Handlungen setzen den Zustand über die Link-Adresse; am Telefon zeigt die App
  // danach die Tafel mit dem Symmetriegerüst bzw. der Struktur
  // Handlungen aus Experimenten, Skript und Fragen: Die gezeigte Einheit bleibt.
  const anwenden = (h: string) => { const e = z.einheit; hashAnwenden(z, h); z.einheit = e; tafelZeigen('a'); aktualisieren(); };
  const adresse = () => hashVon(z);
  const skriptUrl = (anker: string) => `skript.html#${anker}`;
  const aktionen = {
    hinzufuegen: () => { sUI.werkzeugSetzen('hinzufuegen'); tafelZeigen('a'); aktualisieren(); },
    experimente: () => { abschnitt('m-ueben').open = true; const d = abschnitt('sec-experimente'); d.open = true; d.scrollIntoView({ block: 'nearest' }); },
  };
  const einstieg = ablaufKarte($('ablauf'), ERSTE_SCHRITTE, { anwenden, adresse, aktionen, skriptUrl, liste: false, beiAbschluss: () => introZu() });
  // Reihenfolge nach den Kapiteln des Skripts (EXPERIMENTE in src/hilfe-daten.ts, gleich auf der Hilfeseite), gegliedert nach KAPITEL
  const experimente = ablaufKarte($('experimente'), EXPERIMENTE, { anwenden, adresse, aktionen, skriptUrl, speicher: 'ebenen-experimente', kapitel: KAPITEL });
  einstieg.modus(z.modus); experimente.modus(z.modus);
  introAbgleichen = () => {
    if (z.modus === introModus) return;
    introModus = z.modus;
    einstieg.modus(z.modus); experimente.modus(z.modus);
    intro(hatIntro() && !gesehen.has(z.modus) && !ueberLink.has(z.modus));
  };
  $('intro-close').addEventListener('click', introZu);
  // Von der Hilfeseite: „In der App ausprobieren“ startet ein Experiment (index.html?experiment=<id>#…)
  // (in den Modus des Experiments wechseln und die Erste Schritte schliessen, die ohne Hash sonst zugleich erschienen)
  experimentAusAdresse(experimente, EXPERIMENTE, {
    modusWaehlen: (m) => { if (m === 'eg' || m === 'struktur' || m === 'entwurf') { z.modus = m; aktualisieren(); } },
    einstiegSchliessen: () => intro(false),
    oeffnen: aktionen.experimente,
  });
  $('copy-link').addEventListener('click', () => {
    const url = location.origin + location.pathname + searchWithoutLanguage(location.search) + hashVon(z);
    navigator.clipboard?.writeText(url);
  });
  rahmenEinrichten(aktualisieren);
  einheit = einheitEinrichten({ z, anwenden, adresse, aktionen, aktualisieren: () => aktualisieren() });
  initHelp({ tips: TIPS, sections: SECTIONS, labels: LABELS, hilfeModus: () => z.modus });
  for (const b of elemente('.figswitch button')) { const t = FIG_TIPPS[(b.dataset.fig as 'a' | 'b')]; if (t) setTip(b, t); }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', aktualisieren);
  $('app-version').innerHTML = `<a href="${REPO}">Version ${VERSION}</a>`;
  aktualisieren();
}

init();
eingabetasteBegrenzen();
offline({ lokal: true, neuLaden: true });
