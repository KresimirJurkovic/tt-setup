import { describe, expect, it } from "vitest";
import { donic, LIST_BASE as DONIC } from "../src/adapters/donic.ts";
import { gewo, LIST_BASE as GEWO } from "../src/adapters/gewo.ts";
import { listingPageUrl } from "../src/lib/shopware.ts";
import { fixture, fixtureContext } from "./helpers.ts";

describe("DONIC adapter (Shopware, English)", () => {
  const pages = {
    [listingPageUrl(DONIC, 1)]: fixture("donic/list-p1.html"),
    [listingPageUrl(DONIC, 2)]: fixture("donic/list-p2.html"),
    "https://www.donic.com/en/DONIC-ORIGINAL-TRUE-CARBON/110265010": fixture("donic/detail-original-true-carbon.html"),
    "https://www.donic.com/en/DONIC-NEW-IMPULS-6.5/100256010": fixture("donic/detail-new-impuls-6.5.html"),
    "https://www.donic.com/en/DONIC-WALDNER-EXCLUSIVE-AR/110231010": fixture("donic/detail-waldner-exclusive-ar.html"),
  };

  it("pages through the listing and reads the properties table and handle variants", async () => {
    const { ctx, failures, notes } = fixtureContext(pages);
    const blades = await donic.scrape(ctx);
    expect(failures).toEqual([]);
    expect(blades.map((b) => b.model)).toEqual(["ORIGINAL TRUE CARBON", "NEW IMPULS 6.5", "WALDNER EXCLUSIVE AR+"]);
    const [otc, impuls, waldner] = blades;
    expect(otc!.fields.style?.value).toEqual({ published: "OFF, OFF +", classes: ["OFF", "OFF+"] });
    expect(otc!.fields.plies?.value).toEqual({ count: 7, composition: "5+2", published: "5+2" });
    expect(otc!.fields.weight_g?.value).toEqual({ min: 80, max: 90 });
    expect(otc!.fields.handles?.value).toEqual(["AN", "FL", "ST"]);
    expect(otc!.fields.speed?.value).toEqual({ published: "fast", value: null, scale: expect.stringContaining("DONIC") });
    expect(otc!.fields.control?.value.published).toBe("challenging");
    // "< 80g" is a bound, not a weight: left null and reported.
    expect(impuls!.fields.weight_g).toBeNull();
    expect(notes.some((n) => n.includes("< 80g"))).toBe(true);
    expect(waldner!.fields.style?.value.classes).toEqual(["ALL+", "OFF"]);
  });
});

const GERADE = "0194e5bff07d700e86e8a37b8c198b76";
const KONKAV_SMALL = "0194e5bff1db70d8a5a4c6787eb17081";
const OTHER_HANDLE_FILTERS = ["0194e5bff02b73fe830668735e937ddf", "0194e5bff12e7276bc17b12b7e780f76", "0194e5bff28970b886fbad898f930127"];

describe("GEWO adapter (Shopware, German)", () => {
  const pages = {
    [listingPageUrl(GEWO, 1)]: fixture("gewo/list-p1.html"),
    [listingPageUrl(GEWO, 2)]: fixture("gewo/list-p2.html"),
    "https://www.gewo-tt.com/GEWO-Holz-Talent-ALL-konkav-small/1103300009": fixture("gewo/detail-talent-all-konkav-small.html"),
    "https://www.gewo-tt.com/GEWO-Holz-Aruna-Carbon-ALL/9451": fixture("gewo/detail-aruna-carbon-all.html"),
    "https://www.gewo-tt.com/GEWO-Holz-Velox-alpha-Def/4419": fixture("gewo/detail-velox-alpha-def.html"),
    [listingPageUrl(`${GEWO}?properties=${GERADE}`, 1)]: fixture("gewo/list-griffform-gerade.html"),
    [listingPageUrl(`${GEWO}?properties=${KONKAV_SMALL}`, 1)]: fixture("gewo/list-griffform-konkav-small.html"),
    ...Object.fromEntries(OTHER_HANDLE_FILTERS.map((id) => [listingPageUrl(`${GEWO}?properties=${id}`, 1), "<html></html>"])),
  };

  it("reads Eignung/Furniere/weight/Tempo/Kontrolle, the handle from the page, and more handles from the Griffform filter", async () => {
    const { ctx, failures, notes } = fixtureContext(pages);
    const blades = await gewo.scrape(ctx);
    expect(failures).toEqual([]);
    expect(notes).toEqual([
      "GEWO: 'GEWO Holz Xolo Offensive Carbon gerade' is in the 'gerade' handle filter but not in the blades listing, skipped",
      "GEWO: 'GEWO Holz Zoom Balance All+ konkav small' is in the 'konkav small' handle filter but not in the blades listing, skipped",
    ]);
    // Filter order on the site: anatomisch, gerade, konkav, konkav small, penholder.
    expect(blades.map((b) => b.model)).toEqual(["Talent ALL small", "Aruna Carbon ALL+", "Velox alpha Def", "Aruna Carbon ALL+", "Talent ALL small"]);
    expect(blades[4]!.fields.handles?.value).toEqual(["FL"]);
    const extra = blades[3]!;
    expect(extra.fields.handles?.value).toEqual(["ST"]);
    expect(extra.source_url).toBe(listingPageUrl(`${GEWO}?properties=${GERADE}`, 1));
    expect(extra.fields.weight_g).toBeNull();
    const [talent, aruna, velox] = blades;
    expect(talent!.fields.handles?.value).toEqual(["FL"]);
    expect(talent!.fields.style?.value).toEqual({ published: "AR", classes: ["ALL"] });
    expect(aruna!.fields.plies?.value).toEqual({ count: 7, composition: "5+2", published: "5+2" });
    expect(aruna!.fields.weight_g?.value).toBe(89);
    expect(aruna!.fields.speed?.value).toEqual({ published: "86", value: 86, scale: expect.stringContaining("Tempo") });
    expect(aruna!.fields.handles?.value).toEqual(["FL"]);
    expect(velox!.fields.control?.value.value).toBe(104);
    expect(velox!.fields.style?.value.classes).toEqual(["DEF"]);
  });
});

describe("DONIC handles property", () => {
  it("falls back to the 'Handles' property when the page has no handle variants", async () => {
    const url = "https://www.donic.com/en/DONIC-ZENTRA-NEXT-CARBON/100236010";
    const { ctx, notes } = fixtureContext({
      [listingPageUrl(DONIC, 1)]: `<a class="product-name" href="${url}">x</a>`,
      [url]: fixture("donic/detail-zentra-next-carbon.html"),
    });
    const [z] = await donic.scrape(ctx);
    expect(z!.fields.handles?.value).toEqual(["FL", "ST"]);
    expect(z!.fields.style?.value.classes).toEqual(["ALL", "OFF-"]);
    expect(notes).toEqual([]);
  });
});
