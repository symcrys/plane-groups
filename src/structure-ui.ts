// Operation of the modes “lattice and basis” (presets, place, drag, rotate motifs; lattice; determination of the group)
// and “design a pattern” (#136: choose the group, place motifs; the group is fixed, nothing is determined); panels and
// key data (structure.ts). The state is in z.structure or z.design (state.ts); tool, selection and the chosen motif
// apply only in this session and to both modes together (at every change of mode the selection is cancelled).
//
// In the design z.design.basis is one representative per orbit (orbits.ts). What is chosen is then an image:
// representative k and operation op (number in g.all); sliders show the image, changes and dragging go via the inverse
// operation to the representative (GUIDE.md, “Design a pattern”).

import { t } from '@symcrys/app-kit/js/language.js';
import { PRESETS, GROUP_NAMES } from './presets.ts';
import { MOTIFS, MOTIF_ROWS, chiral, hasJoint } from './motifs.ts';
import { metric, rotSymbol, elementsInRange, degrees, erase, simplify, STROKE_LIMIT } from './drawing.ts';
import { group, mod1, pos } from './symmetry.ts';
import { structureStart, likePreset, STRUCTURE_RANGE, sizeFromSlider, sliderFromSize, BASIS_LIMIT, orbitWeight, FREE } from './state.ts';
import { imagesWithOperation, imageUnder, representativeOf, visibleOp, switchGroup, adoptionFrom } from './orbits.ts';
import { structurePanelA, structurePanelB, structureHTML, designHTML, fixedDetermination, motifColors, structureSymmetry, isGiven, motifSymbol } from './structure.ts';
import { PLANE_GROUPS, SYSTEMS, planeGroup } from './plane-groups.ts';
import { symbolHTML, decimal, directionsLegend } from './text.ts';
import { $, input_, selection, button, graphic, element, elements, modeTabs } from '@symcrys/app-kit/js/page.js';
import { placeHelp, setTip } from '@symcrys/app-kit/js/help.js';
import { TIPS, LATTICE_FIXED } from './help-texts.ts';

import type { Vec2, Degrees } from '@symcrys/app-kit/js/types.js';
import type { AppState } from './state.ts';
/** Lattice and basis, shared by both modes. */
export type Construction = { ba: number, gamma: Degrees, basis: BasisEntry[] };
import type { View, Colors } from './drawing.ts';
import type { BasisEntry } from './motifs.ts';
import type { Determination } from './determination.ts';
/** Template for “add” (size null: size of the motif). */
export type Template = { motif: string, color: number, angle: Degrees, size: number | null, mirror?: true, joint?: true };

const COLOR_NAMES = [t('Sorte 1', 'Type 1'), t('Sorte 2', 'Type 2'), t('Sorte 3', 'Type 3'), t('Sorte 4', 'Type 4')];
/** Maximum number of steps for “undo” per mode. */
const HISTORY_LIMIT = 50;

/**
 * ctx: { z, colors(), update(), svgPoint(e), coarse, fieldB() }. Returns: functions that main.ts calls.
 */
export function structureUI({ z, colors: colors, update, svgPoint, coarse, fieldB, readOnly = false }: { z: AppState, colors: () => Colors, update: () => void,
  svgPoint: (e: { clientX: number, clientY: number }) => Vec2, coarse: { matches: boolean }, fieldB: () => number,
  /** The drawing is only shown: no tools, no dragging, no transition into the design (phone). */
  readOnly?: boolean }) {
  let tool = 'shift'; // or 'add', in the design also 'draw', 'erase'
  /** Stroke being drawn (part of z.design.strokes), and place of the eraser (image points) as long as pressed. */
  let stroke: import('./motifs.ts').Stroke | null = null;
  let erasePlace: Vec2 | null = null;
  /**
   * History for “undo” (#130): per mode the state of basis and strokes before every completed action (add, drag,
   * remove, delete, properties of a motif, stroke, erase), at most HISTORY_LIMIT steps, only for the session. Group,
   * lattice and displays do not belong to it (menus and cards: “what is there”). A history applies to one state object
   * (from): preset, “restore preset”, adoption and a link replace it and thereby start a new one. The choice of a
   * group in the design keeps it, without the states that exceed the limit of images under the new group.
 */
  const histories: Record<'structure' | 'design', { from: object | null, steps: string[] }> = { structure: { from: null, steps: [] }, design: { from: null, steps: [] } };
  /** state before the current action and the state object it belongs to. */
  let opened: { snapshot: string, from: object } | null = null;
  let fresh_: Template = { motif: 'triangle', color: 0, angle: degrees(0), size: null }; // template for “add”
  let selected: number | null = null; // index of the chosen motif in the basis (in the design: of the representative)
  let selectedOp = 0; // in the design: number of the operation of the chosen image in g.all
  let modeOld: AppState['mode'] = 'group'; // mode last synchronised: a change (also the first synchronisation after opening a link) cancels the selection
  let conversion: { cell: import('@symcrys/app-kit/js/types.js').Mat2 | null, origin: Vec2 | null } | null = null; // after the transition with another cell or another origin, for the key data of the design (until the next choice of a group)
  let view: View | null = null; // view of panel A (last drawn)
  let fixed: View | null = null; // frozen view while dragging
  let move_: { k: number, op: number, offset: Vec2, moved?: boolean } | null = null; // { k, op, offset }; moved: dragged or newly placed
  let lastEntry: string | undefined; // symbol of the last drawing
  let previous: string | null = null; // symbol before the last change (for the note in the key data)
  /** Structure in “lattice and basis”. */
  const st = () => z.structure;
  /** Design in the design mode. */
  const en = () => z.design;
  const isDesign = () => z.mode === 'design';
  /** Lattice and basis of the mode you are in. */
  const construction = (): Construction => (isDesign() ? z.design : z.structure);
  /** Group of the design as a calculation object, null in “lattice and basis”. */
  const fixedG = () => (isDesign() ? group(z.design.group) : null);
  /**
   * All drawn motifs with their origin: representative k and operation op (in “lattice and basis”: every motif with op
   * 0, the identity).
 */
  function motifs(): { image: BasisEntry, k: number, op: number }[] {
    const g = fixedG();
    if (!g) return st().basis.map((image, k) => ({ image: image, k, op: 0 }));
    const M = metric(en());
    return en().basis.flatMap((e, k) => imagesWithOperation(g, M, e).map((b) => ({ ...b, k })));
  }
  /** Drawn structure: in the design the orbits of the representatives written out (bonds as in “lattice and basis”
   * between the atoms). */
  const shown = () => (isDesign() ? { ...en(), basis: motifs().map((m) => m.image) } : { ...st(), basis: motifs().map((m) => m.image) });
  /** Result that applies instead of the determination: in the design the chosen group, otherwise undefined (determine). */
  const selectedGroup = (): import('./determination.ts').Determination | undefined => (isDesign() ? fixedDetermination(en()) : undefined);
  /**
   * What panel A shows: the displays of the mode and “display” (shared, z). Zoom: the centre is the moved one
   * (z.viewport), otherwise the chosen, drawn motif (basis: the drawn motifs, selectedDrawn), without a selection the
   * middle of the given cell.
   * @param basis the drawn motifs
 */
  function displayA(basis: BasisEntry[]): import('./structure.ts').Display {
    const i = selectedDrawn();
    const centre: Vec2 = i !== null && basis[i] ? (basis[i].p.map(mod1) as Vec2) : [0.5, 0.5];
    const shared = { colors: z.colors, fill: z.aeFill, zoom: z.zoomA > 1 ? { factor: z.zoomA, centre: z.viewport[isDesign() ? 'design' : 'structure'] ?? centre } : null };
    // design: the cell is the conventional one (always drawn)
    if (isDesign()) return { elements: en().elements, cell: true, au: en().au, bonds: en().bonds, ...shared };
    const s = st();
    return { elements: s.elements, cell: s.cell, au: s.au, bonds: s.bonds, ...shared };
  }
  /** Options of panel B from “display”: wallpaper without cell and elements, filled in a single colour. */
  const optionsB = () => ({ cell: !z.wallpaper, elements: z.patternElements && !z.wallpaper, directionColors: z.colors, fill: z.aeFill, monochrome: z.wallpaper });
  /** Is there room for one more motif or one more orbit (BASIS_LIMIT)? */
  const room = () => (construction().basis.length + 1) * (isDesign() ? orbitWeight(en().group) : 1) <= BASIS_LIMIT;
  /** Choice of mode as a tab pattern (shared guide §5.4); created in init(). */
  let modes: { markIt: (id: string) => void } | null = null;

  // ---------------------------------------------------------------- structure of the controls
  function build() {
    const groups = [...new Set(PRESETS.map((v) => v.group))];
    $('s-preset').innerHTML = groups.map((g) => `<optgroup label="${GROUP_NAMES[g] ?? g}">${PRESETS.filter((v) => v.group === g).map((v) => `<option value="${v.id}">${v.name}</option>`).join('')}</optgroup>`).join('')
      + t('<option value="" disabled>eigene Struktur (verändert)</option>', '<option value="" disabled>own structure (changed)</option>');
    // Motifs bundled by their own symmetry (concept “design a pattern”, section 2, point 1): per row one symmetry, per
    // motif a button with a small image; name and symmetry in the tooltip and in the name for assistive technology
    // one grid per row, the name of the row as a small heading above it (#130)
    $('s-motif').innerHTML = MOTIF_ROWS.map((line_, i) => `<p class="motifRow" id="s-motif-z${i}">${line_.name}</p><div class="btns" role="group" aria-labelledby="s-motif-z${i}">${
      line_.motifs.map((k) => `<button class="pgb motifB" type="button" data-motif="${k}" aria-pressed="false" aria-label="${MOTIFS[k].name}, ${t('Eigensymmetrie', 'symmetry')} ${MOTIFS[k].symmetry}" data-tip="${MOTIFS[k].name} (${MOTIFS[k].symmetry})">${motifSymbol(k, 'var(--mf)', 'var(--paper)')}</button>`).join('')
    }</div>`).join('');
    // choice of group in the design: buttons per crystal system as in “plane groups”
    $('e-picker').innerHTML = [...new Set(PLANE_GROUPS.map((d) => d.system))].map((sys) => `<div class="sysrow"><span class="sys">${SYSTEMS[sys].name}</span><div class="btns">${
      PLANE_GROUPS.filter((d) => d.system === sys).map((d) => `<button class="pgb" type="button" data-g="${d.symbol}" aria-pressed="false" data-tip="${t(`Nr. ${d.no}, Punktgruppe ${d.pointGroup}. Passt das Gitter nicht zum Kristallsystem, gilt dessen Startgitter.`, `No. ${d.no}, point group ${d.pointGroup}. If the lattice does not fit the crystal system, the start lattice of the system is used.`)}">${symbolHTML(d.symbol)}</button>`).join('')
    }</div></div>`).join('');
    $('s-color').innerHTML = COLOR_NAMES.map((n, i) => `<button type="button" data-color="${i}" aria-pressed="false" aria-label="${n}" data-tip="${n}"><i class="sw"></i></button>`).join('');
  }

  /** The chosen image (with fixed group) or motif, otherwise null. */
  function selectedImage(): BasisEntry | null {
    if (selected === null || !construction().basis[selected]) return null;
    const g = fixedG();
    return g ? imageUnder(g.all[selectedOp], metric(construction()), construction().basis[selected]) : construction().basis[selected];
  }
  /** What the sliders show: the chosen image or motif or the template for “add”. */
  const target_ = (): BasisEntry | Template => selectedImage() ?? fresh_;
  /**
   * A change to what the sliders show. In the design the chosen image is changed and calculated back to the
   * representative via the inverse operation; the position of the representative stays.
 */
  function change(modification: (e: BasisEntry | Template) => void) {
    const g = fixedG();
    if (!g || selected === null || !construction().basis[selected]) { modification(target_()); return; }
    const b = (selectedImage() as BasisEntry);
    modification(b);
    construction().basis[selected] = { ...representativeOf(g.all[selectedOp], metric(construction()), b), p: construction().basis[selected].p };
    // if images coincide because of the change, the drawn one stays chosen (review PR #144)
    selectedOp = visibleOp(g, metric(construction()), construction().basis[selected], selectedOp);
  }
  /** number of the chosen image in the drawn list (for the mark) or null. */
  const selectedDrawn = () => {
    if (selected === null) return null;
    const i = motifs().findIndex((m) => m.k === selected && m.op === (fixedG() ? selectedOp : 0));
    return i < 0 ? null : i;
  };

  function reconcile() {
    // change of mode (tab, link, first steps): the numbers of the selection do not apply in the other mode
    if (z.mode !== modeOld) {
      modeOld = z.mode; clearSelection(); stroke = null; erasePlace = null;
      if (!isDesign() && (tool === 'draw' || tool === 'erase')) tool = 'shift';
      if (isDesign() && !en().basis.length) tool = 'add'; // an empty design needs a motif first
    }
    const g0 = fixedG();
    if (g0 && selectedOp >= g0.all.length) selectedOp = 0;
    if (selected !== null && !construction().basis[selected]) selected = null;
    document.body.classList.toggle('mode-structure', z.mode === 'structure');
    document.body.classList.toggle('mode-design', isDesign());
    modes?.markIt(z.mode === 'structure' ? 'tab-structure' : isDesign() ? 'tab-design' : 'tab-group');
    // the design is then reached by a link only; the hidden tab is left out by the arrow keys too
    if (readOnly) button('tab-design').disabled = !isDesign();
    document.body.classList.toggle('draw', draws() && tool === 'draw');
    document.body.classList.toggle('erase', draws() && tool === 'erase');
    if (z.mode === 'group') return;
    const s = construction();
    if (!isDesign()) {
      selection('s-preset').value = likePreset(st()) ? st().preset : '';
      input_('s-elements').checked = st().elements;
      input_('s-cell').checked = st().cell;
      input_('s-au').checked = st().au;
      input_('s-bonds').checked = st().bonds;
      button('s-reset').disabled = likePreset(st());
    } else {
      input_('e-elements').checked = en().elements;
      input_('e-au').checked = en().au;
      input_('e-bonds').checked = en().bonds;
    }
    for (const [id, w] of [['s-tool-shift', 'shift'], ['s-tool-add', 'add'], ['s-tool-draw', 'draw'], ['s-tool-erase', 'erase']]) $(id).setAttribute('aria-pressed', String(tool === w));
    if (isDesign()) syncStroke();
    document.body.classList.toggle('add', tool === 'add');
    const e = target_();
    const f = motifColors(colors());
    $('s-motif').style.setProperty('--mf', f[(e.color ?? 0) % f.length]);
    $('s-motif').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.motif === e.motif)));
    $('s-color').querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(Number(b.dataset.color) === (e.color ?? 0)));
      (b.querySelector('.sw') as HTMLElement).style.background = f[Number(b.dataset.color)];
    });
    const angle = ((e.angle ?? 0) % 360 + 360) % 360;
    input_('s-angle').value = String(angle);
    $('s-angle-out').textContent = `${decimal(angle, 1, { shorten: true })}°`;
    // properties that the motif does not have are missing (shared guide §5.2, #130): “Mirrored” only for chiral motifs
    // (the mirror image of an achiral one would be the same), “With joint” only for the brick
    input_('s-mirror').checked = Boolean(e.mirror);
    $('row-mirror').hidden = !chiral(e.motif);
    input_('s-joint').checked = Boolean(e.joint);
    $('row-joint').hidden = !hasJoint(e.motif);
    const gr = e.size ?? MOTIFS[e.motif].size;
    input_('s-size').value = String(sliderFromSize(gr));
    $('s-size-out').textContent = decimal(gr, 3);
    button('s-remove').disabled = selected === null;
    button('s-remove').setAttribute('aria-label', isDesign() ? t('Gewählte Bahn entfernen', 'Remove the selected orbit') : t('Gewähltes Motiv entfernen', 'Remove the selected motif'));
    button('motifs-remove').disabled = !s.basis.length;
    button('undo').disabled = !history_().length;
    $('s-basis-title').textContent = selected === null ? t('Neues Motiv', 'New motif')
      : isDesign() ? t(`Gewähltes Motiv (Bahn ${selected + 1} von ${s.basis.length})`, `Selected motif (orbit ${selected + 1} of ${s.basis.length})`) : t(`Gewähltes Motiv (Nr. ${selected + 1} von ${s.basis.length})`, `Selected motif (no. ${selected + 1} of ${s.basis.length})`);
    for (const k of (['ba', 'gamma'] as ('ba' | 'gamma')[])) {
      input_(`s-${k}`).min = String(STRUCTURE_RANGE[k][0]); input_(`s-${k}`).max = String(STRUCTURE_RANGE[k][1]);
      input_(`s-${k}`).value = String(s[k]);
    }
    $('s-ba-out').textContent = decimal(s.ba, 2);
    $('s-gamma-out').textContent = `${decimal(s.gamma, 1)}°`;
    // in the design the lattice follows the crystal system of the group: only the free parameters (as in “plane
    // groups”)
    const free = isDesign() ? FREE[planeGroup(en().group).system] : ['ba', 'gamma'];
    input_('s-ba').disabled = !free.includes('ba');
    input_('s-gamma').disabled = !free.includes('gamma');
    // only the reason in a half sentence if a slider is locked (explanation in the ⓘ, shared guide §5.2, #162)
    $('s-lattice-hint').innerHTML = isDesign() ? LATTICE_FIXED[planeGroup(en().group).system] : '';
    if (isDesign()) syncGroup(); else syncNext();
  }

  // ---------------------------------------------------------------- group, transition
  /** Transition from “lattice and basis” with the determined group (orbits.ts). */
  const adoption = () => { const s0 = shown(); return adoptionFrom(s0, structureSymmetry(s0), STRUCTURE_RANGE, BASIS_LIMIT); };
  /** Choice of a group in the design (orbits.ts): null if the limit would be exceeded. */
  const toGroup = (sym: string) => switchGroup(en(), sym, BASIS_LIMIT);
  /** Reset the selection (the numbers of the basis change). */
  const clearSelection = () => { selected = null; selectedOp = 0; };
  /** drawing and erasing: only in the design. */
  const draws = () => isDesign() && (tool === 'draw' || tool === 'erase');
  const pointsDrawn = () => en().strokes.reduce((n, st) => n + st.points.length, 0);
  /** History of the mode you are in; new if the state object was replaced. */
  const history_ = () => {
    const v = histories[isDesign() ? 'design' : 'structure'];
    if (v.from !== construction()) { v.from = construction(); v.steps = []; }
    return v.steps;
  };
  /**
   * Basis and strokes of the mode as text (for comparison and restoring), the fields of a motif sorted: change()
   * builds an entry in the design anew, a change without effect would otherwise be a step (review PR #158).
   */
  const snapshot = () => JSON.stringify({
    basis: construction().basis.map((e) => Object.fromEntries(Object.entries(e).sort(([a], [b]) => (a < b ? -1 : 1)))),
    strokes: isDesign() ? en().strokes : [],
  });
  /** An action begins: remember the state before it (once, even if a slider reports many steps). */
  const begin = () => { if (!opened) { history_(); opened = { snapshot: snapshot(), from: construction() }; } };
  /** The action is completed: if something has changed, the state before it is a step in the history. */
  const finish = () => {
    if (!opened) return;
    const o = opened; opened = null;
    if (o.from !== construction() || o.snapshot === snapshot()) return;
    const v = history_(); v.push(o.snapshot); if (v.length > HISTORY_LIMIT) v.shift();
  };
  /** An action all at once (buttons, selection). */
  const action = (f: () => void) => { begin(); f(); finish(); };
  /** Radius of the eraser in pixels of the panel (520 wide). */
  const ERASE_PX = 12;

  /**
   * Cache for syncNext(): the transition depends only on the structure. It costs a reduction to representatives; it is
   * recalculated only when the structure rests for a moment (otherwise when dragging and at sliders at every step).
   * Until then the old value applies; the button checks anew on the click anyway.
 */
  let flag_: { key_: string, ue: ReturnType<typeof adoption> } | null = null;
  let flagTimer: ReturnType<typeof setTimeout> | null = null;
  const flagKey = () => { const s = st(); return JSON.stringify([s.ba, s.gamma, s.basis]); };
  const flagCompute = () => { flag_ = { key_: flagKey(), ue: adoption() }; };

  /**
   * Transition “continue in ‘design a pattern’” in the key data for the determined group (shared guide §5.1, #162):
   * state from syncNext(), drawn by nextHTML() with the key data.
   */
  let next_ = { locked: true, text: '', note_: '' };
  /** Button and note (reason if locked, otherwise the consequence) for the key data. */
  const nextHTML = () => ({
    button: `<button class="linkbtn" type="button" id="s-next"${next_.locked ? ' disabled' : ''}>${next_.text}</button>`,
    note_: `<p class="hintline next" id="s-next-hint">${next_.note_}</p>`,
  });
  /** Update button and note in the key data without redrawing them (after the delayed calculation). */
  function showNext() {
    const k = document.getElementById('s-next');
    if (!(k instanceof HTMLButtonElement)) return;
    k.disabled = next_.locked;
    k.innerHTML = next_.text;
    setTip(k, TIPS['s-next']);
    const h = document.getElementById('s-next-hint');
    if (h) h.innerHTML = next_.note_;
  }
  /** “Lattice and basis”: state of the transition with the reason if it is locked (shared guide §5.2). */
  function syncNext() {
    if (!flag_) flagCompute();
    else if (flag_.key_ !== flagKey() && !move_) {
      if (flagTimer) clearTimeout(flagTimer);
      flagTimer = setTimeout(() => { flagTimer = null; if (!move_ && z.mode === 'structure') { flagCompute(); syncNext(); } }, 150);
    }
    const m = (flag_ as NonNullable<typeof flag_>);
    const r = structureSymmetry(shown()); // from the cache of the determination (the same as for the panel)
    const reason = 'reason' in m.ue ? m.ue.reason : '';
    // the previous design is lost, even if it only has strokes
    const alt = en().basis.length; const strokes = en().strokes.length;
    const content = [alt ? `${alt} ${alt === 1 ? t('Bahn', 'orbit') : t('Bahnen', 'orbits')}` : '', strokes ? `${strokes} ${strokes === 1 ? t('Strich', 'stroke') : t('Striche', 'strokes')}` : ''].filter(Boolean).join(t(' und ', ' and '));
    next_ = {
      locked: Boolean(reason) || !r,
      text: r ? t(`In „Muster entwerfen“ weiterbearbeiten (${symbolHTML(r.symbol)})`, `Continue in “Design a pattern” (${symbolHTML(r.symbol)})`) : t('In „Muster entwerfen“ weiterbearbeiten', 'Continue in “Design a pattern”'),
      note_: reason ? t(`Gesperrt: ${reason}`, `Locked: ${reason}`) : content ? t(`Ersetzt den bisherigen Entwurf (${content} in ${symbolHTML(en().group)}).`, `Replaces the current design (${content} in ${symbolHTML(en().group)}).`) : '',
    };
    showNext();
  }
  /** tool erase and “delete all strokes” (only in the design): locked as long as there are no strokes. */
  function syncStroke() {
    const n = en().strokes.length;
    button('s-tool-erase').disabled = !n && tool !== 'erase';
    button('strokes-remove').disabled = !n;
  }

  /** “Design a pattern”: choice of group; locked where the limit would be exceeded (with reason). */
  function syncGroup() {
    let limit = false;
    elements('#e-picker .pgb', HTMLButtonElement).forEach((b) => {
      const sym = (b.dataset.g as string);
      b.setAttribute('aria-pressed', String(sym === en().group));
      const tooMany = sym !== en().group && !toGroup(sym);
      if (tooMany) limit = true;
      b.disabled = tooMany;
    });
    $('e-picker-hint').textContent = limit ? t(`Gesperrt: Gruppen mit mehr als ${BASIS_LIMIT} Bildern.`, `Locked: groups with more than ${BASIS_LIMIT} images.`) : '';
  }

  // ---------------------------------------------------------------- drawing
  function legend(f: Colors, r: Determination | null) {
    const items = [];
    // displays of the mode; in the design the cell is the conventional one (no pair of given/conventional cell)
    const num = isDesign() ? { elements: en().elements, cell: false, au: en().au } : st();
    items.push(`<span class="lg"><svg width="24" height="10" viewBox="0 0 24 10"><line x1="1" y1="5" x2="23" y2="5" stroke="${f.field}" stroke-width="2"/></svg><span>${isDesign() ? t('Zelle', 'Cell') : t('gegebene Zelle', 'given cell')} <i>a</i>, <i>b</i></span></span>`);
    if (r && num.cell) items.push(t(`<span class="lg"><svg width="24" height="10" viewBox="0 0 24 10"><line x1="1" y1="5" x2="23" y2="5" stroke="${f.accent}" stroke-width="2.6"/></svg><span>konventionelle Zelle <i>a</i>′, <i>b</i>′</span></span>`, `<span class="lg"><svg width="24" height="10" viewBox="0 0 24 10"><line x1="1" y1="5" x2="23" y2="5" stroke="${f.accent}" stroke-width="2.6"/></svg><span>conventional cell <i>a</i>′, <i>b</i>′</span></span>`));
    if (r && num.elements) {
      const g = group(r.symbol);
      const el = elementsInRange(g, 1);
      /** colour of the rotation points: that of the first position if coloured by viewing direction. */
      const color1 = z.colors ? f.dir[0] : f.ink;
      for (const n of [...new Set(el.rotationPoints.map((d) => d.n))].sort()) items.push(t(`<span class="lg"><svg class="sym-icon" width="22" height="22" viewBox="0 0 22 22">${rotSymbol(n, [11, 11], color1, f.paper)}</svg>${n}-zähliger Drehpunkt</span>`, `<span class="lg"><svg class="sym-icon" width="22" height="22" viewBox="0 0 22 22">${rotSymbol(n, [11, 11], color1, f.paper)}</svg>${n}-fold rotation point</span>`));
      const kinds = new Set(el.lines.map((l) => l.kind));
      const line = (dash: boolean) => `<svg width="24" height="10" viewBox="0 0 24 10"><line x1="1" y1="5" x2="23" y2="5" stroke="${f.ink}" stroke-width="${dash ? 2 : 2.8}" ${dash ? 'stroke-dasharray="6 4"' : 'stroke-linecap="round"'}/></svg>`;
      if (kinds.has('mirror')) items.push(t(`<span class="lg">${line(false)}Spiegellinie</span>`, `<span class="lg">${line(false)}mirror line</span>`));
      if (kinds.has('glide')) items.push(t(`<span class="lg">${line(true)}Gleitspiegellinie</span>`, `<span class="lg">${line(true)}glide line</span>`));
      if (z.colors) items.push(...directionsLegend(g.data.system, el.lines, f, isGiven(r) ? '' : ' (in <i>a</i>′, <i>b</i>′)'));
    }
    if (r && num.au) items.push(t(`<span class="lg"><i class="sw" style="background:${f.crystal}"></i>asymmetrische Einheit</span>`, `<span class="lg"><i class="sw" style="background:${f.crystal}"></i>asymmetric unit</span>`));
    if (r && z.aeFill) {
      items.push(t(`<span class="lg"><i class="sw" style="background:${f.upper}"></i>asymmetrische Einheit mit Bildern, gleiche Händigkeit</span>`, `<span class="lg"><i class="sw" style="background:${f.upper}"></i>asymmetric unit with images, same handedness</span>`));
      if (group(r.symbol).all.some((o) => o.R[0][0] * o.R[1][1] - o.R[0][1] * o.R[1][0] < 0)) items.push(t(`<span class="lg"><i class="sw" style="background:${f.accent2}"></i>Spiegelbild</span>`, `<span class="lg"><i class="sw" style="background:${f.accent2}"></i>mirror image</span>`));
    }
    // what a tap on the drawing does, and the reason if it does nothing (shared guide §5.1, #130)
    if (readOnly) { $('legend').innerHTML = items.join(''); return; }
    const full = isDesign() && pointsDrawn() >= STROKE_LIMIT - 50;
    items.push(draws() ? `<span class="lg hint">${tool === 'draw' ? t('Ziehen: Strich zeichnen', 'Drag: draw a stroke') : t('Über Striche ziehen: radieren', 'Drag over strokes: erase')}${full ? t('; die Zeichnung ist fast voll', '; the drawing is almost full') : ''}</span>`
      : tool === 'add'
      ? (room() ? t('<span class="lg hint"><span class="only-fine">Stelle anklicken: neues Motiv</span><span class="only-coarse">Stelle antippen: neues Motiv</span></span>', '<span class="lg hint"><span class="only-fine">Click a place: new motif</span><span class="only-coarse">Tap a place: new motif</span></span>')
        : t(`<span class="lg hint">Die Basis ist voll (höchstens ${BASIS_LIMIT} ${isDesign() ? 'Bilder; jede Bahn zählt mit der Zähligkeit der allgemeinen Lage' : 'Motive'})</span>`, `<span class="lg hint">The basis is full (at most ${BASIS_LIMIT} ${isDesign() ? 'images; each orbit counts with the multiplicity of the general position' : 'motifs'})</span>`))
      : `<span class="lg hint">${selected !== null ? (isDesign() ? t('Ziehen verschiebt die ganze Bahn', 'Dragging moves the whole orbit') : t('Ziehen verschiebt das Motiv', 'Dragging moves the motif')) : t('Motiv wählen und ziehen', 'Select a motif and drag')}</span>`);
    $('legend').innerHTML = items.join('');
  }

  function draw({ onlyA = false }: { onlyA?: boolean } = {}) {
    const f = colors();
    const gz = shown(); // write out the orbits once, for both panels and the key data
    const given = selectedGroup(); // in the design the chosen group, otherwise it is determined
    const a = structurePanelA(gz, displayA(gz.basis), f, selectedDrawn(), fixed, given);
    view = a.view;
    const r = a.result;
    if (!isDesign() && r?.symbol !== lastEntry) { previous = lastEntry ?? null; lastEntry = r?.symbol; }
    graphic('image-a').innerHTML = a.svg + (erasePlace ? `<circle cx="${erasePlace[0]}" cy="${erasePlace[1]}" r="${ERASE_PX}" fill="none" stroke="${f.muted}" stroke-width="1.5" stroke-dasharray="3 2"/>` : '');
    if (onlyA) return;
    const b = structurePanelB(gz, f, r, z.zoomB, { ...optionsB(), field: fieldB() });
    graphic('image-b').setAttribute('viewBox', b.viewBox);
    graphic('image-b').innerHTML = b.svg;
    legend(f, r);
    $('info').innerHTML = isDesign() ? designHTML(en(), f, conversion) : structureHTML(gz, r, previous, f, readOnly ? undefined : nextHTML());
    placeHelp(); // the ⓘ and open explanations back at once, so that the scroll position stays
    if (!isDesign() && !readOnly) showNext();
  }

  // ---------------------------------------------------------------- pointer
  /** Snap to multiples of 1/12 of the given cell (per coordinate, with tolerance in pixels). */
  function snapTo(p: Vec2): Vec2 {
    if (!z.snap || !view) return p;
    const M = metric(construction());
    const tol = (coarse.matches ? 12 : 8) / (view.s * Math.min(Math.hypot(...M.a), Math.hypot(...M.b)));
    return (p.map((v) => { const r = Math.round(v * 12) / 12; return Math.abs(v - r) < tol ? r : v; }) as Vec2);
  }
  /**
   * Snap the position of a representative: in the design first to special positions (tolerance in pixels as in the
   * mode “plane groups”), otherwise to the 1/12 grid.
 */
  function snapRepresentative(p: Vec2): Vec2 {
    const g = fixedG();
    if (!g || !z.snap || !view) return snapTo(p);
    const M = metric(construction());
    const tol = (coarse.matches ? 14 : 9) / (view.s * Math.min(Math.hypot(...M.a), Math.hypot(...M.b)));
    const l = pos(g, p, tol);
    return l.general ? snapTo(p) : [l.point[0] + Math.round(p[0] - l.point[0]), l.point[1] + Math.round(p[1] - l.point[1])];
  }
  /**
   * Motif below the pointer (all lattice images in panel A): { k, op, image } or null; k and op as in motifs(). Only
   * called with a view.
 */
  function hit(q: Vec2): { d: number, k: number, op: number, image: Vec2 } | null {
    const A = (view as View);
    const w = graphic('image-a').getBoundingClientRect().width || 520;
    let best: { d: number, k: number, op: number, image: Vec2 } | null = null;
    motifs().forEach(({ image: e, k, op }) => {
      const p0 = e.p.map(mod1);
      const r = Math.max(coarse.matches ? 22 * (520 / w) : 14, (e.size ?? MOTIFS[e.motif].size) * A.s * 1.1);
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        const p: Vec2 = [p0[0] + i, p0[1] + j];
        const b = A.toImage(p);
        const d = Math.hypot(b[0] - q[0], b[1] - q[1]);
        if (d < r && (!best || d < best.d)) best = { d, k, op, image: p };
      }
    });
    return (best as { d: number, k: number, op: number, image: Vec2 } | null); // set in the forEach
  }

  /** touch: prevent scrolling only if a motif is dragged or placed. */
  function touchstart(e: TouchEvent) {
    if (!view) return;
    if (readOnly) { if (z.zoomA > 1) e.preventDefault(); return; }
    // with zoom one finger on an empty spot moves the section (zoom.ts) instead of scrolling the page
    if (tool === 'add' || draws() || z.zoomA > 1 || hit(svgPoint(e.touches[0]))) e.preventDefault();
  }
  /** @returns 'empty': tapped on an empty spot (tool “select and drag”) */
  function down(e: PointerEvent): 'empty' | undefined {
    if (!view) return;
    if (readOnly) return 'empty';
    const q = svgPoint(e);
    const p = view.fromImage(q);
    if (draws()) {
      if (tool === 'draw') {
        if (pointsDrawn() >= STROKE_LIMIT) return;
        begin();
        stroke = { points: [p], color: fresh_.color };
        en().strokes.push(stroke);
      } else {
        if (!en().strokes.length) return;
        begin();
        eraseOn(q);
      }
      fixed = view;
      graphic('image-a').setPointerCapture(e.pointerId);
      update();
      return;
    }
    if (tool === 'add') {
      if (!room()) return;
      begin();
      const e0: BasisEntry = { motif: fresh_.motif, color: fresh_.color, p: snapRepresentative(p), angle: fresh_.angle };
      if (fresh_.size !== null) e0.size = fresh_.size;
      if (fresh_.mirror) e0.mirror = true;
      if (fresh_.joint && hasJoint(fresh_.motif)) e0.joint = true;
      construction().basis.push(e0);
      selected = construction().basis.length - 1; selectedOp = 0;
      move_ = { k: selected, op: 0, offset: [0, 0], moved: true };
    } else {
      const t = hit(q);
      // on an empty spot: cancel the selection; dragging then moves the section (zoom.ts, #162)
      if (!t) {
        // on a drawing that is not enlarged a finger may be scrolling the page: cancel only when it is lifted (up)
        if (e.pointerType === 'touch' && z.zoomA <= 1) tap = e.pointerId; else { clearSelection(); update(); }
        return 'empty';
      }
      selected = t.k; selectedOp = t.op;
      begin();
      move_ = { k: t.k, op: t.op, offset: [t.image[0] - p[0], t.image[1] - p[1]] };
    }
    fixed = view;
    graphic('image-a').setPointerCapture(e.pointerId);
    update();
  }
  let frame = false;
  /** Erase at the place q (image point): every stroke loses the pieces passed over and keeps its colour. */
  function eraseOn(q: Vec2) {
    const A = ((fixed ?? view) as View);
    erasePlace = q;
    const g = group(en().group); const M = metric(en());
    const p = A.fromImage(q);
    const erased = en().strokes.flatMap((st) => erase([st.points], g, M, p, ERASE_PX / A.s).map((points) => ({ points, color: st.color })));
    // Every cut adds boundary points: above the limit storage would discard the oldest strokes on loading, so do not
    // erase
    if (erased.reduce((n, st) => n + st.points.length, 0) <= STROKE_LIMIT) en().strokes = erased;
  }
  /** redraw panel A with the next frame while drawing or erasing (the pattern follows at the end of the stroke). */
  function follow() {
    if (frame) return;
    frame = true;
    requestAnimationFrame(() => { frame = false; if (stroke || erasePlace || move_) { reconcile(); draw({ onlyA: true }); } });
  }
  function move(e: PointerEvent) {
    if (stroke) {
      const p = (fixed as View).fromImage(svgPoint(e));
      const q = stroke.points[stroke.points.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 0.004 && pointsDrawn() < STROKE_LIMIT) { stroke.points.push(p); follow(); }
      return true;
    }
    if (erasePlace) { eraseOn(svgPoint(e)); follow(); return true; }
    if (!move_) return false;
    move_.moved = true;
    const p = (fixed as View).fromImage(svgPoint(e)); // frozen while dragging
    const target_: Vec2 = [p[0] + move_.offset[0], p[1] + move_.offset[1]];
    const g = fixedG();
    if (g) {
      // an image is dragged; the representative follows via the inverse operation, and with it the whole orbit
      const e0 = construction().basis[move_.k];
      const v = representativeOf(g.all[move_.op], metric(construction()), { ...imageUnder(g.all[move_.op], metric(construction()), e0), p: target_ });
      e0.p = snapRepresentative(v.p);
      // on a special position images coincide (then only one is drawn): the selection shows this one (dragging
      // continues via move_.op)
      selectedOp = visibleOp(g, metric(construction()), e0, move_.op);
    } else construction().basis[move_.k].p = snapTo(target_);
    follow();
    return true;
  }
  /** The finger on an empty spot (down) whose lifting cancels the selection; a scroll ends it with pointercancel. */
  let tap: number | null = null;
  function up(end: PointerEvent) {
    if (tap === end.pointerId) {
      tap = null;
      if (end.type === 'pointerup') { clearSelection(); update(); }
    }
    if (stroke || erasePlace) {
      if (stroke) {
        const i = en().strokes.indexOf(stroke);
        const done = simplify(stroke.points);
        if (done.length >= 2) en().strokes[i] = { points: done, color: stroke.color }; else en().strokes.splice(i, 1);
      }
      stroke = null; erasePlace = null; fixed = null;
      finish();
      update();
      return true;
    }
    if (!move_) return false;
    const e = construction().basis[move_.k];
    // into the cell, but only after a movement: a click to select changes nothing (positions of the presets also lie
    // outside)
    if (move_.moved) e.p = (e.p.map((v) => (Math.abs(v - Math.round(v)) < 1e-12 ? 0 : mod1(v))) as Vec2);
    const g = fixedG();
    if (g) selectedOp = visibleOp(g, metric(construction()), e, move_.op);
    move_ = null; fixed = null;
    finish();
    update();
    return true;
  }

  // ---------------------------------------------------------------- events
  function init() {
    build();
    modes = modeTabs(element('.tabs'), $('content'));
    $('tab-group').addEventListener('click', () => { z.mode = 'group'; update(); });
    $('tab-structure').addEventListener('click', () => { z.mode = 'structure'; update(); });
    $('tab-design').addEventListener('click', () => { z.mode = 'design'; update(); });
    $('s-preset').addEventListener('change', () => {
      if (!selection('s-preset').value) return;
      const alt = st();
      z.structure = { ...structureStart(selection('s-preset').value), elements: alt.elements, cell: alt.cell, au: alt.au, bonds: alt.bonds };
      clearSelection(); lastEntry = undefined; previous = null;
      update();
    });
    $('s-reset').addEventListener('click', () => {
      const alt = st();
      z.structure = { ...structureStart(alt.preset), elements: alt.elements, cell: alt.cell, au: alt.au, bonds: alt.bonds };
      clearSelection(); lastEntry = undefined; previous = null;
      update();
    });
    for (const [id, field] of ([['s-elements', 'elements'], ['s-cell', 'cell'], ['s-au', 'au'], ['s-bonds', 'bonds']] as [string, 'elements' | 'cell' | 'au' | 'bonds'][])) {
      $(id).addEventListener('change', () => { st()[field] = input_(id).checked; update(); });
    }
    for (const [id, field] of ([['e-elements', 'elements'], ['e-au', 'au'], ['e-bonds', 'bonds']] as [string, 'elements' | 'au' | 'bonds'][])) {
      $(id).addEventListener('change', () => { en()[field] = input_(id).checked; update(); });
    }
    $('tool-snap').addEventListener('click', () => { z.snap = !z.snap; update(); });
    $('s-tool-shift').addEventListener('click', () => { tool = 'shift'; update(); });
    // drawing and erasing exclude adding and selecting; the selection is cancelled (shared guide §5.2)
    for (const [id, w] of ([['s-tool-draw', 'draw'], ['s-tool-erase', 'erase']] as [string, 'draw' | 'erase'][])) {
      $(id).addEventListener('click', () => { tool = tool === w ? 'shift' : w; clearSelection(); update(); });
    }
    // actions on the drawing (shared guide §5.2): undo, delete; locked as long as there is nothing to do
    $('undo').addEventListener('click', () => {
      opened = null;
      const alt = history_().pop();
      if (!alt) return;
      const s = JSON.parse(alt);
      construction().basis = s.basis;
      if (isDesign()) en().strokes = s.strokes;
      clearSelection();
      if (isDesign() && !en().basis.length && !draws()) tool = 'add'; // like “remove” of the last motif
      update();
    });
    $('motifs-remove').addEventListener('click', () => {
      action(() => { construction().basis = []; });
      clearSelection();
      if (isDesign()) tool = 'add'; // as when opening an empty design
      update();
    });
    $('strokes-remove').addEventListener('click', () => { action(() => { en().strokes = []; }); update(); });
    $('s-tool-add').addEventListener('click', () => {
      tool = tool === 'add' ? 'shift' : 'add';
      // the template takes over the chosen motif
      if (tool === 'add' && selected !== null) {
        const e = (selectedImage() as BasisEntry);
        fresh_ = { motif: e.motif, color: e.color ?? 0, angle: e.angle ?? degrees(0), size: e.size ?? null, ...(e.mirror ? { mirror: (true as const) } : {}), ...(e.joint ? { joint: (true as const) } : {}) };
        clearSelection();
      }
      update();
    });
    $('s-motif').addEventListener('click', (ev) => {
      const b = ((ev.target as Element).closest('[data-motif]') as HTMLElement | null);
      if (!b) return;
      action(() => change((e) => {
        e.motif = (b.dataset.motif as string);
        if (e === fresh_) fresh_.size = null; else delete (e as BasisEntry).size;
        // an achiral motif is the same when mirrored: the field is dropped (GUIDE.md, “Motifs”)
        if (!chiral(e.motif)) delete e.mirror;
        if (!hasJoint(e.motif)) delete e.joint; // without a motif with joint there is nothing that could rest
      }));
      update();
    });
    $('s-color').addEventListener('click', (ev) => {
      const b = ((ev.target as Element).closest('[data-color]') as HTMLElement | null);
      if (!b) return;
      action(() => change((e) => { e.color = Number(b.dataset.color); }));
      update();
    });
    let angleWithPointer = false;
    $('s-angle').addEventListener('pointerdown', () => { angleWithPointer = true; });
    $('s-angle').addEventListener('keydown', () => { angleWithPointer = false; });
    $('s-angle').addEventListener('input', () => {
      let w = Number(input_('s-angle').value);
      // snap to 15° only when dragging with the pointer: arrow keys (±1°) would otherwise jump back (guide 5.4, review
      // PR #158)
      if (z.snap && angleWithPointer) { const r = Math.round(w / 15) * 15; if (Math.abs(w - r) < 2.5) w = r; }
      begin(); // one step in the history per movement of the slider (until change)
      change((e) => { e.angle = degrees(w % 360); });
      update();
    });
    $('s-angle').addEventListener('change', () => { finish(); update(); });
    $('s-mirror').addEventListener('change', () => {
      action(() => change((e) => { if (input_('s-mirror').checked && chiral(e.motif)) e.mirror = true; else delete e.mirror; }));
      update();
    });
    $('s-joint').addEventListener('change', () => {
      action(() => change((e) => { if (input_('s-joint').checked && hasJoint(e.motif)) e.joint = true; else delete e.joint; }));
      update();
    });
    $('s-size').addEventListener('input', () => { begin(); change((e) => { e.size = sizeFromSlider(Number(input_('s-size').value)); }); update(); });
    $('s-size').addEventListener('change', () => { finish(); update(); });
    $('s-remove').addEventListener('click', () => {
      if (selected === null) return;
      const k = selected;
      action(() => { construction().basis.splice(k, 1); });
      clearSelection();
      if (isDesign() && !en().basis.length) tool = 'add'; // as when opening an empty design
      update();
    });
    for (const k of (['ba', 'gamma'] as ('ba' | 'gamma')[])) {
      $(`s-${k}`).addEventListener('input', () => {
        if (input_(`s-${k}`).disabled) return;
        construction()[k] = degrees(Number(input_(`s-${k}`).value));
        update();
      });
    }
    $('s-metric').addEventListener('click', (ev) => {
      const b = ((ev.target as Element).closest('[data-metric]') as HTMLElement | null);
      if (!b) return;
      const [ba, gamma] = (b.dataset.metric as string).split(',').map(Number);
      Object.assign(st(), { ba, gamma });
      update();
    });
    // design: choose another group (the representatives stay; the selection shows the representative itself again)
    $('e-picker').addEventListener('click', (ev) => {
      const b = ((ev.target as Element).closest('.pgb') as HTMLButtonElement | null);
      if (!b || b.disabled || b.dataset.g === en().group) return;
      const newS = toGroup((b.dataset.g as string));
      if (!newS) return;
      Object.assign(en(), newS); selectedOp = 0; conversion = null;
      // the history stays (also for the strokes); only states are discarded that exceed the limit of images under the
      // new group (Thomas, 12.11.2026)
      opened = null;
      histories.design.steps = histories.design.steps.filter((st) => JSON.parse(st).basis.length * orbitWeight(en().group) <= BASIS_LIMIT);
      update();
    });
    // transition: adopt the structure with the determined group once into the design, the previous design is lost
    // (button in the key data, which are created anew at every drawing: click via the surrounding element)
    $('info').addEventListener('click', (e) => {
      if (!(e.target instanceof Element) || !e.target.closest('#s-next') || z.mode !== 'structure') return;
      const u = adoption();
      if ('reason' in u) return;
      z.design = { ...u.structure, strokes: [], elements: en().elements, au: en().au, bonds: st().bonds };
      conversion = u.conversion; z.mode = 'design'; tool = 'shift';
      update();
      button('tab-design').focus(); // the button has disappeared with the key data
    });
    // opened from link or storage with a design: nothing to open up; the choice of group is open in the side bar
  }

  /**
   * Load a preset as via the selection, keep the displays, choose a motif (first steps). Unlike the selection the
   * symbol before stays, so that the key data name the change.
   * @param id preset @param k index of the chosen motif
 */
  function showPreset(id: string, k: number | null = null) {
    const alt = st();
    z.mode = 'structure'; modeOld = 'structure';
    z.structure = { ...structureStart(id), elements: alt.elements, cell: alt.cell, au: alt.au, bonds: alt.bonds };
    tool = 'shift';
    selected = k; selectedOp = 0; conversion = null;
  }
  /** Set the tool above the structure. */
  function setTool(w: 'shift' | 'add' | 'draw' | 'erase') { tool = w; if (w !== 'shift') clearSelection(); }

  /** Panel A or B in the colours f, without the mark of the selection (image export). */
  function image(f: Colors, panel: string) {
    const s = shown(); const r = selectedGroup();
    if (panel === 'b') return structurePanelB(s, f, r === undefined ? structureSymmetry(s) : r, z.zoomB, optionsB()).svg;
    return structurePanelA(s, displayA(s.basis), f, null, view, r).svg;
  }

  /** The group of the drawn structure: in the design the chosen one, in “lattice and basis” the determined one (null
   * for an empty basis), from the cache. */
  const determined = (): Determination | null => selectedGroup() ?? structureSymmetry(shown());

  return { init, reconcile, draw: draw, image: image, touchstart, down, move, up, showPreset, setTool, determined, viewA: () => view };
}
