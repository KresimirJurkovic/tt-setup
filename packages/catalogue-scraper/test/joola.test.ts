import { describe, expect, it } from "vitest";
import { isBladeProduct, joola, ORIGIN } from "../src/adapters/joola.ts";
import { collectionProductsUrl, collectionsUrl } from "../src/lib/shopify.ts";
import { fixture, fixtureContext } from "./helpers.ts";

const pages = {
  [collectionsUrl(ORIGIN)]: fixture("joola/collections.json"),
  [collectionProductsUrl(ORIGIN, "table-tennis-blades-copy")]: fixture("joola/blades-copy.json"),
  [collectionProductsUrl(ORIGIN, "premium-table-tennis-blades")]: fixture("joola/premium.json"),
  [`${ORIGIN}/products/joola-hugo-calderano-ary-c`]: fixture("joola/product-joola-hugo-calderano-ary-c.html"),
  [`${ORIGIN}/products/tezzo-warrior-table-tennis-blade`]: fixture("joola/product-tezzo-warrior-table-tennis-blade.html"),
};

describe("JOOLA adapter (Shopify)", () => {
  it("collects blades from every blade collection once, skipping services and pickleball", async () => {
    const { ctx, failures, requested } = fixtureContext(pages);
    const blades = await joola.scrape(ctx);
    expect(failures).toEqual([]);
    expect(blades.map((b) => b.model)).toEqual(["Hugo Calderano ARY-C", "Tezzo Warrior"]);
    expect(requested.some((u) => u.includes("sealing") || u.includes("pickleball"))).toBe(false);
  });

  it("reads the spec list on the product page and the spec lines in the description", async () => {
    const { ctx } = fixtureContext(pages);
    const [ary] = await joola.scrape(ctx);
    const page = `${ORIGIN}/products/joola-hugo-calderano-ary-c`;
    expect(ary!.source_url).toBe(page);
    expect(ary!.fields.plies?.value).toEqual({ count: 7, composition: "5+2 ARY-c (Inner)", published: "7 (5+2)" });
    expect(ary!.fields.weight_g?.value).toEqual({ min: 85, max: 91 });
    expect(ary!.fields.blade_size_mm?.value).toEqual({ height_mm: 158, width_mm: 152 });
    expect(ary!.fields.thickness_mm?.value).toBe(6);
    expect(ary!.fields.handles?.value).toEqual(["FL", "ST"]);
    expect(ary!.fields.speed).toBeNull();
    expect(ary!.fields.style).toBeNull();
  });

  it("leaves values only described in prose as null, but keeps handles from the variants", async () => {
    const { ctx } = fixtureContext(pages);
    const [, tezzo] = await joola.scrape(ctx);
    expect(tezzo!.fields.plies).toBeNull();
    expect(tezzo!.fields.weight_g).toBeNull();
    expect(tezzo!.fields.handles?.value).toEqual(["FL", "ST", "PH"]);
  });
});

describe("JOOLA product filter", () => {
  const base = { handle: "x", body_html: "", tags: [], variants: [], options: [], images: [] };
  it("keeps blades and drops tables, rubbers and sets", () => {
    expect(isBladeProduct({ ...base, title: "JOOLA CWX Table Tennis Blade", product_type: "Table Tennis Purewood" } as never)).toBe(true);
    expect(isBladeProduct({ ...base, title: "JOOLA Hugo Calderano Tour 2500 Table Tennis Table", product_type: "Table Tennis Indoor Table" } as never)).toBe(false);
    expect(isBladeProduct({ ...base, title: "JOOLA Hugo Calderano NOVA Pro Plus Outdoor Table Tennis Table", product_type: "Table Tennis Outdoor Table" } as never)).toBe(false);
  });
});
