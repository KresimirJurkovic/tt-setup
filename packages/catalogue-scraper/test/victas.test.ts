import { describe, expect, it } from "vitest";
import { detailUrl, listUrl, victas } from "../src/adapters/victas.ts";
import { fixture, fixtureContext } from "./helpers.ts";

const pages = {
  [listUrl(14, 1)]: fixture("victas/list-14-1.html"),
  [listUrl(14, 2)]: fixture("victas/list-14-2.html"),
  [listUrl(17, 1)]: fixture("victas/list-17.html"),
  [detailUrl("89")]: fixture("victas/detail-89.html"),
  [detailUrl("206")]: fixture("victas/detail-206.html"),
  [detailUrl("100")]: fixture("victas/detail-100.html"),
};

describe("VICTAS adapter (en_gb product pages)", () => {
  it("pages through the blades category and skips complete bats", async () => {
    const { ctx, failures, requested } = fixtureContext(pages);
    const blades = await victas.scrape(ctx);
    expect(failures).toEqual([]);
    expect(blades.map((b) => b.model)).toEqual(["MAGNASS", "HINO-CARBON POWER", "BLACK BALSA 7.0"]);
    expect(requested).not.toContain(detailUrl("102"));
  });

  it("reads the spec table and the handle row; 'No' as thickness means not published", async () => {
    const { ctx } = fixtureContext(pages);
    const [magnass, hino, balsa] = await victas.scrape(ctx);
    expect(hino!.fields.thickness_mm).toBeNull();
    expect(hino!.fields.weight_g?.value).toBe(85);
    expect(hino!.fields.blade_size_mm?.value).toEqual({ height_mm: 160, width_mm: 153 });
    expect(hino!.fields.handles?.value).toEqual(["FL", "ST"]);
    expect(hino!.fields.style?.value).toEqual({ published: "OFF", classes: ["OFF"] });
    expect(magnass!.fields.style?.value.classes).toEqual(["OFF+"]);
    expect(magnass!.fields.thickness_mm?.value).toBe(6);
    expect(balsa!.fields.handles?.value).toEqual(["FL", "ST", "AN"]);
    expect(balsa!.fields.plies).toBeNull();
  });
});
