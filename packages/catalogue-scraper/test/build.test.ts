import { describe, expect, it } from "vitest";
import { buildCatalogue, mergeVariants } from "../src/build.ts";
import { assignIds, emptyRegistry } from "../src/lib/ids.ts";
import { CatalogueSchema, type Catalogue } from "../src/schema.ts";
import type { BrandResult, ScrapedBlade } from "../src/types.ts";

const T1 = "2026-12-16T10:00:00.000Z";
const T2 = "2026-12-17T10:00:00.000Z";

const blade = (over: Partial<ScrapedBlade> & Pick<ScrapedBlade, "model">): ScrapedBlade => ({
  brand: "GEWO",
  source_url: `https://www.gewo-tt.com/${encodeURIComponent(over.model)}`,
  checked_at: T1,
  fields: {},
  ...over,
});

const result = (blades: ScrapedBlade[], ok = true, brand: BrandResult["brand"] = "GEWO"): BrandResult => ({
  brand,
  site: "x",
  ok,
  blades,
  failures: [],
  notes: [],
  requests: 0,
});

describe("mergeVariants", () => {
  it("merges handle variants of one blade into one record with a handles array", () => {
    const notes: string[] = [];
    const merged = mergeVariants(
      [
        blade({ model: "Aruna Carbon Basic", fields: { handles: { value: ["FL"] }, weight_g: { value: 85 } } }),
        blade({ model: "Aruna Carbon Basic", source_url: "https://www.gewo-tt.com/st", fields: { handles: { value: ["ST"] } } }),
        blade({ model: "Talent ALL", fields: { handles: { value: ["FL"] } } }),
      ],
      notes,
    );
    expect(merged).toHaveLength(2);
    const aruna = merged.find((m) => m.model === "Aruna Carbon Basic")!;
    expect(aruna.fields.handles?.value).toEqual(["FL", "ST"]);
    expect(aruna.fields.weight_g?.value).toBe(85);
    expect(aruna.source_urls).toHaveLength(2);
  });

  it("notes conflicting values instead of silently picking one", () => {
    const notes: string[] = [];
    mergeVariants(
      [blade({ model: "X", fields: { weight_g: { value: 85 } } }), blade({ model: "x", fields: { weight_g: { value: 90 } } })],
      notes,
    );
    expect(notes.join("\n")).toMatch(/weight_g/);
  });
});

describe("assignIds", () => {
  it("is append-only: existing keys keep their id, new keys get the next numbers", () => {
    const reg = emptyRegistry();
    assignIds(reg, ["gewo|b", "gewo|a"]);
    expect(reg.ids).toEqual({ "gewo|a": "B-0001", "gewo|b": "B-0002" });
    assignIds(reg, ["gewo|c", "gewo|a"]);
    expect(reg.ids).toEqual({ "gewo|a": "B-0001", "gewo|b": "B-0002", "gewo|c": "B-0003" });
    expect(reg.next).toBe(4);
  });
});

describe("buildCatalogue", () => {
  it("builds valid records with a source and time for every value, null when not published", () => {
    const reg = emptyRegistry();
    const cat = buildCatalogue({
      previous: null,
      registry: reg,
      results: [result([blade({ model: "Talent ALL", fields: { weight_g: { value: { min: 80, max: 90 } } } })])],
      now: T1,
    });
    expect(() => CatalogueSchema.parse(cat)).not.toThrow();
    const b = cat.blades[0]!;
    expect(b.id).toBe("B-0001");
    expect(b.status).toBe("current");
    expect(b.fields.weight_g).toEqual({ value: { min: 80, max: 90 }, source_url: b.source_urls[0], checked_at: T1 });
    expect(b.fields.thickness_mm.value).toBeNull();
    expect(b.fields.thickness_mm.source_url).toBe(b.source_urls[0]);
  });

  it("marks a blade that disappeared as discontinued and keeps its id; never reuses ids", () => {
    const reg = emptyRegistry();
    const first = buildCatalogue({
      previous: null,
      registry: reg,
      results: [result([blade({ model: "Old" }), blade({ model: "Kept" })])],
      now: T1,
    });
    const second = buildCatalogue({
      previous: first,
      registry: reg,
      results: [result([blade({ model: "Kept", checked_at: T2 }), blade({ model: "New", checked_at: T2 })])],
      now: T2,
    });
    const byModel = Object.fromEntries(second.blades.map((b) => [b.model, b]));
    expect(byModel.Old!.status).toBe("discontinued");
    expect(byModel.Old!.id).toBe(first.blades.find((b) => b.model === "Old")!.id);
    expect(byModel.Kept!.first_seen).toBe(T1);
    expect(byModel.Kept!.last_seen).toBe(T2);
    expect(byModel.New!.id).toBe("B-0003");
  });

  it("leaves a failed brand's blades untouched instead of marking them discontinued", () => {
    const reg = emptyRegistry();
    const first = buildCatalogue({ previous: null, registry: reg, results: [result([blade({ model: "A" })])], now: T1 });
    const second: Catalogue = buildCatalogue({ previous: first, registry: reg, results: [result([], false)], now: T2 });
    expect(second.blades[0]!.status).toBe("current");
    expect(second.blades[0]!.last_seen).toBe(T1);
  });

  it("brings a discontinued blade back to current when it reappears", () => {
    const reg = emptyRegistry();
    const a = buildCatalogue({ previous: null, registry: reg, results: [result([blade({ model: "A" })])], now: T1 });
    const b = buildCatalogue({ previous: a, registry: reg, results: [result([])], now: T2 });
    const c = buildCatalogue({ previous: b, registry: reg, results: [result([blade({ model: "A", checked_at: T2 })])], now: T2 });
    expect(b.blades[0]!.status).toBe("discontinued");
    expect(c.blades[0]!.status).toBe("current");
    expect(c.blades[0]!.id).toBe("B-0001");
  });
});
