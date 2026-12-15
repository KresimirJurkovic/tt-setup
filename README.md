# tt-setup

Build, preview and share your table tennis racket setup (blade + rubbers).
Domain: tt-setup.com. Early stage: see `docs/HANDOVER.md` for the current state.

## The idea
Table tennis players constantly ask each other "what's your setup?": which blade, which forehand and backhand rubber, what thickness and colour. Today the answer is a line of text in a chat or forum post.

**tt-setup** turns that into a link:
1. **Build** your setup in a few taps: pick a blade, a forehand rubber and a backhand rubber from a catalogue (or type it in if it's not on the list).
2. **See** it as one clear card: the parts, thickness and colour, and an estimated total weight.
3. **Share** one short link. In WhatsApp, Viber or a forum it shows a proper preview, and friends can open it, favorite it, or use it as a starting point for their own setup.

**The MVP answers one question:** will players build and share their setups? (D-007) We test it with a small group of players first, then roll it out across the EU.

**Later, if it works:** a growing equipment catalogue with parameter filters, "buy this setup" with prices across EU shops, rubber-age reminders, and a table-tennis-savvy assistant. The setup builder comes first because a shared setup brings players in; search and price comparison are built on top (D-002).

All decisions: `docs/DECISIONS.md`.

## Getting started
Requires Node 22+ and pnpm (`corepack enable` gives you the right version).

```bash
pnpm install
pnpm dev          # http://localhost:4321
```

## Checks
```bash
pnpm typecheck    # TypeScript + astro check
pnpm test         # unit + integration (Vitest)
pnpm test:e2e     # end-to-end (Playwright, desktop + mobile viewport)
pnpm test:affected  # only packages changed vs origin/main, plus their dependents
```
First e2e run: `pnpm --filter @tt-setup/web exec playwright install chromium`.
CI skips what a change can't affect (D-027): docs-only changes run nothing, pull requests run only affected packages (e2e only when the web app is affected), and every push to `main` runs everything.

## Deployment
Every push to `main` builds `apps/web` and publishes it to GitHub Pages (`.github/workflows/deploy-pages.yml`, D-025).
One-time setup: repo **Settings → Pages → Source: GitHub Actions**. Pages from a private repo requires GitHub Pro.
The workflow reads the site URL and base path from Pages itself, so adding the custom domain later needs no code change.

## Layout
- `apps/web`: the Astro site (Preact for interactive parts)
- `packages/core`: framework-independent domain logic (catalogue, link format, weight), see D-018
- `docs/`: project memory (start with `docs/HANDOVER.md`)
