// Prüft den Kopf einer Seite auf das, was Suchmaschinen und Vorschauen geteilter Links brauchen
// (Leitfaden Abschn. 9, „Auffindbarkeit“; crystallography-common#164): Sprache, Titel, Beschreibung,
// kanonische Adresse, Open Graph und strukturierte Daten (JSON-LD, schema.org). Ohne Browser: liest das
// HTML als Text. Aufruf im Test der App, je Seite:
//
//   assert.deepEqual(pruefeKopf(html, { adresse: 'https://manganite.github.io/<app>/skript.html' }), []);
//
// Attribute dürfen in beliebiger Reihenfolge und Schreibweise stehen; Entitäten werden vor dem Vergleich
// aufgelöst. Nicht geprüft: dass `og:site_name` auf allen Seiten einer App gleich ist, und der Inhalt der
// übrigen Felder im JSON-LD (nur, dass sie da sind).

/** Höchstlänge des Titels: Google zeigt etwa 60 Zeichen; was länger ist, wird abgeschnitten, nicht verworfen. */
export const TITLE_MAX = 80;
/** Länge der Beschreibung: kürzer sagt zu wenig, länger schneidet Google ab. */
export const DESCRIPTION_MIN = 50;
export const DESCRIPTION_MAX = 160;
/** Sprache und Region der Seiten (Open Graph) je Sprache der Seite; Deutsch in Schweizer Schreibung (Leitfaden Abschn. 3). */
export const OG_LOCALE: Record<string, string> = { de: 'de_CH', en: 'en_GB' };
/** Das Vorschaubild geteilter Links, relativ zum Ordner der App. */
export const PREVIEW_IMAGE = 'icons/vorschau.png';
/** Felder, die das JSON-LD jeder Seite ausser Name, Beschreibung, Adresse und Sprache haben muss. */
export const LD_FIELDS = ['learningResourceType', 'educationalLevel', 'author', 'license', 'isPartOf'];

const NAMED: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', ndash: '–', mdash: '—' };

/**
 * Entitäten als Zeichen: die benannten, die in Köpfen vorkommen, und alle numerischen.
 */
function entities(s: string) {
  return s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isInteger(code) && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return NAMED[e.toLowerCase()] ?? whole;
  });
}

/**
 * Die Attribute eines Tags, Namen klein geschrieben, Werte mit aufgelösten Entitäten.
 */
function attribute(tag: string): Record<string, string> {
  const a: Record<string, string> = {};
  for (const m of tag.matchAll(/([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
    a[m[1].toLowerCase()] = entities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return a;
}

/**
 * Befunde zum Kopf einer Seite; leer, wenn alles stimmt.
 * @param html ganze Seite
 * @param optionen `adresse`: kanonische Adresse der Seite auf der Live-Seite
 *   (Startseite der App mit Schrägstrich am Ende, nicht `index.html`); `sprachen`: Sprachen der Seite, zuerst die,
 *   in der das HTML geschrieben ist; weitere lassen sich auf derselben Adresse wählen (Vorgabe: nur Deutsch)
 */
export function checkHead(html: string, { urlState, languages = ['de'] }: { urlState: string, languages?: string[] }): string[] {
  const language = languages[0];
  const findings: string[] = [];
  // Kommentare zählen nicht (zuerst entfernt, damit ein Kommentar mit „</head>“ den Kopf nicht abschneidet);
  // der Kopf endet mit </head> oder, wo es fehlt, mit <body>.
  // Bis nichts mehr zu entfernen ist, auch ein Kommentar ohne Ende (CodeQL: unvollständige Bereinigung).
  let withoutComments = html;
  for (let previous = ''; previous !== withoutComments; ) {
    previous = withoutComments;
    withoutComments = withoutComments.replace(/<!--[\s\S]*?(?:-->|$)/g, '');
  }
  const header_ = withoutComments.split(/<\/head\s*>|<body\b/i)[0] ?? '';
  if (!new RegExp(`<html\\b[^>]*\\slang\\s*=\\s*["']?${language}["'\\s>]`, 'i').test(withoutComments)) findings.push(`<html lang="${language}"> fehlt`);

  const titleTags = [...header_.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/gi)];
  if (titleTags.length > 1) findings.push(`<title> steht ${titleTags.length}-mal im Kopf`);
  const title = entities(titleTags[0]?.[1] ?? '').trim();
  if (!title) findings.push('<title> fehlt oder ist leer');
  else if (title.length > TITLE_MAX) findings.push(`Titel länger als ${TITLE_MAX} Zeichen (${title.length}): ${title}`);

  const metas = [...header_.matchAll(/<meta\b[^>]*>/gi)].map((m) => attribute(m[0]));
  const links = [...header_.matchAll(/<link\b[^>]*>/gi)].map((m) => attribute(m[0]));
  /**
   * Der eine Wert eines Elements; mehrere sind ein Befund.
 */
  const oneOf = (list: Record<string, string>[], key_: string, name: string, valueAttribute: string, was: string) => {
    // rel ist eine Liste von Wörtern (rel="canonical nofollow"), die übrigen Schlüssel ein Wert
    const fits = (w: string | undefined) =>
      key_ === 'rel' ? (w ?? '').toLowerCase().split(/\s+/).includes(name) : w?.toLowerCase() === name;
    const hit = list.filter((a) => fits(a[key_]));
    if (hit.length > 1) findings.push(`${was} steht ${hit.length}-mal im Kopf`);
    return hit[0]?.[valueAttribute];
  };

  const description = (oneOf(metas, 'name', 'description', 'content', '<meta name="description">') ?? '').trim();
  if (!description) findings.push('<meta name="description"> fehlt oder ist leer');
  else if (description.length < DESCRIPTION_MIN || description.length > DESCRIPTION_MAX) {
    findings.push(`Beschreibung hat ${description.length} Zeichen, erwartet ${DESCRIPTION_MIN} bis ${DESCRIPTION_MAX}`);
  }

  const canonical = oneOf(links, 'rel', 'canonical', 'href', '<link rel="canonical">');
  if (canonical !== urlState) findings.push(`<link rel="canonical"> ist ${canonical ?? 'nicht vorhanden'}, erwartet ${urlState}`);

  const og = (name: string) => oneOf(metas, 'property', `og:${name}`, 'content', `og:${name}`);
  const expected: [string, string][] = [
    ['type', 'website'],
    ['locale', OG_LOCALE[language]],
    ['title', title],
    ['description', description],
    ['url', urlState],
    ['image', new URL(PREVIEW_IMAGE, urlState).href],
  ];
  for (const [name, value_] of expected) {
    const ist = og(name);
    if (ist !== value_) findings.push(`og:${name} ist ${ist ?? 'nicht vorhanden'}, erwartet ${value_}`);
  }
  if (!og('site_name')) findings.push('og:site_name fehlt');

  const blocks = [...header_.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)];
  if (blocks.length !== 1) findings.push(`erwartet genau ein <script type="application/ld+json">, gefunden ${blocks.length}`);
  else {
    let data: unknown;
    let valid = true;
    try {
      data = JSON.parse(blocks[0][1]);
    } catch (e) {
      valid = false;
      findings.push(`JSON-LD ist kein gültiges JSON: ${(e as Error).message}`);
    }
    if (valid && (data === null || typeof data !== 'object' || Array.isArray(data))) {
      findings.push('JSON-LD ist kein Objekt');
    } else if (valid) {
      const ld = (data as Record<string, unknown>);
      const types = [ld['@type']].flat();
      if (ld['@context'] !== 'https://schema.org') findings.push('JSON-LD: @context ist nicht https://schema.org');
      if (!types.includes('LearningResource')) findings.push(`JSON-LD: @type enthält nicht LearningResource (${types.join(', ')})`);
      const fields: [string, unknown][] = [
        ['name', title],
        ['description', description],
        ['url', urlState],
        ['inLanguage', languages.length > 1 ? languages : language],
      ];
      for (const [field, value_] of fields) {
        if (JSON.stringify(ld[field]) !== JSON.stringify(value_)) findings.push(`JSON-LD: ${field} ist ${JSON.stringify(ld[field])}, erwartet ${JSON.stringify(value_)}`);
      }
      for (const field of LD_FIELDS) {
        if (ld[field] === undefined || ld[field] === '') findings.push(`JSON-LD: ${field} fehlt`);
      }
    }
  }
  return findings;
}
