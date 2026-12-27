// Die Einheiten decken das Skript, die Experimente und die geprüften Fragen vollständig und ohne Überschneidung ab.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EINHEITEN, einheitVonAbschnitt, einheitVonExperiment, fragenJeEinheit } from '../src/einheiten.ts';
import { EXPERIMENTE } from '../src/hilfe-daten.ts';
import { KAPITEL } from '../src/quiz-kapitel.ts';
import { BANK } from '../src/quiz-bank.ts';
import { GENERATOREN } from '../src/quiz-gen.ts';
import { kandidaten } from 'kristallographie-gemeinsam/js/quiz-core.ts';

const skript = readFileSync(new URL('../skript.de.html', import.meta.url), 'utf8');

/** Abschnitte je Kapitel, wie sie im Skript stehen. */
function abschnitte() {
  const aus = new Map();
  let tiefe = 0; let kapitel = '';
  for (const m of skript.slice(skript.indexOf('<article>'), skript.indexOf('</article>')).matchAll(/<section\b([^>]*)>|<\/section>/g)) {
    if (m[0] === '</section>') { tiefe -= 1; continue; }
    tiefe += 1;
    const id = /\bid="([^"]+)"/.exec(m[1])?.[1] ?? '';
    if (tiefe === 1) { kapitel = id; aus.set(kapitel, []); } else if (tiefe === 2 && id) aus.get(kapitel).push(id);
  }
  return aus;
}

test('Einheiten: jeder Abschnitt des Skripts in genau einer Einheit, im richtigen Kapitel und in der Reihenfolge', () => {
  const soll = abschnitte();
  for (const k of KAPITEL) {
    const ist = EINHEITEN.filter((e) => e.kapitel === k.nr).flatMap((e) => e.abschnitte);
    assert.deepEqual(ist, soll.get(k.anker), k.anker);
  }
  assert.equal(EINHEITEN.length, 18);
});

test('Einheiten: jedes Experiment hat eine Einheit', () => {
  for (const x of EXPERIMENTE) {
    const n = einheitVonExperiment(x);
    assert.ok(n >= 1 && n <= EINHEITEN.length, x.id);
    assert.equal(EINHEITEN[n - 1].kapitel, x.kapitel, x.id);
  }
});

test('Einheiten: jede geprüfte Frage steht in genau einer Einheit ihres Kapitels', () => {
  const alle = kandidaten(BANK, GENERATOREN);
  const je = fragenJeEinheit(alle);
  assert.equal([...je.values()].reduce((n, l) => n + l.length, 0), alle.length);
  for (const [n, liste] of je) for (const k of liste) assert.equal(EINHEITEN[n - 1].kapitel, k.kapitel, `${k.key} in Einheit ${n}`);
});

test('Einheiten: Anker', () => {
  assert.equal(einheitVonAbschnitt('drehpunkte'), 3);
  assert.equal(einheitVonAbschnitt('gibt-es-nicht'), 0);
  assert.equal(einheitVonAbschnitt(undefined), 0);
});
