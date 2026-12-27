// Link-Adressen in Skript, Quiz und Hilfen, die eine Erklärung zeigen (schritt, aufbau, herkunft, erkl): Nach der
// Prüfung von Link und Speicher (zustandPruefen) muss die Erklärung erhalten bleiben. Sonst zeigt eine Abbildung oder
// „In der App öffnen“ nur das Gerüst (Review zu „Herkunft der Elemente“ als dritte Erklärung, 13.11.2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BANK } from '../src/quiz-bank.ts';
import { FIRST_STEPS, WALKTHROUGHS } from '../src/hilfetexte.ts';
import { startState, applyHash } from '../src/zustand.ts';

/** Alle Link-Adressen mit einer Erklärung, mit ihrer Herkunft für die Meldung. */
function urlStates(): [string, string][] {
  const list: [string, string][] = [];
  const notes = readFileSync(new URL('../skript.html', import.meta.url), 'utf8');
  for (const m of notes.matchAll(/data-app="([^"]+)"/g)) list.push(['skript.html', m[1].replace(/&amp;/g, '&')]);
  for (const f of BANK) {
    for (const field of (['app', 'bild'] as const)) {
      const v = (f as Record<string, unknown>)[field];
      if (typeof v === 'string') list.push([`${f.id}.${field}`, v.replace(/^B/, '').replace(/@[\d.]+$/, '')]);
    }
  }
  const json = JSON.stringify([FIRST_STEPS, WALKTHROUGHS]);
  for (const m of json.matchAll(/"(#m=[^"]+)"/g)) list.push(['hilfetexte.ts', m[1]]);
  return list.filter(([, h]) => h.startsWith('#') && /[#&](schritt|aufbau|herkunft|erkl)=/.test(h));
}

test('Link-Adressen mit Erklärung: Erklärung bleibt nach der Prüfung erhalten', () => {
  const list = urlStates();
  assert.ok(list.length >= 10, `zu wenige Adressen gefunden (${list.length})`);
  for (const [where_, h] of list) {
    const q = new URLSearchParams(h.slice(1));
    const z = startState();
    applyHash(z, h);
    if (q.has('erkl')) assert.equal(z.erkl, q.get('erkl'), `${where_}: ${h}`);
    if (q.has('schritt')) assert.equal(z.schritt, Number(q.get('schritt')), `${where_}: ${h}`);
    if (q.has('aufbau')) assert.equal(z.aufbau, Number(q.get('aufbau')), `${where_}: ${h}`);
    if (q.get('herkunft') === '1') assert.equal(z.herkunft, true, `${where_}: ${h}`);
  }
});
