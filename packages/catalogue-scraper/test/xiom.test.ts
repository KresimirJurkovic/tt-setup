import { describe, expect, it } from "vitest";
import { BLADE_PAGE, SITEMAP_URL, xiom } from "../src/adapters/xiom.ts";
import { fixture, fixtureContext } from "./helpers.ts";

const X = "https://www.xiom.eu/";
const pages = {
  [SITEMAP_URL]: fixture("xiom/sitemap.xml"),
  [`${X}pages-sitemap.xml`]: fixture("xiom/pages-sitemap.xml"),
  [BLADE_PAGE]: fixture("xiom/blade.html"),
  [`${X}36-5-alx`]: fixture("xiom/page-36-5-alx.html"),
  [`${X}aigis`]: fixture("xiom/page-aigis.html"),
  [`${X}vega-euro`]: fixture("xiom/page-vega-euro.html"),
};

describe("XIOM adapter (all site pages, blade spec lines)", () => {
  it("finds blades from the sitemap and the blade overview, skipping rubbers and legal pages", async () => {
    const { ctx, failures, requested } = fixtureContext(pages);
    const blades = await xiom.scrape(ctx);
    expect(failures).toEqual([]);
    expect(blades.map((b) => b.model)).toEqual(["36.5 ALX", "AIGIS"]);
    expect(requested.some((u) => /impressum|datenschutz|\/rubber$/.test(u))).toBe(false);
  });

  it("reads type, thickness, head size, weight and layers; handles aren't published", async () => {
    const { ctx } = fixtureContext(pages);
    const [alx, aigis] = await xiom.scrape(ctx);
    expect(alx!.fields).toEqual({
      style: { value: { published: "OFF", classes: ["OFF"] } },
      plies: { value: { count: 7, composition: "5+2", published: "5+2" } },
      weight_g: { value: { min: 82, max: 88 } },
      thickness_mm: { value: 5.7 },
      blade_size_mm: { value: { height_mm: 157, width_mm: 150 } },
      handles: null,
      speed: null,
      control: null,
    });
    expect(aigis!.fields.style?.value.classes).toEqual(["DEF+"]);
    expect(aigis!.fields.blade_size_mm).toBeNull();
  });
});

describe("XIOM pages with the short labels", () => {
  it("reads 'Head', 'Grip' and the fibre from 'Structure'", async () => {
    const url = `${X}artemis-alx`;
    const { ctx } = fixtureContext({
      [SITEMAP_URL]: `<sitemapindex><sitemap><loc>${X}pages-sitemap.xml</loc></sitemap></sitemapindex>`,
      [`${X}pages-sitemap.xml`]: `<urlset><url><loc>${url}</loc></url></urlset>`,
      [BLADE_PAGE]: "<html></html>",
      [url]: fixture("xiom/page-artemis-alx.html"),
    });
    const [a] = await xiom.scrape(ctx);
    expect(a!.fields.blade_size_mm?.value).toEqual({ height_mm: 157, width_mm: 150 });
    expect(a!.fields.handles?.value).toEqual(["FL", "ST"]);
    expect(a!.fields.plies?.value.composition).toBe("5+2 Axylium and X-Carbon");
    expect(a!.fields.weight_g).toBeNull();
  });
});
