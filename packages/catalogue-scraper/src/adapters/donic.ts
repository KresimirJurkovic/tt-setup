import { cleanModel, parseHandles, parsePlies, parseRating, parseStyle, parseWeight } from "../lib/normalize.ts";
import { listingProductUrls, parseDetail } from "../lib/shopware.ts";
import type { Adapter, ScrapedBlade } from "../types.ts";

/** donic.com (Shopware), English. The blades listing also holds accessories; a blade has a "Layers" property. */
export const LIST_BASE = "https://www.donic.com/en/blades/";
const SPEED_SCALE = "DONIC speed wording (e.g. controlled, medium, fast; no numeric scale)";
const CONTROL_SCALE = "DONIC control wording (e.g. high, medium, challenging; no numeric scale)";

export const donic: Adapter = {
  brand: "DONIC",
  site: "donic.com/en",
  async scrape(ctx) {
    const urls = await listingProductUrls(ctx, LIST_BASE);
    if (urls.length === 0) throw new Error("no products in the blades listing");
    const out: ScrapedBlade[] = [];
    for (const url of urls) {
      try {
        const page = await ctx.fetcher.get(url);
        const d = parseDetail(page.body);
        if (!d.name) throw new Error("no product name");
        if (!/^DONIC\b/i.test(d.name)) {
          ctx.note(`DONIC listing: '${d.name}' is not a DONIC product, skipped`);
          continue;
        }
        if (!d.props["layers"] && !d.props["characteristics"]) {
          ctx.note(`DONIC listing: '${d.name}' has no blade properties (accessory?), skipped`);
          continue;
        }
        const p = d.props;
        const known = new Set(["characteristics", "elasticity", "speed", "control", "veneer structure", "layers", "weight", "handles"]);
        for (const l of Object.keys(p)) if (!known.has(l)) ctx.note(`DONIC ${d.name}: property '${l}' not used`);
        const optionGroup = Object.entries(d.options).find(([k]) => /handle|griff/i.test(k))?.[1] ?? [];
        const handleGroup = optionGroup.length ? optionGroup : (p["handles"] ?? "").split(",");
        const handles = parseHandles(handleGroup);
        for (const u of handles.unmapped) ctx.note(`DONIC ${d.name}: handle label '${u}' not mapped`);
        const weight = p["weight"] ? parseWeight(p["weight"]) : null;
        if (p["weight"] && weight === null) ctx.note(`DONIC ${d.name}: weight '${p["weight"]}' is a bound, left null`);
        const plies = p["layers"] ? parsePlies(p["layers"]) : null;
        const speed = p["speed"] ? parseRating(p["speed"], SPEED_SCALE) : null;
        const control = p["control"] ? parseRating(p["control"], CONTROL_SCALE) : null;
        out.push({
          brand: "DONIC",
          model: cleanModel("DONIC", d.name),
          aliases: [d.name],
          source_url: url,
          checked_at: page.fetchedAt,
          fields: {
            style: p["characteristics"] ? { value: parseStyle(p["characteristics"]) } : null,
            plies: plies ? { value: plies } : null,
            weight_g: weight !== null ? { value: weight } : null,
            thickness_mm: null,
            blade_size_mm: null,
            handles: handles.codes.length ? { value: handles.codes } : null,
            speed: speed ? { value: speed } : null,
            control: control ? { value: control } : null,
          },
        });
      } catch (e) {
        ctx.fail(url, (e as Error).message);
      }
    }
    return out;
  },
};
