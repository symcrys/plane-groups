// Shared files of the app family (crystallography-common): copy unchanged, included, name of the storage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { checkHead } from '@symcrys/app-kit/tools/check-header.js';
import { STORAGE } from '../src/quiz-chapters.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('every page includes exactly its stylesheet; it starts with fonts, base.css, the page type and family.css', () => {
  // the help page looks like the notes and loads help.css after them
  for (const [page, ...types] of [['index', 'app', 'header', 'menus', 'frame'], ['notes', 'notes'], ['quiz', 'quiz'], ['help', 'notes', 'help']]) {
    const html = read(`${page}.html`);
    const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
    assert.deepEqual(links, [`css/${page}.css`], page);
    assert.ok(!html.includes('<style>'), `${page}: own styles belong in css/ (a <style> in the page would stand before the shared ones in the build)`);
    const imports = [...read(`css/${page}.css`).matchAll(/^@import '([^']+)';$/gm)].map((m) => m[1]);
    const expected_ = ['fonts/fonts', 'css/base', ...types.map((t) => `css/${t}`)].map((d) => `@symcrys/app-kit/${d}.css`);
    assert.deepEqual(imports, [...expected_, './family.css'], page);
  }
});

test('quiz: the storage in the browser is named as specified (renaming discards the learning progress, shared guide §7)', () => {
  assert.equal(STORAGE, 'plane-groups-quiz');
});

test('experiments: the storage in the browser is named as specified and starts with the prefix of the app', () => {
  assert.match(read('src/unit.ts'), /walkthroughCard\(el, [\s\S]*?storage: 'plane-groups-experiments'/);
  assert.match(read('src/main.ts'), /resetAllSettings\('plane-groups'\)/);
});

test('no copies of shared modules in js/ any more', () => {
  for (const f of ['format.ts', 'help.ts', 'quiz-core.ts']) assert.throws(() => read(`src/${f}`), `src/${f}`);
});

test('help page: modes, shown controls and images fit the app (checkHelp)', async () => {
  const { checkHelp } = await import('@symcrys/app-kit/js/help-page.js');
  const { HELP } = await import('../src/help-data.ts');
  const { SECTIONS } = await import('../src/help-texts.ts');
  const files = readdirSync(new URL('../public/help/de/', import.meta.url));
  // the English images have the same names
  assert.deepEqual(readdirSync(new URL('../public/help/', import.meta.url)).filter((f) => f.endsWith('.png')).sort(), [...files].sort());
  // every ⓘ explanation refers to the help page (guide 5.3), and the targets (`help` in SECTIONS) are there
  assert.deepEqual(SECTIONS.filter((s) => !s.help).map((s) => s.heading), []);
  const links_ = SECTIONS.flatMap((s) => (s.help ? [s.help] : []));
  assert.deepEqual(checkHelp(HELP, { html: read('index.html'), files, links_, pages: { 'quiz.html': read('quiz.html') } }), []);
  // “?” leads to the help page (shared guide §5.3)
  assert.match(read('index.html'), /<a class="helpbtn" id="help-open" href="help\.html"/);
});

test('tooltips: every control with an id has one, short (checkTooltips, shared guide §5.3)', async () => {
  const { checkTooltips } = await import('@symcrys/app-kit/js/help.js');
  const { TIPS } = await import('../src/help-texts.ts');
  // exceptions: self-explanatory links and close “×” (shared guide §5.3)
  const without = ['help-open', 'intro-close', 'explain-close'];
  assert.deepEqual(checkTooltips(read('index.html'), TIPS, { without: without }), []);
});

test('tooltips: every menu button and every link of the header has one, also without an id', () => {
  const html = read('index.html');
  // headings of the sections inside a menu or sidebar (with a hint), of the boxes “Basis” and “Lattice” (the mouse does
  // not reach them; their ⓘ explains the box) and the empty summary of the mode menu need none
  const summaries = (html.match(/<summary[^>]*>.*?<\/summary>/g) ?? []).filter((s) => !s.includes('sumhint') && s !== '<summary></summary>' && !/>(Basis|Lattice)<\/summary>$/.test(s) || /data-tip/.test(s));
  assert.ok(summaries.length >= 9);
  for (const s of [...summaries, ...(html.match(/<a class="linkcopy"[^>]*>/g) ?? [])]) assert.match(s, /data-tip="[^"]+" data-de-data-tip="[^"]+"/, s);
});

test('head of every page: title, description, canonical address, Open Graph, JSON-LD (shared guide §9, discoverability)', () => {
  const live = 'https://symcrys.org/plane-groups/';
  const bilingual = ['en', 'de'];
  for (const [page, urlState, languages] of [
    ['index.html', live, bilingual], ['notes.html', `${live}notes.html`, ['en']], ['notes.de.html', `${live}notes.de.html`, ['de']],
    ['quiz.html', `${live}quiz.html`, bilingual], ['help.html', `${live}help.html`, bilingual],
  ] as [string, string, string[]][]) {
    assert.deepEqual(checkHead(read(page), { address: urlState, languages }), [], page);
  }
});

test('every page ends its header with the link to the portal, and its script sets it up', () => {
  const link = '<a class="portal-link" data-portal-link href="https://symcrys.org/"></a>';
  // in the app behind the tools (which fold into the menu on a phone), on the other pages inside them
  assert.match(read('index.html'), new RegExp(`</div>\\s*${link}\\s*</div>\\s*</header>`));
  for (const page of ['notes', 'notes.de', 'quiz', 'help']) {
    assert.match(read(`${page}.html`), new RegExp(`${link}\\s*</div>\\s*</header>`), page);
  }
  for (const script of ['main', 'notes', 'quiz', 'help-main']) assert.match(read(`src/${script}.ts`), /^initPortalLink\(\);$/m, script);
});
