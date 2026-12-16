import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { EnvHttpProxyAgent, fetch, setGlobalDispatcher } from "undici";
import { ADAPTERS } from "./adapters/index.ts";
import { buildCatalogue } from "./build.ts";
import { renderCoverage } from "./coverage.ts";
import { Fetcher, type RawFetch } from "./lib/fetcher.ts";
import { emptyRegistry } from "./lib/ids.ts";
import { runAdapter } from "./run.ts";
import { CatalogueSchema, IdRegistrySchema } from "./schema.ts";
import type { BrandResult } from "./types.ts";

/**
 * Usage: pnpm --filter @tt-setup/catalogue-scraper scrape [--only Brand,Brand] [--refresh]
 * Writes data/blades.json, data/id_registry.json and data/coverage.md at the repo root.
 */
const here = dirname(fileURLToPath(import.meta.url));
const pkg = resolve(here, "..");
const repo = resolve(pkg, "../..");
const dataDir = join(repo, "data");

const args = process.argv.slice(2).filter((a) => a !== "--");
const only = args.includes("--only") ? args[args.indexOf("--only") + 1]?.split(",").map((s) => s.toLowerCase()) : undefined;
const refresh = args.includes("--refresh");

setGlobalDispatcher(new EnvHttpProxyAgent());

const rawFetch: RawFetch = async (url, init) => {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: init.headers,
        method: init.method ?? "GET",
        ...(init.body ? { body: init.body } : {}),
        redirect: "follow",
        signal: AbortSignal.timeout(60_000),
      });
      return { status: res.status, url: res.url, text: () => res.text() };
    } catch (e) {
      lastError = e;
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
  throw lastError;
};

async function readJson(path: string): Promise<unknown> {
  return existsSync(path) ? JSON.parse(await readFile(path, "utf8")) : null;
}

async function main() {
  const now = new Date().toISOString();
  const previousRaw = await readJson(join(dataDir, "blades.json"));
  const previous = previousRaw ? CatalogueSchema.parse(previousRaw) : null;
  const registryRaw = await readJson(join(dataDir, "id_registry.json"));
  const registry = registryRaw ? IdRegistrySchema.parse(registryRaw) : emptyRegistry();

  const adapters = ADAPTERS.filter((a) => !only || only.includes(a.brand.toLowerCase()));
  const fetcher = new Fetcher({ cacheDir: join(pkg, ".cache"), rawFetch, refresh });

  const results: BrandResult[] = await Promise.all(
    adapters.map(async (adapter) => {
      const started = Date.now();
      console.log(`[${adapter.brand}] start`);
      const r = await runAdapter(adapter, fetcher, (m) => console.warn(m));
      const secs = Math.round((Date.now() - started) / 1000);
      console.log(r.ok ? `[${adapter.brand}] ${r.blades.length} blade pages, ${r.failures.length} failures, ${secs} s` : `[${adapter.brand}] FAILED: ${r.error}`);
      return r;
    }),
  );

  // A partial run (--only) must not mark the other brands' blades as discontinued.
  const catalogue = buildCatalogue({ previous, registry, results, now });
  const allResults = [
    ...results,
    ...(only
      ? ADAPTERS.filter((a) => !only.includes(a.brand.toLowerCase())).map(
          (a): BrandResult => ({ brand: a.brand, site: a.site, ok: false, error: "not run (--only)", blades: [], failures: [], notes: [], requests: 0 }),
        )
      : []),
  ];

  await mkdir(dataDir, { recursive: true });
  await writeFile(join(dataDir, "blades.json"), JSON.stringify(catalogue, null, 2) + "\n");
  await writeFile(join(dataDir, "id_registry.json"), JSON.stringify(IdRegistrySchema.parse(registry), null, 2) + "\n");
  await writeFile(join(dataDir, "coverage.md"), renderCoverage(catalogue, allResults) + "\n");
  console.log(`Wrote ${catalogue.blades.length} blades to data/blades.json`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
