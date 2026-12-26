# Symmetrie in der Ebene (plane-groups)

Lern-App: Gitter, Elementarzelle und die 17 Ebenengruppen, mit Skript und Quiz.
Live: https://manganite.github.io/plane-groups/ (**in Entwicklung**: Link-Adressen und Speicher noch nicht
stabil, Leitfaden Abschn. 8). Aufbau, Link-Adressen und Werkzeuge: [README.md](README.md).

**Zuerst lesen:** `../crystallography-common/AGENTS.md` (Arbeitsweise, Regeln und Review aller Apps). Fehlt der
Ordner: `https://github.com/manganite/crystallography-common` daneben klonen.

## Befehle

- Tests: `node --test tests/*.test.ts`
- Typen und Lint: `npx tsc -p .`, `npx eslint .` (Pakete wie in `.github/workflows/ci.yml`)
- Bedienung von „Muster entwerfen“ im Browser: `node tools/entwurf-pruefen.ts` (Playwright)

## Regeln, die immer gelten

- Gespräch und Repository auf Deutsch (Schweizer Schreibung).
- Nie auf `main` committen; Mergen, Releases und Tags nur auf Thomas' OK. Die Live-Seite ändert sich nur durch
  einen Release-Tag.
- `lib/common/`, `pakete/gemeinsam/tools/` und `lib/kern/` nie von Hand ändern. symcrys wird nur über `src/kern.ts`
  angebunden.
- Link-Adressen sind Schnittstelle; jeder Eintrag im Speicher heisst `ebenen-…` (`GUIDE.md`, „Konventionen“).
- Jedes neue Feld des Zustands kommt in `zustandPruefen` (`src/zustand.ts`) und `tests/rundlauf.test.ts`.
- Kein LaTeX in App, Skript und Quiz.
- Nur selbst erzeugte Bilder, keine Fotos. Die Vorlesung dient nur zum Abgleich und wird nie zitiert.
- Quizfragen und Skript gibt Thomas fachlich frei.

## Bei Bedarf lesen

| Vor | Lesen |
|---|---|
| jeder Änderung an der App, am Skript oder Quiz | [`GUIDE.md`](GUIDE.md) und `../crystallography-common/LEITFADEN.md` |
| dem Zitieren einer Quelle, Fachfragen, Büchern (bekannte Fehler) | [`docs/literatur.md`](docs/literatur.md) |
| Release | README, „Versionen und Releases“ |

## Review

Stufen wie in `../crystallography-common/AGENTS.md`. Gründlich ist hier: Rechnungen und ihre Anbindung an
symcrys (`src/kern.ts`, `src/symmetrie.ts`, `src/bestimmung.ts`, `src/bahnen.ts`, `src/asymmetrie.ts`,
`src/herkunft.ts`), Link und Speicher (`src/zustand.ts`), fachliche Aussagen in Skript, Quiz und Hilfe, die
Regeldateien, `sw.js` und die Workflows.
