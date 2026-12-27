// PDF-Fassungen des Skripts (A4), englisch aus notes.html und deutsch aus notes.de.html; die Arbeit macht
// packages/shared/tools/notes-pdf.ts.
//
//   node tools/notes-pdf.ts [Ausgabedatei] [--base https://…/]     (nach npm run build: liest die gebaute Seite)
//
// Ausgabe ohne Angabe dist/notes.pdf; die deutsche Fassung daneben mit der Endung .de.pdf.
// Braucht Playwright mit Chromium (npm install --no-save playwright && npx playwright install chromium); mit
// CHROMIUM_PFAD=<Pfad> ein vorhandener Chromium.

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
  // ?lang= legt die Sprache fest; sonst leitet die Seite auf die Fassung der gespeicherten Sprache um
  { page: 'notes.html?lang=en', out: OUT, titel: 'Symmetry in the Plane' },
  { page: 'notes.de.html?lang=de', out: OUT.replace(/(\.pdf)?$/, '.de.pdf'), titel: 'Symmetrie in der Ebene' },
];

for (const { page, out, titel: title } of EDITIONS) {
  const { anzahl: count, fehler: error } = await notesPDF({
    root: join(ROOT, 'dist'), out, base: BASE, titel: title, page, version: VERSION,
    // vorbereiten: async (page) => { … interaktive Abbildungen in einen festen Zustand bringen … },
    interactive: [],
  }).catch((e) => { console.error(e); process.exit(1); });
  console.log(`${out}: Skript ${VERSION}, ${count} Abbildungen als Bild`);
  if (error.length) {
    console.error('Fehler auf der Seite:\n' + error.join('\n'));
    process.exit(1);
  }
}
