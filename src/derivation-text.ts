// “Origin of the elements”: texts on the origin of a symmetry element (without DOM, tests in Node). Terms and rules
// according to Borchardt-Ott & Sowa (2018), section 10.2, and Hoffmann (2016), ch. 4: rotation + translation,
// reflection + translation (perpendicular or oblique), two reflections at the angle α = rotation by 2α.

import { t } from 'crystallography-shared/js/language.ts';
import { kind, describe, lineText, fraction } from './symmetry.ts';
import { elementOfOp, elementKey } from './derivation.ts';
import { cart } from './drawing.ts';
import { opHTML, coordHTML, fractionChar } from './text.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { Op, Kind, Group } from './symmetry.ts';
/**
 * What elementName() and theElement() need of an element (element from derivation.ts or a specification from the drawn
 * elements).
 */
export type ElementSpec = { type: 'rot', n: number, point: Vec2 } | { type: 'mirror' | 'glide', point: Vec2, direction: Vec2 };
import type { Metric, Explanation } from './drawing.ts';

const nearby = (a: number, b: number, tol: number = 1e-7) => Math.abs(a - b) < tol;
/** Reflection or glide reflection? */
const isRef = (a: Kind): a is Extract<Kind, { direction: Vec2 }> => a.kind === 'mirror' || a.kind === 'glide';

/** Vector in fractions as an expression in a and b: [1,0] → a, [1/2,1/2] → (a + b)/2, [2,-1] → 2a − b. */
export function vectorText(v: readonly number[]) {
  const [x, y] = v;
  if (nearby(Math.abs(x), Math.abs(y)) && !nearby(x, 0) && nearby(Math.abs(x), 0.5)) {
    return `${x < 0 ? '−' : ''}(<i>a</i> ${x * y > 0 ? '+' : '−'} <i>b</i>)/2`;
  }
  const part = (c: number, s: string) => {
    if (nearby(c, 0)) return '';
    const b = fraction(Math.abs(c));
    return `${c < 0 ? '−' : '+'}${b === '1' ? '' : fractionChar(b)}<i>${s}</i>`;
  };
  let t = part(x, 'a') + part(y, 'b');
  t = t.replace(/^\+/, '').replace(/([^−])([+−])/g, '$1 $2 ');
  return t || '0';
}

/**
 * Name of an element: “4-fold rotation point at (½, ½)”, “mirror line x, x”; with article: true “a 4-fold rotation
 * point …”, “a mirror line …”.
 */
export function elementName(el: ElementSpec, article: boolean = false) {
  if (el.type === 'rot') return t(`${article ? 'ein ' : ''}${el.n}-zähliger Drehpunkt bei (${el.point.map((v) => fractionChar(fraction(v))).join(', ')})`, `${article ? 'a ' : ''}${el.n}-fold rotation point at (${el.point.map((v) => fractionChar(fraction(v))).join(', ')})`);
  const place_ = coordHTML(lineText(el.point, el.direction));
  return `${article ? t('eine ', 'a ') : ''}${el.type === 'mirror' ? t('Spiegellinie', 'mirror line') : t('Gleitspiegellinie', 'glide line')} ${place_}`;
}

/** Element with the definite article: “the 4-fold rotation point at (0, 0)”, “the mirror line x, 0”. */
export function determined(el: ElementSpec) {
  if (el.type === 'rot') return t(`der ${el.n}-zählige Drehpunkt bei (${el.point.map((v) => fractionChar(fraction(v))).join(', ')})`, `the ${el.n}-fold rotation point at (${el.point.map((v) => fractionChar(fraction(v))).join(', ')})`);
  return t(`die ${elementName(el)}`, `the ${elementName(el)}`);
}

/** Operation in words, with the notation of ITA in brackets. */
export function opName(op: Op) {
  const a = kind(op);
  const ita = `<span class="muted">(${opHTML(describe(op))})</span>`;
  if (a.kind === '1') return t('Identität', 'identity');
  if (a.kind === 't') return t(`Translation um ${vectorText(a.t)} ${ita}`, `translation by ${vectorText(a.t)} ${ita}`);
  if (a.kind === 'rot') {
    const sense = a.n === 2 ? '' : a.sense === '+' ? t(' gegen den Uhrzeigersinn', ' anticlockwise') : t(' im Uhrzeigersinn', ' clockwise');
    return t(`Drehung um ${360 / a.n}°${sense} um (${a.point.map((v) => fractionChar(fraction(v))).join(', ')}) ${ita}`, `rotation by ${360 / a.n}°${sense} about (${a.point.map((v) => fractionChar(fraction(v))).join(', ')}) ${ita}`);
  }
  const place_ = coordHTML(lineText(a.point, a.direction));
  if (a.kind === 'mirror') return t(`Spiegelung an der Linie ${place_} ${ita}`, `reflection in the line ${place_} ${ita}`);
  return t(`Gleitspiegelung an der Linie ${place_} ${ita}`, `glide reflection in the line ${place_} ${ita}`);
}

/** Angle (degrees, 0 … 90) between two lines with directions in fractional coordinates, in the metric M. */
function lineAngle(M: Metric, d1: Vec2, d2: Vec2) {
  const u = cart(M, d1); const v = cart(M, d2);
  const c = Math.abs(u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v));
  return Math.round((Math.acos(Math.min(1, c)) * 180) / Math.PI);
}

/** Rule by which C = A ∘ B arises (text), or null. */
export function rule(A: Op, B: Op, C: Op, M: Metric) {
  const a = kind(A); const b = kind(B); const c = kind(C);
  if (a.kind === 't' && b.kind === 'rot') {
    return b.n === 2
      ? t('Drehung um 180° + Translation = Drehung um 180° um einen anderen Punkt: Er liegt in der Mitte der Translation.', 'Rotation by 180° + translation = rotation by 180° about another point: it lies in the middle of the translation.')
      : t('Drehung + Translation = Drehung um denselben Winkel um einen verschobenen Punkt.', 'Rotation + translation = rotation by the same angle about a shifted point.');
  }
  if (a.kind === 't' && isRef(b)) {
    // components of the translation perpendicular and parallel to the line (Cartesian)
    const v = cart(M, a.t); const d = cart(M, b.direction); const l = Math.hypot(...d);
    const par = (v[0] * d[0] + v[1] * d[1]) / l;
    const perp = Math.hypot(v[0] - (par * d[0]) / l, v[1] - (par * d[1]) / l);
    if (nearby(perp, 0)) return t('Translation parallel zur Linie: Die Linie bleibt, nur die Gleitkomponente ändert sich.', 'Translation parallel to the line: the line stays, only the glide component changes.');
    if (b.kind === 'mirror' && c.kind === 'mirror') return t('Spiegelung + Translation senkrecht zur Spiegellinie = Spiegelung an einer parallelen Linie im halben Abstand der Translation.', 'Reflection + translation perpendicular to the mirror line = reflection in a parallel line at half the distance of the translation.');
    if (b.kind === 'mirror') return t('Spiegelung + Translation schräg zur Spiegellinie = Gleitspiegelung: Der Anteil der Translation senkrecht zur Linie verschiebt sie um die Hälfte, der Anteil parallel zur Linie wird zur Gleitkomponente.', 'Reflection + translation oblique to the mirror line = glide reflection: the part of the translation perpendicular to the line shifts it by half, the part parallel to the line becomes the glide component.');
    return t(`Gleitspiegelung + Translation = ${c.kind === 'mirror' ? 'Spiegelung' : 'Gleitspiegelung'} an einer parallelen Linie: Der Anteil der Translation senkrecht zur Linie verschiebt sie um die Hälfte, der parallele Anteil verrechnet sich mit der Gleitkomponente.`, `Glide reflection + translation = ${c.kind === 'mirror' ? 'reflection' : 'glide reflection'} in a parallel line: the part of the translation perpendicular to the line shifts it by half, the parallel part adds to the glide component.`);
  }
  if (isRef(a) && isRef(b) && c.kind === 'rot') {
    const w = lineAngle(M, a.direction, b.direction);
    const both = a.kind === 'mirror' && b.kind === 'mirror';
    return t(`Zwei ${both ? 'Spiegelungen' : '(Gleit-)Spiegelungen'} an Linien, die sich unter ${w}° schneiden, ergeben eine Drehung um 2 · ${w}° = ${2 * w}°${both ? ' um ihren Schnittpunkt' : ''}.`, `Two ${both ? 'reflections' : '(glide) reflections'} in lines that intersect at ${w}° give a rotation by 2 · ${w}° = ${2 * w}°${both ? ' about their intersection' : ''}.`);
  }
  if ((a.kind === 'rot' && isRef(b)) || (isRef(a) && b.kind === 'rot')) {
    return t('Drehung und Spiegelung ergeben wieder eine Spiegelung oder Gleitspiegelung, an einer um den halben Drehwinkel gedrehten Linie.', 'A rotation and a reflection give again a reflection or glide reflection, in a line turned by half the rotation angle.');
  }
  if (a.kind === 'rot' && b.kind === 'rot') return t('Zwei Drehungen ergeben eine Drehung; die Drehwinkel addieren sich.', 'Two rotations give a rotation; the rotation angles add.');
  return null;
}

/**
 * HTML of the explanation (box in the data panel). d: result of explanationData(); g: group; M: metric; phase: step
 * shown (0 … 3). Buttons: data-phase, data-play, data-explain-close (close), data-explain (choose an element of B).
 */
/** How an operation moves the object, matching its path in panel A (drawing.ts, path). */
export function pathText(op: Op) {
  const a = kind(op);
  if (a.kind === 'glide') return t('spiegelt es an der Gleitspiegellinie (blasses Zwischenbild) und verschiebt es dann um die Gleitkomponente entlang der Linie. Beide Teile gehören zu der einen Operation', 'reflects it in the glide line (faint intermediate image) and then shifts it by the glide component along the line. Both parts belong to the one operation');
  if (a.kind === 'mirror') return t('spiegelt es an der Spiegellinie', 'reflects it in the mirror line');
  if (a.kind === 'rot') return t('dreht es um den Drehpunkt', 'rotates it about the rotation point');
  return t('verschiebt es', 'shifts it');
}

/** Number of the operation among the generators of ITA (“Generators selected”), otherwise 0. */
function generatorNumber(g: Group, op: Op) {
  const equal = (o: Op) => o.R.every((r, i) => r.every((v, j) => v === op.R[i][j])) && o.t.every((v, i) => nearby(v, op.t[i]));
  const i = g.ops.findIndex(equal);
  return i >= 0 && g.generatorNo.includes(i + 1) ? i + 1 : 0;
}

export function explanationHTML(g: Group, d: Explanation, M: Metric, phase: number, form: string = 'flag') {
  const circle = form === 'comma';
  const badge = (k: string) => `<span class="ab ${k.toLowerCase()}">${k}</span>`;
  const spot = (i: number, cls: string = `st${i}`) => `<span class="st ${cls}" title="${t(`Stelle ${i}`, `Place ${i}`)}">${i}</span>`;
  // German: “der Drehpunkt”, but “die (Gleit-)Spiegellinie”
  const it = d.element.type === 'rot' ? 'Er' : 'Sie';
  const header_ = t(`<h3>Warum ist da ${elementName(d.element, true)}?</h3>`, `<h3>Why is there ${elementName(d.element, true)}?</h3>`);
  const phases = (names: [number, string][]) => t(`<div class="phases">${names.map(([p, name]) => `<button type="button" data-phase="${p}" aria-pressed="${phase === p}">${name}</button>`).join('')}<button type="button" data-play data-tip="Die Schritte nacheinander zeigen.">Abspielen</button><button class="linkbtn" type="button" data-explain-close data-tip="Die Erklärung schliessen.">Schliessen</button></div>`, `<div class="phases">${names.map(([p, name]) => `<button type="button" data-phase="${p}" aria-pressed="${phase === p}">${name}</button>`).join('')}<button type="button" data-play data-tip="Show the steps one after another.">Play</button><button class="linkbtn" type="button" data-explain-close data-tip="Close the explanation.">Close</button></div>`);
  if (d.kind === 'copy') {
    const around = vectorText(d.t);
    return t(`${header_}
    <p>Das Muster wiederholt sich bei jeder Gittertranslation, und mit ihm jedes Symmetrieelement. Darum ist ${d.element.type === 'rot' ? 'er' : 'sie'} nur ${determined(d.model_.element)}, um ${around} verschoben${d.t.some((x) => Math.abs(x - Math.round(x)) > 1e-9) ? ' (die Zentrierung ist eine Gittertranslation)' : ''}.</p>
    <p>${badge('V')} ${opName(d.V)}<br>${badge('t')} Gittertranslation um ${around}<br>${badge('C')} ${opName(d.C)}</p>
    <ul class="paths">
      <li>${badge('V')} ${spot(0)} → ${spot(1)}: ${pathText(d.V)}.</li>
      <li>${badge('t')} ${spot(0)} → ${spot(2, 'st2')}, ${spot(1)} → ${spot(3, 'st2')}: verschiebt beide ${circle ? 'Kreise' : 'Fähnchen'} um ${around}.</li>
      <li>${badge('C')} ${spot(2, 'st2')} → ${spot(3, 'st2')}: ${pathText(d.C)}, genau wie ${badge('V')} von 0 nach 1, nur um ${around} verschoben.</li>
    </ul>
    ${phases([[0, 'Ausgangsobjekt'], [1, 'Vorbild V'], [2, 'um t verschoben'], [3, 'C']])}
    <p><button class="linkbtn" type="button" data-explain="${d.model_.key_}">Woher kommt ${badge('V')}?</button></p>`, `${header_}
    <p>The pattern repeats with every lattice translation, and with it every symmetry element. That is why it is just ${determined(d.model_.element)}, shifted by ${around}${d.t.some((x) => Math.abs(x - Math.round(x)) > 1e-9) ? ' (the centring is a lattice translation)' : ''}.</p>
    <p>${badge('V')} ${opName(d.V)}<br>${badge('t')} lattice translation by ${around}<br>${badge('C')} ${opName(d.C)}</p>
    <ul class="paths">
      <li>${badge('V')} ${spot(0)} → ${spot(1)}: ${pathText(d.V)}.</li>
      <li>${badge('t')} ${spot(0)} → ${spot(2, 'st2')}, ${spot(1)} → ${spot(3, 'st2')}: shifts both ${circle ? 'circles' : 'flags'} by ${around}.</li>
      <li>${badge('C')} ${spot(2, 'st2')} → ${spot(3, 'st2')}: ${pathText(d.C)}, just like ${badge('V')} from 0 to 1, only shifted by ${around}.</li>
    </ul>
    ${phases([[0, 'Original object'], [1, 'Model V'], [2, 'shifted by t'], [3, 'C']])}
    <p><button class="linkbtn" type="button" data-explain="${d.model_.key_}">Where does ${badge('V')} come from?</button></p>`);
  }
  if (d.generators) {
    const no_ = generatorNumber(g, d.C) - 1;
    return t(`${header_}<p>${it} gehört zur ${opName(d.C)}. Diese Operation ist eine der Erzeugenden der Gruppe nach den International Tables${no_ >= 0 ? ` („Generators selected“: (${no_ + 1}))` : ''}. Aus den Erzeugenden und den Gittertranslationen folgen alle übrigen Symmetrieelemente.</p>
      <ul class="paths"><li>${badge('C')} ${spot(0)} → ${spot(1, 'stc')}: ${pathText(d.C)}.</li></ul>
      ${phases([[0, 'Ausgangsobjekt'], [3, 'Bild unter C']])}`, `${header_}<p>It belongs to the ${opName(d.C)}. This operation is one of the generators of the group as in the International Tables${no_ >= 0 ? ` (“Generators selected”: (${no_ + 1}))` : ''}. All other symmetry elements follow from the generators and the lattice translations.</p>
      <ul class="paths"><li>${badge('C')} ${spot(0)} → ${spot(1, 'stc')}: ${pathText(d.C)}.</li></ul>
      ${phases([[0, 'Original object'], [3, 'Image under C']])}`);
  }
  const r = rule(d.A, d.B, d.C, M);
  const chain = d.chain.length > 1
    ? t(`<details class="explain"><summary>Herleitung aus den Erzeugenden (${d.chain.length} Schritte)</summary><ol>${[...d.chain].reverse().map((s) => `<li>${opHTML(describe(s.c))} = ${opHTML(describe(s.a))} ∘ ${opHTML(describe(s.b))}</li>`).join('')}</ol>
      <p class="note">Gelesen von rechts nach links: zuerst die rechte, dann die linke Operation. Die erste Zeile verknüpft Erzeugende nach den International Tables.</p></details>`, `<details class="explain"><summary>Derivation from the generators (${d.chain.length} steps)</summary><ol>${[...d.chain].reverse().map((s) => `<li>${opHTML(describe(s.c))} = ${opHTML(describe(s.a))} ∘ ${opHTML(describe(s.b))}</li>`).join('')}</ol>
      <p class="note">Read from right to left: first the right operation, then the left one. The first line combines generators as in the International Tables.</p></details>`)
    : '';
  // After the search (derivation.ts) A is always a generator or a lattice translation; only B can itself be derived.
  // “Where does … come from?” only where there is something to derive.
  const derivationText = (op: Op) => {
    if (kind(op).kind === 't') return t(' – Gittertranslation', ' – lattice translation');
    const no_ = generatorNumber(g, op);
    return no_ ? t(` – Erzeugende (${no_}) nach ITA`, ` – generator (${no_}) as in ITA`) : '';
  };
  const elB = elementOfOp(g, d.B);
  const whence = elB && !generatorNumber(g, d.B) ? t(`<button class="linkbtn" type="button" data-explain="${elementKey(elB)}">Woher kommt ${badge('B')}?</button>`, `<button class="linkbtn" type="button" data-explain="${elementKey(elB)}">Where does ${badge('B')} come from?</button>`) : '';
  return t(`${header_}
    <p>${it} gehört zur Operation ${badge('C')} ${opName(d.C)}.</p>
    <p class="equation">${badge('C')} = ${badge('A')} ∘ ${badge('B')}: zuerst ${badge('B')}, dann ${badge('A')}.</p>
    <p>${badge('B')} ${opName(d.B)}${derivationText(d.B)}<br>${badge('A')} ${opName(d.A)}${derivationText(d.A)}</p>
    ${r ? `<p class="rule">${r}</p>` : ''}
    <ul class="paths">
      <li>${badge('B')} ${spot(0)} → ${spot(1)}: ${pathText(d.B)}.</li>
      <li>${badge('A')} ${spot(1)} → ${spot(2)}: ${pathText(d.A)}.</li>
      <li>${badge('C')} ${spot(0)} → ${spot(2)}: ${pathText(d.C)}. ${circle ? 'Der Kreis landet an derselben Stelle, mit derselben Händigkeit.' : 'Das Fähnchen landet an derselben Stelle, mit derselben Orientierung.'}</li>
    </ul>
    ${phases([[0, 'Ausgangsobjekt'], [1, 'zuerst B'], [2, 'dann A'], [3, 'zusammen: C']])}
    ${whence ? `<p>${whence}</p>` : ''}
    ${chain}`, `${header_}
    <p>It belongs to the operation ${badge('C')} ${opName(d.C)}.</p>
    <p class="equation">${badge('C')} = ${badge('A')} ∘ ${badge('B')}: first ${badge('B')}, then ${badge('A')}.</p>
    <p>${badge('B')} ${opName(d.B)}${derivationText(d.B)}<br>${badge('A')} ${opName(d.A)}${derivationText(d.A)}</p>
    ${r ? `<p class="rule">${r}</p>` : ''}
    <ul class="paths">
      <li>${badge('B')} ${spot(0)} → ${spot(1)}: ${pathText(d.B)}.</li>
      <li>${badge('A')} ${spot(1)} → ${spot(2)}: ${pathText(d.A)}.</li>
      <li>${badge('C')} ${spot(0)} → ${spot(2)}: ${pathText(d.C)}. ${circle ? 'The circle ends up at the same place, with the same handedness.' : 'The flag ends up at the same place, with the same orientation.'}</li>
    </ul>
    ${phases([[0, 'Original object'], [1, 'first B'], [2, 'then A'], [3, 'together: C']])}
    ${whence ? `<p>${whence}</p>` : ''}
    ${chain}`);
}
