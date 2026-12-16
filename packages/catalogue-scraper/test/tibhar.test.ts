import { describe, expect, it } from "vitest";
import { listUrl, tibhar } from "../src/adapters/tibhar.ts";
import { fixture, fixtureContext } from "./helpers.ts";

describe("Tibhar adapter (WordPress product API, blades category)", () => {
  const pages = { [listUrl(1)]: fixture("tibhar/products-page1.json"), [listUrl(2)]: "[]" };

  it("reads the structured spec fields of each blade", async () => {
    const { ctx, failures, notes } = fixtureContext(pages);
    const blades = await tibhar.scrape(ctx);
    expect(failures).toEqual([]);
    expect(notes).toEqual([]);
    expect(blades.map((b) => b.model)).toEqual(["Oh Junsung", "FÉLIX LEBRUN OFF-", "SZÖCS SIGNATURE 1", "IV-L"]);

    const oh = blades[0]!;
    expect(oh.source_url).toBe("https://tibhar.info/shop/oh-junsung/");
    expect(oh.fields.style?.value).toEqual({ published: "Off+", classes: ["OFF+"] });
    expect(oh.fields.plies?.value).toEqual({ count: 7, composition: "5+2", published: "5 + 2" });
    expect(oh.fields.weight_g?.value).toEqual({ min: 80, max: 90 });
    expect(oh.fields.handles?.value).toEqual(["FL", "ST"]);
    expect(oh.fields.speed?.value).toEqual({ published: "9+", value: null, scale: expect.stringContaining("Tempo") });
    expect(oh.fields.control?.value).toEqual({ published: "7-", value: null, scale: expect.stringContaining("Kontrolle") });
    expect(oh.fields.speed?.source_url).toMatch(/^https:\/\/tibhar\.info\/wp-json\/wp\/v2\/product\/\d+$/);
    // Tibhar doesn't publish thickness or head size in its product data.
    expect(oh.fields.thickness_mm).toBeNull();
    expect(oh.fields.blade_size_mm).toBeNull();

    const ivl = blades[3]!;
    expect(ivl.fields.handles?.value).toEqual(["FL", "AN", "ST", "CO"]);
    expect(ivl.fields.speed?.value.value).toBe(7);
    expect(blades[2]!.fields.weight_g?.value).toEqual({ min: 80, max: 90 });
  });
});
