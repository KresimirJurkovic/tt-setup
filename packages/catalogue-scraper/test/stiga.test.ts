import { describe, expect, it } from "vitest";
import { isBladeCategory, SITEMAP_URL, stiga } from "../src/adapters/stiga.ts";
import { fixture, fixtureContext } from "./helpers.ts";

const P = "https://www.stigasports.com/en/product/";
const pages = {
  [SITEMAP_URL]: fixture("stiga/sitemap.xml"),
  "https://www.stigasports.com/sitemap-0.xml": fixture("stiga/sitemap-0.xml"),
  [`${P}clipper-cr`]: fixture("stiga/product-clipper-cr.html"),
  [`${P}cybershape-carbon`]: fixture("stiga/product-cybershape-carbon.html"),
  [`${P}bat-carbon-advance`]: fixture("stiga/product-bat-carbon-advance.html"),
};

describe("STIGA adapter (sitemap + product pages)", () => {
  it("fetches English product pages only, skips obvious non-blades, keeps the blades category", async () => {
    const { ctx, failures, requested } = fixtureContext(pages);
    const blades = await stiga.scrape(ctx);
    expect(failures).toEqual([]);
    expect(blades.map((b) => b.model)).toEqual(["Clipper CR", "CYBERSHAPE Carbon"]);
    expect(requested.some((u) => u.includes("/sv/") || u.includes("padel") || u.includes("perform-40"))).toBe(false);
  });

  it("reads the specification list and the handle buttons", async () => {
    const { ctx, notes } = fixtureContext(pages);
    const [clipper, cyber] = await stiga.scrape(ctx);
    expect(notes).toEqual([]);
    expect(clipper!.fields.weight_g?.value).toEqual({ min: 80, max: 95 });
    expect(clipper!.fields.plies?.value).toEqual({ count: 7, composition: "7", published: "7" });
    expect(clipper!.fields.style?.value).toEqual({ published: "Offensive", classes: ["OFF"] });
    expect(clipper!.fields.speed?.value).toEqual({ published: "8.3", value: 8.3, scale: expect.stringContaining("STIGA") });
    expect(clipper!.fields.control?.value.value).toBe(4.8);
    expect(clipper!.fields.handles?.value).toEqual(["ST", "FL", "PH"]);
    expect(cyber!.fields.style?.value.classes).toEqual(["OFF+"]);
    expect(cyber!.fields.plies?.value.composition).toBe("5+2 Close core fiber");
  });

  it("recognises the blades category only when it is the last breadcrumb", () => {
    expect(isBladeCategory('x \\"categoryName\\":[\\"TABLE TENNIS\\",\\"TABLE TENNIS BLADES\\"] y')).toBe(true);
    expect(isBladeCategory('"categoryName":["TABLE TENNIS","TABLE TENNIS BLADES","PRE-ASSEMBLED"]')).toBe(false);
    expect(isBladeCategory("nothing")).toBe(false);
  });
});

describe("STIGA short handle names", () => {
  it("reads 'Classic' / 'Master' buttons as straight / concave", async () => {
    const url = "https://www.stigasports.com/en/product/defensive-classic-ii";
    const sm = `<urlset><url><loc>${url}</loc></url></urlset>`;
    const { ctx } = fixtureContext({
      [SITEMAP_URL]: sm,
      [url]: fixture("stiga/product-defensive-classic-ii.html"),
    });
    const [dc] = await stiga.scrape(ctx);
    expect(dc!.model).toBe("Defensive Classic II");
    expect(dc!.fields.handles?.value).toEqual(["ST", "FL"]);
    // This page publishes no specification list.
    expect(dc!.fields.plies).toBeNull();
  });
});
