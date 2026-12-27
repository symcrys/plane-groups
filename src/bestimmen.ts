// Bestimmung der Ebenengruppe eines Musters mit Leitfragen: Flussdiagramm nach Brian Sanderson, wie bei
// Hoffmann, Faszination Kristalle und Symmetrie (2016), Abschn. 4.2, Abb. 4.14 und S. 139 (fünf Leitfragen).
// Datendatei nach Leitfaden Abschn. 9: nur Literale. Gezeichnet in src/skizzen.ts (flussdiagramm), genutzt im
// Skript (Kap. 8) und später in der geführten Bestimmung (#38). tests/bestimmen.test.ts prüft das Diagramm
// gegen die Symmetrieelemente, die src/symmetrie.ts für alle 17 Gruppen berechnet.

import { t } from 'kristallographie-gemeinsam/js/language.ts';

/** Schlüssel einer Leitfrage. */
export type KeyQuestion = 'n' | 'm' | 'g' | 'nichtAuf' | 'auf';
/**
 * Knoten des Flussdiagramms: eine Frage mit Ja/Nein-Zweigen, die Frage nach der höchsten Zähligkeit mit
 * Zweigen je Zähligkeit, oder ein Blatt (Symbol der Ebenengruppe).
 */
export type Node = string | { frage: 'n', zweige: Record<'6' | '4' | '3' | '2' | '1', Node> } | { frage: Exclude<KeyQuestion, 'n'>, ja: Node, nein: Node };

/** Die Leitfragen: lang für den Text, kurz für das Diagramm (Zeilen getrennt durch \n). */
export const KEY_QUESTIONS: Record<KeyQuestion, { lang: string, short: string }> = {
  n: { lang: t('Welche Zähligkeit hat der Drehpunkt höchster Zähligkeit (1, wenn es keinen gibt)?', 'What is the order of the rotation point of highest order (1 if there is none)?'), short: t('höchste\nZähligkeit?', 'highest\norder?') },
  m: { lang: t('Gibt es eine Spiegellinie?', 'Is there a mirror line?'), short: t('Spiegellinie?', 'Mirror line?') },
  g: { lang: t('Gibt es eine Gleitspiegellinie?', 'Is there a glide line?'), short: t('Gleitspiegel-\nlinie?', 'Glide\nline?') },
  nichtAuf: { lang: t('Gibt es einen Drehpunkt, der auf keiner Spiegellinie liegt?', 'Is there a rotation point that lies on no mirror line?'), short: t('Drehpunkt\nnicht auf m?', 'Rotation point\nnot on m?') },
  auf: { lang: t('Gibt es einen Drehpunkt, der auf einer Spiegellinie liegt?', 'Is there a rotation point that lies on a mirror line?'), short: t('Drehpunkt\nauf m?', 'Rotation point\non m?') },
};

/** Das Flussdiagramm: zuerst die höchste Zähligkeit, dann je Zweig die übrigen Fragen. */
export const FLOWCHART: Node = {
  frage: 'n',
  zweige: {
    6: { frage: 'm', ja: 'p6mm', nein: 'p6' },
    4: { frage: 'm', ja: { frage: 'nichtAuf', ja: 'p4gm', nein: 'p4mm' }, nein: 'p4' },
    3: { frage: 'm', ja: { frage: 'nichtAuf', ja: 'p31m', nein: 'p3m1' }, nein: 'p3' },
    2: {
      frage: 'm',
      ja: { frage: 'g', ja: { frage: 'auf', ja: 'c2mm', nein: 'p2mg' }, nein: 'p2mm' },
      nein: { frage: 'g', ja: 'p2gg', nein: 'p2' },
    },
    1: {
      frage: 'm',
      ja: { frage: 'g', ja: 'cm', nein: 'pm' },
      nein: { frage: 'g', ja: 'pg', nein: 'p1' },
    },
  },
};
