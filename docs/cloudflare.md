# Testadresse über Cloudflare

Jeder Stand auf `main` geht nach bestandener Prüfung samt Skript-PDF auf `https://test.symcrys.org`: GitHub baut die
App und lädt `dist/` mit Wrangler in den Cloudflare-Worker `ebenengruppen` (Job `testseite` in
`.github/workflows/ci.yml`, Einstellungen in `wrangler.jsonc`). Cloudflare baut nicht selbst, weil seine Bauumgebung das
PDF nicht erzeugt; das Repository wird dort **nicht** verbunden (Workers Builds bleibt aus).

## Einmalig einrichten

1. Schlüssel erstellen: [Cloudflare, Account API tokens](https://dash.cloudflare.com/?to=/:account/api-tokens),
   **Create Token**, Vorlage **Edit Cloudflare Workers**. Bei den Ressourcen nur das eigene Konto und als Zone nur
   `symcrys.org` wählen; ein Ablaufdatum ist möglich, danach braucht es einen neuen Schlüssel. Den angezeigten
   Schlüssel kopieren; er erscheint nur einmal.
2. [GitHub, Umgebungen des Repositorys](https://github.com/symcrys/plane-groups/settings/environments): die Umgebung
   `test` öffnen oder mit **New environment** anlegen. Unter **Deployment branches and tags** die Wahl **Selected
   branches and tags** treffen und `main` eintragen.
3. In derselben Umgebung unter **Environment secrets** anlegen:
   - `CLOUDFLARE_API_TOKEN`: der Schlüssel aus Schritt 1
   - `CLOUDFLARE_ACCOUNT_ID`: die Konto-ID ([so findet man sie](https://developers.cloudflare.com/fundamentals/account/find-account-and-zone-ids/))
4. Unter **Actions** den letzten Lauf von **CI** auf `main` neu starten (**Re-run all jobs**).

Ohne Schlüssel läuft die Prüfung trotzdem; der Job meldet nur eine Warnung.

## Zu beachten

- Die `workers.dev`-Adresse ist abgeschaltet.
- Ist das Repository doch mit dem Worker verbunden (**Settings**, **Builds**), dort trennen: Ein Build von Cloudflare
  würde den Stand ohne PDF darüberlegen.
- Wer die Adresse kennt, kann die App öffnen (Zugriffsschutz wäre Cloudflare Access). Suchmaschinen werden über
  `X-Robots-Tag` gebeten, sie nicht aufzunehmen.
- Cloudflare setzt in Seiten unter eigener Domain sonst selbst das Skript der Web-Analyse ein. Die Kopfzeile
  `Cache-Control: … no-transform` (`public/_headers`) verhindert das; sie muss bleiben.
- Auf dem iPad in Safari öffnen, **Teilen**, **Zum Home-Bildschirm**. Offline prüfen: einmal mit Netz öffnen, dann im
  Flugmodus. Die installierte App hat einen eigenen Speicher, getrennt von Safari.

Quellen (Cloudflare): [GitHub Actions](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/),
[Rechte für eigene Domains](https://developers.cloudflare.com/workers/authorization/workers/).
