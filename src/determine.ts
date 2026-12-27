// Bestimmung der Ebenengruppe eines Musters mit Leitfragen: Flussdiagramm nach Brian Sanderson, wie bei
// Hoffmann, Faszination Kristalle und Symmetrie (2016), Abschn. 4.2, Abb. 4.14 und S. 139 (fünf Leitfragen).
// Datendatei nach Leitfaden Abschn. 9: nur Literale. Gezeichnet in src/sketches.ts (flussdiagramm), genutzt im
// Skript (Kap. 8) und später in der geführten Bestimmung (#38). tests/determine.test.ts prüft das Diagramm
// gegen die Symmetrieelemente, die src/symmetry.ts für alle 17 Gruppen berechnet.

import { t } from 'crystallography-shared/js/language.ts';

/** Schlüssel einer Leitfrage. */
export type KeyQuestion = 'n' | 'm' | 'g' | 'notOn' | 'on';
/**
 * Knoten des Flussdiagramms: eine Frage mit Ja/Nein-Zweigen, die Frage nach der höchsten Zähligkeit mit
 * Zweigen je Zähligkeit, oder ein Blatt (Symbol der Ebenengruppe).
 */
export type Node = string | { question: 'n', branches: Record<'6' | '4' | '3' | '2' | '1', Node> } | { question: Exclude<KeyQuestion, 'n'>, yes: Node, no: Node };

/** Die Leitfragen: lang für den Text, kurz für das Diagramm (Zeilen getrennt durch \n). */
export const KEY_QUESTIONS: Record<KeyQuestion, { lang: string, short: string }> = {
  n: { lang: t('Welche Zähligkeit hat der Drehpunkt höchster Zähligkeit (1, wenn es keinen gibt)?', 'What is the order of the rotation point of highest order (1 if there is none)?'), short: t('höchste\nZähligkeit?', 'highest\norder?') },
  m: { lang: t('Gibt es eine Spiegellinie?', 'Is there a mirror line?'), short: t('Spiegellinie?', 'Mirror line?') },
  g: { lang: t('Gibt es eine Gleitspiegellinie?', 'Is there a glide line?'), short: t('Gleitspiegel-\nlinie?', 'Glide\nline?') },
  notOn: { lang: t('Gibt es einen Drehpunkt, der auf keiner Spiegellinie liegt?', 'Is there a rotation point that lies on no mirror line?'), short: t('Drehpunkt\nnicht auf m?', 'Rotation point\nnot on m?') },
  on: { lang: t('Gibt es einen Drehpunkt, der auf einer Spiegellinie liegt?', 'Is there a rotation point that lies on a mirror line?'), short: t('Drehpunkt\nauf m?', 'Rotation point\non m?') },
};

/** Das Flussdiagramm: zuerst die höchste Zähligkeit, dann je Zweig die übrigen Fragen. */
export const FLOWCHART: Node = {
  question: 'n',
  branches: {
    6: { question: 'm', yes: 'p6mm', no: 'p6' },
    4: { question: 'm', yes: { question: 'notOn', yes: 'p4gm', no: 'p4mm' }, no: 'p4' },
    3: { question: 'm', yes: { question: 'notOn', yes: 'p31m', no: 'p3m1' }, no: 'p3' },
    2: {
      question: 'm',
      yes: { question: 'g', yes: { question: 'on', yes: 'c2mm', no: 'p2mg' }, no: 'p2mm' },
      no: { question: 'g', yes: 'p2gg', no: 'p2' },
    },
    1: {
      question: 'm',
      yes: { question: 'g', yes: 'cm', no: 'pm' },
      no: { question: 'g', yes: 'pg', no: 'p1' },
    },
  },
};
