// Schoenflies symbols of the point groups and signatures according to Conway (src/symbols.ts), checked against the
// Wyckoff positions of the International Tables (src/plane-groups.ts) and the “Magic Theorem”.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANE_GROUPS } from '../src/plane-groups.ts';
import { group } from '../src/symmetry.ts';
import { SCHOENFLIES, CONWAY } from '../src/symbols.ts';

/** signature split into its parts: wonders, gyrations (before the first *), kaleidoscopes with corners, miracles. */
function decompose(sig: string) {
  const wonders = (sig.match(/o/g) || []).length;
  const miracles = (sig.match(/×/g) || []).length;
  const rest = sig.replace(/[o×]/g, '');
  const parts = rest.split('*');
  const gyrations = [...parts[0]].map(Number);
  const kaleidoscopes = parts.slice(1).map((t) => [...t].map(Number));
  return { wonders, gyrations, kaleidoscopes, miracles };
}

/** cost of a signature according to Conway, Tab. 3.1 (p. 29): o 2, * and × 1 each, rotation point n (n−1)/n, corner n
 * (n−1)/(2n). */
function price(sig: string) {
  const z = decompose(sig);
  return 2 * z.wonders + z.miracles + z.kaleidoscopes.length
    + z.gyrations.reduce((s, n) => s + (n - 1) / n, 0)
    + z.kaleidoscopes.flat().reduce((s, n) => s + (n - 1) / (2 * n), 0);
}

const sorted = (a: number[]) => [...a].sort((x, y) => y - x);

test('every point group has a Schoenflies symbol', () => {
  for (const g of PLANE_GROUPS) assert.ok(SCHOENFLIES[g.pointGroup], g.pointGroup);
  assert.equal(Object.keys(SCHOENFLIES).length, 10);
});

test('every plane group has a signature with cost 2 (Magic Theorem)', () => {
  assert.equal(Object.keys(CONWAY).length, 17);
  for (const g of PLANE_GROUPS) {
    assert.ok(CONWAY[g.symbol], g.symbol);
    assert.ok(Math.abs(price(CONWAY[g.symbol]) - 2) < 1e-12, `${g.symbol}: ${price(CONWAY[g.symbol])}`);
  }
});

test('signature fits the Wyckoff positions', () => {
  for (const g of PLANE_GROUPS) {
    const z = decompose(CONWAY[g.symbol]);
    const positions = group(g.symbol).wyckoff.slice(1).map((w) => w.sym.replace(/\./g, ''));
    // rotation points without a mirror line: site symmetry n (n ≥ 2) → one digit each before the *
    const gyr = positions.filter((s) => /^[2346]$/.test(s)).map(Number);
    assert.deepEqual(sorted(z.gyrations), sorted(gyr), `${g.symbol}: rotation points`);
    // intersections of n mirror lines: site symmetry nmm or 3m → corner n of a kaleidoscope
    const corners = positions.filter((s) => /^[2346]m/.test(s)).map((s) => Number(s[0]));
    assert.deepEqual(sorted(z.kaleidoscopes.flat()), sorted(corners), `${g.symbol}: corners`);
    // without corners: one kaleidoscope of its own per Wyckoff position on a mirror line
    const mirror = positions.filter((s) => s === 'm').length;
    if (!corners.length) assert.equal(z.kaleidoscopes.length, mirror, `${g.symbol}: kaleidoscopes`);
    else assert.equal(z.kaleidoscopes.length, 1, `${g.symbol}: one kaleidoscope`);
    // wonder only if there are neither rotation points nor mirror or glide lines
    assert.equal(z.wonders > 0, g.symbol === 'p1', `${g.symbol}: wonder`);
  }
});
