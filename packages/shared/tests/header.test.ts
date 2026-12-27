// Check of the head of a page (tools/check-header.ts, shared guide §9, discoverability, #164).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkHead, TITLE_MAX, DESCRIPTION_MAX } from '../tools/check-header.ts';

const URL_STATE = 'https://manganite.github.io/muster-app/notes.html';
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

/** A valid page; `change` replaces parts of it. */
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
<meta property="og:image" content="https://manganite.github.io/muster-app/icons/preview.png">
<script type="application/ld+json">${JSON.stringify(LD)}</script>
</head>
<body><title>nicht im Kopf</title></body>
</html>`);
}

test('a complete page gives no findings (entities are resolved before the comparison)', () => {
  assert.deepEqual(checkHead(page(), { address: URL_STATE }), []);
});

test('order and spelling of the attributes, entities and comments do not matter', () => {
  const html = page((h) =>
    h
      .replace('<meta property="og:locale" content="de_CH">', "<META CONTENT='de_CH' Property='og:locale'>")
      .replace(`<link rel="canonical" href="${URL_STATE}">`, `<link href="${URL_STATE}" rel="canonical">`)
      .replace(`<title>${TITLE}</title>`, '<title>Skript: Muster-App &#38; mehr</title>')
      .replace('<head>', '<head>\n<!-- <meta name="description" content="auskommentiert"> </head> <body> -->')
      .replace('rel="canonical"', 'rel="canonical nofollow"'),
  );
  assert.deepEqual(checkHead(html, { address: URL_STATE }), []);
  // a dash as a character in the title and as an entity in og:title is the same title
  const stroke = page((h) =>
    h
      .replace(`<title>${TITLE}</title>`, '<title>Skript – Muster</title>')
      .replace(`property="og:title" content="${TITLE}"`, 'property="og:title" content="Skript &ndash; Muster"')
      .replace('"name":"Skript: Muster-App & mehr"', '"name":"Skript – Muster"'),
  );
  assert.deepEqual(checkHead(stroke, { address: URL_STATE }), []);
  // an invalid numeric entity stays as it is instead of aborting the check
  const invalid = page((h) => h.replace(`<title>${TITLE}</title>`, '<title>Titel &#99999999;</title>'));
  assert.ok(checkHead(invalid, { address: URL_STATE }).some((b) => b.startsWith('og:title')));
});

test('every missing or differing entry gives a finding', () => {
  const cases: [string, (h: string) => string, RegExp][] = [
    ['language', (h) => h.replace('lang="de"', 'lang="en"'), /lang="de"/],
    ['empty title', (h) => h.replace(`<title>${TITLE}</title>`, '<title> </title>'), /<title> is missing/],
    ['title too long', (h) => h.replaceAll(TITLE, 'x'.repeat(TITLE_MAX + 1)), /title longer/],
    ['description missing', (h) => h.replace(/<meta name="description"[^>]*>/, ''), /description"> is missing/],
    ['description too long', (h) => h.replaceAll(DESCRIPTION, 'y'.repeat(DESCRIPTION_MAX + 1)), new RegExp(`description has ${DESCRIPTION_MAX + 1} characters`)],
    ['wrong canonical', (h) => h.replace(`<link rel="canonical" href="${URL_STATE}">`, '<link rel="canonical" href="https://manganite.github.io/muster-app/index.html">'), /canonical/],
    ['differing og:title', (h) => h.replace(`property="og:title" content="${TITLE}"`, 'property="og:title" content="Anders"'), /og:title is Anders/],
    ['og:locale missing', (h) => h.replace(/<meta property="og:locale"[^>]*>/, ''), /og:locale is not present/],
    ['relative og:image', (h) => h.replace('content="https://manganite.github.io/muster-app/icons/preview.png"', 'content="icons/preview.png"'), /og:image/],
    ['other og:image', (h) => h.replace('content="https://manganite.github.io/muster-app/icons/preview.png"', 'content="https://example.org/x.png"'), /og:image/],
    ['description twice', (h) => h.replace('<link rel="canonical"', `<meta name="description" content="${DESCRIPTION}">\n<link rel="canonical"`), /description"> occurs 2 times/],
    ['title only in the content', (h) => h.replace(`<title>${TITLE}</title>`, ''), /<title> is missing/],
    ['JSON-LD null', (h) => h.replace(/(<script type="application\/ld\+json">)[\s\S]*?(<\/script>)/, '$1null$2'), /not an object/],
    ['JSON-LD without licence', (h) => h.replace(/"license":"[^"]*",/, ''), /license is missing/],
    ['og:site_name missing', (h) => h.replace(/<meta property="og:site_name"[^>]*>/, ''), /og:site_name is missing/],
    ['no JSON-LD', (h) => h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, ''), /exactly one/],
    ['invalid JSON-LD', (h) => h.replace(/(<script type="application\/ld\+json">)[\s\S]*?(<\/script>)/, '$1{kein json$2'), /not valid JSON/],
    ['wrong JSON-LD type', (h) => h.replace('"LearningResource"', '"Thing"'), /LearningResource/],
    ['other JSON-LD address', (h) => h.replace(`"url":"${URL_STATE}"`, '"url":"https://example.org/"'), /JSON-LD: url/],
  ];
  for (const [name, change, expected] of cases) {
    const findings = checkHead(page(change), { address: URL_STATE });
    assert.ok(findings.some((b) => expected.test(b)), `${name}: ${JSON.stringify(findings)}`);
  }
});
