// Service Worker: hält alle Dateien der App für den Offline-Betrieb vor (z. B. im Hörsaal ohne WLAN).
// Je Stand ein eigener Cache; eine neue Fassung wird beim nächsten Öffnen geladen, alte Caches werden entfernt.
import { VERSION } from './src/version.ts';

// nur, was dieser Service Worker braucht (die Typen der lib „webworker“ vertragen sich nicht mit denen der Seite)
type Ereignis = Event & { waitUntil: (p: Promise<unknown>) => void };
type Abruf = Event & { request: Request, respondWith: (r: Promise<Response>) => void };
declare const self: {
  /** Vom Build eingesetzt (vite.config.ts): jede gebaute Datei mit ihrer Prüfsumme. */
  __WB_MANIFEST: { url: string, revision: string | null }[];
  location: Location;
  clients: { claim: () => Promise<void> };
  skipWaiting: () => Promise<void>;
  addEventListener: {
    (art: 'install' | 'activate', f: (e: Ereignis) => void): void;
    (art: 'fetch', f: (e: Abruf) => void): void;
  };
};

const LISTE = self.__WB_MANIFEST;

/** Kurze Prüfsumme der Liste (FNV-1a): Ändert sich eine Datei, heisst der Cache neu. */
function pruefsumme(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

// Präfix je App eindeutig wählen und nicht ändern: activate löscht alte Caches nach dem Präfix
const CACHE = `ebenengruppen-${VERSION}-${pruefsumme(JSON.stringify(LISTE))}`;
const FILES = ['./', ...LISTE.map((e) => e.url)];

/** Eigenständige Seiten; jeder andere Seitenaufruf (z. B. ./ oder ?sw) führt zur App. */
const PAGES = ['index.html', 'skript.html', 'skript.de.html', 'quiz.html', 'hilfe.html'];

self.addEventListener('install', (event) => {
  // cache: 'reload' umgeht den HTTP-Cache des Browsers, damit keine Dateien der Vorversion übernommen werden
  const reqs = FILES.map((f) => new Request(f, { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(reqs)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ebenengruppen-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Seitenaufrufe (auch mit Suchparametern) liefern ihre Seite, sonst index.html; alles andere aus dem Cache, sonst Netz
  const path = new URL(req.url).pathname;
  const page = PAGES.find((p) => path.endsWith('/' + p));
  // Dateien wie skript.pdf kommen aus dem Netz, nicht als index.html
  const datei = /\.[a-z0-9]+$/i.test(path) && !path.endsWith('.html');
  const key = req.mode === 'navigate' && !datei ? page || 'index.html' : req;
  event.respondWith(
    caches.open(CACHE)
      .then((c) => c.match(key, { ignoreSearch: true }))
      .then((hit) => hit || fetch(req)),
  );
});
