import { describe, expect, it } from "vitest";
import { andro, START } from "../src/adapters/andro.ts";
import { fixture, fixtureContext } from "./helpers.ts";

const E = "https://www.andro.de/en/";
const pages = {
  [START]: fixture("andro/blades.html"),
  [`${E}treiber-co`]: fixture("andro/product-treiber-co.html"),
  [`${E}treiber`]: fixture("andro/family-treiber.html"),
  [`${E}treiber-fi`]: fixture("andro/product-treiber-fi.html"),
  [`${E}novacell`]: fixture("andro/product-novacell.html"),
  [`${E}nuzn-55`]: fixture("andro/product-nuzn-55.html"),
  [`${E}novacell-en`]: fixture("andro/family-novacell-en.html"),
};

describe("andro adapter (crawl of blade tiles and family pages)", () => {
  it("finds blades on /en/blades and on family pages, skipping rubbers", async () => {
    const { ctx, failures } = fixtureContext(pages);
    const blades = await andro.scrape(ctx);
    expect(failures).toEqual([]);
    expect(blades.map((b) => b.model).sort()).toEqual(["Novacell OFF", "Treiber CO OFF/S", "Treiber FI OFF"].sort());
  });

  it("reads the spec icons: weight range, size, plies with fibre, thickness without handle shells", async () => {
    const { ctx, notes } = fixtureContext(pages);
    const blades = await andro.scrape(ctx);
    const co = blades.find((b) => b.model === "Treiber CO OFF/S")!;
    expect(notes).toEqual([]);
    expect(co.fields.weight_g?.value).toEqual({ min: 87, max: 93 });
    expect(co.fields.blade_size_mm?.value).toEqual({ height_mm: 157, width_mm: 150 });
    expect(co.fields.plies?.value).toEqual({ count: 7, composition: "5+2 KVL Carbon", published: "5+2 KVL Carbon" });
    expect(co.fields.thickness_mm?.value).toBe(6.1);
    expect(co.fields.handles?.value).toEqual(["ST", "FL", "AN"]);
    expect(co.fields.style?.value).toEqual({ published: "OFF/S", classes: ["OFF"] });
    const nova = blades.find((b) => b.model === "Novacell OFF")!;
    expect(nova.fields.weight_g).toBeNull();
  });
});
