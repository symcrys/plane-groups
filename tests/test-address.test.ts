import { test } from 'node:test';
import assert from 'node:assert/strict';
import testAddress from '../tools/test-address.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

const read = (file: string) => readFileSync(join(ROOT, file), 'utf8');

const get = (path: string) => testAddress.fetch(new Request(`https://test.symcrys.org${path}`));

test('the code of the test address answers /sw.js only', () => {
  const sw = get('/sw.js');
  assert.equal(sw.status, 200);
  assert.equal(sw.headers.get('Content-Type'), 'text/javascript');
  for (const p of ['/', '/index.html', '/plane-groups/sw.js', '/plane-groups/missing']) assert.equal(get(p).status, 404, p);
});

test('the removal script deletes the caches of the root only and unregisters itself', async () => {
  const stored: Record<string, string[]> = {
    'plane-groups-1.8.2-old': ['/', '/index.html'],
    'ebenengruppen-1.0.0': ['/index.html'],
    'plane-groups-1.8.2-new': ['/plane-groups/', '/plane-groups/index.html'],
    'plane-groups-installing': [],
    'other-app-1': ['/other/'],
  };
  const done: string[] = [];
  let activate: (e: { waitUntil: (p: Promise<unknown>) => void }) => void = () => {};
  let work: Promise<unknown> = Promise.resolve();
  const self = {
    addEventListener: (kind: string, f: typeof activate) => { if (kind === 'activate') activate = f; },
    registration: { unregister: async () => { done.push('unregister'); } },
    clients: {
      matchAll: async () => ['/plane-groups/notes.html#sec', '/?lang=de#m=group'].map((p) => (
        { url: `https://test.symcrys.org${p}`, navigate: async (to: string) => { done.push(to); } })),
    },
  };
  const caches = {
    keys: async () => Object.keys(stored),
    open: async (n: string) => ({ keys: async () => stored[n].map((p) => ({ url: `https://test.symcrys.org${p}` })) }),
    delete: async (n: string) => { done.push(n); },
  };
  new Function('self', 'caches', await get('/sw.js').text())(self, caches);
  activate({ waitUntil: (p) => { work = p; } });
  await work;
  assert.deepEqual(done, ['plane-groups-1.8.2-old', 'ebenengruppen-1.0.0', 'unregister',
    '/plane-groups/notes.html#sec', '/plane-groups/?lang=de#m=group']);
});

test('only the upload to the test address takes the code along', () => {
  assert.match(read('.github/workflows/ci.yml'), /wrangler" deploy tools\/test-address\.ts --env=""\n/);
  assert.doesNotMatch(read('wrangler.jsonc'), /"main"/);
  assert.doesNotMatch(read('.github/workflows/deploy.yml'), /test-address/);
});
