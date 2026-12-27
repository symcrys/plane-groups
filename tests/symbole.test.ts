// Schoenflies-Symbole der Punktgruppen und Signaturen nach Conway (src/symbole.ts), geprüft
// gegen die Wyckoff-Lagen der International Tables (src/ebenengruppen.ts) und das „Magic Theorem“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/ebenengruppen.ts';
import { group } from '../src/symmetrie.ts';
import { SCHOENFLIES, CONWAY } from '../src/symbole.ts';

/** Signatur in Bestandteile zerlegt: wonders, gyrations (vor dem ersten *), Kaleidoskope mit Ecken, miracles. */
function decompose(sig: string) {
  const wonders = (sig.match(/o/g) || []).length;
  const miracles = (sig.match(/×/g) || []).length;
  const rest = sig.replace(/[o×]/g, '');
  const parts = rest.split('*');
  const gyrations = [...parts[0]].map(Number);
  const kaleidoscopes = parts.slice(1).map((t) => [...t].map(Number));
  return { wonders, gyrations, kaleidoscopes, miracles };
}

/** Preis einer Signatur nach Conway, Tab. 3.1 (S. 29): o 2, * und × je 1, Drehpunkt n (n−1)/n, Ecke n (n−1)/(2n). */
function price(sig: string) {
  const z = decompose(sig);
  return 2 * z.wonders + z.miracles + z.kaleidoscopes.length
    + z.gyrations.reduce((s, n) => s + (n - 1) / n, 0)
    + z.kaleidoscopes.flat().reduce((s, n) => s + (n - 1) / (2 * n), 0);
}

const sorted = (a: number[]) => [...a].sort((x, y) => y - x);

test('jede Punktgruppe hat ein Schoenflies-Symbol', () => {
  for (const g of PLANE_GROUPS) assert.ok(SCHOENFLIES[g.punktgruppe], g.punktgruppe);
  assert.equal(Object.keys(SCHOENFLIES).length, 10);
});

test('jede Ebenengruppe hat eine Signatur mit Preis 2 (Magic Theorem)', () => {
  assert.equal(Object.keys(CONWAY).length, 17);
  for (const g of PLANE_GROUPS) {
    assert.ok(CONWAY[g.symbol], g.symbol);
    assert.ok(Math.abs(price(CONWAY[g.symbol]) - 2) < 1e-12, `${g.symbol}: ${price(CONWAY[g.symbol])}`);
  }
});

test('Signatur passt zu den Wyckoff-Lagen', () => {
  for (const g of PLANE_GROUPS) {
    const z = decompose(CONWAY[g.symbol]);
    const positions = group(g.symbol).wyckoff.slice(1).map((w) => w.sym.replace(/\./g, ''));
    // Drehpunkte ohne Spiegellinie: Lagesymmetrie n (n ≥ 2) → je eine Ziffer vor dem *
    const gyr = positions.filter((s) => /^[2346]$/.test(s)).map(Number);
    assert.deepEqual(sorted(z.gyrations), sorted(gyr), `${g.symbol}: Drehpunkte`);
    // Schnittpunkte von n Spiegellinien: Lagesymmetrie nmm bzw. 3m → Ecke n eines Kaleidoskops
    const corners = positions.filter((s) => /^[2346]m/.test(s)).map((s) => Number(s[0]));
    assert.deepEqual(sorted(z.kaleidoscopes.flat()), sorted(corners), `${g.symbol}: Ecken`);
    // ohne Ecken: je Wyckoff-Lage auf einer Spiegellinie ein eigenes Kaleidoskop
    const mirror = positions.filter((s) => s === 'm').length;
    if (!corners.length) assert.equal(z.kaleidoscopes.length, mirror, `${g.symbol}: Kaleidoskope`);
    else assert.equal(z.kaleidoscopes.length, 1, `${g.symbol}: ein Kaleidoskop`);
    // wonder nur, wenn es weder Drehpunkte noch Spiegel- oder Gleitspiegellinien gibt
    assert.equal(z.wonders > 0, g.symbol === 'p1', `${g.symbol}: wonder`);
  }
});
