# Plane groups

Learning app: lattices, the unit cell and the 17 plane groups, with script and quiz. What it is for:
[`PRODUCT.md`](PRODUCT.md); structure, link addresses and tools: [`README.md`](README.md). **In
development:** link addresses and storage are not yet stable.

This file is the source of the rules of this repository, for people and agents. The standard of the
organisation: [symcrys/.github](https://github.com/symcrys/.github).

## Commands

- Set up: `npm ci`; view locally: `npm run dev`
- Tests: `npm test`
- Types and lint: `npm run typecheck`, `npm run lint`
- Build and offline list: `npm run build`, `node tools/check-build.ts`
- Everything before a pull request: [`docs/verification.md`](docs/verification.md)

## Rules that always hold

- Conversation in German; new files and code in English. A document that is still German is amended in
  German; translating it, and German identifiers and comments, is its own item, not done along the way.
- The app, help, script and quiz are in English and German. They start in English and switch under the
  same address. Every change of text is made in both; German in Swiss spelling (ss).
- Every statement about the subject has a source (section, page or figure). Only self-made images, no
  photos, no figures from books or slides. The lecture notes serve for comparison only and are never
  cited; the app is understandable without the lecture.
- The maintainer approves the subject matter of script and quiz. A new or changed quiz question goes
  back to `status: 'draft'`, and in the shared question list to `urteil: 'offen'` with a note, until
  the maintainer approves it
  ([how](https://github.com/manganite/crystallography-common/blob/main/docs/quiz-vorschau.md)).
- Static app: no data to third parties, no external fonts or scripts.
- `symcrys` (npm package, pinned version) is used only through `src/core.ts`. What it can calculate is
  not calculated in the app; what it lacks becomes an issue there.
- What the app family shares belongs in [app-kit](https://github.com/symcrys/app-kit) (npm package
  `@symcrys/app-kit`, pinned version), not in `src/`; what it lacks becomes an issue there.
- Link addresses are an interface. Every entry in browser storage is named `plane-groups-…`.
- Every new field of the state goes into `checkState` (`src/state.ts`) and
  `tests/roundtrip.test.ts`.
- No LaTeX in app, script and quiz.
- A new runtime dependency only with the maintainer's consent.
- Public repository: nothing private. On the maintainer's computer commit and tag with the GitHub
  noreply address.

## Read when needed

| Before | Read |
|---|---|
| any change of the app, script or quiz | [`GUIDE.md`](GUIDE.md) and the [family guide](https://github.com/manganite/crystallography-common/blob/main/LEITFADEN.md) (the family guide is German; where it differs from this file, for example on language or build, this file wins) |
| a change of features, content or scope | [`PRODUCT.md`](PRODUCT.md) |
| a change of the interface | [`DESIGN.md`](DESIGN.md) |
| storage, links, anything loaded at runtime, hosting | [`SECURITY.md`](SECURITY.md) |
| citing a source, subject questions, known errors in books | [`docs/literatur.md`](docs/literatur.md) and the [general rules on literature](https://github.com/manganite/crystallography-common/blob/main/docs/literatur.md) |
| handing over a change | [`docs/verification.md`](docs/verification.md) |
| reviewing | [`REVIEW.md`](REVIEW.md) |
| a release | [`README.md`](README.md), "Versions and releases" |

## Way of working

- Ask when something is unclear; say so when you do not know.
- A question that would change the plan, a rule, a convention or the design goes to the maintainer
  with options and a recommendation, before the work.
- Open work, ideas, bugs and questions are issues; larger work is an `epic` issue. No TODO, STATUS or
  BACKLOG files.
- An issue labelled `idea` is not commissioned: implement it only on the maintainer's word.
- One pull request, one item; what turns up on the way becomes an issue. A pull request that changes a
  rule changes its file too.
- Never commit to `main`: a short-lived branch, then a pull request. Do not override the protection
  of `main` as administrator unless the maintainer says so.
- A change a user notices gets an entry in `CHANGELOG.md` under `[Unreleased]`.
- Merging, releases, tags and publishing only on the maintainer's OK. The public site changes only
  with a release tag; every merge to `main` goes to the test address once CI has passed
  ([`docs/cloudflare.md`](docs/cloudflare.md)).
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
| Thorough | calculations and their use of symcrys (`src/core.ts`, `src/symmetry.ts`, `src/determination.ts`, `src/orbits.ts`, `src/asymmetric-unit.ts`, `src/derivation.ts`), the data of the groups (`src/plane-groups.ts`), link, storage and quiz or experiment progress (`src/state.ts` and any other code that reads or writes them), a new version of `@symcrys/app-kit`, statements about the subject in script, quiz and help, rule files, `sw.ts`, `vite.config.ts`, `public/_headers`, `wrangler.jsonc`, `tools/wrangler/`, workflows, releases, deleting or moving content | as normal, plus claims against their sources and the whole of `docs/verification.md` (`/code-review high`) |

When in doubt, thorough.
