// Link-Adressen in Skript, Quiz und Hilfen, die eine Erklärung zeigen (step, build, derivation, explain): Nach der
// Prüfung von Link und Speicher (zustandPruefen) muss die Erklärung erhalten bleiben. Sonst zeigt eine Abbildung oder
// „In der App öffnen“ nur das Gerüst (Review zu „Herkunft der Elemente“ als dritte Erklärung, 13.11.2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BANK } from '../src/quiz-bank.ts';
import { FIRST_STEPS, WALKTHROUGHS } from '../src/help-texts.ts';
import { startState, applyHash } from '../src/state.ts';

/** Alle Link-Adressen mit einer Erklärung, mit ihrer Herkunft für die Meldung. */
function urlStates(): [string, string][] {
  const list: [string, string][] = [];
  const notes = readFileSync(new URL('../notes.html', import.meta.url), 'utf8');
  for (const m of notes.matchAll(/data-app="([^"]+)"/g)) list.push(['notes.html', m[1].replace(/&amp;/g, '&')]);
  for (const f of BANK) {
    for (const field of (['app', 'image'] as const)) {
      const v = (f as Record<string, unknown>)[field];
      if (typeof v === 'string') list.push([`${f.id}.${field}`, v.replace(/^B/, '').replace(/@[\d.]+$/, '')]);
    }
  }
  const json = JSON.stringify([FIRST_STEPS, WALKTHROUGHS]);
  for (const m of json.matchAll(/"(#m=[^"]+)"/g)) list.push(['help-texts.ts', m[1]]);
  return list.filter(([, h]) => h.startsWith('#') && /[#&](step|build|derivation|explain)=/.test(h));
}

test('Link-Adressen mit Erklärung: Erklärung bleibt nach der Prüfung erhalten', () => {
  const list = urlStates();
  assert.ok(list.length >= 10, `zu wenige Adressen gefunden (${list.length})`);
  for (const [where_, h] of list) {
    const q = new URLSearchParams(h.slice(1));
    const z = startState();
    applyHash(z, h);
    if (q.has('explain')) assert.equal(z.explain, q.get('explain'), `${where_}: ${h}`);
    if (q.has('step')) assert.equal(z.step, Number(q.get('step')), `${where_}: ${h}`);
    if (q.has('build')) assert.equal(z.buildUp, Number(q.get('build')), `${where_}: ${h}`);
    if (q.get('derivation') === '1') assert.equal(z.derivation, true, `${where_}: ${h}`);
  }
});
