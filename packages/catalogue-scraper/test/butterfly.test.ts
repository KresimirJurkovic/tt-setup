import { describe, expect, it } from "vitest";
import { butterfly, SPEC_URL } from "../src/adapters/butterfly.ts";
import { CHECKED, fixture, fixtureContext } from "./helpers.ts";

describe("Butterfly adapter (spec table)", () => {
  it("reads every row of the shakehand and penhold tables", async () => {
    const { ctx, failures } = fixtureContext({ [SPEC_URL]: fixture("butterfly/blade-specifications.html") });
    const blades = await butterfly.scrape(ctx);
    expect(failures).toEqual([]);
    expect(blades.map((b) => b.model)).toEqual([
      "Andrzej Grubba",
      "Apolonia ZLC",
      "Hadraw 5",
      "Kumpuru",
      "Xstar V",
      "Cypress G-Max S",
      "Hadraw 5",
      "Viscaria Super ALC",
    ]);
  });

  it("maps the columns to fields, with handles from the filled handle columns", async () => {
    const { ctx, notes } = fixtureContext({ [SPEC_URL]: fixture("butterfly/blade-specifications.html") });
    const [grubba, apolonia] = await butterfly.scrape(ctx);
    expect(grubba!.fields).toEqual({
      style: { value: { published: "All-Round Shakehand", classes: ["ALL"] } },
      plies: { value: { count: 5, composition: "5", published: "5-ply" } },
      weight_g: { value: 85 },
      thickness_mm: { value: 5.7 },
      blade_size_mm: { value: { height_mm: 159, width_mm: 151 } },
      handles: { value: ["AN", "FL", "ST"] },
      speed: { value: { published: "8.7", value: 8.7, scale: expect.stringContaining("Reaction") } },
      control: null,
    });
    expect(grubba!.source_url).toBe(SPEC_URL);
    expect(grubba!.checked_at).toBe(CHECKED);
    expect(apolonia!.fields.plies?.value.composition).toBe("5+2 Super ALC");
    expect(apolonia!.fields.handles?.value).toEqual(["AN", "FL", "ST"]);
    expect(notes).toEqual([]);
  });

  it("turns handle suffixes in names (FL, CS) into handles, and penhold rows without one into PH", async () => {
    const { ctx } = fixtureContext({ [SPEC_URL]: fixture("butterfly/blade-specifications.html") });
    const blades = await butterfly.scrape(ctx);
    const kumpuru = blades.find((b) => b.model === "Kumpuru")!;
    expect(kumpuru.fields.handles?.value).toEqual(["FL"]);
    expect(kumpuru.aliases).toContain("Kumpuru FL Blade");
    const cs = blades.filter((b) => b.model === "Hadraw 5")[1]!;
    expect(cs.fields.handles?.value).toEqual(["CS"]);
    const cypress = blades.find((b) => b.model === "Cypress G-Max S")!;
    expect(cypress.fields.handles?.value).toEqual(["PH"]);
    expect(cypress.fields.plies?.value).toEqual({ count: 1, composition: "1", published: "1-ply Kiso Hinoki" });
    expect(cypress.fields.style?.value.classes).toEqual([]);
  });
});
