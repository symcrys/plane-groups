// PDF versions of the notes (A4), English from notes.html and German from notes.de.html; the work is done by
// packages/shared/tools/notes-pdf.ts.
//
//   node tools/notes-pdf.ts [output file] [--base https://…/]     (after npm run build: reads the built page)
//
// Output without argument dist/notes.pdf; the German version beside it with the ending .de.pdf. Needs Playwright with
// Chromium (npm install --no-save playwright && npx playwright install chromium); with CHROMIUM_PATH=<path> an existing
// Chromium.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { notesPDF } from 'crystallography-shared/tools/notes-pdf.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const bi = args.indexOf('--base');
const BASE = bi >= 0 ? args.splice(bi, 2)[1] : 'https://manganite.github.io/plane-groups/';
const OUT = args[0] || join(ROOT, 'dist/notes.pdf');
const VERSION = (readFileSync(join(ROOT, 'src/version.ts'), 'utf8').match(/VERSION = '([^']+)'/) as RegExpMatchArray)[1];

const EDITIONS = [
  // ?lang= fixes the language; otherwise the page redirects to the version of the stored language
  { page: 'notes.html?lang=en', out: OUT, title: 'Symmetry in the Plane' },
  { page: 'notes.de.html?lang=de', out: OUT.replace(/(\.pdf)?$/, '.de.pdf'), title: 'Symmetrie in der Ebene' },
];

for (const { page, out, title: title } of EDITIONS) {
  const { count: count, error: error } = await notesPDF({
    root: join(ROOT, 'dist'), out, base: BASE, title: title, page, version: VERSION,
    // prepare: async (page) => { … bring interactive figures into a fixed state … },
    interactive: [],
  }).catch((e) => { console.error(e); process.exit(1); });
  console.log(`${out}: notes ${VERSION}, ${count} figures as image`);
  if (error.length) {
    console.error('errors on the page:\n' + error.join('\n'));
    process.exit(1);
  }
}
