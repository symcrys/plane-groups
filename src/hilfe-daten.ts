// Daten der Hilfeseite (Leitfaden Abschn. 5.3): Zweck, Modi, Bedienkonzepte, Bereiche zum Nachschlagen, Anleitungen
// (Erste Schritte und weitere), Experimente, typische Fragen. Texte in src/hilfe-anleitung.ts und src/hilfetexte.ts,
// erzeugte Experimente in src/experimente.ts, gemeinsame Texte und Mechanik in pakete/gemeinsam/js/hilfe-gemeinsam.ts und
// hilfe-seite.ts. Bilder: npm run hilfe-bilder (schreibt public/hilfe/, deutsch public/hilfe/de/), geprüft in tests/common.test.ts.

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { FIRST_STEPS, WALKTHROUGHS } from './hilfetexte.ts';
import { PURPOSE, MODE_PURPOSE, CONCEPTS, AREAS, GUIDES, QUESTIONS, ADDENDA } from './hilfe-anleitung.ts';
import { GENERATED } from './experimente.ts';
import { CHAPTERS } from './quiz-kapitel.ts';

import type { HelpData } from 'kristallographie-gemeinsam/js/hilfe-seite.ts';
import type { Experiment } from 'kristallographie-gemeinsam/js/ablauf.ts';

/** Lage der erzeugten Aufgaben zur Zähligkeit: direkt nach „Allgemeine und spezielle Lage“ (Reihenfolge des Skripts). */
const byPosition = WALKTHROUGHS.findIndex((x) => x.id === 'lage') + 1;

/** Alle Experimente in der Reihenfolge der Liste (App und Hilfeseite). */
export const EXPERIMENTS: Experiment[] = [...WALKTHROUGHS.slice(0, byPosition), ...GENERATED, ...WALKTHROUGHS.slice(byPosition)];

/** Modi: Kennung wie `z.modus`, Name wie auf dem Tab, Link-Adresse, die ihn wählt. */
export const HELP: HelpData = {
  purpose: PURPOSE,
  modi: [
    { id: 'eg', name: t('Ebenengruppen', 'Plane groups'), hash: '#m=eg', purpose: MODE_PURPOSE.eg },
    { id: 'struktur', name: t('Gitter und Basis', 'Lattice and basis'), hash: '#m=struktur', purpose: MODE_PURPOSE.struktur },
    { id: 'entwurf', name: t('Muster entwerfen', 'Design a pattern'), hash: '#m=entwurf', purpose: MODE_PURPOSE.entwurf },
  ],
  ueberblick: {
    id: 'aufbau', titel: t('Aufbau der App', 'Layout of the app'), ausschnitt: 'body',
    entryList: [
      { showIt: 'header.kopf', name: t('Kopfzeile', 'Header'), text: t('Skript, Quiz, „Üben“, „Teilen“ und die Hilfe („?“).', 'Notes, quiz, “Practise”, “Share” and help (“?”).') },
      { showIt: '.leisten', name: t('Leisten oben', 'Bars at the top'), text: t('Modus, Anzeigen, Menüs und die Wahl der Gruppe bzw. Vorgabe.', 'Mode, what is shown, menus and the choice of group or preset.') },
      { showIt: '#inhalt .p-a', name: t('Linke Zeichnung', 'Left drawing'), text: t('Eine Elementarzelle; hier bedient man.', 'One unit cell; this is where you work.') },
      { showIt: '#inhalt .p-b', name: t('Muster', 'Pattern'), text: t('Ausschnitt des Musters, das daraus entsteht.', 'Part of the pattern that results from it.') },
      { showIt: '#inhalt .karten', name: t('Operationen und Lagen', 'Operations and positions'), text: t('Unter den Zeichnungen; in den anderen Modi stehen dort Werkzeuge, Basis und Gitter.', 'Below the drawings; in the other modes, tools, basis and lattice are there.') },
      { showIt: '#info', name: t('Kenndaten', 'Key data'), text: t('Was die Darstellung zeigt, wie eine Seite der International Tables.', 'What the view shows, like a page of the International Tables.') },
    ],
  },
  konzepte: CONCEPTS,
  areas: AREAS,
  firstStepsList: FIRST_STEPS,
  guides: GUIDES,
  experimente: EXPERIMENTS,
  fragen: QUESTIONS,
  addenda: ADDENDA,
  images: t('hilfe/de/', 'hilfe/'),
  repo: 'symcrys/plane-groups',
  kapitel: CHAPTERS,
};
