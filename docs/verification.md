# Verifying a change

Run before a pull request is handed over, and report the result in the pull request. After a failure,
re-run what failed.

## 1. Checks

```bash
npm ci
npm run typen
npm run lint
npm test
npm run build
node tools/bau-pruefen.ts     # the offline list covers the built app
npm run pdf                   # script as PDF, both languages; needs the build
npm run pruefen:browser       # operates the app in Chromium; needs the build
npm run test:browser          # browser tests of the shared package
```

The last three need Chromium for Playwright: `npx playwright install chromium`, or set
`CHROMIUM_PFAD` to an existing one (cloud sessions: `/opt/pw-browsers/chromium`).

When the look of the interface changes, also renew the pictures of the help page, both languages:
`npm run hilfe-bilder`.

## 2. Operate the app in a browser

```bash
npm run build
node pakete/gemeinsam/tools/server.ts dist 4173
```

Open `http://127.0.0.1:4173/?sw` (`?sw` switches the service worker on locally). Use what the change
touches, as a user would:

- English and German (`?lang=de` and the switch in the header), in both directions;
- light and dark;
- tablet (landscape and portrait) and phone width;
- with the keyboard;
- offline: load once, reload, cut the network, reload;
- the browser console stays free of errors.

Do not check offline with `npm run preview`: its `Vary: Origin` header makes the cache miss the
scripts, which the real hosting does not.

## 3. Report

What was run, with the result; what was operated, with screenshots where the look changed; what was
not checked (for example a real iPad or phone, Safari).
