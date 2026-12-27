// Bilder des Quiz aus dem Code der App: eine Bildangabe ist eine Link-Adresse der App („#m=eg&g=p4mm“,
// Tafel A) oder dieselbe mit „B“ davor („B#m=eg&g=p4mm“, Tafel B, das Muster). „@1.8“ am Ende setzt
// die Grösse der Symbole fest („#m=eg&g=p4mm&obj=0@1.8“). Skizzen aus dem Skript, die es in der App
// nicht gibt, heissen „skizze:…“ (SKIZZEN). Die Seite (quiz.ts) und der Moodle-Export
// (tools/moodle-export.ts) zeichnen damit dieselben Bilder.

import { startState, applyHash } from './zustand.ts';
import { panelA, panelB } from './zeichnung.ts';
import { structurePanelA, structurePanelB, fixedDetermination } from './struktur.ts';
import { writtenOut } from './bahnen.ts';
import { triangle3m, pointGroup, tile } from './skizzen.ts';

import type { Colors } from './zeichnung.ts';
import type { ImageOptions } from 'kristallographie-gemeinsam/js/quiz-core.ts';

/** Skizzen aus dem Skript (viewBox 520 × 400, Kachel 520 × 520): Zeichnung, Höhe ihrer Mitte und Vergrösserung (Standard K_SKIZZE); im Quizbild mittig. */
const SKETCHES: Record<string, [(f: Colors) => string, number, number?]> = {
  '3m': [triangle3m, 190],
  '2mm': [(f) => pointGroup('2mm', f), 200],
  '4mm': [(f) => pointGroup('4mm', f), 200],
  '6mm': [(f) => pointGroup('6mm', f), 200],
  'kachel-p2': [(f) => tile('p2', f, false), 260, 1],
};

/** Farben aus CSS-Variablen ({ paper: '#fff', …, dir1, dir2, dir3, fc0 … fc5 }) in der Form der Tafeln. */
export const colorsOff = (v: Record<string, string>): Colors & { fc: string[] } => ({
  paper: v.paper, ink: v.ink, muted: v.muted, line: v.line, accent: v.accent, accent2: v.accent2,
  upper: v.upper, crystal: v.crystal, dir: [v.dir1, v.dir2, v.dir3], fc3: v.fc3, fc4: v.fc4,
  fc: [0, 1, 2, 3, 4, 5].map((i) => v[`fc${i}`]),
});

/** Grösse der Symbole: Fragebild Tafel A, Antwortbild Tafel A, Muster (Tafel B, auch Fähnchen), Skizzen. In Tafel A folgt das Fähnchen dem Gitter (objektMassstab in zeichnung.ts). */
export const K_QUESTION = 1.8;
export const K_ANSWER = 2;
export const K_PATTERN = 1.15;
const K_SKETCH = 1.25;

/**
 * Bildangabe → { tafel: 'a' | 'b', hash, k } oder { skizze } (k: Grösse der Symbole oder null).
 */
export function decompose(spec: string): { sketch: string, hash: string, tafel?: undefined, k?: undefined } | { tafel: 'a' | 'b', hash: string, k: number | null, sketch?: undefined } {
  if (spec.startsWith('skizze:')) return { sketch: spec.slice(7), hash: '' };
  const [rest, large] = spec.split('@');
  const b = rest.startsWith('B#');
  return { tafel: b ? 'b' : 'a', hash: b ? rest.slice(1) : rest, k: large ? Number(large) : null };
}

/** Gibt es die Skizze? */
export const isSketch = (name: string) => Object.hasOwn(SKETCHES, name);

/** Link-Adresse der App zu einer Bildangabe (für „In der App öffnen“; leer bei Skizzen). */
export const appUrl = (spec: string) => decompose(spec).hash;

/**
 * Inhalt eines SVG (viewBox 0 0 520 520) zu einer Bildangabe. opt.klein: Antwortbild, Symbole grösser.
 * Gibt null zurück, wenn die Link-Adresse keinen Modus enthält.
 */
export function imageContent(spec: string, f: Colors, opt: ImageOptions = {}): string | null {
  const { tafel: panel, hash, k: large, sketch } = decompose(spec);
  if (sketch) {
    if (!isSketch(sketch)) return null;
    const [drawIt, centre, k = K_SKETCH] = SKETCHES[sketch];
    return `<rect width="520" height="520" fill="${f.paper}"/><g transform="translate(260 260) scale(${k}) translate(-260 -${centre})">${drawIt(f)}</g>`;
  }
  const z = startState();
  if (!applyHash(z, hash)) return null;
  if (z.modus === 'struktur') {
    const st = z.struktur;
    const a = structurePanelA(st, { elemente: st.elemente, zelle: st.zelle, ae: st.ae, bindungen: st.bindungen, farben: false, k: large ?? K_QUESTION }, f);
    return panel === 'b' ? structurePanelB(st, f, a.ergebnis, z.zoomB).svg : a.svg;
  }
  if (z.modus === 'entwurf') {
    const st = { ...writtenOut(z.entwurf), bindungen: false }; // die Bahnen der Vertreter ausgeschrieben, wie in der App
    const r = fixedDetermination(z.entwurf);
    const a = structurePanelA(st, { elemente: z.entwurf.elemente, zelle: true, ae: z.entwurf.ae, bindungen: false, farben: false, k: large ?? K_QUESTION }, f, null, null, r);
    return panel === 'b' ? structurePanelB(st, f, r, z.zoomB, { zelle: !z.tapete, monochrome: z.tapete, directionColors: z.farben, fuell: z.aeFuell }).svg : a.svg;
  }
  // Tafel A: Symbole in allen Fragebildern gleich gross (K_FRAGE), in Antwortbildern grösser; das Fähnchen
  // im selben Verhältnis zur Zelle wie in der App. Tafel B (Muster): eigene, kleinere Grösse für Symbole
  // und Fähnchen, damit sich die Fähnchen nicht überdecken
  if (panel === 'b') return panelB(z.gruppe, z, f, { k: large ?? K_PATTERN }).svg;
  return panelA(z.gruppe, z, f, { k: large ?? (opt.small ? K_ANSWER : K_QUESTION) }).svg;
}
