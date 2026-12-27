// Hilfeseite: Inhalt aus src/hilfe-daten.ts, Aufbau aus pakete/gemeinsam/js/hilfe-seite.ts, Inhaltsverzeichnis
// und Querstriche wie im Skript (pakete/gemeinsam/js/skript-kern.ts).

import { initLanguage } from 'kristallographie-gemeinsam/js/language.ts';
import { helpPage } from 'kristallographie-gemeinsam/js/hilfe-seite.ts';
import { toc } from 'kristallographie-gemeinsam/js/skript-kern.ts';
import { insertVersion, $ } from 'kristallographie-gemeinsam/js/seite.ts';
import { HELP } from './hilfe-daten.ts';
import { VERSION } from './version.ts';

initLanguage();
insertVersion(VERSION);
helpPage($('hilfe'), HELP, $('hilfe-inhalt'));
toc();
