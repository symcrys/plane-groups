// Die 18 Einheiten: ein bis sechs Abschnitte des Skripts mit den Experimenten und Fragen dazu. Nur Daten und
// Zuordnung (ohne DOM); die Ansicht steht in einheit.ts, die Prüfung in tests/einheiten.test.ts.

export type Einheit = { kapitel: number, titel: string, abschnitte: string[] };

export const EINHEITEN: readonly Einheit[] = [
  { kapitel: 1, titel: 'Muster, Gitter, Elementarzelle', abschnitte: ['muster', 'gitter', 'elementarzelle'] },
  { kapitel: 1, titel: 'Koordinaten, Basis, Gitter und Basis', abschnitte: ['koordinaten', 'basis', 'basis-gitter'] },
  { kapitel: 2, titel: 'Drehpunkte und Zähligkeit', abschnitte: ['drehpunkte', 'zaehligkeit'] },
  { kapitel: 2, titel: 'Kristallsysteme und Zellen', abschnitte: ['kristallsysteme', 'zentriert', 'konventionell'] },
  { kapitel: 3, titel: 'Punktgruppen in der Ebene', abschnitte: ['punktgruppen-ebene'] },
  { kapitel: 3, titel: 'Gitter und Motiv', abschnitte: ['gitter-und-motiv', 'orientierung', 'zellwechsel'] },
  { kapitel: 4, titel: 'Gleitspiegelung und Operationen', abschnitte: ['gleitung', 'operationen', 'ita-liste'] },
  { kapitel: 4, titel: 'Operationen verknüpfen', abschnitte: ['verknuepfung', 'mehr-elemente'] },
  { kapitel: 5, titel: 'Die 17 Ebenengruppen', abschnitte: ['siebzehn'] },
  { kapitel: 5, titel: 'Symbol, Diagramme, Punktgruppe', abschnitte: ['symbol', 'diagramme', 'punktgruppe-system'] },
  { kapitel: 6, titel: 'Allgemeine und spezielle Lagen', abschnitte: ['allgemein-speziell', 'wyckoff'] },
  { kapitel: 6, titel: 'Asymmetrische Einheit und ITA-Seite', abschnitte: ['asymmetrische-einheit', 'ita-seite'] },
  { kapitel: 6, titel: 'Eine Struktur beschreiben', abschnitte: ['struktur-beschreiben'] },
  { kapitel: 7, titel: 'Tapeten und Mauerwerk', abschnitte: ['tapetengruppen', 'mauerwerk'] },
  { kapitel: 7, titel: 'Fliesen, Escher, Farbe', abschnitte: ['fliesen', 'escher', 'farbe'] },
  { kapitel: 8, titel: 'Vorgehen beim Bestimmen', abschnitte: ['vorgehen', 'leitfragen', 'flussdiagramm'] },
  { kapitel: 8, titel: 'Bestimmen üben', abschnitte: ['beispiele', 'fehler', 'ergebnis'] },
  { kapitel: 9, titel: 'Signatur nach Conway', abschnitte: ['merkmale', 'preis', 'siebzehn-signaturen'] },
];

/** Nummer (ab 1) der Einheit mit dem Abschnitt, sonst 0. */
export const einheitVonAbschnitt = (anker: string | undefined) => (anker ? EINHEITEN.findIndex((e) => e.abschnitte.includes(anker)) + 1 : 0);

/** Erste Einheit eines Kapitels (für Anker, die keine Einheit nennen). */
const ersteDesKapitels = (kapitel: number) => EINHEITEN.findIndex((e) => e.kapitel === kapitel) + 1;

/**
 * Einheit eines Experiments: nach dem ersten Abschnitt, auf den seine Schritte verweisen, sonst nach dem Kapitel.
 */
export function einheitVonExperiment(x: import('kristallographie-gemeinsam/js/ablauf.ts').Experiment) {
  const schritte = 'schritte' in x ? x.schritte : x.make(x.params()[0]);
  for (const s of schritte) {
    const n = einheitVonAbschnitt(s.skript);
    if (n) return n;
  }
  return ersteDesKapitels(x.kapitel ?? 1);
}

/**
 * Fragen je Einheit (Schlüssel wie im Quiz): handgeschriebene nach ihrem Abschnitt, erzeugte nach dem Abschnitt
 * des Generators.
 */
export function fragenJeEinheit(kandidaten: readonly import('kristallographie-gemeinsam/js/quiz-core.ts').Kandidat[]): Map<number, import('kristallographie-gemeinsam/js/quiz-core.ts').Kandidat[]> {
  const aus: Map<number, import('kristallographie-gemeinsam/js/quiz-core.ts').Kandidat[]> = new Map(EINHEITEN.map((_, i) => [i + 1, []]));
  const generator: Map<string, string | undefined> = new Map();
  for (const k of kandidaten) {
    let anker = k.frage?.skript;
    if (k.gen) {
      if (!generator.has(k.gen.id)) generator.set(k.gen.id, k.gen.make((k.param as string), k.stufe).skript);
      anker = generator.get(k.gen.id);
    }
    aus.get(einheitVonAbschnitt(anker) || ersteDesKapitels(k.kapitel))?.push(k);
  }
  return aus;
}
