// Help page: content from src/help-data.ts, structure from packages/shared/js/help-page.ts, table of contents and
// overbars as in the notes (packages/shared/js/notes-core.ts).

import { initLanguage } from 'crystallography-shared/js/language.ts';
import { initPhone } from 'crystallography-shared/js/phone.ts';
import { initTheme } from 'crystallography-shared/js/theme.ts';
import { helpPage } from 'crystallography-shared/js/help-page.ts';
import { toc } from 'crystallography-shared/js/notes-core.ts';
import { insertVersion, $ } from 'crystallography-shared/js/page.ts';
import { HELP } from './help-data.ts';
import { phoneHelp } from './phone-scope.ts';
import { VERSION } from './version.ts';

initLanguage();
initTheme();
const phone = initPhone();
insertVersion(VERSION);
helpPage($('help'), phone ? phoneHelp(HELP) : HELP, $('help-content'));
toc();
