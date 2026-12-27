// „Herkunft der Elemente“: Texte zur Herkunft eines Symmetrieelements (ohne DOM, Tests in Node).
// Begriffe und Regeln nach Borchardt-Ott & Sowa (2018), Abschn. 10.2, und Hoffmann (2016),
// Kap. 4: Drehung + Translation, Spiegelung + Translation (senkrecht bzw. schräg), zwei
// Spiegelungen im Winkel α = Drehung um 2α.

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { art, beschreibe, linieText, bruch } from './symmetrie.ts';
import { elementVonOp, elementSchluessel } from './herkunft.ts';
import { kart } from './zeichnung.ts';
import { opHTML, koordHTML, bruchZeichen } from './text.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Op, Art, Gruppe } from './symmetrie.ts';
/**
 * Was elementName() und bestimmt() von einem Element brauchen (Element aus herkunft.ts oder eine Angabe
 * aus den gezeichneten Elementen).
 */
export type Elementangabe = { typ: 'dreh', n: number, punkt: Vec2 } | { typ: 'spiegel' | 'gleit', punkt: Vec2, richtung: Vec2 };
import type { Metrik, Erklaerung } from './zeichnung.ts';

const nahe = (a: number, b: number, tol: number = 1e-7) => Math.abs(a - b) < tol;
/** Spiegelung oder Gleitspiegelung? */
const istRef = (a: Art): a is Extract<Art, { richtung: Vec2 }> => a.art === 'spiegel' || a.art === 'gleit';

/** Vektor in Bruchteilen als Ausdruck in a und b: [1,0] → a, [1/2,1/2] → (a + b)/2, [2,-1] → 2a − b. */
export function vektorText(v: readonly number[]) {
  const [x, y] = v;
  if (nahe(Math.abs(x), Math.abs(y)) && !nahe(x, 0) && nahe(Math.abs(x), 0.5)) {
    return `${x < 0 ? '−' : ''}(<i>a</i> ${x * y > 0 ? '+' : '−'} <i>b</i>)/2`;
  }
  const teil = (c: number, s: string) => {
    if (nahe(c, 0)) return '';
    const b = bruch(Math.abs(c));
    return `${c < 0 ? '−' : '+'}${b === '1' ? '' : bruchZeichen(b)}<i>${s}</i>`;
  };
  let t = teil(x, 'a') + teil(y, 'b');
  t = t.replace(/^\+/, '').replace(/([^−])([+−])/g, '$1 $2 ');
  return t || '0';
}

/**
 * Name eines Elements: „4-zähliger Drehpunkt bei (½, ½)“, „Spiegellinie x, x“; mit
 * artikel: true „ein 4-zähliger Drehpunkt …“, „eine Spiegellinie …“.
 */
export function elementName(el: Elementangabe, artikel: boolean = false) {
  if (el.typ === 'dreh') return t(`${artikel ? 'ein ' : ''}${el.n}-zähliger Drehpunkt bei (${el.punkt.map((v) => bruchZeichen(bruch(v))).join(', ')})`, `${artikel ? 'a ' : ''}${el.n}-fold rotation point at (${el.punkt.map((v) => bruchZeichen(bruch(v))).join(', ')})`);
  const ort = koordHTML(linieText(el.punkt, el.richtung));
  return `${artikel ? t('eine ', 'a ') : ''}${el.typ === 'spiegel' ? t('Spiegellinie', 'mirror line') : t('Gleitspiegellinie', 'glide line')} ${ort}`;
}

/** Element mit bestimmtem Artikel: „der 4-zählige Drehpunkt bei (0, 0)“, „die Spiegellinie x, 0“. */
export function bestimmt(el: Elementangabe) {
  if (el.typ === 'dreh') return t(`der ${el.n}-zählige Drehpunkt bei (${el.punkt.map((v) => bruchZeichen(bruch(v))).join(', ')})`, `the ${el.n}-fold rotation point at (${el.punkt.map((v) => bruchZeichen(bruch(v))).join(', ')})`);
  return t(`die ${elementName(el)}`, `the ${elementName(el)}`);
}

/** Operation in Worten, mit der Schreibweise der ITA in Klammern. */
export function opName(op: Op) {
  const a = art(op);
  const ita = `<span class="muted">(${opHTML(beschreibe(op))})</span>`;
  if (a.art === '1') return t('Identität', 'identity');
  if (a.art === 't') return t(`Translation um ${vektorText(a.t)} ${ita}`, `translation by ${vektorText(a.t)} ${ita}`);
  if (a.art === 'dreh') {
    const sinn = a.n === 2 ? '' : a.sinn === '+' ? t(' gegen den Uhrzeigersinn', ' anticlockwise') : t(' im Uhrzeigersinn', ' clockwise');
    return t(`Drehung um ${360 / a.n}°${sinn} um (${a.punkt.map((v) => bruchZeichen(bruch(v))).join(', ')}) ${ita}`, `rotation by ${360 / a.n}°${sinn} about (${a.punkt.map((v) => bruchZeichen(bruch(v))).join(', ')}) ${ita}`);
  }
  const ort = koordHTML(linieText(a.punkt, a.richtung));
  if (a.art === 'spiegel') return t(`Spiegelung an der Linie ${ort} ${ita}`, `reflection in the line ${ort} ${ita}`);
  return t(`Gleitspiegelung an der Linie ${ort} ${ita}`, `glide reflection in the line ${ort} ${ita}`);
}

/** Winkel (Grad, 0 … 90) zwischen zwei Linien mit Richtungen in Bruchkoordinaten, in der Metrik M. */
function linienWinkel(M: Metrik, d1: Vec2, d2: Vec2) {
  const u = kart(M, d1); const v = kart(M, d2);
  const c = Math.abs(u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v));
  return Math.round((Math.acos(Math.min(1, c)) * 180) / Math.PI);
}

/** Regel, nach der C = A ∘ B entsteht (Text), oder null. */
export function regel(A: Op, B: Op, C: Op, M: Metrik) {
  const a = art(A); const b = art(B); const c = art(C);
  if (a.art === 't' && b.art === 'dreh') {
    return b.n === 2
      ? t('Drehung um 180° + Translation = Drehung um 180° um einen anderen Punkt: Er liegt in der Mitte der Translation.', 'Rotation by 180° + translation = rotation by 180° about another point: it lies in the middle of the translation.')
      : t('Drehung + Translation = Drehung um denselben Winkel um einen verschobenen Punkt.', 'Rotation + translation = rotation by the same angle about a shifted point.');
  }
  if (a.art === 't' && istRef(b)) {
    // Anteile der Translation senkrecht und parallel zur Linie (kartesisch)
    const v = kart(M, a.t); const d = kart(M, b.richtung); const l = Math.hypot(...d);
    const par = (v[0] * d[0] + v[1] * d[1]) / l;
    const senk = Math.hypot(v[0] - (par * d[0]) / l, v[1] - (par * d[1]) / l);
    if (nahe(senk, 0)) return t('Translation parallel zur Linie: Die Linie bleibt, nur die Gleitkomponente ändert sich.', 'Translation parallel to the line: the line stays, only the glide component changes.');
    if (b.art === 'spiegel' && c.art === 'spiegel') return t('Spiegelung + Translation senkrecht zur Spiegellinie = Spiegelung an einer parallelen Linie im halben Abstand der Translation.', 'Reflection + translation perpendicular to the mirror line = reflection in a parallel line at half the distance of the translation.');
    if (b.art === 'spiegel') return t('Spiegelung + Translation schräg zur Spiegellinie = Gleitspiegelung: Der Anteil der Translation senkrecht zur Linie verschiebt sie um die Hälfte, der Anteil parallel zur Linie wird zur Gleitkomponente.', 'Reflection + translation oblique to the mirror line = glide reflection: the part of the translation perpendicular to the line shifts it by half, the part parallel to the line becomes the glide component.');
    return t(`Gleitspiegelung + Translation = ${c.art === 'spiegel' ? 'Spiegelung' : 'Gleitspiegelung'} an einer parallelen Linie: Der Anteil der Translation senkrecht zur Linie verschiebt sie um die Hälfte, der parallele Anteil verrechnet sich mit der Gleitkomponente.`, `Glide reflection + translation = ${c.art === 'spiegel' ? 'reflection' : 'glide reflection'} in a parallel line: the part of the translation perpendicular to the line shifts it by half, the parallel part adds to the glide component.`);
  }
  if (istRef(a) && istRef(b) && c.art === 'dreh') {
    const w = linienWinkel(M, a.richtung, b.richtung);
    const beide = a.art === 'spiegel' && b.art === 'spiegel';
    return t(`Zwei ${beide ? 'Spiegelungen' : '(Gleit-)Spiegelungen'} an Linien, die sich unter ${w}° schneiden, ergeben eine Drehung um 2 · ${w}° = ${2 * w}°${beide ? ' um ihren Schnittpunkt' : ''}.`, `Two ${beide ? 'reflections' : '(glide) reflections'} in lines that intersect at ${w}° give a rotation by 2 · ${w}° = ${2 * w}°${beide ? ' about their intersection' : ''}.`);
  }
  if ((a.art === 'dreh' && istRef(b)) || (istRef(a) && b.art === 'dreh')) {
    return t('Drehung und Spiegelung ergeben wieder eine Spiegelung oder Gleitspiegelung, an einer um den halben Drehwinkel gedrehten Linie.', 'A rotation and a reflection give again a reflection or glide reflection, in a line turned by half the rotation angle.');
  }
  if (a.art === 'dreh' && b.art === 'dreh') return t('Zwei Drehungen ergeben eine Drehung; die Drehwinkel addieren sich.', 'Two rotations give a rotation; the rotation angles add.');
  return null;
}

/**
 * HTML der Erklärung (Kasten in den Kenndaten). d: Ergebnis von erklaerungsDaten(); g: Gruppe;
 * M: Metrik; phase: angezeigter Schritt (0 … 3). Knöpfe: data-phase, data-abspielen,
 * data-erkl-zu (schliessen), data-erkl (Element von B wählen).
 */
/** Wie eine Operation das Fähnchen bewegt, passend zu ihrem Weg in Tafel A (zeichnung.ts, weg). */
export function wegText(op: Op) {
  const a = art(op);
  if (a.art === 'gleit') return t('spiegelt es an der Gleitspiegellinie (blasses Zwischenbild) und verschiebt es dann um die Gleitkomponente entlang der Linie. Beide Teile gehören zu der einen Operation', 'reflects it in the glide line (faint intermediate image) and then shifts it by the glide component along the line. Both parts belong to the one operation');
  if (a.art === 'spiegel') return t('spiegelt es an der Spiegellinie', 'reflects it in the mirror line');
  if (a.art === 'dreh') return t('dreht es um den Drehpunkt', 'rotates it about the rotation point');
  return t('verschiebt es', 'shifts it');
}

/** Nummer der Operation unter den Erzeugenden der ITA („Generators selected“), sonst 0. */
function erzeugendeNummer(g: Gruppe, op: Op) {
  const gleich = (o: Op) => o.R.every((r, i) => r.every((v, j) => v === op.R[i][j])) && o.t.every((v, i) => nahe(v, op.t[i]));
  const i = g.ops.findIndex(gleich);
  return i >= 0 && g.erzeugendeNr.includes(i + 1) ? i + 1 : 0;
}

export function erklaerungHTML(g: Gruppe, d: Erklaerung, M: Metrik, phase: number) {
  const badge = (k: string) => `<span class="ab ${k.toLowerCase()}">${k}</span>`;
  const stelle = (i: number, klasse: string = `st${i}`) => `<span class="st ${klasse}" title="${t(`Stelle ${i}`, `Place ${i}`)}">${i}</span>`;
  const kopf = t(`<h3>Warum ist da ${elementName(d.element, true)}?</h3>`, `<h3>Why is there ${elementName(d.element, true)}?</h3>`);
  const phasen = (namen: [number, string][]) => t(`<div class="phasen">${namen.map(([p, name]) => `<button type="button" data-phase="${p}" aria-pressed="${phase === p}">${name}</button>`).join('')}<button type="button" data-abspielen data-tip="Die Schritte nacheinander zeigen.">Abspielen</button><button class="linkbtn" type="button" data-erkl-zu data-tip="Die Erklärung schliessen.">Schliessen</button></div>`, `<div class="phasen">${namen.map(([p, name]) => `<button type="button" data-phase="${p}" aria-pressed="${phase === p}">${name}</button>`).join('')}<button type="button" data-abspielen data-tip="Show the steps one after another.">Play</button><button class="linkbtn" type="button" data-erkl-zu data-tip="Close the explanation.">Close</button></div>`);
  if (d.art === 'kopie') {
    const um = vektorText(d.t);
    return t(`${kopf}
    <p>Das Muster wiederholt sich bei jeder Gittertranslation, und mit ihm jedes Symmetrieelement. Darum ist ${d.element.typ === 'dreh' ? 'er' : 'sie'} nur ${bestimmt(d.vorbild.element)}, um ${um} verschoben${d.t.some((x) => Math.abs(x - Math.round(x)) > 1e-9) ? ' (die Zentrierung ist eine Gittertranslation)' : ''}.</p>
    <p>${badge('V')} ${opName(d.V)}<br>${badge('t')} Gittertranslation um ${um}<br>${badge('C')} ${opName(d.C)}</p>
    <ul class="wege">
      <li>${badge('V')} ${stelle(0)} → ${stelle(1)}: ${wegText(d.V)}.</li>
      <li>${badge('t')} ${stelle(0)} → ${stelle(2, 'st2')}, ${stelle(1)} → ${stelle(3, 'st2')}: verschiebt beide Fähnchen um ${um}.</li>
      <li>${badge('C')} ${stelle(2, 'st2')} → ${stelle(3, 'st2')}: ${wegText(d.C)}, genau wie ${badge('V')} von 0 nach 1, nur um ${um} verschoben.</li>
    </ul>
    ${phasen([[0, 'Ausgangsobjekt'], [1, 'Vorbild V'], [2, 'um t verschoben'], [3, 'C']])}
    <p><button class="linkbtn" type="button" data-erkl="${d.vorbild.schluessel}">Woher kommt ${badge('V')}?</button></p>`, `${kopf}
    <p>The pattern repeats with every lattice translation, and with it every symmetry element. That is why it is just ${bestimmt(d.vorbild.element)}, shifted by ${um}${d.t.some((x) => Math.abs(x - Math.round(x)) > 1e-9) ? ' (the centring is a lattice translation)' : ''}.</p>
    <p>${badge('V')} ${opName(d.V)}<br>${badge('t')} lattice translation by ${um}<br>${badge('C')} ${opName(d.C)}</p>
    <ul class="wege">
      <li>${badge('V')} ${stelle(0)} → ${stelle(1)}: ${wegText(d.V)}.</li>
      <li>${badge('t')} ${stelle(0)} → ${stelle(2, 'st2')}, ${stelle(1)} → ${stelle(3, 'st2')}: shifts both flags by ${um}.</li>
      <li>${badge('C')} ${stelle(2, 'st2')} → ${stelle(3, 'st2')}: ${wegText(d.C)}, just like ${badge('V')} from 0 to 1, only shifted by ${um}.</li>
    </ul>
    ${phasen([[0, 'Original object'], [1, 'Model V'], [2, 'shifted by t'], [3, 'C']])}
    <p><button class="linkbtn" type="button" data-erkl="${d.vorbild.schluessel}">Where does ${badge('V')} come from?</button></p>`);
  }
  if (d.erzeugende) {
    const nr = erzeugendeNummer(g, d.C) - 1;
    return t(`${kopf}<p>Sie gehört zur ${opName(d.C)}. Diese Operation ist eine der Erzeugenden der Gruppe nach den International Tables${nr >= 0 ? ` („Generators selected“: (${nr + 1}))` : ''}. Aus den Erzeugenden und den Gittertranslationen folgen alle übrigen Symmetrieelemente.</p>
      <ul class="wege"><li>${badge('C')} ${stelle(0)} → ${stelle(1, 'stc')}: ${wegText(d.C)}.</li></ul>
      ${phasen([[0, 'Ausgangsobjekt'], [3, 'Bild unter C']])}`, `${kopf}<p>It belongs to the ${opName(d.C)}. This operation is one of the generators of the group as in the International Tables${nr >= 0 ? ` (“Generators selected”: (${nr + 1}))` : ''}. All other symmetry elements follow from the generators and the lattice translations.</p>
      <ul class="wege"><li>${badge('C')} ${stelle(0)} → ${stelle(1, 'stc')}: ${wegText(d.C)}.</li></ul>
      ${phasen([[0, 'Original object'], [3, 'Image under C']])}`);
  }
  const r = regel(d.A, d.B, d.C, M);
  const kette = d.kette.length > 1
    ? t(`<details class="explain"><summary>Herleitung aus den Erzeugenden (${d.kette.length} Schritte)</summary><ol>${[...d.kette].reverse().map((s) => `<li>${opHTML(beschreibe(s.c))} = ${opHTML(beschreibe(s.a))} ∘ ${opHTML(beschreibe(s.b))}</li>`).join('')}</ol>
      <p class="note">Gelesen von rechts nach links: zuerst die rechte, dann die linke Operation. Die erste Zeile verknüpft Erzeugende nach den International Tables.</p></details>`, `<details class="explain"><summary>Derivation from the generators (${d.kette.length} steps)</summary><ol>${[...d.kette].reverse().map((s) => `<li>${opHTML(beschreibe(s.c))} = ${opHTML(beschreibe(s.a))} ∘ ${opHTML(beschreibe(s.b))}</li>`).join('')}</ol>
      <p class="note">Read from right to left: first the right operation, then the left one. The first line combines generators as in the International Tables.</p></details>`)
    : '';
  // A ist nach der Suche (herkunft.ts) immer eine Erzeugende oder eine Gittertranslation; nur B
  // kann selbst hergeleitet sein. „Woher kommt …?“ nur, wo es etwas herzuleiten gibt.
  const herkunftText = (op: Op) => {
    if (art(op).art === 't') return t(' – Gittertranslation', ' – lattice translation');
    const nr = erzeugendeNummer(g, op);
    return nr ? t(` – Erzeugende (${nr}) nach ITA`, ` – generator (${nr}) as in ITA`) : '';
  };
  const elB = elementVonOp(g, d.B);
  const woher = elB && !erzeugendeNummer(g, d.B) ? t(`<button class="linkbtn" type="button" data-erkl="${elementSchluessel(elB)}">Woher kommt ${badge('B')}?</button>`, `<button class="linkbtn" type="button" data-erkl="${elementSchluessel(elB)}">Where does ${badge('B')} come from?</button>`) : '';
  return t(`${kopf}
    <p>Sie gehört zur Operation ${badge('C')} ${opName(d.C)}.</p>
    <p class="gleichung">${badge('C')} = ${badge('A')} ∘ ${badge('B')}: zuerst ${badge('B')}, dann ${badge('A')}.</p>
    <p>${badge('B')} ${opName(d.B)}${herkunftText(d.B)}<br>${badge('A')} ${opName(d.A)}${herkunftText(d.A)}</p>
    ${r ? `<p class="regel">${r}</p>` : ''}
    <ul class="wege">
      <li>${badge('B')} ${stelle(0)} → ${stelle(1)}: ${wegText(d.B)}.</li>
      <li>${badge('A')} ${stelle(1)} → ${stelle(2)}: ${wegText(d.A)}.</li>
      <li>${badge('C')} ${stelle(0)} → ${stelle(2)}: ${wegText(d.C)}. Das Fähnchen landet an derselben Stelle, mit derselben Orientierung.</li>
    </ul>
    ${phasen([[0, 'Ausgangsobjekt'], [1, 'zuerst B'], [2, 'dann A'], [3, 'zusammen: C']])}
    ${woher ? `<p>${woher}</p>` : ''}
    ${kette}`, `${kopf}
    <p>It belongs to the operation ${badge('C')} ${opName(d.C)}.</p>
    <p class="gleichung">${badge('C')} = ${badge('A')} ∘ ${badge('B')}: first ${badge('B')}, then ${badge('A')}.</p>
    <p>${badge('B')} ${opName(d.B)}${herkunftText(d.B)}<br>${badge('A')} ${opName(d.A)}${herkunftText(d.A)}</p>
    ${r ? `<p class="regel">${r}</p>` : ''}
    <ul class="wege">
      <li>${badge('B')} ${stelle(0)} → ${stelle(1)}: ${wegText(d.B)}.</li>
      <li>${badge('A')} ${stelle(1)} → ${stelle(2)}: ${wegText(d.A)}.</li>
      <li>${badge('C')} ${stelle(0)} → ${stelle(2)}: ${wegText(d.C)}. The flag ends up at the same place, with the same orientation.</li>
    </ul>
    ${phasen([[0, 'Original object'], [1, 'first B'], [2, 'then A'], [3, 'together: C']])}
    ${woher ? `<p>${woher}</p>` : ''}
    ${kette}`);
}
