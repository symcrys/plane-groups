# Testadresse über Cloudflare einrichten

Einmalig; danach wird jeder Stand auf `main` von selbst ausgeliefert. Vorbereitet ist `wrangler.jsonc`.

Voraussetzung: Die App liegt in einem Repository der GitHub-Organisation, und du bist Owner der Organisation.

1. [dash.cloudflare.com](https://dash.cloudflare.com) öffnen, **Workers & Pages**, **Create application**, **GitHub**.
2. GitHub anmelden, falls gefragt. Fehlt die Organisation in der Auswahl: **Add GitHub account**, die Organisation
   wählen, **Only select repositories** und nur das Repository der App anhaken.
3. Das Repository wählen und eintragen:
   - Name des Workers: `ebenengruppen` (muss zu `wrangler.jsonc` passen)
   - Build command: `npm run build`
   - Deploy command: die Vorgabe `npx wrangler deploy` lassen
4. **Save and Deploy**.
5. Auf dem iPad in Safari öffnen, **Teilen**, **Zum Home-Bildschirm**. Offline prüfen: einmal mit Netz öffnen, dann
   im Flugmodus.

Zu beachten:

- Die Adresse ist `test.symcrys.org` (in `wrangler.jsonc`); die `workers.dev`-Adresse ist abgeschaltet.
- Wer die Adresse kennt, kann die App öffnen (Zugriffsschutz wäre Cloudflare Access). Suchmaschinen werden über
  `X-Robots-Tag` gebeten, sie nicht aufzunehmen.
- Cloudflare setzt in Seiten unter eigener Domain sonst selbst das Skript der Web-Analyse ein. Die Kopfzeile
  `Cache-Control: … no-transform` (`public/_headers`) verhindert das; sie muss bleiben.
- Mit diesem Build fehlt das PDF des Skripts auf der Testadresse: Es braucht Chromium und wird bisher nur beim
  Deploy auf GitHub Pages und beim Hochladen von Hand erzeugt.
- Die installierte App hat auf dem iPad einen eigenen Speicher, getrennt von Safari.

Quellen (Cloudflare): [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/),
[GitHub-Anbindung](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/),
[Build-Einstellungen](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).
