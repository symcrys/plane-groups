// Patterson symmetry of the plane groups as printed in the headline of each page of ITA Vol. A, Part 6 (rule: sec. 2.2.5).
import assert from 'node:assert/strict';
import test from 'node:test';

import { corePatterson } from '../src/core.ts';

const PRINT: Record<string, string> = {
  p1: 'p2', p2: 'p2', pm: 'p2mm', pg: 'p2mm', cm: 'c2mm', p2mm: 'p2mm', p2mg: 'p2mm', p2gg: 'p2mm', c2mm: 'c2mm',
  p4: 'p4', p4mm: 'p4mm', p4gm: 'p4mm', p3: 'p6', p3m1: 'p6mm', p31m: 'p6mm', p6: 'p6', p6mm: 'p6mm',
};

test('Patterson symmetry of all 17 plane groups', () => {
  assert.equal(Object.keys(PRINT).length, 17);
  for (const [symbol, patterson] of Object.entries(PRINT)) assert.equal(corePatterson(symbol), patterson, symbol);
});
