// Die 18 Einheiten: ein bis sechs Abschnitte des Skripts mit den Experimenten und Fragen dazu. Nur Daten und
// Zuordnung (ohne DOM); die Ansicht steht in einheit.ts, die Prüfung in tests/einheiten.test.ts.

import { t } from 'kristallographie-gemeinsam/js/language.ts';

export type Unit = { kapitel: number, titel: string, abschnitte: string[] };

export const UNITS: readonly Unit[] = [
  { kapitel: 1, titel: t('Muster, Gitter, Elementarzelle', 'Pattern, lattice, unit cell'), abschnitte: ['muster', 'gitter', 'elementarzelle'] },
  { kapitel: 1, titel: t('Koordinaten, Basis, Gitter und Basis', 'Coordinates, basis, lattice and basis'), abschnitte: ['koordinaten', 'basis', 'basis-gitter'] },
  { kapitel: 2, titel: t('Drehpunkte und Zähligkeit', 'Rotation points and order'), abschnitte: ['drehpunkte', 'zaehligkeit'] },
  { kapitel: 2, titel: t('Kristallsysteme und Zellen', 'Crystal systems and cells'), abschnitte: ['kristallsysteme', 'zentriert', 'konventionell'] },
  { kapitel: 3, titel: t('Punktgruppen in der Ebene', 'Point groups in the plane'), abschnitte: ['punktgruppen-ebene'] },
  { kapitel: 3, titel: t('Gitter und Motiv', 'Lattice and motif'), abschnitte: ['gitter-und-motiv', 'orientierung', 'zellwechsel'] },
  { kapitel: 4, titel: t('Gleitspiegelung und Operationen', 'Glide reflection and operations'), abschnitte: ['gleitung', 'operationen', 'ita-liste'] },
  { kapitel: 4, titel: t('Operationen verknüpfen', 'Composing operations'), abschnitte: ['verknuepfung', 'mehr-elemente'] },
  { kapitel: 5, titel: t('Die 17 Ebenengruppen', 'The 17 plane groups'), abschnitte: ['siebzehn'] },
  { kapitel: 5, titel: t('Symbol, Diagramme, Punktgruppe', 'Symbol, diagrams, point group'), abschnitte: ['symbol', 'diagramme', 'punktgruppe-system'] },
  { kapitel: 6, titel: t('Allgemeine und spezielle Lagen', 'General and special positions'), abschnitte: ['allgemein-speziell', 'wyckoff'] },
  { kapitel: 6, titel: t('Asymmetrische Einheit und ITA-Seite', 'Asymmetric unit and ITA page'), abschnitte: ['asymmetrische-einheit', 'ita-seite'] },
  { kapitel: 6, titel: t('Eine Struktur beschreiben', 'Describing a structure'), abschnitte: ['struktur-beschreiben'] },
  { kapitel: 7, titel: t('Tapeten und Mauerwerk', 'Wallpapers and brickwork'), abschnitte: ['tapetengruppen', 'mauerwerk'] },
  { kapitel: 7, titel: t('Fliesen, Escher, Farbe', 'Tiles, Escher, colour'), abschnitte: ['fliesen', 'escher', 'farbe'] },
  { kapitel: 8, titel: t('Vorgehen beim Bestimmen', 'How to determine a group'), abschnitte: ['vorgehen', 'leitfragen', 'flussdiagramm'] },
  { kapitel: 8, titel: t('Bestimmen üben', 'Practising determination'), abschnitte: ['beispiele', 'fehler', 'ergebnis'] },
  { kapitel: 9, titel: t('Signatur nach Conway', 'Conway signature'), abschnitte: ['merkmale', 'preis', 'siebzehn-signaturen'] },
];

/** Nummer (ab 1) der Einheit mit dem Abschnitt, sonst 0. */
export const unitOfSection = (anchor: string | undefined) => (anchor ? UNITS.findIndex((e) => e.abschnitte.includes(anchor)) + 1 : 0);

/** Erste Einheit eines Kapitels (für Anker, die keine Einheit nennen). */
const firstOfChapter = (chapter: number) => UNITS.findIndex((e) => e.kapitel === chapter) + 1;

/**
 * Einheit eines Experiments: nach dem ersten Abschnitt, auf den seine Schritte verweisen, sonst nach dem Kapitel.
 */
export function unitOfExperiment(x: import('kristallographie-gemeinsam/js/ablauf.ts').Experiment) {
  const steps = 'schritte' in x ? x.schritte : x.make(x.params()[0]);
  for (const s of steps) {
    const n = unitOfSection(s.skript);
    if (n) return n;
  }
  return firstOfChapter(x.kapitel ?? 1);
}

/**
 * Fragen je Einheit (Schlüssel wie im Quiz): handgeschriebene nach ihrem Abschnitt, erzeugte nach dem Abschnitt
 * des Generators.
 */
export function questionsPerUnit(candidates: readonly import('kristallographie-gemeinsam/js/quiz-core.ts').Candidate[]): Map<number, import('kristallographie-gemeinsam/js/quiz-core.ts').Candidate[]> {
  const from_: Map<number, import('kristallographie-gemeinsam/js/quiz-core.ts').Candidate[]> = new Map(UNITS.map((_, i) => [i + 1, []]));
  const generator: Map<string, string | undefined> = new Map();
  for (const k of candidates) {
    let anchor = k.frage?.skript;
    if (k.gen) {
      if (!generator.has(k.gen.id)) generator.set(k.gen.id, k.gen.make((k.param as string), k.stufe).skript);
      anchor = generator.get(k.gen.id);
    }
    from_.get(unitOfSection(anchor) || firstOfChapter(k.kapitel))?.push(k);
  }
  return from_;
}
