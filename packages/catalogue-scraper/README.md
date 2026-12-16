# @tt-setup/catalogue-scraper

Builds the blade catalogue (`data/blades.json`, `data/id_registry.json`, `data/coverage.md`) from the brands' official sites. Rules: D-029 to D-032 in `docs/DECISIONS.md`.

```sh
pnpm --filter @tt-setup/catalogue-scraper scrape                    # all brands
pnpm --filter @tt-setup/catalogue-scraper scrape -- --only donic    # some brands
pnpm --filter @tt-setup/catalogue-scraper scrape -- --refresh       # ignore the disk cache
pnpm --filter @tt-setup/catalogue-scraper test
```

- `src/adapters/<brand>.ts`: one adapter per brand (discover, fetch, parse).
- `src/lib/`: polite fetcher (robots.txt, 2 s per host, disk cache in `.cache/`), normalisation, Shopify and Shopware helpers, ID registry.
- `src/build.ts`: merges handle variants, assigns IDs, marks vanished blades discontinued.
- `test/fixtures/<brand>/`: trimmed copies of real pages (long descriptions removed).
