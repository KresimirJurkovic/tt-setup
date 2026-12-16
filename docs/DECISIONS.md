# Decisions
Append only. To change a decision, add a new one and mark the old one superseded.

## D-001: Target the EU market first
Date: 2026-12-15 · Status: active
Why: owner's choice. One home market alone is too small, and EU shops ship across the EU.

## D-002: Lead with the setup builder, not price search
Date: 2026-12-15 · Status: active (pending validation)
Why: a plain price search adds little on its own. A shareable setup brings reach and puts \"buy this setup\" where buying intent is highest.

## D-003: 3D is optional
Date: 2026-12-15 · Status: Superseded by D-017
Why: nice to have (rotate the bat, see plies and handle) but not needed for validation. If built, generate blades from data instead of modelling each one.

## D-004: Name the project tt-setup
Date: 2026-12-15 · Status: active
Why: "What's your setup?" is how players talk, and it matches the builder-first direction (D-002). Rejected: tt-gear (sounds like a catalogue or shop), my.tt (.tt is Trinidad and Tobago's country domain, likely weaker in EU search, and "TT" is ambiguous). Domain: tt-setup.com (ttsetup.com is taken by an unrelated turntable-setup business).

## D-005: One monorepo, no tech stack chosen yet
Date: 2026-12-15 · Status: active
Why: solo developer; the web app, catalogue data and later scrapers share types and one set of docs, so one CLAUDE.md and handover cover everything. No monorepo tooling (Turborepo, Nx) until there are at least two packages that need it.

## D-006: Borrow working habits, don't install external skill packs
Date: 2026-12-15 · Status: active
Why: an external skill pack was reviewed; its doc conventions (docs/adr, GLOSSARY.md, issue tracker) overlap with ours. We keep our docs and adopt the habits instead:
1. **Grill before building**: before any phase or feature, interview one question at a time until every open branch is resolved.
2. **Vertical slices**: every phase is a deployable, testable unit that works on its own (UI to data), never a horizontal layer.
3. **Test-first**: red, green, refactor.
No new documents until the full idea and phases are discussed (owner's request).

## D-007: The MVP answers one question; phases come from its functionalities
Date: 2026-12-15 · Status: active
Question: "Will players build and share their setups?"
Process: list core functionalities → their prerequisites → order and priority → tests (unit + integration, kept simple).
MVP functionalities: Catalogue, Builder, Saved setup + link, Share page + preview, Computed specs (total weight), "Not on the list?" option, Analytics (visits, clicks, links opened by someone other than the creator).
Not in MVP: marketing (follows production), 3D, prices, accounts.

## D-008: Unbranded base visuals until brands grant image rights
Date: 2026-12-15 · Status: active
Why: brand product photos are copyrighted; shop photos with logos removed are still someone else's photos. We draw our own base visuals (blade shape per handle type, rubber surface per colour). Each item has a base visual (always) and an optional official image (once permission is granted). We will ask brands for permission.

## D-009: Catalogue as JSON files in the repo for the MVP
Date: 2026-12-15 · Status: active
Why: reviewable in git, easy to validate with schema tests, no admin UI. Later: scheduled parsing and database storage.

## D-010: Setups are encoded in the share URL (no database in the MVP)
Date: 2026-12-15 · Status: active
Why: nothing to store or lose, preview images cache forever, analytics handled by a separate tool.
Rule: a catalogue ID never changes and is never reused once live. "Not on the list?" text is carried in the URL too.
Trade-off accepted: no editing after sharing, no "my setups" until a later phase.

## D-011: Total weight is an estimate; crowd-sourced weights are tentative
Date: 2026-12-15 · Status: active
How: store uncut weight per rubber and thickness, face dimensions per blade; show "≈ N g (estimate)" = blade weight + each rubber's uncut weight scaled by blade face area / sheet area.
Crowd input (players enter real assembled weight, accepted only within plausible/official margins) is tentative, likely after the MVP (R-009).
Data must come from legitimate sources: brand spec sheets, community data with permission, or our own collection. No bulk copying of other databases (see Q-006).

## D-012: Optional nickname on a setup
Date: 2026-12-15 · Status: active
Why: "Ivan's setup" makes the share preview personal, which gets forwarded. Optional field, carried in the URL (D-010), labelled "nickname" (public), length-limited, basic profanity filter. Without it, the title is the gear list.

## D-013: English only in the MVP
Date: 2026-12-15 · Status: active
Why: gear names are English anyway; "rubber", "forehand", "backhand" are widely understood. "Blade" is the only less common term (consider a small hint). Keep UI texts in one place so a translation layer can be added later without a refactor.

## D-014: Umami (self-hosted, cookieless) for analytics
Date: 2026-12-15 · Status: active
Why: no cookies, so no consent banner on the share page (EU). Start simple: visits, referrers, custom events. Key metric approximated: share-page views that aren't the creator's first view after building (one-time `?new` flag), plus referrers (WhatsApp, Viber, Facebook). More analytics added with later features (e.g. "available in 15 EU shops from X €").

## D-015: Preview images are a small pre-made set, not generated per link
Date: 2026-12-15 · Status: active (exact visuals depend on Q-007)
How: one image per handle type × FH colour × BH colour (at least one side black, so ~11 colour pairs per handle type, ~50 images). Made once, served as static files. Gear names, nickname and weight go into the preview title and description, not into the image.
Still needed: the share page's HTML (title, description, image tags) must be rendered on the server per URL, because chat apps don't run JavaScript when they build a preview. That's one small server route, no image generation.

## D-016: Vitest and Playwright for tests; hosting decided last
Date: 2026-12-15 · Status: active
Framework: see Q-008. Owner reads any code; choose what is best and free for the use case.

## D-017: 3D view dropped
Date: 2026-12-15 · Status: active
Why: brings a one-time wow effect but doesn't help buying or sharing decisions; the owner wouldn't use it. The only real value (showing a blade's plies) is better served by a 2D cross-section diagram, kept as a later idea (R-010).

## D-018: Astro + Preact
Date: 2026-12-15 · Status: active
How: Astro for the site (static by default, zero JS on the share page) plus one server route for /s/* that renders preview tags; Preact (~4 KB, React API) only for the interactive builder island. Core logic (catalogue schema, URL codec, weight calculation) as plain TypeScript packages that don't depend on the framework. Switching to React is a config change if a library ever needs it.

## D-019: MVP phase order
Date: 2026-12-15 · Status: active
0 Foundation (monorepo, Astro + Preact, Vitest, Playwright, CI) → 1 Catalogue (schema, seed JSON, validation, ID-stability test) → 2 Setup link format → 3 Share page → 4 Weight estimate → 5 Builder → 6 "Not on the list" → 7 Analytics.
Before phases 3 and 5 get their UI: agree on what each screen displays, then prototype designs in the thread and pick one (Q-007). Logic can be built and tested before the design is chosen.
In parallel: fill the catalogue from official online sources (brand spec sheets). Missing uncut rubber weights don't block it: those items show weight as unknown until better data is available (Q-006).

## D-020: Test strategy
Date: 2026-12-15 · Status: active
- Unit (Vitest): pure TypeScript packages (link format round trip, weight calculation, catalogue schema). Most tests live here.
- Integration (Vitest): server route output (title, description, image tags per URL); catalogue files valid and no published ID changed.
- End-to-end (Playwright), a few: build → share page → correct preview tags, incl. mobile viewport.
- CI runs everything on every push; red blocks merging. A phase is done only when its tests were written first and pass (D-006).
- Visual regression screenshots: maybe later, once a design is chosen.

## D-021: The Catalogue phase includes source research for every data field
Date: 2026-12-15 · Status: active
For each field (especially uncut rubber weight), find the best legitimate source and document it (source, coverage, reliability, terms of use) in the owner's private research notes. Findings feed the MVP JSON and later the database and scheduled parsing. Sources must be legal and ethical (D-011).

## D-022: Setup flow simplifications (MVP)
Date: 2026-12-15 · Status: active
- Plain links, not signed (impersonation by hand-crafted links is an accepted risk for now).
- "Favorite" (not "save"): adds a setup's link to the favorites list in this browser.
- Dropped: "This is mine" button, in-app browser hint. Focus on the basics.
- Anything stored in the browser is a stopgap. It must sit behind an interface (e.g. a setups repository) so it can be replaced by server logic and a database later without touching the UI. Future goal: the same experience on every browser and platform, and setups that can be updated in place (old links showing the latest version) once a database exists.

## D-023: Builder interaction principles
Date: 2026-12-15 · Status: active (layout open, Q-007)
- One screen with Blade, Forehand and Backhand as cards (no wizard). Owner's layout idea: cards in a left column, fields for the selected card on the right; sketch it alongside other variations.
- Auto-advance and auto-focus wherever it saves a tap (apply across the app). Optimistic rendering later, when there are server calls.
- Typeahead with aliases (d09, t05, h3), popular items first. Smart defaults shown as one-tap chips: handle FL, thickest available, FH red / BH black (auto-flip). "Same as forehand" button. Nickname optional, pre-filled with the last one used.
- Favorites stay in the MVP (browser list behind a DB-ready interface, D-022); different devices showing different favorites is accepted until the database phase.

## D-024: Phase 0 tooling
Date: 2026-12-15 · Status: active
- pnpm workspaces (`apps/*`, `packages/*`), Node 22+. No Turborepo/Nx (D-005).
- TypeScript 6 (strictest settings: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`). TypeScript 7 not used yet because `@astrojs/check` supports only up to 6.
- Astro 7 static output for now; the server adapter is chosen in Phase 3 together with hosting.
- Tests: Vitest per package; Astro pages tested through the Astro container API; Playwright runs every e2e test on desktop and on a mobile viewport (Pixel 7).
- CI: GitHub Actions runs typecheck, tests, build and e2e on every push to main and every pull request.

## D-025: Build and run on GitHub Pages
Date: 2026-12-15 · Status: active (owner requirement)
How: `.github/workflows/deploy-pages.yml` builds `apps/web` and publishes it on every push to main. Origin and base path come from GitHub Pages' own settings (`actions/configure-pages`), so the same build works at `<user>.github.io/tt-setup` and later at tt-setup.com. Internal links must use `import.meta.env.BASE_URL`.
Requirements: Pages source set to "GitHub Actions" in repo settings. Pages from a private repo needs GitHub Pro (or a public repo); the published site itself is always public.
Constraint: Pages is static only. The per-link preview tags planned for `/s/...` (D-015) need a server route; see Q-010.

## D-026: GitHub Pages until Phase 3, then move hosting
Date: 2026-12-15 · Status: active
Why: share previews (D-015) need per-link HTML from a server, which Pages can't do. Pages serves Phases 0–2; in Phase 3 the whole site moves to a host with server routes (choice made then). Keep the code host-agnostic until then.

## D-027: CI skips what a change can't affect
Date: 2026-12-15 · Status: active (owner requirement)
- Changes only under `docs/` or to `*.md` files don't run CI.
- Pull requests run typecheck, tests and build only for changed packages plus the packages that depend on them (`scripts/affected-filter.sh`, pnpm `...[base]` filter). E2E runs only when `@tt-setup/web` is affected.
- If shared config changes (root package.json, lockfile, tsconfig.base.json, .nvmrc, .github/, scripts/), everything runs.
- Every push to `main` runs everything, as the safety net.
- Granularity is the package, not the single test: inside an affected package the whole suite runs (fast, and avoids missed cross-file effects).
- If branch protection with required checks is added later, docs-only PRs need a passing placeholder check, because a skipped workflow leaves a required check pending.

## D-028: Public repo, private notes
Date: 2026-12-15 · Status: active
The repo became public (free GitHub Pages). Business analysis, research notes, outreach and anything about people stay in the owner's private Claude project; the repo keeps only what's needed to build (see CLAUDE.md). History was squashed into one commit when this rule was introduced.

## D-029: Blade catalogue is scraped from official brand sites
Date: 2026-12-16 · Status: active
What: `packages/catalogue-scraper` (TypeScript, D-024) writes `data/blades.json` and `data/coverage.md` for 11 brands: Butterfly, JOOLA, Nittaku, VICTAS, Tibhar, Yasaka, DONIC, STIGA, andro, GEWO, XIOM. Run with `pnpm --filter @tt-setup/catalogue-scraper scrape` (`--only donic,gewo`, `--refresh`).
Rules:
- Official brand sites only (see D-032), never third-party databases or shops (D-011, D-021).
- One adapter per brand (discover, fetch, parse), isolated so one broken site can't stop the others. JSON endpoints first (Shopify, WordPress REST, Next.js data); no headless browser needed for any brand.
- Polite fetching: robots.txt respected, at most one request per 2 s per host, a named User-Agent linking to this repo, raw responses cached on disk (`.cache/`, gitignored) so re-runs and debugging don't hit the sites again. No terms of use forbidding automated access were found on the brand sites checked.
- Every value carries its `source_url` and `checked_at`. A value the brand doesn't publish is `null`. Nothing is guessed, and specs written only as prose are not extracted.
- Output is validated with Zod; a schema test checks the committed data (D-020).

## D-030: Blade IDs are append-only
Date: 2026-12-16 · Status: active
- IDs are `B-0001`, `B-0002`, … kept in `data/id_registry.json`, keyed by brand + normalised model name. An ID is never reused or renumbered (D-010).
- A blade that disappears from its brand's site stays in the catalogue with `status: "discontinued"`; if it comes back it is `current` again with the same ID.
- A brand whose run fails, or finds zero blades, is left untouched, so a broken site never marks a whole brand discontinued.
- Renaming on the brand's side creates a new ID; merging old and new by hand is allowed through `aliases`, never by changing an ID.

## D-031: Blade data normalisation
Date: 2026-12-16 · Status: active
- Canonical brand names as above; model names keep their original letters (diacritics, case as published, e.g. "FÉLIX LEBRUN ALL").
- Handle variants of one blade merge into one record with a list of handle codes: FL (flared/concave/konkav/"Master"), ST (straight/gerade/"Classic", also "Straight XL"), AN (anatomic), CO (conic/konisch), CS (Chinese penhold), JP (Japanese penhold), KO (Korean penhold), PH (penhold, type not stated). When variants disagree on a value, the first one is kept and the conflict is listed in `coverage.md`.
- Style keeps the published text and adds classes (DEF … OFF+); "AR" is read as ALL (DONIC and GEWO use it for Allround).
- Brand speed/control ratings are stored as published with the brand's scale described; they are never converted between brands.
- Weight: "85 g ±5" → `{min: 80, max: 90}`, "82-88 g" → range, a single number stays a number. A bound only ("< 80 g") is `null`, with a note.
- Plies: total count, composition ("5+2") and the published text, so the original is always visible.

## D-032: Which site counts as "official" per brand
Date: 2026-12-16 · Status: active
Where a brand runs regional sites, the scraper uses the one with the most complete spec data that is reachable: Butterfly from butterflyonline.com (its North American site, one spec table for all blades), JOOLA from joola.com (USA), Nittaku from nittaku.tt (Nittaku's official distributor for Germany/Europe), Yasaka from yasakatabletennis.com (yasaka.se redirects there), VICTAS from victas.com/en_gb, DONIC from donic.com/en, STIGA from stigasports.com/en (blades found through the sitemap, because the listing comes from a third-party search service), andro from andro.de/en, GEWO from gewo-tt.com, Tibhar from tibhar.info, XIOM from xiom.eu. Other brands sold on these sites (e.g. Nittaku on donic.com, Hallmark on gewo-tt.com) are skipped. EU sites for Butterfly and JOOLA: Q-014.
