// Checks the head of a page for what search engines and previews of shared links need (shared guide §9,
// “discoverability”; crystallography-common#164): language, title, description, canonical address, Open Graph and
// structured data (JSON-LD, schema.org). Without a browser: reads the HTML as text. Call in the test of the app, per
// page:
//
//   assert.deepEqual(checkHead(html, { address: 'https://manganite.github.io/<app>/notes.html' }), []);
//
// Attributes may be in any order and spelling; entities are resolved before the comparison. Not checked: that
// `og:site_name` is the same on all pages of an app, and the content of the other fields in the JSON-LD (only that they
// are there).

/** Maximum length of the title: Google shows about 60 characters; what is longer is cut off, not rejected. */
export const TITLE_MAX = 80;
/** Length of the description: shorter says too little, longer is cut off by Google. */
export const DESCRIPTION_MIN = 50;
export const DESCRIPTION_MAX = 160;
/** Language and region of the pages (Open Graph) per language of the page; German in Swiss spelling (shared guide §3). */
export const OG_LOCALE: Record<string, string> = { de: 'de_CH', en: 'en_GB' };
/** The preview image of shared links, relative to the folder of the app. */
export const PREVIEW_IMAGE = 'icons/preview.png';
/** Fields that the JSON-LD of every page must have besides name, description, address and language. */
export const LD_FIELDS = ['learningResourceType', 'educationalLevel', 'author', 'license', 'isPartOf'];

const NAMED: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', ndash: '–', mdash: '—' };

/**
 * Entities as characters: the named ones that occur in heads, and all numeric ones.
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
 * The attributes of a tag, names in lower case, values with resolved entities.
 */
function attribute(tag: string): Record<string, string> {
  const a: Record<string, string> = {};
  for (const m of tag.matchAll(/([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
    a[m[1].toLowerCase()] = entities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return a;
}

/**
 * Findings on the head of a page; empty if everything is right.
 * @param html whole page
 * @param options `address`: canonical address of the page on the live site (start page of the app with a trailing
 * slash, not `index.html`); `languages`: languages of the page, first the one in which the HTML is written; further
 * ones can be chosen at the same address (default: German only)
 */
export function checkHead(html: string, { address, languages = ['de'] }: { address: string, languages?: string[] }): string[] {
  const language = languages[0];
  const findings: string[] = [];
  // Comments do not count (removed first, so that a comment with “</head>” does not cut off the head); the head ends
  // with </head> or, where it is missing, with <body>. Until there is nothing left to remove, also a comment without an
  // end (CodeQL: incomplete sanitisation).
  let withoutComments = html;
  for (let previous = ''; previous !== withoutComments; ) {
    previous = withoutComments;
    withoutComments = withoutComments.replace(/<!--[\s\S]*?(?:-->|$)/g, '');
  }
  const header_ = withoutComments.split(/<\/head\s*>|<body\b/i)[0] ?? '';
  if (!new RegExp(`<html\\b[^>]*\\slang\\s*=\\s*["']?${language}["'\\s>]`, 'i').test(withoutComments)) findings.push(`<html lang="${language}"> is missing`);

  const titleTags = [...header_.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/gi)];
  if (titleTags.length > 1) findings.push(`<title> occurs ${titleTags.length} times in the head`);
  const title = entities(titleTags[0]?.[1] ?? '').trim();
  if (!title) findings.push('<title> is missing or empty');
  else if (title.length > TITLE_MAX) findings.push(`title longer than ${TITLE_MAX} characters (${title.length}): ${title}`);

  const metas = [...header_.matchAll(/<meta\b[^>]*>/gi)].map((m) => attribute(m[0]));
  const links = [...header_.matchAll(/<link\b[^>]*>/gi)].map((m) => attribute(m[0]));
  /**
   * The one value of an element; several are a finding.
 */
  const oneOf = (list: Record<string, string>[], key_: string, name: string, valueAttribute: string, label: string) => {
    // rel is a list of words (rel="canonical nofollow"), the other keys a value
    const fits = (w: string | undefined) =>
      key_ === 'rel' ? (w ?? '').toLowerCase().split(/\s+/).includes(name) : w?.toLowerCase() === name;
    const hit = list.filter((a) => fits(a[key_]));
    if (hit.length > 1) findings.push(`${label} occurs ${hit.length} times in the head`);
    return hit[0]?.[valueAttribute];
  };

  const description = (oneOf(metas, 'name', 'description', 'content', '<meta name="description">') ?? '').trim();
  if (!description) findings.push('<meta name="description"> is missing or empty');
  else if (description.length < DESCRIPTION_MIN || description.length > DESCRIPTION_MAX) {
    findings.push(`description has ${description.length} characters, expected ${DESCRIPTION_MIN} to ${DESCRIPTION_MAX}`);
  }

  const canonical = oneOf(links, 'rel', 'canonical', 'href', '<link rel="canonical">');
  if (canonical !== address) findings.push(`<link rel="canonical"> is ${canonical ?? 'not present'}, expected ${address}`);

  const og = (name: string) => oneOf(metas, 'property', `og:${name}`, 'content', `og:${name}`);
  const expected: [string, string][] = [
    ['type', 'website'],
    ['locale', OG_LOCALE[language]],
    ['title', title],
    ['description', description],
    ['url', address],
    ['image', new URL(PREVIEW_IMAGE, address).href],
  ];
  for (const [name, value_] of expected) {
    const actual = og(name);
    if (actual !== value_) findings.push(`og:${name} is ${actual ?? 'not present'}, expected ${value_}`);
  }
  if (!og('site_name')) findings.push('og:site_name is missing');

  const blocks = [...header_.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)];
  if (blocks.length !== 1) findings.push(`expected exactly one <script type="application/ld+json">, found ${blocks.length}`);
  else {
    let data: unknown;
    let valid = true;
    try {
      data = JSON.parse(blocks[0][1]);
    } catch (e) {
      valid = false;
      findings.push(`JSON-LD is not valid JSON: ${(e as Error).message}`);
    }
    if (valid && (data === null || typeof data !== 'object' || Array.isArray(data))) {
      findings.push('JSON-LD is not an object');
    } else if (valid) {
      const ld = (data as Record<string, unknown>);
      const types = [ld['@type']].flat();
      if (ld['@context'] !== 'https://schema.org') findings.push('JSON-LD: @context is not https://schema.org');
      if (!types.includes('LearningResource')) findings.push(`JSON-LD: @type does not contain LearningResource (${types.join(', ')})`);
      const fields: [string, unknown][] = [
        ['name', title],
        ['description', description],
        ['url', address],
        ['inLanguage', languages.length > 1 ? languages : language],
      ];
      for (const [field, value_] of fields) {
        if (JSON.stringify(ld[field]) !== JSON.stringify(value_)) findings.push(`JSON-LD: ${field} is ${JSON.stringify(ld[field])}, expected ${JSON.stringify(value_)}`);
      }
      for (const field of LD_FIELDS) {
        if (ld[field] === undefined || ld[field] === '') findings.push(`JSON-LD: ${field} is missing`);
      }
    }
  }
  return findings;
}
