// Bedienung der Modi „Gitter und Basis“ (Vorgaben, Motive setzen, ziehen, drehen; Gitter; Bestimmung der Gruppe) und
// „Muster entwerfen“ (#136: Gruppe wählen, Motive setzen; die Gruppe ist fest, nichts wird bestimmt); Tafeln und Kenndaten
// (struktur.ts). Der Zustand steht in z.struktur bzw. z.entwurf (zustand.ts); Werkzeug, Auswahl und das gewählte
// Motiv gelten nur in dieser Sitzung und für beide Modi gemeinsam (bei jedem Wechsel der Modi wird die Auswahl aufgehoben).
//
// Im Entwurf ist z.entwurf.basis je Bahn ein Vertreter (bahnen.ts). Gewählt ist dann ein Bild: Vertreter k und
// Operation op (Nummer in g.alle); Regler zeigen das Bild, Änderungen und Ziehen gehen über die Umkehroperation an den
// Vertreter (GUIDE.md, „Muster entwerfen“).

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { PRESETS, GROUP_NAMES } from './vorgaben.ts';
import { MOTIFS, MOTIF_ROWS, chiral, hasJoint } from './motive.ts';
import { metric, rotSymbol, elementsInRange, degrees, erase, simplify, STROKE_LIMIT } from './zeichnung.ts';
import { group, mod1, pos } from './symmetrie.ts';
import { structureStart, likePreset, STRUCTURE_RANGE, sizeFromSlider, sliderFromSize, BASIS_LIMIT, orbitWeight, FREE } from './zustand.ts';
import { imagesWithOperation, imageBelow, representativeOf, visibleOp, switchGroup, adoptionFrom } from './bahnen.ts';
import { structurePanelA, structurePanelB, structureHTML, designHTML, fixedDetermination, motifColors, structureSymmetry, isGiven, motifSymbol } from './struktur.ts';
import { PLANE_GROUPS, SYSTEMS, planeGroup } from './ebenengruppen.ts';
import { symbolHTML, decimal, directionsLegend } from './text.ts';
import { $, input_, selection, button, graphic, element, elements, modeTabs } from 'kristallographie-gemeinsam/js/seite.ts';
import { setTip } from 'kristallographie-gemeinsam/js/help.ts';
import { TIPS, LATTICE_FIXED } from './hilfetexte.ts';

import type { Vec2, Degrees } from 'kristallographie-gemeinsam/js/typen.ts';
import type { AppState } from './zustand.ts';
/** Gitter und Basis, gemeinsam für beide Modi. */
export type Construction = { ba: number, gamma: Degrees, basis: BasisEntry[] };
import type { View, Colors } from './zeichnung.ts';
import type { BasisEntry } from './motive.ts';
import type { Determination } from './bestimmung.ts';
/** Vorlage für „Hinzufügen“ (groesse null: Grösse des Motivs). */
export type Template = { motiv: string, farbe: number, winkel: Degrees, groesse: number | null, spiegel?: true, fuge?: true };

const COLOR_NAMES = [t('Sorte 1', 'Type 1'), t('Sorte 2', 'Type 2'), t('Sorte 3', 'Type 3'), t('Sorte 4', 'Type 4')];
/** Höchstzahl der Schritte für „Rückgängig“ je Modus. */
const HISTORY_LIMIT = 50;

/**
 * ctx: { z, farben(), aktualisieren(), svgPunkt(e), coarse, feldB() }.
 * Rückgabe: Funktionen, die main.ts aufruft.
 */
export function structureUI({ z, farben: colors, update, svgPunkt, coarse, fieldB }: { z: AppState, farben: () => Colors, update: () => void,
  svgPunkt: (e: { clientX: number, clientY: number }) => Vec2, coarse: { matches: boolean }, fieldB: () => number }) {
  let tool = 'verschieben'; // oder 'hinzufuegen', im Entwurf auch 'zeichnen', 'radieren'
  /** Strich, der gerade gezeichnet wird (Teil von z.entwurf.striche), und Stelle des Radierers (Bildpunkte), solange gedrückt. */
  let stroke: import('./motive.ts').Stroke | null = null;
  let erasePlace: Vec2 | null = null;
  /**
   * Verlauf für „Rückgängig“ (#130): je Modus der Stand von Basis und Strichen vor jeder abgeschlossenen Handlung
   * (Hinzufügen, Ziehen, Entfernen, Löschen, Eigenschaften eines Motivs, Strich, Radieren), höchstens VERLAUF_GRENZE
   * Schritte, nur für die Sitzung. Gruppe, Gitter und Anzeigen gehören nicht dazu (Seitenleiste: „was da ist“). Ein
   * Verlauf gilt für ein Zustandsobjekt (von): Vorgabe, „Vorgabe wiederherstellen“, Übernahme und ein Link ersetzen es
   * und beginnen damit einen neuen. Die Wahl einer Gruppe im Entwurf behält ihn, ohne die Stände, die unter der neuen
   * Gruppe die Grenze der Bilder überschritten.
 */
  const histories: Record<'struktur' | 'entwurf', { from: object | null, schritte: string[] }> = { struktur: { from: null, schritte: [] }, entwurf: { from: null, schritte: [] } };
  /** Stand vor der laufenden Handlung und das Zustandsobjekt, zu dem er gehört. */
  let opened: { stand: string, from: object } | null = null;
  let fresh_: Template = { motiv: 'dreieck', farbe: 0, winkel: degrees(0), groesse: null }; // Vorlage für „Hinzufügen“
  let selected: number | null = null; // Index des gewählten Motivs in der Basis (im Entwurf: des Vertreters)
  let selectedOp = 0; // im Entwurf: Nummer der Operation des gewählten Bildes in g.alle
  let modeOld: AppState['modus'] = 'eg'; // zuletzt abgeglichener Modus: Wechsel (auch der erste Abgleich nach dem Öffnen eines Links) hebt die Auswahl auf
  let conversion: { zelle: import('kristallographie-gemeinsam/js/typen.ts').Mat2 | null, origin: Vec2 | null } | null = null; // nach dem Übergang mit anderer Zelle oder anderem Ursprung, für die Kenndaten des Entwurfs (bis zur nächsten Wahl einer Gruppe)
  let view: View | null = null; // Ansicht von Tafel A (zuletzt gezeichnet)
  let fixed: View | null = null; // eingefrorene Ansicht während des Ziehens
  let move_: { k: number, op: number, versatz: Vec2, moved?: boolean } | null = null; // { k, op, versatz }; bewegt: gezogen oder neu gesetzt
  let lastEntry: string | undefined; // Symbol der letzten Zeichnung
  let previous: string | null = null; // Symbol vor der letzten Änderung (für den Hinweis in den Kenndaten)
  /** Struktur in „Gitter und Basis“. */
  const st = () => z.struktur;
  /** Entwurf in „Muster entwerfen“. */
  const en = () => z.entwurf;
  const isDesign = () => z.modus === 'entwurf';
  /** Gitter und Basis des Modus, in dem man ist. */
  const construction = (): Construction => (isDesign() ? z.entwurf : z.struktur);
  /** Gruppe des Entwurfs als Rechenobjekt, in „Gitter und Basis“ null. */
  const fixedG = () => (isDesign() ? group(z.entwurf.gruppe) : null);
  /**
   * Alle gezeichneten Motive mit Herkunft: Vertreter k und Operation op (in „Gitter und Basis“: jedes Motiv mit op 0,
   * der Identität).
 */
  function motifs(): { bild: BasisEntry, k: number, op: number }[] {
    const g = fixedG();
    if (!g) return st().basis.map((image, k) => ({ bild: image, k, op: 0 }));
    const M = metric(en());
    return en().basis.flatMap((e, k) => imagesWithOperation(g, M, e).map((b) => ({ ...b, k })));
  }
  /** Gezeichnete Struktur: im Entwurf die Bahnen der Vertreter ausgeschrieben (Bindungen wie in „Gitter und Basis“ zwischen den Atomen). */
  const shown = () => (isDesign() ? { ...en(), basis: motifs().map((m) => m.bild) } : { ...st(), basis: motifs().map((m) => m.bild) });
  /** Ergebnis, das statt der Bestimmung gilt: im Entwurf die gewählte Gruppe, sonst undefined (bestimmen). */
  const selectedGroup = (): import('./bestimmung.ts').Determination | undefined => (isDesign() ? fixedDetermination(en()) : undefined);
  /**
   * Was Tafel A zeigt: die Anzeigen des Modus und „Darstellung“ (gemeinsam, z). Zoom: Mitte ist die verschobene
   * (z.ausschnitt), sonst das gewählte, gezeichnete Motiv (gz: die gezeichneten Motive, gewaehltGezeichnet), ohne Wahl die
   * Mitte der gegebenen Zelle.
   * @param basis die gezeichneten Motive
 */
  function displayA(basis: BasisEntry[]): import('./struktur.ts').Display {
    const i = selectedDrawn();
    const centre: Vec2 = i !== null && basis[i] ? (basis[i].p.map(mod1) as Vec2) : [0.5, 0.5];
    const shared = { farben: z.farben, fuell: z.aeFuell, zoom: z.zoomA > 1 ? { factor: z.zoomA, centre: z.ausschnitt[isDesign() ? 'entwurf' : 'struktur'] ?? centre } : null };
    // Entwurf: die Zelle ist die konventionelle (immer eingezeichnet)
    if (isDesign()) return { elemente: en().elemente, zelle: true, ae: en().ae, bindungen: en().bindungen, ...shared };
    const s = st();
    return { elemente: s.elemente, zelle: s.zelle, ae: s.ae, bindungen: s.bindungen, ...shared };
  }
  /** Optionen von Tafel B aus „Darstellung“: Tapete ohne Zelle und Elemente, einfarbig gefüllt. */
  const optionsB = () => ({ zelle: !z.tapete, elemente: z.musterElemente && !z.tapete, directionColors: z.farben, fuell: z.aeFuell, monochrome: z.tapete });
  /** Ist für ein weiteres Motiv bzw. eine weitere Bahn Platz (BASIS_GRENZE)? */
  const room = () => (construction().basis.length + 1) * (isDesign() ? orbitWeight(en().gruppe) : 1) <= BASIS_LIMIT;
  /** Moduswahl als Tab-Muster (Leitfaden Abschn. 5.4); entsteht in init(). */
  let modes: { markIt: (id: string) => void } | null = null;

  // ---------------------------------------------------------------- Aufbau der Bedienelemente
  function build() {
    const groups = [...new Set(PRESETS.map((v) => v.gruppe))];
    $('s-vorgabe').innerHTML = groups.map((g) => `<optgroup label="${GROUP_NAMES[g] ?? g}">${PRESETS.filter((v) => v.gruppe === g).map((v) => `<option value="${v.id}">${v.name}</option>`).join('')}</optgroup>`).join('')
      + t('<option value="" disabled>eigene Struktur (verändert)</option>', '<option value="" disabled>own structure (changed)</option>');
    // Motive nach eigener Symmetrie gebündelt (Konzept „Muster entwerfen“, Abschn. 2, Punkt 1): je Zeile eine Symmetrie,
    // je Motiv ein Knopf mit kleinem Bild; Name und Symmetrie im Tooltip und im Namen für Hilfstechnik
    // ein Raster je Zeile, der Name der Zeile als kleine Überschrift darüber (#130)
    $('s-motiv').innerHTML = MOTIF_ROWS.map((line_, i) => `<p class="motivzeile" id="s-motiv-z${i}">${line_.name}</p><div class="btns" role="group" aria-labelledby="s-motiv-z${i}">${
      line_.motive.map((k) => `<button class="pgb motivb" type="button" data-motiv="${k}" aria-pressed="false" aria-label="${MOTIFS[k].name}, ${t('Eigensymmetrie', 'symmetry')} ${MOTIFS[k].symmetry}" data-tip="${MOTIFS[k].name} (${MOTIFS[k].symmetry})">${motifSymbol(k, 'var(--mf)', 'var(--paper)')}</button>`).join('')
    }</div>`).join('');
    // Gruppenwahl im Entwurf: Knöpfe je Kristallsystem wie in „Ebenengruppen“
    $('e-picker').innerHTML = [...new Set(PLANE_GROUPS.map((d) => d.system))].map((sys) => `<div class="sysrow"><span class="sys">${SYSTEMS[sys].name}</span><div class="btns">${
      PLANE_GROUPS.filter((d) => d.system === sys).map((d) => `<button class="pgb" type="button" data-g="${d.symbol}" aria-pressed="false" data-tip="${t(`Nr. ${d.nr}, Punktgruppe ${d.punktgruppe}. Passt das Gitter nicht zum Kristallsystem, gilt dessen Startgitter.`, `No. ${d.nr}, point group ${d.punktgruppe}. If the lattice does not fit the crystal system, the start lattice of the system is used.`)}">${symbolHTML(d.symbol)}</button>`).join('')
    }</div></div>`).join('');
    $('s-farbe').innerHTML = COLOR_NAMES.map((n, i) => `<button type="button" data-farbe="${i}" aria-pressed="false" aria-label="${n}" data-tip="${n}"><i class="sw"></i></button>`).join('');
  }

  /** Das gewählte Bild (mit festgehaltener Gruppe) bzw. Motiv, sonst null. */
  function selectedImage(): BasisEntry | null {
    if (selected === null || !construction().basis[selected]) return null;
    const g = fixedG();
    return g ? imageBelow(g.alle[selectedOp], metric(construction()), construction().basis[selected]) : construction().basis[selected];
  }
  /** Was die Regler zeigen: das gewählte Bild bzw. Motiv oder die Vorlage für „Hinzufügen“. */
  const target_ = (): BasisEntry | Template => selectedImage() ?? fresh_;
  /**
   * Eine Änderung an dem, was die Regler zeigen. Im Entwurf wird das gewählte Bild geändert und
   * über die Umkehroperation zum Vertreter zurückgerechnet; die Lage des Vertreters bleibt.
 */
  function change(modification: (e: BasisEntry | Template) => void) {
    const g = fixedG();
    if (!g || selected === null || !construction().basis[selected]) { modification(target_()); return; }
    const b = (selectedImage() as BasisEntry);
    modification(b);
    construction().basis[selected] = { ...representativeOf(g.alle[selectedOp], metric(construction()), b), p: construction().basis[selected].p };
    // fallen Bilder durch die Änderung zusammen, bleibt das gezeichnete gewählt (Review PR #144)
    selectedOp = visibleOp(g, metric(construction()), construction().basis[selected], selectedOp);
  }
  /** Nummer des gewählten Bildes in der gezeichneten Liste (für die Markierung) oder null. */
  const selectedDrawn = () => {
    if (selected === null) return null;
    const i = motifs().findIndex((m) => m.k === selected && m.op === (fixedG() ? selectedOp : 0));
    return i < 0 ? null : i;
  };

  function reconcile() {
    // Wechsel der Modi (Tab, Link, Erste Schritte): die Nummern der Auswahl gelten im anderen Modus nicht
    if (z.modus !== modeOld) {
      modeOld = z.modus; clearSelection(); stroke = null; erasePlace = null;
      if (!isDesign() && (tool === 'zeichnen' || tool === 'radieren')) tool = 'verschieben';
      if (isDesign() && !en().basis.length) tool = 'hinzufuegen'; // ein leerer Entwurf braucht als Erstes ein Motiv
    }
    const g0 = fixedG();
    if (g0 && selectedOp >= g0.alle.length) selectedOp = 0;
    if (selected !== null && !construction().basis[selected]) selected = null;
    document.body.classList.toggle('modus-struktur', z.modus === 'struktur');
    document.body.classList.toggle('modus-entwurf', isDesign());
    modes?.markIt(z.modus === 'struktur' ? 'tab-struktur' : isDesign() ? 'tab-entwurf' : 'tab-eg');
    document.body.classList.toggle('zeichnen', draws() && tool === 'zeichnen');
    document.body.classList.toggle('radieren', draws() && tool === 'radieren');
    if (z.modus === 'eg') return;
    const s = construction();
    if (!isDesign()) {
      selection('s-vorgabe').value = likePreset(st()) ? st().preset : '';
      input_('s-elemente').checked = st().elemente;
      input_('s-zelle').checked = st().zelle;
      input_('s-ae').checked = st().ae;
      input_('s-bindungen').checked = st().bindungen;
      button('s-zuruecksetzen').disabled = likePreset(st());
    } else {
      input_('e-elemente').checked = en().elemente;
      input_('e-ae').checked = en().ae;
      input_('e-bindungen').checked = en().bindungen;
    }
    for (const [id, w] of [['s-werkzeug-verschieben', 'verschieben'], ['s-werkzeug-hinzufuegen', 'hinzufuegen'], ['s-werkzeug-zeichnen', 'zeichnen'], ['s-werkzeug-radieren', 'radieren']]) $(id).setAttribute('aria-pressed', String(tool === w));
    if (isDesign()) syncStroke();
    document.body.classList.toggle('hinzufuegen', tool === 'hinzufuegen');
    const e = target_();
    const f = motifColors(colors());
    $('s-motiv').style.setProperty('--mf', f[(e.farbe ?? 0) % f.length]);
    $('s-motiv').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.motiv === e.motiv)));
    $('s-farbe').querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(Number(b.dataset.farbe) === (e.farbe ?? 0)));
      (b.querySelector('.sw') as HTMLElement).style.background = f[Number(b.dataset.farbe)];
    });
    const angle = ((e.winkel ?? 0) % 360 + 360) % 360;
    input_('s-winkel').value = String(angle);
    $('s-winkel-out').textContent = `${decimal(angle, 1, { shorten: true })}°`;
    // Eigenschaften, die das Motiv nicht hat, fehlen (Leitfaden Abschn. 5.2, #130): „Gespiegelt“ nur bei chiralen
    // Motiven (das Spiegelbild eines achiralen wäre dasselbe), „Mit Fuge“ nur beim Ziegel
    input_('s-spiegel').checked = Boolean(e.spiegel);
    $('row-spiegel').hidden = !chiral(e.motiv);
    input_('s-fuge').checked = Boolean(e.fuge);
    $('row-fuge').hidden = !hasJoint(e.motiv);
    const gr = e.groesse ?? MOTIFS[e.motiv].groesse;
    input_('s-groesse').value = String(sliderFromSize(gr));
    $('s-groesse-out').textContent = decimal(gr, 3);
    button('s-entfernen').disabled = selected === null;
    button('s-entfernen').setAttribute('aria-label', isDesign() ? t('Gewählte Bahn entfernen', 'Remove the selected orbit') : t('Gewähltes Motiv entfernen', 'Remove the selected motif'));
    button('motive-loeschen').disabled = !s.basis.length;
    button('rueckgaengig').disabled = !history_().length;
    $('s-basis-titel').textContent = selected === null ? t('Neues Motiv', 'New motif')
      : isDesign() ? t(`Gewähltes Motiv (Bahn ${selected + 1} von ${s.basis.length})`, `Selected motif (orbit ${selected + 1} of ${s.basis.length})`) : t(`Gewähltes Motiv (Nr. ${selected + 1} von ${s.basis.length})`, `Selected motif (no. ${selected + 1} of ${s.basis.length})`);
    for (const k of (['ba', 'gamma'] as ('ba' | 'gamma')[])) {
      input_(`s-${k}`).min = String(STRUCTURE_RANGE[k][0]); input_(`s-${k}`).max = String(STRUCTURE_RANGE[k][1]);
      input_(`s-${k}`).value = String(s[k]);
    }
    $('s-ba-out').textContent = decimal(s.ba, 2);
    $('s-gamma-out').textContent = `${decimal(s.gamma, 1)}°`;
    // im Entwurf folgt das Gitter dem Kristallsystem der Gruppe: nur die freien Parameter (wie in „Ebenengruppen“)
    const free = isDesign() ? FREE[planeGroup(en().gruppe).system] : ['ba', 'gamma'];
    input_('s-ba').disabled = !free.includes('ba');
    input_('s-gamma').disabled = !free.includes('gamma');
    // nur der Grund in einem Halbsatz, wenn ein Regler gesperrt ist (Erklärung im ⓘ, Leitfaden Abschn. 5.2, #162)
    $('s-gitter-hint').innerHTML = isDesign() ? LATTICE_FIXED[planeGroup(en().gruppe).system] : '';
    if (isDesign()) syncGroup(); else syncNext();
  }

  // ---------------------------------------------------------------- Gruppe, Übergang
  /** Übergang aus „Gitter und Basis“ mit der bestimmten Gruppe (bahnen.ts). */
  const adoption = () => { const s0 = shown(); return adoptionFrom(s0, structureSymmetry(s0), STRUCTURE_RANGE, BASIS_LIMIT); };
  /** Wahl einer Gruppe im Entwurf (bahnen.ts): null, wenn die Grenze überschritten würde. */
  const toGroup = (sym: string) => switchGroup(en(), sym, BASIS_LIMIT);
  /** Auswahl zurücksetzen (die Nummern der Basis ändern sich). */
  const clearSelection = () => { selected = null; selectedOp = 0; };
  /** Zeichnen und Radieren: nur im Entwurf. */
  const draws = () => isDesign() && (tool === 'zeichnen' || tool === 'radieren');
  const pointsDrawn = () => en().striche.reduce((n, st) => n + st.points.length, 0);
  /** Verlauf des Modus, in dem man ist; neu, wenn das Zustandsobjekt ersetzt wurde. */
  const history_ = () => {
    const v = histories[isDesign() ? 'entwurf' : 'struktur'];
    if (v.from !== construction()) { v.from = construction(); v.schritte = []; }
    return v.schritte;
  };
  /**
   * Basis und Striche des Modus als Text (für Vergleich und Wiederherstellen), die Felder eines Motivs sortiert: aendern()
   * baut einen Eintrag im Entwurf neu auf, eine Änderung ohne Wirkung wäre sonst ein Schritt (Review PR #158).
   */
  const snapshot = () => JSON.stringify({
    basis: construction().basis.map((e) => Object.fromEntries(Object.entries(e).sort(([a], [b]) => (a < b ? -1 : 1)))),
    striche: isDesign() ? en().striche : [],
  });
  /** Eine Handlung beginnt: Stand davor merken (einmal, auch wenn ein Regler viele Schritte meldet). */
  const begin = () => { if (!opened) { history_(); opened = { stand: snapshot(), from: construction() }; } };
  /** Die Handlung ist abgeschlossen: hat sich etwas geändert, ist der Stand davor ein Schritt im Verlauf. */
  const finish = () => {
    if (!opened) return;
    const o = opened; opened = null;
    if (o.from !== construction() || o.stand === snapshot()) return;
    const v = history_(); v.push(o.stand); if (v.length > HISTORY_LIMIT) v.shift();
  };
  /** Eine Handlung auf einmal (Knöpfe, Auswahl). */
  const action = (f: () => void) => { begin(); f(); finish(); };
  /** Radius des Radierers in Pixeln der Tafel (520 breit). */
  const ERASE_PX = 12;

  /**
   * Zwischenspeicher für weiterAbgleichen(): Der Übergang hängt nur von der Struktur ab. Er kostet eine Reduktion auf
   * Vertreter; neu gerechnet wird erst, wenn die Struktur einen Moment ruht (beim Ziehen und an Reglern sonst bei jedem
   * Schritt). Bis dahin gilt der alte Wert; der Knopf prüft beim Klick ohnehin neu.
 */
  let flag_: { key_: string, ue: ReturnType<typeof adoption> } | null = null;
  let flagTimer: ReturnType<typeof setTimeout> | null = null;
  const flagKey = () => { const s = st(); return JSON.stringify([s.ba, s.gamma, s.basis]); };
  const flagCompute = () => { flag_ = { key_: flagKey(), ue: adoption() }; };

  /**
   * Übergang „In ‚Muster entwerfen‘ weiterbearbeiten“ in den Kenndaten bei der bestimmten Gruppe (Leitfaden Abschn. 5.1,
   * #162): Stand aus weiterAbgleichen(), gezeichnet von weiterHTML() mit den Kenndaten.
   */
  let next_ = { gesperrt: true, text: '', note_: '' };
  /** Knopf und Hinweis (Grund, wenn gesperrt, sonst die Folge) für die Kenndaten. */
  const nextHTML = () => ({
    knopf: `<button class="linkbtn" type="button" id="s-weiter"${next_.gesperrt ? ' disabled' : ''}>${next_.text}</button>`,
    note_: `<p class="hintline weiter" id="s-weiter-hint">${next_.note_}</p>`,
  });
  /** Knopf und Hinweis in den Kenndaten nachführen, ohne sie neu zu zeichnen (nach der verzögerten Rechnung). */
  function showNext() {
    const k = document.getElementById('s-weiter');
    if (!(k instanceof HTMLButtonElement)) return;
    k.disabled = next_.gesperrt;
    k.innerHTML = next_.text;
    setTip(k, TIPS['s-weiter']);
    const h = document.getElementById('s-weiter-hint');
    if (h) h.innerHTML = next_.note_;
  }
  /** „Gitter und Basis“: Stand des Übergangs mit dem Grund, wenn er gesperrt ist (Leitfaden Abschn. 5.2). */
  function syncNext() {
    if (!flag_) flagCompute();
    else if (flag_.key_ !== flagKey() && !move_) {
      if (flagTimer) clearTimeout(flagTimer);
      flagTimer = setTimeout(() => { flagTimer = null; if (!move_ && z.modus === 'struktur') { flagCompute(); syncNext(); } }, 150);
    }
    const m = (flag_ as NonNullable<typeof flag_>);
    const r = structureSymmetry(shown()); // aus dem Zwischenspeicher der Bestimmung (dieselbe wie für die Tafel)
    const reason = 'grund' in m.ue ? m.ue.grund : '';
    // der bisherige Entwurf geht verloren, auch wenn er nur Striche hat
    const alt = en().basis.length; const strokes = en().striche.length;
    const content = [alt ? `${alt} ${alt === 1 ? t('Bahn', 'orbit') : t('Bahnen', 'orbits')}` : '', strokes ? `${strokes} ${strokes === 1 ? t('Strich', 'stroke') : t('Striche', 'strokes')}` : ''].filter(Boolean).join(t(' und ', ' and '));
    next_ = {
      gesperrt: Boolean(reason) || !r,
      text: r ? t(`In „Muster entwerfen“ weiterbearbeiten (${symbolHTML(r.symbol)})`, `Continue in “Design a pattern” (${symbolHTML(r.symbol)})`) : t('In „Muster entwerfen“ weiterbearbeiten', 'Continue in “Design a pattern”'),
      note_: reason ? t(`Gesperrt: ${reason}`, `Locked: ${reason}`) : content ? t(`Ersetzt den bisherigen Entwurf (${content} in ${symbolHTML(en().gruppe)}).`, `Replaces the current design (${content} in ${symbolHTML(en().gruppe)}).`) : '',
    };
    showNext();
  }
  /** Werkzeug Radieren und „Alle Striche löschen“ (nur im Entwurf): gesperrt, solange es keine Striche gibt. */
  function syncStroke() {
    const n = en().striche.length;
    button('s-werkzeug-radieren').disabled = !n && tool !== 'radieren';
    button('striche-loeschen').disabled = !n;
  }

  /** „Muster entwerfen“: Gruppenwahl; gesperrt, wo die Grenze überschritten würde (mit Grund). */
  function syncGroup() {
    let limit = false;
    elements('#e-picker .pgb', HTMLButtonElement).forEach((b) => {
      const sym = (b.dataset.g as string);
      b.setAttribute('aria-pressed', String(sym === en().gruppe));
      const tooMany = sym !== en().gruppe && !toGroup(sym);
      if (tooMany) limit = true;
      b.disabled = tooMany;
    });
    $('e-picker-hint').textContent = limit ? t(`Gesperrt: Gruppen mit mehr als ${BASIS_LIMIT} Bildern.`, `Locked: groups with more than ${BASIS_LIMIT} images.`) : '';
  }

  // ---------------------------------------------------------------- Zeichnen
  function legend(f: Colors, r: Determination | null) {
    const items = [];
    // Anzeigen des Modus; im Entwurf ist die Zelle die konventionelle (kein Paar gegebene/konventionelle Zelle)
    const num = isDesign() ? { elemente: en().elemente, zelle: false, ae: en().ae } : st();
    items.push(`<span class="lg"><svg width="24" height="10" viewBox="0 0 24 10"><line x1="1" y1="5" x2="23" y2="5" stroke="${f.line}" stroke-width="2"/></svg><span>${isDesign() ? t('Zelle', 'Cell') : t('gegebene Zelle', 'given cell')} <i>a</i>, <i>b</i></span></span>`);
    if (r && num.zelle) items.push(t(`<span class="lg"><svg width="24" height="10" viewBox="0 0 24 10"><line x1="1" y1="5" x2="23" y2="5" stroke="${f.accent}" stroke-width="2.6"/></svg><span>konventionelle Zelle <i>a</i>′, <i>b</i>′</span></span>`, `<span class="lg"><svg width="24" height="10" viewBox="0 0 24 10"><line x1="1" y1="5" x2="23" y2="5" stroke="${f.accent}" stroke-width="2.6"/></svg><span>conventional cell <i>a</i>′, <i>b</i>′</span></span>`));
    if (r && num.elemente) {
      const g = group(r.symbol);
      const el = elementsInRange(g, 1);
      /** Farbe der Drehpunkte: die der ersten Position, wenn nach Blickrichtung gefärbt wird. */
      const color1 = z.farben ? f.dir[0] : f.ink;
      for (const n of [...new Set(el.drehpunkte.map((d) => d.n))].sort()) items.push(t(`<span class="lg"><svg class="sym-icon" width="22" height="22" viewBox="0 0 22 22">${rotSymbol(n, [11, 11], color1, f.paper)}</svg>${n}-zähliger Drehpunkt</span>`, `<span class="lg"><svg class="sym-icon" width="22" height="22" viewBox="0 0 22 22">${rotSymbol(n, [11, 11], color1, f.paper)}</svg>${n}-fold rotation point</span>`));
      const kinds = new Set(el.lines.map((l) => l.art));
      const line = (dash: boolean) => `<svg width="24" height="10" viewBox="0 0 24 10"><line x1="1" y1="5" x2="23" y2="5" stroke="${f.ink}" stroke-width="${dash ? 2 : 2.8}" ${dash ? 'stroke-dasharray="6 4"' : 'stroke-linecap="round"'}/></svg>`;
      if (kinds.has('spiegel')) items.push(t(`<span class="lg">${line(false)}Spiegellinie</span>`, `<span class="lg">${line(false)}mirror line</span>`));
      if (kinds.has('gleit')) items.push(t(`<span class="lg">${line(true)}Gleitspiegellinie</span>`, `<span class="lg">${line(true)}glide line</span>`));
      if (z.farben) items.push(...directionsLegend(g.data.system, el.lines, f, isGiven(r) ? '' : ' (in <i>a</i>′, <i>b</i>′)'));
    }
    if (r && num.ae) items.push(t(`<span class="lg"><i class="sw" style="background:${f.crystal}"></i>asymmetrische Einheit</span>`, `<span class="lg"><i class="sw" style="background:${f.crystal}"></i>asymmetric unit</span>`));
    if (r && z.aeFuell) {
      items.push(t(`<span class="lg"><i class="sw" style="background:${f.upper}"></i>asymmetrische Einheit mit Bildern, gleiche Händigkeit</span>`, `<span class="lg"><i class="sw" style="background:${f.upper}"></i>asymmetric unit with images, same handedness</span>`));
      if (group(r.symbol).alle.some((o) => o.R[0][0] * o.R[1][1] - o.R[0][1] * o.R[1][0] < 0)) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent2}"></i>Spiegelbild</span>`, `<span class="lg"><i class="sw" style="background:${f.accent2}"></i>mirror image</span>`));
    }
    // was ein Tippen auf die Zeichnung tut, und der Grund, wenn es nichts tut (Leitfaden Abschn. 5.1, #130)
    const full = isDesign() && pointsDrawn() >= STROKE_LIMIT - 50;
    items.push(draws() ? `<span class="lg hint">${tool === 'zeichnen' ? t('Ziehen: Strich zeichnen', 'Drag: draw a stroke') : t('Über Striche ziehen: radieren', 'Drag over strokes: erase')}${full ? t('; die Zeichnung ist fast voll', '; the drawing is almost full') : ''}</span>`
      : tool === 'hinzufuegen'
      ? (room() ? t('<span class="lg hint"><span class="only-fine">Stelle anklicken: neues Motiv</span><span class="only-coarse">Stelle antippen: neues Motiv</span></span>', '<span class="lg hint"><span class="only-fine">Click a place: new motif</span><span class="only-coarse">Tap a place: new motif</span></span>')
        : t(`<span class="lg hint">Die Basis ist voll (höchstens ${BASIS_LIMIT} ${isDesign() ? 'Bilder; jede Bahn zählt mit der Zähligkeit der allgemeinen Lage' : 'Motive'})</span>`, `<span class="lg hint">The basis is full (at most ${BASIS_LIMIT} ${isDesign() ? 'images; each orbit counts with the multiplicity of the general position' : 'motifs'})</span>`))
      : `<span class="lg hint">${selected !== null ? (isDesign() ? t('Ziehen verschiebt die ganze Bahn', 'Dragging moves the whole orbit') : t('Ziehen verschiebt das Motiv', 'Dragging moves the motif')) : t('Motiv wählen und ziehen', 'Select a motif and drag')}</span>`);
    $('legend').innerHTML = items.join('');
  }

  function draw({ onlyA = false }: { onlyA?: boolean } = {}) {
    const f = colors();
    const gz = shown(); // Bahnen einmal ausschreiben, für beide Tafeln und die Kenndaten
    const given = selectedGroup(); // im Entwurf die gewählte Gruppe, sonst wird bestimmt
    const a = structurePanelA(gz, displayA(gz.basis), f, selectedDrawn(), fixed, given);
    view = a.view;
    const r = a.ergebnis;
    if (!isDesign() && r?.symbol !== lastEntry) { previous = lastEntry ?? null; lastEntry = r?.symbol; }
    graphic('bild-a').innerHTML = a.svg + (erasePlace ? `<circle cx="${erasePlace[0]}" cy="${erasePlace[1]}" r="${ERASE_PX}" fill="none" stroke="${f.muted}" stroke-width="1.5" stroke-dasharray="3 2"/>` : '');
    if (onlyA) return;
    const b = structurePanelB(gz, f, r, z.zoomB, { ...optionsB(), feld: fieldB() });
    graphic('bild-b').setAttribute('viewBox', b.viewBox);
    graphic('bild-b').innerHTML = b.svg;
    legend(f, r);
    $('info').innerHTML = isDesign() ? designHTML(en(), f, conversion) : structureHTML(gz, r, previous, f, nextHTML());
    if (!isDesign()) showNext();
  }

  // ---------------------------------------------------------------- Zeiger
  /** Einrasten auf Vielfache von 1/12 der gegebenen Zelle (je Koordinate, mit Toleranz in Pixeln). */
  function snapTo(p: Vec2): Vec2 {
    if (!z.einrasten || !view) return p;
    const M = metric(construction());
    const tol = (coarse.matches ? 12 : 8) / (view.s * Math.min(Math.hypot(...M.a), Math.hypot(...M.b)));
    return (p.map((v) => { const r = Math.round(v * 12) / 12; return Math.abs(v - r) < tol ? r : v; }) as Vec2);
  }
  /**
   * Lage eines Vertreters einrasten: im Entwurf zuerst auf spezielle Lagen (Toleranz in Pixeln wie
   * im Modus „Ebenengruppen“), sonst auf das 1/12-Raster.
 */
  function snapRepresentative(p: Vec2): Vec2 {
    const g = fixedG();
    if (!g || !z.einrasten || !view) return snapTo(p);
    const M = metric(construction());
    const tol = (coarse.matches ? 14 : 9) / (view.s * Math.min(Math.hypot(...M.a), Math.hypot(...M.b)));
    const l = pos(g, p, tol);
    return l.general ? snapTo(p) : [l.punkt[0] + Math.round(p[0] - l.punkt[0]), l.punkt[1] + Math.round(p[1] - l.punkt[1])];
  }
  /**
   * Motiv unter dem Zeiger (alle Gitterbilder in Tafel A): { k, op, bild } oder null; k und op wie in motive().
   * Nur mit einer Ansicht aufgerufen.
 */
  function hit(q: Vec2): { d: number, k: number, op: number, bild: Vec2 } | null {
    const A = (view as View);
    const w = graphic('bild-a').getBoundingClientRect().width || 520;
    let best: { d: number, k: number, op: number, bild: Vec2 } | null = null;
    motifs().forEach(({ bild: e, k, op }) => {
      const p0 = e.p.map(mod1);
      const r = Math.max(coarse.matches ? 22 * (520 / w) : 14, (e.groesse ?? MOTIFS[e.motiv].groesse) * A.s * 1.1);
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        const p: Vec2 = [p0[0] + i, p0[1] + j];
        const b = A.toImage(p);
        const d = Math.hypot(b[0] - q[0], b[1] - q[1]);
        if (d < r && (!best || d < best.d)) best = { d, k, op, bild: p };
      }
    });
    return (best as { d: number, k: number, op: number, bild: Vec2 } | null); // im forEach gesetzt
  }

  /** Touch: nur dann das Scrollen verhindern, wenn ein Motiv gezogen oder gesetzt wird. */
  function touchstart(e: TouchEvent) {
    if (!view) return;
    // mit Zoom verschiebt ein Finger ins Leere den Ausschnitt (zoom.ts), statt die Seite zu scrollen
    if (tool === 'hinzufuegen' || draws() || z.zoomA > 1 || hit(svgPunkt(e.touches[0]))) e.preventDefault();
  }
  /** @returns „leer“: ins Leere getippt (Werkzeug „Wählen und ziehen“) */
  function down(e: PointerEvent): 'leer' | undefined {
    if (!view) return;
    const q = svgPunkt(e);
    const p = view.fromImage(q);
    if (draws()) {
      if (tool === 'zeichnen') {
        if (pointsDrawn() >= STROKE_LIMIT) return;
        begin();
        stroke = { points: [p], farbe: fresh_.farbe };
        en().striche.push(stroke);
      } else {
        if (!en().striche.length) return;
        begin();
        eraseOn(q);
      }
      fixed = view;
      graphic('bild-a').setPointerCapture(e.pointerId);
      update();
      return;
    }
    if (tool === 'hinzufuegen') {
      if (!room()) return;
      begin();
      const e0: BasisEntry = { motiv: fresh_.motiv, farbe: fresh_.farbe, p: snapRepresentative(p), winkel: fresh_.winkel };
      if (fresh_.groesse !== null) e0.groesse = fresh_.groesse;
      if (fresh_.spiegel) e0.spiegel = true;
      if (fresh_.fuge && hasJoint(fresh_.motiv)) e0.fuge = true;
      construction().basis.push(e0);
      selected = construction().basis.length - 1; selectedOp = 0;
      move_ = { k: selected, op: 0, versatz: [0, 0], moved: true };
    } else {
      const t = hit(q);
      // ins Leere: Auswahl aufheben; Ziehen verschiebt dann den Ausschnitt (zoom.ts, #162)
      if (!t) { clearSelection(); update(); return 'leer'; }
      selected = t.k; selectedOp = t.op;
      begin();
      move_ = { k: t.k, op: t.op, versatz: [t.bild[0] - p[0], t.bild[1] - p[1]] };
    }
    fixed = view;
    graphic('bild-a').setPointerCapture(e.pointerId);
    update();
  }
  let frame = false;
  /** Radieren an der Stelle q (Bildpunkt): jeder Strich verliert die überfahrenen Stücke und behält seine Farbe. */
  function eraseOn(q: Vec2) {
    const A = ((fixed ?? view) as View);
    erasePlace = q;
    const g = group(en().gruppe); const M = metric(en());
    const p = A.fromImage(q);
    const erased = en().striche.flatMap((st) => erase([st.points], g, M, p, ERASE_PX / A.s).map((points) => ({ points, farbe: st.farbe })));
    // Jeder Schnitt fügt Randpunkte hinzu: über der Grenze würde der Speicher beim Laden die ältesten Striche verwerfen, also nicht radieren
    if (erased.reduce((n, st) => n + st.points.length, 0) <= STROKE_LIMIT) en().striche = erased;
  }
  /** Tafel A beim Zeichnen oder Radieren mit dem nächsten Bild neu zeichnen (das Muster folgt am Ende des Strichs). */
  function follow() {
    if (frame) return;
    frame = true;
    requestAnimationFrame(() => { frame = false; if (stroke || erasePlace || move_) { reconcile(); draw({ onlyA: true }); } });
  }
  function move(e: PointerEvent) {
    if (stroke) {
      const p = (fixed as View).fromImage(svgPunkt(e));
      const q = stroke.points[stroke.points.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 0.004 && pointsDrawn() < STROKE_LIMIT) { stroke.points.push(p); follow(); }
      return true;
    }
    if (erasePlace) { eraseOn(svgPunkt(e)); follow(); return true; }
    if (!move_) return false;
    move_.moved = true;
    const p = (fixed as View).fromImage(svgPunkt(e)); // beim Ziehen eingefroren
    const target_: Vec2 = [p[0] + move_.versatz[0], p[1] + move_.versatz[1]];
    const g = fixedG();
    if (g) {
      // gezogen wird ein Bild; der Vertreter folgt über die Umkehroperation, die ganze Bahn mit
      const e0 = construction().basis[move_.k];
      const v = representativeOf(g.alle[move_.op], metric(construction()), { ...imageBelow(g.alle[move_.op], metric(construction()), e0), p: target_ });
      e0.p = snapRepresentative(v.p);
      // auf einer speziellen Lage fallen Bilder zusammen (dann ist nur eines gezeichnet): die Auswahl zeigt dieses (gezogen wird weiter über zug.op)
      selectedOp = visibleOp(g, metric(construction()), e0, move_.op);
    } else construction().basis[move_.k].p = snapTo(target_);
    follow();
    return true;
  }
  function up() {
    if (stroke || erasePlace) {
      if (stroke) {
        const i = en().striche.indexOf(stroke);
        const done = simplify(stroke.points);
        if (done.length >= 2) en().striche[i] = { points: done, farbe: stroke.farbe }; else en().striche.splice(i, 1);
      }
      stroke = null; erasePlace = null; fixed = null;
      finish();
      update();
      return true;
    }
    if (!move_) return false;
    const e = construction().basis[move_.k];
    // in die Zelle, aber nur nach einer Bewegung: ein Klick zum Wählen ändert nichts (Lagen der Vorgaben liegen auch ausserhalb)
    if (move_.moved) e.p = (e.p.map((v) => (Math.abs(v - Math.round(v)) < 1e-12 ? 0 : mod1(v))) as Vec2);
    const g = fixedG();
    if (g) selectedOp = visibleOp(g, metric(construction()), e, move_.op);
    move_ = null; fixed = null;
    finish();
    update();
    return true;
  }

  // ---------------------------------------------------------------- Ereignisse
  function init() {
    build();
    modes = modeTabs(element('.tabs'), $('inhalt'));
    $('tab-eg').addEventListener('click', () => { z.modus = 'eg'; update(); });
    $('tab-struktur').addEventListener('click', () => { z.modus = 'struktur'; update(); });
    $('tab-entwurf').addEventListener('click', () => { z.modus = 'entwurf'; update(); });
    $('s-vorgabe').addEventListener('change', () => {
      if (!selection('s-vorgabe').value) return;
      const alt = st();
      z.struktur = { ...structureStart(selection('s-vorgabe').value), elemente: alt.elemente, zelle: alt.zelle, ae: alt.ae, bindungen: alt.bindungen };
      clearSelection(); lastEntry = undefined; previous = null;
      update();
    });
    $('s-zuruecksetzen').addEventListener('click', () => {
      const alt = st();
      z.struktur = { ...structureStart(alt.preset), elemente: alt.elemente, zelle: alt.zelle, ae: alt.ae, bindungen: alt.bindungen };
      clearSelection(); lastEntry = undefined; previous = null;
      update();
    });
    for (const [id, field] of ([['s-elemente', 'elemente'], ['s-zelle', 'zelle'], ['s-ae', 'ae'], ['s-bindungen', 'bindungen']] as [string, 'elemente' | 'zelle' | 'ae' | 'bindungen'][])) {
      $(id).addEventListener('change', () => { st()[field] = input_(id).checked; update(); });
    }
    for (const [id, field] of ([['e-elemente', 'elemente'], ['e-ae', 'ae'], ['e-bindungen', 'bindungen']] as [string, 'elemente' | 'ae' | 'bindungen'][])) {
      $(id).addEventListener('change', () => { en()[field] = input_(id).checked; update(); });
    }
    $('werkzeug-einrasten').addEventListener('click', () => { z.einrasten = !z.einrasten; update(); });
    $('s-werkzeug-verschieben').addEventListener('click', () => { tool = 'verschieben'; update(); });
    // Zeichnen und Radieren schliessen sich mit Hinzufügen und Wählen aus; die Auswahl wird aufgehoben (Leitfaden Abschn. 5.2)
    for (const [id, w] of ([['s-werkzeug-zeichnen', 'zeichnen'], ['s-werkzeug-radieren', 'radieren']] as [string, 'zeichnen' | 'radieren'][])) {
      $(id).addEventListener('click', () => { tool = tool === w ? 'verschieben' : w; clearSelection(); update(); });
    }
    // Handlungen auf der Zeichnung (Leitfaden Abschn. 5.2): Rückgängig, Löschen; gesperrt, solange es nichts zu tun gibt
    $('rueckgaengig').addEventListener('click', () => {
      opened = null;
      const alt = history_().pop();
      if (!alt) return;
      const s = JSON.parse(alt);
      construction().basis = s.basis;
      if (isDesign()) en().striche = s.striche;
      clearSelection();
      if (isDesign() && !en().basis.length && !draws()) tool = 'hinzufuegen'; // wie „Entfernen“ des letzten Motivs
      update();
    });
    $('motive-loeschen').addEventListener('click', () => {
      action(() => { construction().basis = []; });
      clearSelection();
      if (isDesign()) tool = 'hinzufuegen'; // wie beim Öffnen eines leeren Entwurfs
      update();
    });
    $('striche-loeschen').addEventListener('click', () => { action(() => { en().striche = []; }); update(); });
    $('s-werkzeug-hinzufuegen').addEventListener('click', () => {
      tool = tool === 'hinzufuegen' ? 'verschieben' : 'hinzufuegen';
      // die Vorlage übernimmt das gewählte Motiv
      if (tool === 'hinzufuegen' && selected !== null) {
        const e = (selectedImage() as BasisEntry);
        fresh_ = { motiv: e.motiv, farbe: e.farbe ?? 0, winkel: e.winkel ?? degrees(0), groesse: e.groesse ?? null, ...(e.spiegel ? { spiegel: (true as const) } : {}), ...(e.fuge ? { fuge: (true as const) } : {}) };
        clearSelection();
      }
      update();
    });
    $('s-motiv').addEventListener('click', (ev) => {
      const b = ((ev.target as Element).closest('[data-motiv]') as HTMLElement | null);
      if (!b) return;
      action(() => change((e) => {
        e.motiv = (b.dataset.motiv as string);
        if (e === fresh_) fresh_.groesse = null; else delete (e as BasisEntry).groesse;
        // ein achirales Motiv ist gespiegelt dasselbe: das Feld entfällt (GUIDE.md, „Motive“)
        if (!chiral(e.motiv)) delete e.spiegel;
        if (!hasJoint(e.motiv)) delete e.fuge; // ohne Fuge-Motiv gibt es nichts, was ruhen könnte
      }));
      update();
    });
    $('s-farbe').addEventListener('click', (ev) => {
      const b = ((ev.target as Element).closest('[data-farbe]') as HTMLElement | null);
      if (!b) return;
      action(() => change((e) => { e.farbe = Number(b.dataset.farbe); }));
      update();
    });
    let angleWithPointer = false;
    $('s-winkel').addEventListener('pointerdown', () => { angleWithPointer = true; });
    $('s-winkel').addEventListener('keydown', () => { angleWithPointer = false; });
    $('s-winkel').addEventListener('input', () => {
      let w = Number(input_('s-winkel').value);
      // Einrasten auf 15° nur beim Ziehen mit dem Zeiger: Pfeiltasten (±1°) sprängen sonst zurück (Leitfaden 5.4, Review PR #158)
      if (z.einrasten && angleWithPointer) { const r = Math.round(w / 15) * 15; if (Math.abs(w - r) < 2.5) w = r; }
      begin(); // ein Schritt im Verlauf je Bewegung des Reglers (bis change)
      change((e) => { e.winkel = degrees(w % 360); });
      update();
    });
    $('s-winkel').addEventListener('change', () => { finish(); update(); });
    $('s-spiegel').addEventListener('change', () => {
      action(() => change((e) => { if (input_('s-spiegel').checked && chiral(e.motiv)) e.spiegel = true; else delete e.spiegel; }));
      update();
    });
    $('s-fuge').addEventListener('change', () => {
      action(() => change((e) => { if (input_('s-fuge').checked && hasJoint(e.motiv)) e.fuge = true; else delete e.fuge; }));
      update();
    });
    $('s-groesse').addEventListener('input', () => { begin(); change((e) => { e.groesse = sizeFromSlider(Number(input_('s-groesse').value)); }); update(); });
    $('s-groesse').addEventListener('change', () => { finish(); update(); });
    $('s-entfernen').addEventListener('click', () => {
      if (selected === null) return;
      const k = selected;
      action(() => { construction().basis.splice(k, 1); });
      clearSelection();
      if (isDesign() && !en().basis.length) tool = 'hinzufuegen'; // wie beim Öffnen eines leeren Entwurfs
      update();
    });
    for (const k of (['ba', 'gamma'] as ('ba' | 'gamma')[])) {
      $(`s-${k}`).addEventListener('input', () => {
        if (input_(`s-${k}`).disabled) return;
        construction()[k] = degrees(Number(input_(`s-${k}`).value));
        update();
      });
    }
    $('s-metrik').addEventListener('click', (ev) => {
      const b = ((ev.target as Element).closest('[data-metrik]') as HTMLElement | null);
      if (!b) return;
      const [ba, gamma] = (b.dataset.metrik as string).split(',').map(Number);
      Object.assign(st(), { ba, gamma });
      update();
    });
    // Entwurf: andere Gruppe wählen (die Vertreter bleiben; die Auswahl zeigt wieder den Vertreter selbst)
    $('e-picker').addEventListener('click', (ev) => {
      const b = ((ev.target as Element).closest('.pgb') as HTMLButtonElement | null);
      if (!b || b.disabled || b.dataset.g === en().gruppe) return;
      const newS = toGroup((b.dataset.g as string));
      if (!newS) return;
      Object.assign(en(), newS); selectedOp = 0; conversion = null;
      // Der Verlauf bleibt (auch für die Striche); verworfen werden nur Stände, die unter der neuen Gruppe die Grenze der
      // Bilder überschritten (Thomas, 12.11.2026)
      opened = null;
      histories.entwurf.schritte = histories.entwurf.schritte.filter((st) => JSON.parse(st).basis.length * orbitWeight(en().gruppe) <= BASIS_LIMIT);
      update();
    });
    // Übergang: die Struktur mit der bestimmten Gruppe einmal in den Entwurf übernehmen, der bisherige Entwurf geht verloren
    // (Knopf in den Kenndaten, die bei jedem Zeichnen neu entstehen: Klick über das umgebende Element)
    $('info').addEventListener('click', (e) => {
      if (!(e.target instanceof Element) || !e.target.closest('#s-weiter') || z.modus !== 'struktur') return;
      const u = adoption();
      if ('grund' in u) return;
      z.entwurf = { ...u.struktur, striche: [], elemente: en().elemente, ae: en().ae, bindungen: st().bindungen };
      conversion = u.conversion; z.modus = 'entwurf'; tool = 'verschieben';
      update();
      button('tab-entwurf').focus(); // der Knopf ist mit den Kenndaten verschwunden
    });
    // Aus Link oder Speicher geöffnet mit Entwurf: nichts aufzuklappen; die Gruppenwahl steht offen in der Seitenleiste
  }

  /**
   * Vorgabe laden wie über die Auswahl, Anzeigen behalten, ein Motiv wählen (Erste Schritte). Anders als
   * die Auswahl bleibt das Symbol davor stehen, damit die Kenndaten die Änderung nennen.
   * @param id Vorgabe @param k Index des gewählten Motivs
 */
  function showPreset(id: string, k: number | null = null) {
    const alt = st();
    z.modus = 'struktur'; modeOld = 'struktur';
    z.struktur = { ...structureStart(id), elemente: alt.elemente, zelle: alt.zelle, ae: alt.ae, bindungen: alt.bindungen };
    tool = 'verschieben';
    selected = k; selectedOp = 0; conversion = null;
  }
  /** Werkzeug über der Struktur setzen. */
  function setTool(w: 'verschieben' | 'hinzufuegen' | 'zeichnen' | 'radieren') { tool = w; if (w !== 'verschieben') clearSelection(); }

  /** Tafel A oder B in den Farben f, ohne Markierung der Auswahl (Bildexport). */
  function image(f: Colors, panel: string) {
    const s = shown(); const r = selectedGroup();
    if (panel === 'b') return structurePanelB(s, f, r === undefined ? structureSymmetry(s) : r, z.zoomB, optionsB()).svg;
    return structurePanelA(s, displayA(s.basis), f, null, view, r).svg;
  }

  /** Die Gruppe der gezeichneten Struktur: im Entwurf die gewählte, in „Gitter und Basis“ die bestimmte (null bei leerer Basis), aus dem Zwischenspeicher. */
  const determined = (): Determination | null => selectedGroup() ?? structureSymmetry(shown());

  return { init, reconcile, zeichnen: draw, bild: image, touchstart, down, move, up, showPreset, setTool, determined, viewA: () => view };
}
