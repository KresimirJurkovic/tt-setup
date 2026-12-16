import { describe, expect, it } from "vitest";
import { CATEGORY_URL, PRODUCTS_URL, productUrl, yasaka } from "../src/adapters/yasaka.ts";
import { fixture, fixtureContext } from "./helpers.ts";

const pages = {
  [CATEGORY_URL]: fixture("yasaka/category-blades.html"),
  [PRODUCTS_URL]: fixture("yasaka/products.html"),
  [productUrl("sweden-extra")]: fixture("yasaka/product-sweden-extra.html"),
  [productUrl("viking-lagertha")]: fixture("yasaka/product-viking-lagertha.html"),
  [productUrl("masamune")]: fixture("yasaka/product-masamune.html"),
};

describe("Yasaka adapter (Next.js page data)", () => {
  it("finds blades from the blades category and from the Blades tag on the all-products page", async () => {
    const { ctx, failures, requested } = fixtureContext(pages);
    const blades = await yasaka.scrape(ctx);
    expect(failures).toEqual([]);
    expect(blades.map((b) => b.model).sort()).toEqual(["Masamune", "Sweden Extra", "Viking Lagertha"]);
    expect(requested.filter((u) => u.includes("/products/")).length).toBe(3);
  });

  it("maps product attributes, the 0-100 ratings with their scale, and handle variants", async () => {
    const { ctx, notes } = fixtureContext(pages);
    const blades = await yasaka.scrape(ctx);
    const viking = blades.find((b) => b.model === "Viking Lagertha")!;
    expect(viking.source_url).toBe(productUrl("viking-lagertha"));
    expect(viking.fields.weight_g?.value).toBe(88);
    expect(viking.fields.thickness_mm?.value).toBe(5.8);
    expect(viking.fields.plies?.value).toEqual({ count: 7, composition: "5+2", published: "5+2 ply" });
    expect(viking.fields.handles?.value).toEqual(["FL", "ST"]);
    expect(viking.fields.speed?.value).toEqual({ published: "93", value: 93, scale: expect.stringContaining("0–100") });
    expect(viking.fields.control?.value.value).toBe(66);
    // Style only appears in the category listing data, so its source is the category page.
    expect(viking.fields.style?.value).toEqual({ published: "Offensive", classes: ["OFF"] });
    expect(viking.fields.style?.source_url).toBe(CATEGORY_URL);
    expect(viking.fields.blade_size_mm).toBeNull();
    const sweden = blades.find((b) => b.model === "Sweden Extra")!;
    expect(sweden.fields.handles?.value).toEqual(["AN", "FL", "PH", "ST"]);
    expect(notes).toEqual([]);
  });
});
