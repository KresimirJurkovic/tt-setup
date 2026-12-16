import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Fetcher } from "../src/lib/fetcher.ts";
import type { AdapterContext } from "../src/types.ts";

export const fixture = (path: string) => readFileSync(join(import.meta.dirname, "fixtures", path), "utf8");

/**
 * A context whose fetcher serves saved fixtures by URL (robots.txt allows all unless given).
 * Unknown URLs answer 404, so a test fails loudly if an adapter asks for a page we didn't save.
 */
export function fixtureContext(pages: Record<string, string>) {
  const failures: { url: string; reason: string }[] = [];
  const notes: string[] = [];
  const requested: string[] = [];
  const fetcher = new Fetcher({
    cacheDir: mkdtempSync(join(tmpdir(), "fx-")),
    minIntervalMs: 0,
    now: () => Date.parse("2026-12-16T12:00:00.000Z"),
    rawFetch: async (url, init) => {
      const key = init.method === "POST" ? `POST ${url} ${init.body}` : url;
      requested.push(key);
      const body = pages[key] ?? (url.endsWith("/robots.txt") ? "" : undefined);
      return { status: body === undefined ? 404 : 200, url, text: async () => body ?? "" };
    },
  });
  const ctx: AdapterContext = {
    fetcher,
    fail: (url, reason) => failures.push({ url, reason }),
    note: (m) => notes.push(m),
  };
  return { ctx, failures, notes, requested };
}

export const CHECKED = "2026-12-16T12:00:00.000Z";
