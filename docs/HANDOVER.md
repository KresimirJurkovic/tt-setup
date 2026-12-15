# Handover
Last updated: 2026-12-15

## In one sentence
We're building the MVP of **tt-setup**: players build their racket setup (blade + FH + BH rubber), get a share link with a good chat preview, and we measure whether they share it.

## Where we are
- Brainstorm of the full MVP done (D-007 to D-027). Phase 0 foundation built (D-024): monorepo, Astro + Preact, Vitest, Playwright, CI.
- MVP question: "Will players build and share their setups?" (D-007).
- Key choices: catalogue as JSON (D-009), setup encoded in the URL, no database (D-010), pre-made preview images (D-015), English only (D-013), Umami analytics (D-014), Astro + Preact (D-018), tests (D-020). 3D dropped (D-017).
- Phase order: D-019. Link format, use cases and browser storage discussed in thread; flow simplifications D-022, builder principles D-023.
- Share page content is parked until the owner sketches screens (Q-007).

## Next steps
1. Agree on what each screen displays (share page, builder), then prototype designs in the thread and pick one (Q-007).
2. Phase 1: catalogue (D-021). Source research is done and kept privately; open technical question on catalogue IDs (Q-011).
3. Get data and image permissions where needed (Q-006, D-008).

## Blockers
None. Runs on GitHub Pages (D-025); hosting moves to a host with server routes in Phase 3 (D-026).

## Important context
- Owner: experienced web developer who reads any code. A small group of players is the first test group.
- Target market: EU first.
- Working style: grill before building, one question at a time; no new documents unless agreed; record every decision here in docs.
- The repo is public: internal notes stay out of it (see CLAUDE.md).
