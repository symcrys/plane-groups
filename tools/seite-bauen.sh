#!/bin/sh
# Stellt die auszuliefernden Dateien nach _site/ zusammen (GitHub Pages und Cloudflare).
set -eu
cd "$(dirname "$0")/.."
rm -rf _site
mkdir _site
cp -r index.html skript.html quiz.html hilfe.html manifest.webmanifest sw.js LICENSE js lib icons hilfe _site/
# Cloudflare: ohne die Umschreibung von HTML-Adressen (wrangler.jsonc) liefert die Wurzel sonst nichts aus
printf '/ /index.html 200\n' > _site/_redirects
# Testadresse: Suchmaschinen sollen sie nicht aufnehmen (vor der Veröffentlichung entfernen)
# no-transform: sonst setzt Cloudflare in jede Seite das Skript der Web-Analyse ein (Daten an Dritte)
printf '/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: public, max-age=0, must-revalidate, no-transform\n' > _site/_headers
# Cloudflare baut bei jedem Push, ohne neue Version: ein Offline-Cache je Commit, sonst bliebe die installierte App
# beim alten Stand
if [ -n "${WORKERS_CI_COMMIT_SHA:-}" ]; then
  kurz=$(printf %.7s "$WORKERS_CI_COMMIT_SHA")
  sed -i 's/^\(const CACHE = `ebenengruppen-${VERSION}\)`/\1-'"$kurz"'`/' _site/sw.js
fi
