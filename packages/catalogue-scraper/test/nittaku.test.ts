import { describe, expect, it } from "vitest";
import { nittaku, ORIGIN, ROOT } from "../src/adapters/nittaku.ts";
import { collectionProductsUrl, collectionsUrl } from "../src/lib/shopify.ts";
import { fixture, fixtureContext } from "./helpers.ts";

const pages = {
  [collectionsUrl(ROOT)]: fixture("nittaku/collections.json"),
  [collectionProductsUrl(ORIGIN, "tischtennis-hoelzer-schlaeger")]: fixture("nittaku/hoelzer.json"),
  [collectionProductsUrl(ORIGIN, "offensive-holzer")]: fixture("nittaku/offensive.json"),
};

describe("Nittaku adapter (Shopify, labels in the description)", () => {
  it("reads blades from all blade collections once, not rubbers or textiles", async () => {
    const { ctx, failures, requested } = fixtureContext(pages);
    const blades = await nittaku.scrape(ctx);
    expect(failures).toEqual([]);
    expect(blades.map((b) => b.model)).toEqual(["Flyatt Carbon Alpha", "S-5", "Flyatt Carbon Pro OFF", "Kasumi Basic OFF-/ALL+"]);
    expect(requested.some((u) => u.includes("belaege") || u.includes("textilien"))).toBe(false);
  });

  it("handles the different label wordings and leaves missing ones null", async () => {
    const { ctx } = fixtureContext(pages);
    const [alpha, s5, pro, kasumi] = await nittaku.scrape(ctx);
    expect(alpha!.fields.style?.value).toEqual({ published: "Offensive", classes: ["OFF"] });
    expect(alpha!.fields.weight_g?.value).toBe(82);
    expect(alpha!.fields.plies).toBeNull();
    expect(alpha!.fields.speed?.value).toEqual({ published: "Medium-fast", value: null, scale: expect.stringContaining("no numeric") });
    expect(s5!.fields.handles?.value).toEqual(["ST", "FL", "CS"]);
    expect(s5!.aliases).toEqual(["Nittaku S-5 – S-Series Blade"]);
    expect(pro!.fields.plies?.value.composition).toBe("5+2 carbon");
    expect(pro!.fields.thickness_mm?.value).toBe(5.8);
    expect(kasumi!.fields.plies?.value).toMatchObject({ count: 5, composition: "5" });
    expect(kasumi!.fields.blade_size_mm?.value).toEqual({ height_mm: 156, width_mm: 152 });
    // No style label: the style in the product name is used, with the product page as source.
    expect(kasumi!.fields.style?.value.classes).toEqual(["OFF-", "ALL+"]);
    expect(kasumi!.fields.style?.source_url).toBe(`${ORIGIN}/products/kasumi-basic`);
    expect(kasumi!.fields.control).toBeNull();
  });
});
