// Help page: content from src/help-data.ts, structure from @symcrys/app-kit js/help-page, table of contents and
// overbars as in the notes (@symcrys/app-kit js/notes-core).

import { initLanguage } from '@symcrys/app-kit/js/language.js';
import { initPortalLink } from '@symcrys/app-kit/js/portal.js';
import { initPhone } from '@symcrys/app-kit/js/phone.js';
import { initTheme } from '@symcrys/app-kit/js/theme.js';
import { helpPage } from '@symcrys/app-kit/js/help-page.js';
import { toc } from '@symcrys/app-kit/js/notes-core.js';
import { insertVersion, $ } from '@symcrys/app-kit/js/page.js';
import { HELP } from './help-data.ts';
import { phoneHelp } from './phone-scope.ts';
import { VERSION } from './version.ts';

initLanguage();
initPortalLink();
initTheme();
const phone = initPhone();
insertVersion(VERSION);
helpPage($('help'), phone ? phoneHelp(HELP) : HELP, $('help-content'));
toc();
