# Handover
Last updated: 2026-12-16

## In one sentence
We're building the MVP of **tt-setup**: players build their racket setup (blade + FH + BH rubber), get a share link with a good chat preview, and we measure whether they share it.

## Where we are
- Brainstorm of the full MVP done (D-007 to D-027). Phase 0 foundation built (D-024): monorepo, Astro + Preact, Vitest, Playwright, CI.
- MVP question: "Will players build and share their setups?" (D-007).
- Key choices: catalogue as JSON (D-009), setup encoded in the URL, no database (D-010), pre-made preview images (D-015), English only (D-013), Umami analytics (D-014), Astro + Preact (D-018), tests (D-020). 3D dropped (D-017).
- Phase order: D-019. Link format, use cases and browser storage discussed in thread; flow simplifications D-022, builder principles D-023.
- Share page content is parked until the owner sketches screens (Q-007).
- **Phase 1, blades: done for review.** `packages/catalogue-scraper` scrapes 11 brands' official sites (D-029, D-032) into `data/blades.json` (477 blades), with stable IDs in `data/id_registry.json` (D-030) and per-brand field coverage in `data/coverage.md`. Normalisation rules: D-031.

## How the blade catalogue works
- Run: `pnpm --filter @tt-setup/catalogue-scraper scrape` (all brands, about 1 minute with a warm cache, a few minutes cold). `-- --only donic,gewo` runs some brands; `-- --refresh` ignores the cache.
- Each brand has one adapter in `packages/catalogue-scraper/src/adapters/`. Tests use trimmed real pages in `test/fixtures/<brand>/`. When a site changes, save the new page as a fixture, fix the adapter test-first.
- `data/coverage.md` lists what each brand doesn't publish, value conflicts between handle variants, and failures. Read it after every run.
- Never edit `data/blades.json` or the registry by hand except to add aliases (D-030).

## Next steps
1. Owner reviews the blade data and answers Q-013 to Q-016 (penhold variants, EU sites for Butterfly/JOOLA, weight bounds, STIGA variants).
2. Rubbers: same scraper approach, plus the rubber ID question (Q-011) and uncut weights (Q-006).
3. Agree on what each screen displays (share page, builder), then prototype designs in the thread and pick one (Q-007).
4. Get data and image permissions where needed (Q-006, D-008).

## Blockers
None. Runs on GitHub Pages (D-025); hosting moves to a host with server routes in Phase 3 (D-026).

## Important context
- Owner: experienced web developer who reads any code. A small group of players is the first test group.
- Target market: EU first.
- Working style: grill before building, one question at a time; no new documents unless agreed; record every decision here in docs.
- The repo is public: internal notes stay out of it (see CLAUDE.md).
- The scraper needs network access to the 11 brand sites (and yasakatabletennis.com); cloud sessions must allow those hosts.
