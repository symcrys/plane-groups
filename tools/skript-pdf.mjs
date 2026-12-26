// PDF-Fassung des Skripts (A4) aus skript.html; die Arbeit macht tools/common/skript-pdf.mjs.
//
//   node tools/skript-pdf.mjs [Ausgabedatei] [--base https://…/]     (nach npm run build: liest die gebaute Seite)
//
// Braucht Playwright mit Chromium (npm install --no-save playwright && npx playwright install chromium); mit
// CHROMIUM_PFAD=<Pfad> ein vorhandener Chromium.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { skriptPDF } from 'kristallographie-gemeinsam/tools/skript-pdf.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const bi = args.indexOf('--base');
const BASE = bi >= 0 ? args.splice(bi, 2)[1] : 'https://manganite.github.io/plane-groups/';
const OUT = args[0] || join(ROOT, 'dist/skript.pdf');
const VERSION = /** @type {RegExpMatchArray} */ (readFileSync(join(ROOT, 'js/version.js'), 'utf8').match(/VERSION = '([^']+)'/))[1];

const { anzahl, fehler } = await skriptPDF({
  root: join(ROOT, 'dist'), out: OUT, base: BASE, titel: 'Symmetrie in der Ebene', version: VERSION,
  // vorbereiten: async (page) => { … interaktive Abbildungen in einen festen Zustand bringen … },
  interaktiv: [],
}).catch((e) => { console.error(e); process.exit(1); });
console.log(`${OUT}: Skript ${VERSION}, ${anzahl} Abbildungen als Bild`);
if (fehler.length) {
  console.error('Fehler auf der Seite:\n' + fehler.join('\n'));
  process.exit(1);
}
