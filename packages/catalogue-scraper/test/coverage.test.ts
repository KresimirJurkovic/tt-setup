import { describe, expect, it } from "vitest";
import { buildCatalogue } from "../src/build.ts";
import { renderCoverage } from "../src/coverage.ts";
import { emptyRegistry } from "../src/lib/ids.ts";
import type { BrandResult } from "../src/types.ts";

const T = "2026-12-16T10:00:00.000Z";

describe("renderCoverage", () => {
  it("shows per-brand counts, fill rates, unpublished fields and failures", () => {
    const results: BrandResult[] = [
      {
        brand: "XIOM",
        site: "xiom.eu",
        ok: true,
        blades: [
          { brand: "XIOM", model: "A", source_url: "https://x.test/a", checked_at: T, fields: { weight_g: { value: 85 } } },
          { brand: "XIOM", model: "B", source_url: "https://x.test/b", checked_at: T, fields: {} },
        ],
        failures: [{ url: "https://x.test/c", reason: "HTTP 500" }],
        notes: ["something odd"],
        requests: 7,
      },
      { brand: "STIGA", site: "stigasports.com", ok: false, error: "boom", blades: [], failures: [], notes: [], requests: 1 },
    ];
    const cat = buildCatalogue({ previous: null, registry: emptyRegistry(), results, now: T });
    const md = renderCoverage(cat, results);
    expect(md).toContain("| XIOM | xiom.eu | ok (1 page failures) | 2 | 0 | 0% | 0% | 50% |");
    expect(md).toContain("| STIGA | stigasports.com | FAILED: boom | 0 |");
    expect(md).toMatch(/\*\*XIOM\*\*: style, plies, thickness_mm/);
    expect(md).toContain("Failed: https://x.test/c (HTTP 500)");
    expect(md).toContain("Note: something odd");
  });
});
