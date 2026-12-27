# Plane groups

Learning app: lattices, the unit cell and the 17 plane groups, with script and quiz. What it is for:
[`PRODUCT.md`](PRODUCT.md); structure, link addresses and tools: [`README.md`](README.md). **In
development:** link addresses and storage are not yet stable.

This file is the source of the rules of this repository, for people and agents. The standard of the
organisation: [symcrys/.github](https://github.com/symcrys/.github).

## Commands

- Set up: `npm ci`; view locally: `npm run dev`
- Tests: `npm test`
- Types and lint: `npm run typen`, `npm run lint`
- Build and offline list: `npm run build`, `node tools/bau-pruefen.ts`
- Everything before a pull request: [`docs/verification.md`](docs/verification.md)

## Rules that always hold

- Conversation in German; everything new in the repository in English. What is still in German
  (identifiers, comments, documents) is translated as its own item, not along the way.
- The app, help, script and quiz are in English and German. They start in English and switch under the
  same address. Every change of text is made in both; German in Swiss spelling (ss).
- Every statement about the subject has a source (section, page or figure). Only self-made images, no
  photos, no figures from books or slides. The lecture notes serve for comparison only and are never
  cited; the app is understandable without the lecture.
- The maintainer approves the subject matter of script and quiz.
- Static app: no data to third parties, no external fonts or scripts.
- `symcrys` (npm package, pinned version) is used only through `src/kern.ts`. What it can calculate is
  not calculated in the app; what it lacks becomes an issue there.
- What the app family shares belongs in `pakete/gemeinsam/`, not in `src/`.
- Link addresses are an interface. Every entry in browser storage is named `ebenen-…`.
- Every new field of the state goes into `zustandPruefen` (`src/zustand.ts`) and
  `tests/rundlauf.test.ts`.
- No LaTeX in app, script and quiz.
- A new runtime dependency only with the maintainer's consent.
- Public repository: nothing private. On the maintainer's computer commit and tag with the GitHub
  noreply address.

## Read when needed

| Before | Read |
|---|---|
| any change of the app, script or quiz | [`GUIDE.md`](GUIDE.md) and the [family guide](https://github.com/manganite/crystallography-common/blob/main/LEITFADEN.md) (both German; where the family guide differs from this file, for example on language or build, this file wins) |
| a change of features, content or scope | [`PRODUCT.md`](PRODUCT.md) |
| a change of the interface | [`DESIGN.md`](DESIGN.md) |
| storage, links, anything loaded at runtime, hosting | [`SECURITY.md`](SECURITY.md) |
| citing a source, subject questions, known errors in books | [`docs/literatur.md`](docs/literatur.md) |
| handing over a change | [`docs/verification.md`](docs/verification.md) |
| reviewing | [`REVIEW.md`](REVIEW.md) |
| a release | [`README.md`](README.md), "Versionen und Releases" |

## Way of working

- Ask when something is unclear; say so when you do not know.
- A question that would change the plan, a rule, a convention or the design goes to the maintainer
  with options and a recommendation, before the work.
- Open work, ideas, bugs and questions are issues; larger work is an `epic` issue. No TODO, STATUS or
  BACKLOG files.
- An issue labelled `idea` is not commissioned: implement it only on the maintainer's word.
- One pull request, one item; what turns up on the way becomes an issue. A pull request that changes a
  rule changes its file too.
- Never commit to `main`: a short-lived branch, then a pull request.
- Merging, releases, tags and publishing only on the maintainer's OK. The public site changes only
  with a release tag.
- The description of a pull request says what changes and why, what was verified and what not, and,
  under "Review", tier, last reviewed commit, findings and what was done about each.

## Review

Every pull request gets an independent review before it is merged: an agent given only repository,
branch and purpose, or `/code-review`. It follows [`REVIEW.md`](REVIEW.md) and reviews the change
(`git diff main...HEAD`), not the project. Findings are verified, then fixed or answered in the pull
request; a follow-up starts at the last reviewed commit. No Claude review in GitHub Actions (cost).

| Tier | What | Check |
|---|---|---|
| Normal | everything not listed under thorough | review of the diff (`/code-review medium`) |
| Thorough | calculations and their use of symcrys (`src/kern.ts`, `src/symmetrie.ts`, `src/bestimmung.ts`, `src/bahnen.ts`, `src/asymmetrie.ts`, `src/herkunft.ts`), link and storage (`src/zustand.ts`), statements about the subject in script, quiz and help, rule files, `sw.ts`, `vite.config.ts`, workflows, deleting or moving content | as normal, plus claims against their sources and the whole of `docs/verification.md` (`/code-review high`) |

When in doubt, thorough.
