// Prüfung des Kopfs einer Seite (tools/kopf-pruefen.ts, Leitfaden Abschn. 9, Auffindbarkeit, #164).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkHead, TITLE_MAX, DESCRIPTION_MAX } from '../tools/kopf-pruefen.ts';

const URL_STATE = 'https://manganite.github.io/muster-app/skript.html';
const TITLE = 'Skript: Muster-App &amp; mehr';
const DESCRIPTION = 'Eine Beschreibung mit &quot;Anführungszeichen&quot; und genug Zeichen für die Prüfung der Länge.';
const LD = {
  '@context': 'https://schema.org',
  '@type': 'LearningResource',
  name: 'Skript: Muster-App & mehr',
  description: 'Eine Beschreibung mit "Anführungszeichen" und genug Zeichen für die Prüfung der Länge.',
  url: URL_STATE,
  inLanguage: 'de',
  learningResourceType: 'Skript',
  educationalLevel: 'Hochschule',
  author: { '@type': 'Person', name: 'A. Autor' },
  license: 'https://opensource.org/licenses/MIT',
  isPartOf: { '@type': 'WebSite', url: 'https://manganite.github.io/de/' },
};

/** Eine gültige Seite; `aendern` ersetzt Teile davon. */
function page(change: (html: string) => string = (h) => h) {
  return change(`<!doctype html>
<html lang="de">
<head>
<title>${TITLE}</title>
<meta name="description" content="${DESCRIPTION}">
<link rel="canonical" href="${URL_STATE}">
<meta property="og:type" content="website">
<meta property="og:locale" content="de_CH">
<meta property="og:site_name" content="Muster-App">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${DESCRIPTION}">
<meta property="og:url" content="${URL_STATE}">
<meta property="og:image" content="https://manganite.github.io/muster-app/icons/vorschau.png">
<script type="application/ld+json">${JSON.stringify(LD)}</script>
</head>
<body><title>nicht im Kopf</title></body>
</html>`);
}

test('eine vollständige Seite ergibt keine Befunde (Entitäten werden vor dem Vergleich aufgelöst)', () => {
  assert.deepEqual(checkHead(page(), { urlState: URL_STATE }), []);
});

test('Reihenfolge und Schreibweise der Attribute, Entitäten und Kommentare stören nicht', () => {
  const html = page((h) =>
    h
      .replace('<meta property="og:locale" content="de_CH">', "<META CONTENT='de_CH' Property='og:locale'>")
      .replace(`<link rel="canonical" href="${URL_STATE}">`, `<link href="${URL_STATE}" rel="canonical">`)
      .replace(`<title>${TITLE}</title>`, '<title>Skript: Muster-App &#38; mehr</title>')
      .replace('<head>', '<head>\n<!-- <meta name="description" content="auskommentiert"> </head> <body> -->')
      .replace('rel="canonical"', 'rel="canonical nofollow"'),
  );
  assert.deepEqual(checkHead(html, { urlState: URL_STATE }), []);
  // ein Gedankenstrich als Zeichen im Titel und als Entität in og:title ist derselbe Titel
  const stroke = page((h) =>
    h
      .replace(`<title>${TITLE}</title>`, '<title>Skript – Muster</title>')
      .replace(`property="og:title" content="${TITLE}"`, 'property="og:title" content="Skript &ndash; Muster"')
      .replace('"name":"Skript: Muster-App & mehr"', '"name":"Skript – Muster"'),
  );
  assert.deepEqual(checkHead(stroke, { urlState: URL_STATE }), []);
  // eine ungültige numerische Entität bleibt stehen, statt die Prüfung abzubrechen
  const invalid = page((h) => h.replace(`<title>${TITLE}</title>`, '<title>Titel &#99999999;</title>'));
  assert.ok(checkHead(invalid, { urlState: URL_STATE }).some((b) => b.startsWith('og:title')));
});

test('jede fehlende oder abweichende Angabe gibt einen Befund', () => {
  const cases: [string, (h: string) => string, RegExp][] = [
    ['Sprache', (h) => h.replace('lang="de"', 'lang="en"'), /lang="de"/],
    ['Titel leer', (h) => h.replace(`<title>${TITLE}</title>`, '<title> </title>'), /<title> fehlt/],
    ['Titel zu lang', (h) => h.replaceAll(TITLE, 'x'.repeat(TITLE_MAX + 1)), /Titel länger/],
    ['Beschreibung fehlt', (h) => h.replace(/<meta name="description"[^>]*>/, ''), /description"> fehlt/],
    ['Beschreibung zu lang', (h) => h.replaceAll(DESCRIPTION, 'y'.repeat(DESCRIPTION_MAX + 1)), new RegExp(`Beschreibung hat ${DESCRIPTION_MAX + 1} Zeichen`)],
    ['canonical falsch', (h) => h.replace(`<link rel="canonical" href="${URL_STATE}">`, '<link rel="canonical" href="https://manganite.github.io/muster-app/index.html">'), /canonical/],
    ['og:title abweichend', (h) => h.replace(`property="og:title" content="${TITLE}"`, 'property="og:title" content="Anders"'), /og:title ist Anders/],
    ['og:locale fehlt', (h) => h.replace(/<meta property="og:locale"[^>]*>/, ''), /og:locale ist nicht vorhanden/],
    ['og:image relativ', (h) => h.replace('content="https://manganite.github.io/muster-app/icons/vorschau.png"', 'content="icons/vorschau.png"'), /og:image/],
    ['og:image anderes Bild', (h) => h.replace('content="https://manganite.github.io/muster-app/icons/vorschau.png"', 'content="https://example.org/x.png"'), /og:image/],
    ['Beschreibung doppelt', (h) => h.replace('<link rel="canonical"', `<meta name="description" content="${DESCRIPTION}">\n<link rel="canonical"`), /description"> steht 2-mal/],
    ['Titel nur im Inhalt', (h) => h.replace(`<title>${TITLE}</title>`, ''), /<title> fehlt/],
    ['JSON-LD null', (h) => h.replace(/(<script type="application\/ld\+json">)[\s\S]*?(<\/script>)/, '$1null$2'), /kein Objekt/],
    ['JSON-LD ohne Lizenz', (h) => h.replace(/"license":"[^"]*",/, ''), /license fehlt/],
    ['og:site_name fehlt', (h) => h.replace(/<meta property="og:site_name"[^>]*>/, ''), /og:site_name fehlt/],
    ['kein JSON-LD', (h) => h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, ''), /genau ein/],
    ['JSON-LD ungültig', (h) => h.replace(/(<script type="application\/ld\+json">)[\s\S]*?(<\/script>)/, '$1{kein json$2'), /kein gültiges JSON/],
    ['JSON-LD falscher Typ', (h) => h.replace('"LearningResource"', '"Thing"'), /LearningResource/],
    ['JSON-LD andere Adresse', (h) => h.replace(`"url":"${URL_STATE}"`, '"url":"https://example.org/"'), /JSON-LD: url/],
  ];
  for (const [name, change, expected] of cases) {
    const findings = checkHead(page(change), { urlState: URL_STATE });
    assert.ok(findings.some((b) => expected.test(b)), `${name}: ${JSON.stringify(findings)}`);
  }
});
