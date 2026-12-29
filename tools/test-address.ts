// Code of the test address only (job “test-site” in .github/workflows/ci.yml names it, wrangler.jsonc does not, so
// that the live site stays without code). The app once lived at the root of test.symcrys.org. A browser that opened it
// then still runs that service worker, which answers every page below with the old start page. It asks for /sw.js at
// each visit: what it gets here takes its place, removes its caches and unregisters itself. The app itself comes from
// the assets under /plane-groups/, not from this code.

const REMOVE_ROOT_WORKER = `// Removes the service worker of the time when the app lived at the root of this address.
const APP = '/plane-groups/';

self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));

self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const name of await caches.keys()) {
    if (!name.startsWith('plane-groups-') && !name.startsWith('ebenengruppen-')) continue;
    // the app under APP uses the same prefix: only caches that hold files and none of them below APP
    const files = await (await caches.open(name)).keys();
    if (files.length && files.every((f) => !new URL(f.url).pathname.startsWith(APP))) await caches.delete(name);
  }
  await self.registration.unregister();
  // open pages still show the old state: load them again, those of the root under APP
  for (const page of await self.clients.matchAll({ type: 'window' })) {
    const { pathname, search, hash } = new URL(page.url);
    const path = pathname.startsWith(APP) ? pathname : APP + pathname.slice(1);
    page.navigate(path + search + hash).catch(() => {});
  }
})()));
`;

export default {
  fetch(request: Request): Response {
    if (new URL(request.url).pathname !== '/sw.js') return new Response(null, { status: 404 });
    return new Response(REMOVE_ROOT_WORKER, {
      headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    });
  },
};
