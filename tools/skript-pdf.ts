// PDF-Fassungen des Skripts (A4), englisch aus skript.html und deutsch aus skript.de.html; die Arbeit macht
// pakete/gemeinsam/tools/skript-pdf.ts.
//
//   node tools/skript-pdf.ts [Ausgabedatei] [--base https://…/]     (nach npm run build: liest die gebaute Seite)
//
// Ausgabe ohne Angabe dist/skript.pdf; die deutsche Fassung daneben mit der Endung .de.pdf.
// Braucht Playwright mit Chromium (npm install --no-save playwright && npx playwright install chromium); mit
// CHROMIUM_PFAD=<Pfad> ein vorhandener Chromium.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { skriptPDF } from 'kristallographie-gemeinsam/tools/skript-pdf.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const bi = args.indexOf('--base');
const BASE = bi >= 0 ? args.splice(bi, 2)[1] : 'https://manganite.github.io/plane-groups/';
const OUT = args[0] || join(ROOT, 'dist/skript.pdf');
const VERSION = (readFileSync(join(ROOT, 'src/version.ts'), 'utf8').match(/VERSION = '([^']+)'/) as RegExpMatchArray)[1];

const FASSUNGEN = [
  // ?lang= legt die Sprache fest; sonst leitet die Seite auf die Fassung der gespeicherten Sprache um
  { seite: 'skript.html?lang=en', out: OUT, titel: 'Symmetry in the Plane' },
  { seite: 'skript.de.html?lang=de', out: OUT.replace(/(\.pdf)?$/, '.de.pdf'), titel: 'Symmetrie in der Ebene' },
];

for (const { seite, out, titel } of FASSUNGEN) {
  const { anzahl, fehler } = await skriptPDF({
    root: join(ROOT, 'dist'), out, base: BASE, titel, seite, version: VERSION,
    // vorbereiten: async (page) => { … interaktive Abbildungen in einen festen Zustand bringen … },
    interaktiv: [],
  }).catch((e) => { console.error(e); process.exit(1); });
  console.log(`${out}: Skript ${VERSION}, ${anzahl} Abbildungen als Bild`);
  if (fehler.length) {
    console.error('Fehler auf der Seite:\n' + fehler.join('\n'));
    process.exit(1);
  }
}
