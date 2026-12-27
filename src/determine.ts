// Determination of the plane group of a pattern with key questions: flowchart after Brian Sanderson, as in Hoffmann,
// Faszination Kristalle und Symmetrie (2016), section 4.2, Fig. 4.14 and p. 139 (five key questions). Data file
// according to shared guide §9: only literals. Drawn in src/sketches.ts (flowchart), used in the notes (ch. 8) and
// later in the guided determination (#38). tests/determine.test.ts checks the diagram against the symmetry elements
// that src/symmetry.ts calculates for all 17 groups.

import { t } from 'crystallography-shared/js/language.ts';

/** Key of a key question. */
export type KeyQuestion = 'n' | 'm' | 'g' | 'notOn' | 'on';
/**
 * Node of the flowchart: a question with yes/no branches, the question for the highest order with branches per order,
 * or a leaf (symbol of the plane group).
 */
export type Node = string | { question: 'n', branches: Record<'6' | '4' | '3' | '2' | '1', Node> } | { question: Exclude<KeyQuestion, 'n'>, yes: Node, no: Node };

/** The key questions: long for the text, short for the diagram (lines separated by \n). */
export const KEY_QUESTIONS: Record<KeyQuestion, { lang: string, short: string }> = {
  n: { lang: t('Welche Zähligkeit hat der Drehpunkt höchster Zähligkeit (1, wenn es keinen gibt)?', 'What is the order of the rotation point of highest order (1 if there is none)?'), short: t('höchste\nZähligkeit?', 'highest\norder?') },
  m: { lang: t('Gibt es eine Spiegellinie?', 'Is there a mirror line?'), short: t('Spiegellinie?', 'Mirror line?') },
  g: { lang: t('Gibt es eine Gleitspiegellinie?', 'Is there a glide line?'), short: t('Gleitspiegel-\nlinie?', 'Glide\nline?') },
  notOn: { lang: t('Gibt es einen Drehpunkt, der auf keiner Spiegellinie liegt?', 'Is there a rotation point that lies on no mirror line?'), short: t('Drehpunkt\nnicht auf m?', 'Rotation point\nnot on m?') },
  on: { lang: t('Gibt es einen Drehpunkt, der auf einer Spiegellinie liegt?', 'Is there a rotation point that lies on a mirror line?'), short: t('Drehpunkt\nauf m?', 'Rotation point\non m?') },
};

/** The flowchart: first the highest order, then in each branch the remaining questions. */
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
