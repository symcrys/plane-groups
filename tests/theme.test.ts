// Light or dark: every page sets a stored choice before its styles are applied (no flash in the other colours) and has
// the button beside the language button. The behaviour of the button is checked in the browser (tools/check-design.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const PAGES = ['index.html', 'notes.html', 'notes.de.html', 'quiz.html', 'help.html'];
const EARLY = "<script>try { const v = localStorage.getItem(document.documentElement.dataset.app + '-theme'); if (v === 'light' || v === 'dark') document.documentElement.dataset.theme = v; } catch {}</script>";

test('every page sets the stored choice before the styles and has the button', () => {
  for (const file of PAGES) {
    const html = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    const early = html.indexOf(EARLY);
    assert.ok(early > 0, `${file}: script in the head`);
    assert.ok(early < html.indexOf('rel="stylesheet"'), `${file}: before the style sheets`);
    assert.match(html, /<button[^>]*data-theme-switch[\s\S]*?<\/button>\s*<button[^>]*data-lang-switch/, `${file}: button beside the language button`);
  }
});
