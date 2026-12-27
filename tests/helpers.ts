// Shared helpers of the tests. No test: `node --test tests/*.test.ts` loads the file only via imports.

/**
 * Value that the test certainly expects (null or undefined would be an error that the test reports).
 */
export const there = <T>(x: T): NonNullable<T> => (x as NonNullable<T>);

import type { Op } from '../src/symmetry.ts';
// read coordinates of the transcription of ITA, independently of symcrys

/**
 * Read an affine expression in x, y, e.g. “-x+y”, “2x”, “x+1/2”, “3/4”. Result: [coefficient of x, coefficient of y,
 * constant].
 */
function readTerm(s: string): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  const terms = s.replace(/\s/g, '').match(/[+-]?[^+-]+/g);
  if (!terms) throw new Error(`empty expression: “${s}”`);
  for (const term of terms) {
    const m = term.match(/^([+-]?)(\d*(?:\/\d+)?)([xy]?)$/);
    if (!m || (m[2] === '' && m[3] === '')) throw new Error(`unknown term “${term}” in “${s}”`);
    const vz = m[1] === '-' ? -1 : 1;
    let num_ = 1;
    if (m[2] !== '') {
      const [z, n] = m[2].split('/').map(Number);
      num_ = n ? z / n : z;
    }
    if (m[3] === 'x') out[0] += vz * num_;
    else if (m[3] === 'y') out[1] += vz * num_;
    else out[2] += vz * num_;
  }
  return out;
}

/** Pair of coordinates as in ITA (“-x+1/2,y”) as an affine map { R, t }. */
export function readOp(text: string): Op {
  const parts = text.split(',');
  if (parts.length !== 2) throw new Error(`not a coordinate pair: “${text}”`);
  const [z1, z2] = parts.map(readTerm);
  return { R: [[z1[0], z1[1]], [z2[0], z2[1]]], t: [z1[2], z2[2]] };
}

/** Shortest lattice translation (with centring) along the integral direction d. */
export function latticePeriod(g: import('../src/symmetry.ts').Group, d: import('crystallography-shared/js/types.ts').Vec2) {
  let best = 1;
  for (const z of g.centr) {
    for (const lam of [z[0] / (d[0] || Infinity), z[1] / (d[1] || Infinity)]) {
      if (!Number.isFinite(lam) || lam <= 1e-9 || lam >= 1 - 1e-9) continue;
      if (Math.abs(z[0] - lam * d[0]) < 1e-6 && Math.abs(z[1] - lam * d[1]) < 1e-6) best = Math.min(best, lam);
    }
  }
  return best;
}
