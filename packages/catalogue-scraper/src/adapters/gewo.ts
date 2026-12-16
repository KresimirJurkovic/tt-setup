import { cleanModel, modelKey, parseHandles, parsePlies, parseRating, parseStyle, parseWeight } from "../lib/normalize.ts";
import { listingFilterOptions, listingPageUrl, listingProductUrls, listingProducts, parseDetail } from "../lib/shopware.ts";
import type { Adapter, ScrapedBlade } from "../types.ts";

/**
 * gewo-tt.com (Shopware, German). Each handle shape can be its own product ("… konkav");
 * those merge into one blade later (handles unioned). The listing shows only one handle
 * variant per blade, so the other handles come from the listing's "Griffform" filter:
 * one filtered listing per handle shape.
 */
export const LIST_BASE = "https://www.gewo-tt.com/gewo/hoelzer/";
const TEMPO_SCALE = "GEWO 'Tempo' (as published on gewo-tt.com; no maximum published)";
const CONTROL_SCALE = "GEWO 'Kontrolle' (as published on gewo-tt.com; no maximum published, values above 100 occur)";
const HANDLE_IN_NAME = /\b(konkav|gerade|anatomisch|konisch)\b/gi;

export const gewo: Adapter = {
  brand: "GEWO",
  site: "gewo-tt.com",
  async scrape(ctx) {
    const urls = await listingProductUrls(ctx, LIST_BASE);
    if (urls.length === 0) throw new Error("no products in the blades listing");
    const out: ScrapedBlade[] = [];
    for (const url of urls) {
      try {
        const page = await ctx.fetcher.get(url);
        const d = parseDetail(page.body);
        if (!d.name) throw new Error("no product name");
        if (!/^GEWO\b/i.test(d.name)) {
          ctx.note(`GEWO listing: '${d.name}' is not a GEWO product, skipped`);
          continue;
        }
        const p = d.props;
        const known = new Set(["eignung", "furniere", "holzgewicht (ca.) in g", "kontrolle", "tempo", "griffform", "für wen?"]);
        for (const l of Object.keys(p)) if (!known.has(l)) ctx.note(`GEWO ${d.name}: property '${l}' not used`);
        const fromOptions = Object.entries(d.options).find(([k]) => /griff|handle/i.test(k))?.[1] ?? [];
        const labels = p["griffform"] ? [p["griffform"]] : fromOptions.length ? fromOptions : [...d.name.matchAll(HANDLE_IN_NAME)].map((m) => m[1]!);
        const handles = parseHandles(labels);
        for (const u of handles.unmapped) ctx.note(`GEWO ${d.name}: handle label '${u}' not mapped`);
        const weight = p["holzgewicht (ca.) in g"] ? parseWeight(p["holzgewicht (ca.) in g"]) : null;
        const plies = p["furniere"] ? parsePlies(p["furniere"]) : null;
        const speed = p["tempo"] ? parseRating(p["tempo"], TEMPO_SCALE) : null;
        const control = p["kontrolle"] ? parseRating(p["kontrolle"], CONTROL_SCALE) : null;
        out.push({
          brand: "GEWO",
          model: cleanModel("GEWO", d.name),
          aliases: [d.name],
          source_url: url,
          checked_at: page.fetchedAt,
          fields: {
            style: p["eignung"] ? { value: parseStyle(p["eignung"]) } : null,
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
    out.push(...(await handlesFromFilter(ctx, out)));
    return out;
  },
};

async function handlesFromFilter(ctx: Parameters<Adapter["scrape"]>[0], blades: ScrapedBlade[]): Promise<ScrapedBlade[]> {
  const known = new Set(blades.map((b) => modelKey("GEWO", b.model)));
  const first = await ctx.fetcher.get(listingPageUrl(LIST_BASE, 1));
  const options = listingFilterOptions(first.body, /griff/i);
  if (options.length === 0) {
    ctx.note("GEWO: no 'Griffform' filter on the blades listing; handles come from product pages only");
    return [];
  }
  const extra: ScrapedBlade[] = [];
  for (const opt of options) {
    const codes = parseHandles([opt.label]);
    for (const u of codes.unmapped) ctx.note(`GEWO: handle filter '${u}' not mapped`);
    if (codes.codes.length === 0) continue;
    const filtered = `${LIST_BASE}?properties=${opt.id}`;
    let products;
    try {
      products = await listingProducts(ctx, filtered);
    } catch (e) {
      ctx.fail(filtered, `handle filter '${opt.label}': ${(e as Error).message}`);
      continue;
    }
    for (const p of products) {
      if (!/^GEWO\b/i.test(p.title)) continue;
      // Variant titles end with the filter's label ("… konkav small", "… penholder"); drop it before cleaning.
      const label = opt.label.toLowerCase();
      const stripped = p.title.toLowerCase().endsWith(` ${label}`) ? p.title.slice(0, -label.length).trim() : p.title;
      // Product pages keep words like "small" in the model ("Talent ALL small"), so try both.
      const model = [cleanModel("GEWO", stripped), cleanModel("GEWO", p.title)].find((m) => known.has(modelKey("GEWO", m)));
      if (!model) {
        ctx.note(`GEWO: '${p.title}' is in the '${opt.label}' handle filter but not in the blades listing, skipped`);
        continue;
      }
      extra.push({
        brand: "GEWO",
        model,
        source_url: p.listingUrl,
        checked_at: p.fetchedAt,
        fields: {
          style: null,
          plies: null,
          weight_g: null,
          thickness_mm: null,
          blade_size_mm: null,
          handles: { value: codes.codes },
          speed: null,
          control: null,
        },
      });
    }
  }
  return extra;
}
