// Daten der Hilfeseite (Leitfaden Abschn. 5.3): Zweck, Modi, Bedienkonzepte, Bereiche zum Nachschlagen, Anleitungen
// (Erste Schritte und weitere), Experimente, typische Fragen. Texte in src/hilfe-anleitung.ts und src/hilfetexte.ts,
// erzeugte Experimente in src/experimente.ts, gemeinsame Texte und Mechanik in pakete/gemeinsam/js/hilfe-gemeinsam.ts und
// hilfe-seite.ts. Bilder: npm run hilfe-bilder (schreibt public/hilfe/, deutsch public/hilfe/de/), geprüft in tests/common.test.ts.

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { ERSTE_SCHRITTE, ABLAEUFE } from './hilfetexte.ts';
import { ZWECK, MODI_ZWECK, KONZEPTE, BEREICHE, ANLEITUNGEN, FRAGEN, ERGAENZUNGEN } from './hilfe-anleitung.ts';
import { ERZEUGTE } from './experimente.ts';
import { KAPITEL } from './quiz-kapitel.ts';

import type { HilfeDaten } from 'kristallographie-gemeinsam/js/hilfe-seite.ts';
import type { Experiment } from 'kristallographie-gemeinsam/js/ablauf.ts';

/** Lage der erzeugten Aufgaben zur Zähligkeit: direkt nach „Allgemeine und spezielle Lage“ (Reihenfolge des Skripts). */
const nachLage = ABLAEUFE.findIndex((x) => x.id === 'lage') + 1;

/** Alle Experimente in der Reihenfolge der Liste (App und Hilfeseite). */
export const EXPERIMENTE: Experiment[] = [...ABLAEUFE.slice(0, nachLage), ...ERZEUGTE, ...ABLAEUFE.slice(nachLage)];

/** Modi: Kennung wie `z.modus`, Name wie auf dem Tab, Link-Adresse, die ihn wählt. */
export const HILFE: HilfeDaten = {
  zweck: ZWECK,
  modi: [
    { id: 'eg', name: t('Ebenengruppen', 'Plane groups'), hash: '#m=eg', zweck: MODI_ZWECK.eg },
    { id: 'struktur', name: t('Gitter und Basis', 'Lattice and basis'), hash: '#m=struktur', zweck: MODI_ZWECK.struktur },
    { id: 'entwurf', name: t('Muster entwerfen', 'Design a pattern'), hash: '#m=entwurf', zweck: MODI_ZWECK.entwurf },
  ],
  ueberblick: {
    id: 'aufbau', titel: t('Aufbau der App', 'Layout of the app'), ausschnitt: 'body',
    eintraege: [
      { zeige: 'header.kopf', name: t('Kopfzeile', 'Header'), text: t('Skript, Quiz, „Üben“, „Teilen“ und die Hilfe („?“).', 'Notes, quiz, “Practise”, “Share” and help (“?”).') },
      { zeige: '.leisten', name: t('Leisten oben', 'Bars at the top'), text: t('Modus, Anzeigen, Menüs und die Wahl der Gruppe bzw. Vorgabe.', 'Mode, what is shown, menus and the choice of group or preset.') },
      { zeige: '#inhalt .p-a', name: t('Linke Zeichnung', 'Left drawing'), text: t('Eine Elementarzelle; hier bedient man.', 'One unit cell; this is where you work.') },
      { zeige: '#inhalt .p-b', name: t('Muster', 'Pattern'), text: t('Ausschnitt des Musters, das daraus entsteht.', 'Part of the pattern that results from it.') },
      { zeige: '#inhalt .karten', name: t('Operationen und Lagen', 'Operations and positions'), text: t('Unter den Zeichnungen; in den anderen Modi stehen dort Werkzeuge, Basis und Gitter.', 'Below the drawings; in the other modes, tools, basis and lattice are there.') },
      { zeige: '#info', name: t('Kenndaten', 'Key data'), text: t('Was die Darstellung zeigt, wie eine Seite der International Tables.', 'What the view shows, like a page of the International Tables.') },
    ],
  },
  konzepte: KONZEPTE,
  bereiche: BEREICHE,
  ersteSchritte: ERSTE_SCHRITTE,
  anleitungen: ANLEITUNGEN,
  experimente: EXPERIMENTE,
  fragen: FRAGEN,
  ergaenzungen: ERGAENZUNGEN,
  bilder: t('hilfe/de/', 'hilfe/'),
  repo: 'manganite/plane-groups',
  kapitel: KAPITEL,
};
