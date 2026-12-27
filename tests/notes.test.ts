// section numbers and references in the notes (shared guide §6, crystallography-common#85)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkSectionLinks } from 'crystallography-shared/js/notes-core.ts';

const html = readFileSync(new URL('../notes.de.html', import.meta.url), 'utf8');

test('references to sections hit a section', () => {
  const { findings, links_ } = checkSectionLinks(html);
  assert.deepEqual(findings, []);
  assert.ok(links_ > 0, 'the notes refer by numbers');
  // references name the number (shared guide §6), not “next section” or the title
  assert.doesNotMatch(html, /(nächste[nrs]?|vorige[nrs]?) Abschnitt|Abschnitts? „/);
});
