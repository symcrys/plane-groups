// Hilfeseite: Inhalt aus src/help-data.ts, Aufbau aus packages/shared/js/help-page.ts, Inhaltsverzeichnis
// und Querstriche wie im Skript (packages/shared/js/notes-core.ts).

import { initLanguage } from 'crystallography-shared/js/language.ts';
import { helpPage } from 'crystallography-shared/js/help-page.ts';
import { toc } from 'crystallography-shared/js/notes-core.ts';
import { insertVersion, $ } from 'crystallography-shared/js/page.ts';
import { HELP } from './help-data.ts';
import { VERSION } from './version.ts';

initLanguage();
insertVersion(VERSION);
helpPage($('hilfe'), HELP, $('hilfe-inhalt'));
toc();
