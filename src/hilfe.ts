// Hilfeseite: Inhalt aus src/hilfe-daten.ts, Aufbau aus pakete/gemeinsam/js/hilfe-seite.ts, Inhaltsverzeichnis
// und Querstriche wie im Skript (pakete/gemeinsam/js/skript-kern.ts).

import { initLanguage } from 'kristallographie-gemeinsam/js/language.ts';
import { hilfeSeite } from 'kristallographie-gemeinsam/js/hilfe-seite.ts';
import { inhaltsverzeichnis } from 'kristallographie-gemeinsam/js/skript-kern.ts';
import { versionEintragen, $ } from 'kristallographie-gemeinsam/js/seite.ts';
import { HILFE } from './hilfe-daten.ts';
import { VERSION } from './version.ts';

initLanguage();
versionEintragen(VERSION);
hilfeSeite($('hilfe'), HILFE, $('hilfe-inhalt'));
inhaltsverzeichnis();
