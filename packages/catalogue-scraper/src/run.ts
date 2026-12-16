import type { Fetcher } from "./lib/fetcher.ts";
import type { Adapter, BrandResult } from "./types.ts";

/**
 * Runs one adapter in isolation: an exception, or zero blades found, makes the brand's result
 * not ok, so the rest of the run goes on and that brand's existing blades are left as they were
 * (never mass-marked discontinued because a site changed its layout).
 */
export async function runAdapter(adapter: Adapter, fetcher: Fetcher, log: (m: string) => void = () => {}): Promise<BrandResult> {
  const failures: BrandResult["failures"] = [];
  const notes: string[] = [];
  const before = fetcher.networkRequests;
  const base = { brand: adapter.brand, site: adapter.site, failures, notes };
  try {
    const blades = await adapter.scrape({
      fetcher,
      fail: (url, reason) => {
        failures.push({ url, reason });
        log(`[${adapter.brand}] failed ${url}: ${reason}`);
      },
      note: (m) => notes.push(m),
    });
    const requests = fetcher.networkRequests - before;
    if (blades.length === 0) return { ...base, ok: false, error: "no blades found (site layout changed?)", blades, requests };
    return { ...base, ok: true, blades, requests };
  } catch (e) {
    return { ...base, ok: false, error: (e as Error).message, blades: [], requests: fetcher.networkRequests - before };
  }
}
