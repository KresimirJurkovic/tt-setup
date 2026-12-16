import { describe, expect, it } from "vitest";
import { runAdapter } from "../src/run.ts";
import type { Adapter } from "../src/types.ts";
import { fixtureContext } from "./helpers.ts";

const T = "2026-12-16T10:00:00.000Z";
const adapter = (scrape: Adapter["scrape"]): Adapter => ({ brand: "XIOM", site: "x", scrape });

describe("runAdapter", () => {
  it("catches an adapter that throws", async () => {
    const { ctx } = fixtureContext({});
    const r = await runAdapter(adapter(async () => { throw new Error("site down"); }), ctx.fetcher);
    expect(r).toMatchObject({ ok: false, error: "site down", blades: [] });
  });

  it("treats zero blades as a failed run, so nothing gets marked discontinued", async () => {
    const { ctx } = fixtureContext({});
    const r = await runAdapter(adapter(async () => []), ctx.fetcher);
    expect(r.ok).toBe(false);
  });

  it("collects page failures and notes without failing the brand", async () => {
    const { ctx } = fixtureContext({});
    const r = await runAdapter(
      adapter(async (c) => {
        c.fail("https://x.test/p", "HTTP 500");
        c.note("hm");
        return [{ brand: "XIOM", model: "A", source_url: "https://x.test/a", checked_at: T, fields: {} }];
      }),
      ctx.fetcher,
    );
    expect(r).toMatchObject({ ok: true, failures: [{ url: "https://x.test/p", reason: "HTTP 500" }], notes: ["hm"] });
  });
});
