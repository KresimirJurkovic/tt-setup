# Worklog
Newest first. Append only.

## 2026-12-16
- Phase 1, blades: built `packages/catalogue-scraper` (D-029 to D-032): fetcher with robots.txt, 2 s per host and disk cache; Zod schema; normalisation (weights, plies, handles, style, ratings); append-only ID registry; one adapter per brand for 11 brands; coverage report. 113 Vitest tests against trimmed real pages and units, plus 3 tests that check the committed data (schema, IDs, registry).
- First full live run: `data/blades.json` with 477 current blades (Butterfly 58, JOOLA 28, Nittaku 38, VICTAS 49, Tibhar 57, Yasaka 20, DONIC 80, STIGA 40, andro 29, GEWO 43, XIOM 35), `data/id_registry.json` (B-0001 to B-0477), `data/coverage.md`.
- Not done: rubbers; EU sites for Butterfly/JOOLA (Q-014); penhold-variant grain (Q-013, Q-016); weight bounds (Q-015). One andro tile (a towel) returns 403 and is reported as a failure; it is not a blade.

## 2026-12-15 (late)
- Repo made public. Moved internal notes out of the repo, rewrote docs to be public-safe, squashed history into one commit (D-028). Research findings kept privately; technical questions carried over as Q-011 and Q-012.

## 2026-12-15 (evening)
- Phase 0 foundation: pnpm monorepo, apps/web (Astro 7 + Preact), packages/core placeholder, Vitest unit + integration tests, Playwright e2e (desktop + mobile), GitHub Actions CI (D-024). Branch phase-0-foundation.
- Local quirk: Astro 7 auto-backgrounds `astro preview` when it detects an agent; Playwright uses `--ignore-lock` to keep it in the foreground.
- GitHub Pages deploy workflow added (D-025); Pages must be enabled in repo settings (source: GitHub Actions).
- Catalogue source research done in a separate session; notes kept privately (D-028).

## 2026-12-15 (afternoon)
- Brainstormed the MVP: functionalities, prerequisites, order, tests. Recorded D-007 to D-021, R-009, R-010, Q-006 to Q-008.
- No code written.

## 2026-12-15
- Reviewed the original idea (kept privately).
- Explored new angles: own gear database, bat builder, spin camera, other gaps.
- Set up this docs structure.
- Chose name tt-setup (D-004) and a monorepo (D-005).
- Reviewed an external skill pack; decided to borrow habits instead of installing (D-006).
- No code written.
- Created the repo and pushed these docs as the first commit.
