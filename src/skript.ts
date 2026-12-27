// Skript der App „Symmetrie in der Ebene“: zeichnet die Abbildungen mit dem Code der App.
// Eine Abbildung der App ist durch ihre Link-Adresse beschrieben (data-app="#m=…"); daraus entsteht mit
// zustand.ts und zeichnung.ts bzw. struktur.ts genau die Tafel, die die App für diese Adresse zeigt
// (data-tafel="a" oder "b"). Dazu kommen einige Skizzen, die es in der App nicht gibt (data-kind
// „gitter“, „zellen“, „koord“). Inhaltsverzeichnis, App-Links und Querstriche kommen aus
// pakete/gemeinsam/js/skript-kern.ts.

import { initLanguage, t } from 'kristallographie-gemeinsam/js/language.ts';
import { appLink, toc, overbars, sections } from 'kristallographie-gemeinsam/js/skript-kern.ts';
import { insertVersion, offline, elements } from 'kristallographie-gemeinsam/js/seite.ts';
import { VERSION } from './version.ts';
import { startState, applyHash } from './zustand.ts';
import { panelA, panelB, metric, cart, view, f2, pt, degrees } from './zeichnung.ts';
import { structurePanelA, structurePanelB, motifSVG, motifColors, fixedDetermination } from './struktur.ts';
import { writtenOut } from './bahnen.ts';
import { MOTIFS } from './motive.ts';
import { arrowHead, line, text, SERIF, SANS, triangle3m, pointGroup, tile, flowchart } from './skizzen.ts';
import { FLOWCHART, KEY_QUESTIONS } from './bestimmen.ts';
import { group, applyTo, art, elements as symmetrieElemente } from './symmetrie.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { View, Colors, Box } from './zeichnung.ts';
/** Farben der Tafeln mit den Formfarben --fc0 … --fc5. */
export type NotesColors = Colors & { fc: string[] };

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
const colors = (): NotesColors => ({
  paper: css('paper'), ink: css('ink'), muted: css('muted'), line: css('line'), accent: css('accent'), accent2: css('accent2'),
  upper: css('upper'), crystal: css('crystal'), dir: [css('dir1'), css('dir2'), css('dir3')],
  fc3: css('fc3'), fc4: css('fc4'), fc: [0, 1, 2, 3, 4, 5].map((i) => css(`fc${i}`)),
});

/** Zustand der App zu einer Link-Adresse. */
function stateOf(hash: string) {
  const z = startState();
  applyHash(z, hash);
  return z;
}

/**
 * Grösse der Symbole im Skript (im Muster auch der Fähnchen; in Tafel A folgen sie
 * dem Gitter). Die App zeichnet sie für eine Tafel von etwa 520 px;
 * im Skript ist eine Abbildung oft nur halb oder ein Drittel so breit, und die Symbole würden
 * neben der Zelle winzig. Deshalb wachsen sie mit der Spaltenzahl der Abbildungsreihe
 * (data-gross setzt den Wert für eine Abbildung fest). Muster (Tafel B) sind dichter, dort
 * etwas weniger.
 */
function symbolSize(fig: HTMLElement, panelB: boolean) {
  if (fig.dataset.gross) return Number(fig.dataset.gross);
  const row_ = fig.parentElement?.classList;
  const k = row_?.contains('fig-row3') ? 2.3 : row_?.contains('fig-grid5') ? 1.9 : row_?.contains('fig-row') ? 1.5 : 1.4;
  return panelB ? 1 + (k - 1) * 0.5 : k;
}

/** Tafel A oder B der App zu ihrer Link-Adresse (data-app). */
function appPanel(fig: HTMLElement, f: Colors) {
  const app = (fig.dataset.app as string);
  const z = stateOf(app);
  const b = fig.dataset.tafel === 'b';
  if (z.modus === 'struktur') {
    const st = z.struktur;
    const a = structurePanelA(st, { elemente: st.elemente, zelle: st.zelle, ae: st.ae, bindungen: st.bindungen, farben: false }, f);
    // data-zelle="0": ohne konventionelle Zelle; data-elemente="1": Symmetrieelemente im Muster (Kap. 8)
    return b ? structurePanelB(st, f, a.ergebnis, z.zoomB, { zelle: fig.dataset.zelle !== '0', elemente: fig.dataset.elemente === '1' }).svg : a.svg;
  }
  if (z.modus === 'entwurf') {
    const st = { ...writtenOut(z.entwurf), bindungen: false }; // die Bahnen der Vertreter ausgeschrieben, wie in der App
    const r = fixedDetermination(z.entwurf);
    const a = structurePanelA(st, { elemente: z.entwurf.elemente, zelle: true, ae: z.entwurf.ae, bindungen: false, farben: false }, f, null, null, r);
    // Tapete (tap=1) ohne Zelle und einfarbig wie in der App; die Elemente nur mit data-elemente="1" (auch über der Tapete)
    return b ? structurePanelB(st, f, r, z.zoomB, { zelle: fig.dataset.zelle !== '0' && !z.tapete, elemente: fig.dataset.elemente === '1', directionColors: z.farben, fuell: z.aeFuell, monochrome: z.tapete }).svg : a.svg;
  }
  // Mit Grösse des Objekts (og) in der Adresse zeigt die Abbildung genau, was die App zeigt
  const k = /[#&]og=/.test(app) ? 1 : symbolSize(fig, b);
  return b ? panelB(z.gruppe, z, f, { k }).svg : panelA(z.gruppe, z, f, { k }).svg;
}

// ------------------------------------------------------------------ Skizzen
/** Gitterpunkte im Bereich [lo, hi]² als Kreise. */
function points(A: View, lo: number, hi: number, f: Colors, r: number = 4.2) {
  const out = [];
  for (let u = lo; u <= hi; u++) for (let v = lo; v <= hi; v++) {
    const q = A.toImage([u, v]);
    if (q[0] > -10 && q[0] < 530 && q[1] > -10 && q[1] < 530) out.push(`<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${r}" fill="${f.ink}"/>`);
  }
  return out.join('');
}

/** Beschriftung neben der Mitte einer Strecke, um d Pixel senkrecht dazu versetzt. */
function sideways(p: Vec2, q: Vec2, d: number): Vec2 {
  const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; const v = [q[0] - p[0], q[1] - p[1]]; const l = Math.hypot(...v) || 1;
  return [m[0] - (d * v[1]) / l, m[1] + (d * v[0]) / l];
}

/**
 * Gitter mit Gittervektoren a, b, Winkel γ und einer Gittertranslation t = 2a + b
 * (data-metrik="b/a,γ").
 */
function latticeSketch(fig: HTMLElement, f: NotesColors) {
  const [ba, gamma] = (fig.dataset.metrik || '1.25,105').split(',').map(Number);
  const M = metric({ ba, gamma: degrees(gamma) });
  const corners = ([[-1.3, -1.3], [3.3, -1.3], [-1.3, 2.6], [3.3, 2.6]] as Vec2[]).map((p) => cart(M, p));
  const A = view(M, [Math.min(...corners.map((c) => c[0])), Math.min(...corners.map((c) => c[1])), Math.max(...corners.map((c) => c[0])), Math.max(...corners.map((c) => c[1]))], 520, 10);
  const o = A.toImage([0, 0]); const pa = A.toImage([1, 0]); const pb = A.toImage([0, 1]); const pt2 = A.toImage([2, 1]);
  const svg = [`<defs>${arrowHead('pa', f.accent)}${arrowHead('pt', f.accent2)}</defs>`, `<rect width="520" height="520" fill="${f.paper}"/>`,
    points(A, -4, 6, f),
    line(o, pt2, `stroke="${f.accent2}" stroke-width="2.4" marker-end="url(#pt)"`),
    line(o, pa, `stroke="${f.accent}" stroke-width="3" marker-end="url(#pa)"`),
    line(o, pb, `stroke="${f.accent}" stroke-width="3" marker-end="url(#pa)"`),
  ];
  // Winkel γ zwischen a und b
  const r = 34; const wa = Math.atan2(pa[1] - o[1], pa[0] - o[0]); const wb = Math.atan2(pb[1] - o[1], pb[0] - o[0]);
  const arc = (w: number): Vec2 => [o[0] + r * Math.cos(w), o[1] + r * Math.sin(w)];
  const s = arc(wa); const e = arc(wb); const mw = (wa + wb) / 2;
  svg.push(`<path d="M${f2(s[0])} ${f2(s[1])} A${r} ${r} 0 0 ${wb > wa ? 1 : 0} ${f2(e[0])} ${f2(e[1])}" fill="none" stroke="${f.muted}" stroke-width="1.4"/>`);
  svg.push(text([o[0] + 52 * Math.cos(mw), o[1] + 52 * Math.sin(mw) + 6], 'γ', `${SERIF} font-size="20" fill="${f.ink}" text-anchor="middle"`));
  svg.push(text(sideways(o, pa, 16), 'a', `${SERIF} font-weight="600" font-size="22" fill="${f.accent}" text-anchor="middle" dominant-baseline="middle"`));
  svg.push(text(sideways(o, pb, -16), 'b', `${SERIF} font-weight="600" font-size="22" fill="${f.accent}" text-anchor="middle" dominant-baseline="middle"`));
  svg.push(text(sideways([(o[0] + pt2[0]) / 2, (o[1] + pt2[1]) / 2], pt2, 52), '<tspan font-style="italic">t</tspan> = 2<tspan font-style="italic">a</tspan> + <tspan font-style="italic">b</tspan>', `font-family="Source Serif 4, serif" font-size="20" fill="${f.accent2}" text-anchor="middle" dominant-baseline="middle"`));
  return svg.join('');
}

/**
 * Mögliche Elementarzellen in einem Gitter: drei primitive (I–III) gleicher Fläche und eine
 * nichtprimitive (IV) mit doppelter Fläche.
 */
function cellsSketch(fig: HTMLElement, f: NotesColors) {
  const M = metric({ ba: 1.25, gamma: degrees(105) });
  const A = view(M, [cart(M, [0, 0]), cart(M, [5, 5]), cart(M, [0, 5]), cart(M, [5, 0])].reduce((b, c) => [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[0]), Math.max(b[3], c[1])], ([Infinity, Infinity, -Infinity, -Infinity] as Box)), 520, 30);
  const cells: { name: string, o: Vec2, a: Vec2, b: Vec2, farbe: string }[] = [
    { name: 'I', o: [0.0, 0.0], a: [1, 0], b: [0, 1], farbe: f.accent },
    { name: 'II', o: [0, 2], a: [1, 0], b: [1, 1], farbe: f.fc[1] },
    { name: 'III', o: [3, 1], a: [1, -1], b: [0, 1], farbe: f.fc[2] },
    { name: 'IV', o: [3, 3], a: [1, 1], b: [-1, 1], farbe: f.fc[4] },
  ];
  const svg = [`<rect width="520" height="520" fill="${f.paper}"/>`];
  for (const z of cells) {
    const e: Vec2[] = [z.o, [z.o[0] + z.a[0], z.o[1] + z.a[1]], [z.o[0] + z.a[0] + z.b[0], z.o[1] + z.a[1] + z.b[1]], [z.o[0] + z.b[0], z.o[1] + z.b[1]]];
    const q = e.map((p) => A.toImage(p));
    svg.push(`<polygon points="${q.map(pt).join(' ')}" fill="${z.farbe}" fill-opacity="0.16" stroke="${z.farbe}" stroke-width="2.4" stroke-linejoin="round"/>`);
    const m = A.toImage([z.o[0] + (z.a[0] + z.b[0]) / 2, z.o[1] + (z.a[1] + z.b[1]) / 2]);
    // Name nicht auf einen Gitterpunkt (Zelle IV hat einen in der Mitte); Hof in der Papierfarbe, weil die Farbe
    // auf der Tönung der Zelle 4,5 : 1 verfehlt (Leitfaden Abschn. 5.4, #114)
    svg.push(text([m[0], m[1] + (z.name === 'IV' ? -22 : 0)], z.name, `${SANS} font-weight="600" font-size="19" fill="${z.farbe}" stroke="${f.paper}" stroke-width="5" stroke-linejoin="round" paint-order="stroke" text-anchor="middle" dominant-baseline="middle"`));
  }
  svg.push(points(A, -1, 6, f));
  return svg.join('');
}

/**
 * Bruchkoordinaten: derselbe Punkt P = x a + y b in einem Gitter (data-metrik="b/a,γ"),
 * mit den Anteilen x a und y b (data-punkt="x,y").
 */
function coordSketch(fig: HTMLElement, f: NotesColors) {
  const [ba, gamma] = (fig.dataset.metrik || '1,90').split(',').map(Number);
  const [x, y] = (fig.dataset.punkt || '0.75,0.3333333').split(',').map(Number);
  const M = metric({ ba, gamma: degrees(gamma) });
  const corners = ([[-0.12, -0.12], [1.12, 1.12], [-0.12, 1.12], [1.12, -0.12]] as Vec2[]).map((p) => cart(M, p));
  const A = view(M, [Math.min(...corners.map((c) => c[0])), Math.min(...corners.map((c) => c[1])), Math.max(...corners.map((c) => c[0])), Math.max(...corners.map((c) => c[1]))], 520, 30);
  const o = A.toImage([0, 0]); const P = A.toImage([x, y]); const X = A.toImage([x, 0]);
  const cell = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Vec2[]).map((p) => pt(A.toImage(p))).join(' ');
  const svg = [`<defs>${arrowHead(`ka${fig.dataset.nr}`, f.accent)}${arrowHead(`kx${fig.dataset.nr}`, f.fc[1])}</defs>`,
    `<rect width="520" height="520" fill="${f.paper}"/>`,
    `<polygon points="${cell}" fill="${f.crystal}" fill-opacity="0.35" stroke="${f.line}" stroke-width="1.4"/>`];
  // Hilfslinien: Gitterlinien in Schritten von 1/4 (dünn)
  for (let k = 1; k < 4; k++) {
    svg.push(line(A.toImage([k / 4, 0]), A.toImage([k / 4, 1]), `stroke="${f.line}" stroke-width="0.8" stroke-dasharray="3 3"`));
    svg.push(line(A.toImage([0, k / 4]), A.toImage([1, k / 4]), `stroke="${f.line}" stroke-width="0.8" stroke-dasharray="3 3"`));
  }
  svg.push(line(o, A.toImage([1, 0]), `stroke="${f.accent}" stroke-width="2.6" marker-end="url(#ka${fig.dataset.nr})"`));
  svg.push(line(o, A.toImage([0, 1]), `stroke="${f.accent}" stroke-width="2.6" marker-end="url(#ka${fig.dataset.nr})"`));
  svg.push(line(o, X, `stroke="${f.fc[1]}" stroke-width="3.2" marker-end="url(#kx${fig.dataset.nr})"`));
  svg.push(line(X, P, `stroke="${f.fc[1]}" stroke-width="3.2" marker-end="url(#kx${fig.dataset.nr})"`));
  svg.push(points(A, 0, 1, f, 4.6));
  svg.push(`<circle cx="${f2(P[0])}" cy="${f2(P[1])}" r="7" fill="${f.accent2}" stroke="${f.paper}" stroke-width="1.5"/>`);
  svg.push(text([P[0] + 14, P[1] - 12], 'P', `${SERIF} font-size="22" fill="${f.accent2}"`));
  svg.push(text(sideways(o, A.toImage([1, 0]), 18), 'a', `${SERIF} font-weight="600" font-size="22" fill="${f.accent}" text-anchor="middle" dominant-baseline="middle"`));
  svg.push(text(sideways(o, A.toImage([0, 1]), -18), 'b', `${SERIF} font-weight="600" font-size="22" fill="${f.accent}" text-anchor="middle" dominant-baseline="middle"`));
  svg.push(text(sideways(o, X, -18), fig.dataset.xa || '¾ <tspan font-style="italic">a</tspan>', `font-family="Source Serif 4, serif" font-size="19" fill="${f.fc[1]}" text-anchor="middle" dominant-baseline="middle"`));
  svg.push(text(sideways(X, P, 18), fig.dataset.yb || '⅓ <tspan font-style="italic">b</tspan>', `font-family="Source Serif 4, serif" font-size="19" fill="${f.fc[1]}" text-anchor="middle" dominant-baseline="middle"`));
  return svg.join('');
}

/**
 * Ein 5-zähliger Drehpunkt erzeugt aus einem Punkt ein regelmässiges Fünfeck; die parallelen
 * Strecken II–V und III–IV haben das Längenverhältnis 1,618 (nach Borchardt-Ott & Sowa Abb. 6.8a).
 */
function fiveSketch(fig: HTMLElement, f: NotesColors) {
  const m: Vec2 = [260, 270]; const r = 175;
  const p = Array.from({ length: 5 }, (_, k) => { const w = ((-90 + 72 * k) * Math.PI) / 180; return ([m[0] + r * Math.cos(w), m[1] + r * Math.sin(w)] as Vec2); });
  const namen = ['I', 'II', 'III', 'IV', 'V'];
  const svg = [`<rect width="520" height="520" fill="${f.paper}"/>`];
  svg.push(`<polygon points="${p.map(pt).join(' ')}" fill="none" stroke="${f.line}" stroke-width="1.2"/>`);
  svg.push(line(p[1], p[4], `stroke="${f.accent}" stroke-width="3"`));
  svg.push(line(p[2], p[3], `stroke="${f.fc[1]}" stroke-width="3"`));
  // Drehpunkt in der Mitte (Fünfeck, gefüllt) und Pfeil der Drehung um 72°
  const fz = Array.from({ length: 5 }, (_, k) => { const w = ((-90 + 72 * k) * Math.PI) / 180; return ([m[0] + 11 * Math.cos(w), m[1] + 11 * Math.sin(w)] as Vec2); });
  svg.push(`<polygon points="${fz.map(pt).join(' ')}" fill="${f.ink}"/>`);
  p.forEach((q, k) => {
    svg.push(`<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="7" fill="${f.ink}"/>`);
    const d = [q[0] - m[0], q[1] - m[1]]; const l = Math.hypot(...d);
    svg.push(text([q[0] + (26 * d[0]) / l, q[1] + (26 * d[1]) / l + 6], namen[k], `font-family="Source Serif 4, serif" font-size="20" fill="${f.ink}" text-anchor="middle"`));
  });
  svg.push(text([m[0], (p[1][1] + p[4][1]) / 2 - 12], t('1,618', '1.618'), `${SANS} font-size="17" fill="${f.accent}" text-anchor="middle"`));
  svg.push(text([m[0], p[2][1] - 12], '1', `${SANS} font-size="17" fill="${f.fc[1]}" text-anchor="middle"`));
  return svg.join('');
}

/**
 * Die Motive der App mit ihrer eigenen Symmetrie (Punktgruppe der Ebene), geordnet wie die
 * 10 Punktgruppen: 1, 2, m, 2mm, 3, 3m, 4, 4mm, 6, 6mm.
 */
function motifSketch(fig: HTMLElement, f: NotesColors) {
  const list = ['fahne', 'w2', 'dreieck', 'insel', 'w3', 'dreieck3', 'w4', 'quadrat', 'w6', 'sechseck'];
  const M = metric({ ba: 1, gamma: degrees(90) }); // a nach unten, b nach rechts: Zeilen entlang a
  const A = view(M, [0, 0, 5, 2], 520, 6);
  const color = motifColors(f)[0];
  const svg = [`<rect width="520" height="520" fill="${f.paper}"/>`];
  list.forEach((id, k) => {
    const p: Vec2 = [Math.floor(k / 5) + 0.42, (k % 5) + 0.5];
    const size = id === 'insel' ? 0.34 : 0.27;
    // das Fähnchen liegt mit dem Fuss auf der Lage und ragt um 2 Einheiten nach oben: eine Einheit tiefer, damit es mittig bleibt
    const pm: Vec2 = id === 'fahne' ? [p[0] + size, p[1]] : p;
    svg.push(motifSVG({ motiv: id, farbe: 0, p: pm, winkel: degrees(0), groesse: size }, pm, A, M, color, f.paper));
    const t = A.toImage([p[0] + 0.43, p[1]]);
    const sym = MOTIFS[id].symmetry.replace(/m/g, '<tspan font-style="italic">m</tspan>');
    svg.push(text(t, sym, `font-family="Source Serif 4, serif" font-size="22" fill="${f.ink}" text-anchor="middle"`));
  });
  return svg.join('');
}

/**
 * Fussspuren (Kap. 4, nach Hoffmann Abb. 4.7–4.9): auf einem Bein hüpfen
 * (Translation), mit beiden Beinen springen (Spiegellinie entlang der Laufrichtung), gehen
 * (Gleitspiegellinie). Laufrichtung nach rechts; der rechte Fuss liegt unten.
 */
function trailsSketch(fig: HTMLElement, f: NotesColors) {
  // Fuss mit Zehen nach +x; rechts: grosser Zeh innen (nach −y), links gespiegelt
  const foot = (x: number, y: number, right_: boolean) => {
    const s = right_ ? 1 : -1;
    const sole = `M-16 0 C-16 ${-5.5 * s} -10 ${-6.5 * s} -4 ${-5 * s} C2 ${-4 * s} 7 ${-8 * s} 12 ${-6 * s} C15 ${-4.5 * s} 15 ${4 * s} 12 ${7 * s} C8 ${10 * s} 0 ${8 * s} -5 ${6 * s} C-11 ${5 * s} -16 ${5 * s} -16 0 Z`;
    const toes = [[18.5, -4.6, 3.4], [19.3, 0.4, 2.3], [18.2, 4.2, 2], [16.4, 7.2, 1.8], [14, 9.6, 1.5]]
      .map(([zx, zy, r]) => `<circle cx="${zx}" cy="${zy * s}" r="${r}"/>`).join('');
    return `<g transform="translate(${x} ${y})" fill="${f.ink}" opacity="0.85"><path d="${sole}"/>${toes}</g>`;
  };
  const x0 = 120; const step = 96; const n = 4;
  const rows: { y: number, name: string, sym: string, feet: (i: number) => string[] }[] = [
    { y: 70, name: t('auf einem Bein hüpfen', 'hop on one leg'), sym: 't', feet: (i) => [foot(x0 + i * step, 70, true)] },
    { y: 190, name: t('mit beiden Beinen springen', 'jump with both legs'), sym: 'm', feet: (i) => [foot(x0 + i * step, 172, false), foot(x0 + i * step, 208, true)] },
    { y: 310, name: t('gehen', 'walk'), sym: 'g', feet: (i) => [foot(x0 + i * step, 292, false), foot(x0 + i * step + step / 2, 328, true)] },
  ];
  const svg = [`<rect width="520" height="380" fill="${f.paper}"/>`, `<defs>${arrowHead('sp-pf', f.accent)}</defs>`];
  for (const z of rows) {
    svg.push(text([12, z.y - 36], z.name, `${SANS} font-size="15" fill="${f.muted}"`));
    for (let i = 0; i < n; i++) svg.push(...z.feet(i));
    if (z.sym === 'm') svg.push(line([x0 - 40, z.y], [x0 + (n - 1) * step + 40, z.y], `stroke="${f.accent}" stroke-width="2.4"`));
    if (z.sym === 'g') svg.push(line([x0 - 40, z.y], [x0 + (n - 1) * step + step / 2 + 40, z.y], `stroke="${f.accent}" stroke-width="2.4" stroke-dasharray="9 6"`));
    svg.push(text([28, z.y + 7], z.sym, `${SERIF} font-size="24" fill="${f.accent}"`));
  }
  // Translation t in der ersten Zeile, Gleitkomponente t/2 in der dritten
  const arrow = (y: number, x1: number, x2: number, label: string) => line([x1, y], [x2, y], `stroke="${f.accent}" stroke-width="1.8" marker-end="url(#sp-pf)"`)
    + text([(x1 + x2) / 2, y - 7], label, `${SERIF} font-size="18" fill="${f.accent}" text-anchor="middle"`);
  svg.push(arrow(100, x0 - 15, x0 + step - 15, 't'));
  svg.push(arrow(358, x0 - 15, x0 + step / 2 - 15, 't/2'));
  return svg.join('');
}

/**
 * Merkmale nach Conway (Kap. 9) an einem Ornamentmuster: die Tapete der App mit ihren Symmetrieelementen
 * (data-app wie bei einer Abbildung der App, Modus „Muster entwerfen“ mit tap=1; die Elemente zeichnet die Skizze selbst), darüber die Merkmale wie bei Conway:
 * alle Markierungen in einer Farbe (accent2), weil die Motive schon blau sind.
 * data-variante: '4*2' (p4gm), '*x' (cm) oder 'o' (p1).
 */
function conwaySketch(fig: HTMLElement, f: NotesColors) {
  const z = stateOf((fig.dataset.app as string));
  const en = z.entwurf;
  // das Muster des Modus „Muster entwerfen“ als Tapete, mit den Symmetrieelementen darüber (die App sperrt sie bei der Tapete)
  const r = structurePanelB({ ...writtenOut(en), bindungen: false }, f, fixedDetermination(en), z.zoomB, { zelle: false, elemente: true, directionColors: false, monochrome: z.tapete });
  const A = r.view;
  const representative = en.basis[0].p; // Lage des Motivs, dessen Bilder das Muster bilden
  // eine Markierungsfarbe, deutlich verschieden vom Blau der Motive
  const color = f.accent2;
  type Vec2 = import('kristallographie-gemeinsam/js/typen.ts').Vec2;
  const image = (p: Vec2) => A.toImage(p);
  /** Beschriftung mit Halo in Papierfarbe. @param b Bildpunkt */
  const font = (b: Vec2, t: string) => `<text x="${f2(b[0])}" y="${f2(b[1])}" font-family="IBM Plex Sans, sans-serif" font-size="38" font-weight="700" fill="${color}" stroke="${f.paper}" stroke-width="7" paint-order="stroke" text-anchor="middle" dominant-baseline="middle">${t}</text>`;
  /** Ring um einen Punkt mit Beschriftung oben rechts. */
  const ring = (p: Vec2, t: string) => { const b = image(p); return `<circle cx="${f2(b[0])}" cy="${f2(b[1])}" r="16" fill="none" stroke="${color}" stroke-width="3.5"/>${font([b[0] + 30, b[1] - 24], t)}`; };
  /** Punkt (Motiv als Anfang oder Ende eines Wegs). */
  const point = (p: Vec2) => { const b = image(p); return `<circle cx="${f2(b[0])}" cy="${f2(b[1])}" r="7" fill="${color}" stroke="${f.paper}" stroke-width="2"/>`; };
  /** Weg von p nach q (gepunktet). */
  const way = (p: Vec2, q: Vec2) => { const [a, b] = [image(p), image(q)]; return `<line x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="${color}" stroke-width="4" stroke-dasharray="1 8" stroke-linecap="round"/>${point(p)}${point(q)}`; };
  /** Stück einer Spiegellinie hervorgehoben. */
  const mirror = (p: Vec2, q: Vec2) => { const [a, b] = [image(p), image(q)]; return `<line x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="${color}" stroke-width="7" stroke-opacity="0.75" stroke-linecap="round"/>`; };
  /** Beschriftung seitlich der Mitte von p–q, um d Pixel. */
  const sideways = (p: Vec2, q: Vec2, d: number, t: string) => {
    const [a, b] = [image(p), image(q)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return font([(a[0] + b[0]) / 2 - d * (b[1] - a[1]) / l, (a[1] + b[1]) / 2 + d * (b[0] - a[0]) / l], t);
  };
  const g = group(en.gruppe);
  const parts = [r.svg];
  const v = fig.dataset.variante;
  if (v === '4*2') {
    // Kreisel: 4-zähliger Drehpunkt auf keiner Spiegellinie; Kaleidoskop: Ecke zweier Spiegellinien (2-zählig)
    const e = symmetrieElemente(g);
    /** Drehpunkt der Zähligkeit n nahe der Zellmitte. */
    const nearby = (n: number): Vec2 => (e.drehpunkte.filter((d) => d.n === n)
      .sort((a, b) => Math.hypot(a.punkt[0] - 0.5, a.punkt[1] - 0.5) - Math.hypot(b.punkt[0] - 0.5, b.punkt[1] - 0.5)
        || a.punkt[0] - b.punkt[0] || b.punkt[1] - a.punkt[1])[0].punkt as Vec2);
    parts.push(ring(nearby(4), '4'), ring(nearby(2), '*2'));
  } else if (v === '*x') {
    // Kaleidoskop: eine Spiegellinie; Wunder: Weg vom Motiv zu seinem Spiegelbild, der keine Spiegellinie kreuzt
    // Spiegellinien x = n/2 (aus symmetrie.ts); das Motiv in den Streifen 0 < x < ½ bringen (Translation,
    // nötigenfalls Spiegelung an x = ½), dann bleibt sein Bild unter der Gleitspiegelung x = ¼ im selben Streifen
    const gl = (g.alle.find((o) => art(o).art === 'gleit') as import('./symmetrie.ts').Op);
    const sp = symmetrieElemente(g).lines.filter((l) => l.art === 'spiegel' && Math.abs(l.richtung[0]) < 1e-9);
    const x0 = sp.map((l) => l.punkt[0]).filter((x) => x > 0.25).sort((a, b) => a - b)[0];
    const xr = representative[0] - Math.floor(representative[0]);
    const p: Vec2 = [xr > 0.5 ? 1 - xr : xr, representative[1]];
    const q = applyTo(gl, p);
    const s: [Vec2, Vec2] = [[x0, p[1] - 0.9], [x0, p[1] - 0.2]];
    parts.push(mirror(...s), sideways(...s, -26, '*'), way(p, q), sideways(p, q, 26, '×'));
  } else if (v === 'o') {
    // Wanderung: zwei Wege zu verschobenen Kopien, ohne Spiegelung und Drehung
    const p = representative;
    parts.push(way(p, [p[0] + 1, p[1]]), way(p, [p[0], p[1] + 1]), font(image([p[0] + 0.5, p[1] + 0.5]), 'o'));
  }
  return parts.join('');
}

const SKETCHES: Record<string, (fig: HTMLElement, f: NotesColors) => string> = { conway: conwaySketch, kachel: (fig, f) => tile(fig.dataset.variante || 'p1', f), dreieck3m: (fig, f) => triangle3m(f), punktgruppe: (fig, f) => pointGroup((fig.dataset.pg as '2mm' | '4mm' | '6mm'), f), gitter: latticeSketch, zellen: cellsSketch, koord: coordSketch, fuenf: fiveSketch, motive: motifSketch, spuren: trailsSketch,
  // Flussdiagramm (Kap. 8): Grösse aus der Zeichnung
  fluss: (fig, f) => { const r = flowchart(FLOWCHART, KEY_QUESTIONS, f); fig.dataset.viewbox = `0 0 ${r.width} ${r.height}`; return r.svg; } };

function figures() {
  const f = colors();
  for (const fig of elements('figure[data-kind]')) {
    if (fig.dataset.app) appLink(fig, 'index.html');
    const art = (fig.querySelector('.fig-art') as HTMLElement);
    const child = (fig.dataset.kind as string);
    const content = child === 'app' ? appPanel(fig, f) : SKETCHES[child](fig, f);
    art.innerHTML = `<svg viewBox="${fig.dataset.viewbox || '0 0 520 520'}" role="img" aria-label="${fig.dataset.alt || t('Abbildung', 'Figure')}">${content}</svg>`;
    if (child === 'app' && fig.dataset.tafel !== 'b' && !fig.dataset.viewbox) trim((art.firstElementChild as SVGSVGElement));
  }
}

/**
 * Tafel A ist ein Quadrat von 520 px; eine rechteckige oder schiefe Zelle lässt oben und unten
 * viel leeren Rand. Das Skript schneidet das Bild deshalb auf den Inhalt zu (ohne den
 * Hintergrund), mit etwas Rand; der Hintergrund wird mitgezogen.
 */
function trim(svg: SVGSVGElement) {
  const children = ([...svg.children].slice(1) as SVGGraphicsElement[]);
  if (!children.length || !svg.getBBox) return;
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const el of children) {
    let b: DOMRect;
    try { b = el.getBBox(); } catch { continue; }
    if (!b.width && !b.height) continue;
    x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
  }
  if (!Number.isFinite(x0)) return;
  const r = 14;
  x0 = Math.max(0, x0 - r); y0 = Math.max(0, y0 - r); x1 = Math.min(520, x1 + r); y1 = Math.min(520, y1 + r);
  svg.setAttribute('viewBox', `${f2(x0)} ${f2(y0)} ${f2(x1 - x0)} ${f2(y1 - y0)}`);
}

initLanguage();
insertVersion(VERSION);
figures();
sections();
toc();
document.fonts.ready.then(overbars);
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { figures(); overbars(); });
offline();
