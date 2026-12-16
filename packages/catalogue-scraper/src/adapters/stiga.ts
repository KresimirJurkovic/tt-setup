import { findLabel, htmlToLines, load, sitemapLocs } from "../lib/html.ts";
import { cleanModel, parseHandles, parsePlies, parseRating, parseStyle, parseWeight, squash } from "../lib/normalize.ts";
import type { Adapter, ScrapedBlade } from "../types.ts";

/**
 * stigasports.com (Next.js). The category listing loads products from a third-party search API
 * that isn't one of STIGA's own hosts, so blades are discovered from STIGA's sitemap instead:
 * every English product page is fetched (minus obvious non-table-tennis items) and kept when
 * its product type is "Blade" or its breadcrumb category is exactly "TABLE TENNIS BLADES".
 */
export const SITEMAP_URL = "https://www.stigasports.com/sitemap.xml";
const SPEED_SCALE = "STIGA 'Speed' (as published on stigasports.com; no maximum published)";
const CONTROL_SCALE = "STIGA 'Control' (as published on stigasports.com; no maximum published)";

/** Slugs that are certainly not table tennis blades (other sports, balls, apparel, tables, multi-packs). */
const NOT_A_BLADE =
  /padel|tennis-(?:ball|string|racket)|badminton|aviox|unstrung|pickleball|shirt|sock|shorts|skirt|pants|hood|tracksuit|jacket|liner|shoe|ball|net-|-net|table-|sparepart|scorer|surround|towel|bottle|eyewear|edge-?tape|glue|bond-|rubber-clean|scissor|batcover|batwallet|bag|backpack|case|cwt-box|court|-pack$|-\d+p$|set-|-set$|snow|sled|scooter|kickbike|football|maerket|^supreme|^arena|^fuse|^steel|^route|helix|dna-|mantra|symmetry|horizontal|vertical|eco-future|rubber-/;

/** STIGA's own short names; its other pages spell them out as "Classic/Straight" etc. */
const STIGA_SHORT_HANDLES: Record<string, string> = { classic: "Classic/Straight", master: "Master/Concave", pen: "Pen/Penhold" };

export const isBladeCategory = (html: string) => {
  const m = html.replace(/\\"/g, '"').match(/"categoryName":\[([^\]]*)\]/);
  if (!m) return false;
  const cats = [...m[1]!.matchAll(/"([^"]*)"/g)].map((x) => x[1]!.toUpperCase());
  return cats[cats.length - 1] === "TABLE TENNIS BLADES";
};

export const stiga: Adapter = {
  brand: "STIGA",
  site: "stigasports.com/en",
  async scrape(ctx) {
    const index = await ctx.fetcher.get(SITEMAP_URL);
    const locs: string[] = [];
    for (const sm of sitemapLocs(index.body)) {
      if (sm.endsWith(".xml")) locs.push(...sitemapLocs((await ctx.fetcher.get(sm)).body));
      else locs.push(sm);
    }
    const candidates = [...new Set(locs.filter((u) => /\/en\/product\//.test(u)))].filter(
      (u) => !NOT_A_BLADE.test(u.split("/product/")[1] ?? ""),
    );
    if (candidates.length === 0) throw new Error("no English product URLs in the sitemap");

    const out: ScrapedBlade[] = [];
    for (const url of candidates) {
      try {
        const page = await ctx.fetcher.get(url);
        const $ = load(page.body);
        $("style").remove();
        const title = squash($("h1").first().text());
        const lines = htmlToLines(page.body);
        const start = title ? lines.indexOf(title) : -1;
        // The product-type line under the name ("Blade", "Table tennis bat", …), or the breadcrumb.
        const type = start >= 0 ? lines[start + 1] : undefined;
        if (!/^blade$/i.test(type ?? "") && !isBladeCategory(page.body)) continue;
        if (!title) throw new Error("no product name");
        const cart = lines.findIndex((l, i) => i > start && /^add to cart$/i.test(l));
        // Handle buttons: "Classic/Straight", "Master/Concave", "Pen/Penhold", or just "Classic", "Master", "Pen".
        const handleLines =
          start >= 0 && cart > start
            ? lines
                .slice(start + 1, cart)
                .map((l) => STIGA_SHORT_HANDLES[l.toLowerCase()] ?? l)
                .filter((l) => /^[\w ]+\/[\w ]+$/.test(l))
            : [];
        const handles = parseHandles(handleLines);
        for (const u of handles.unmapped) ctx.note(`STIGA ${title}: handle label '${u}' not mapped`);
        const spec = (label: string) => {
          const v = findLabel(lines, [label]);
          return v && !/[:：]$/.test(v) ? v : null;
        };
        const weight = spec("Weight Grams") ? parseWeight(spec("Weight Grams")!) : null;
        const plies = spec("Layers") ? parsePlies(spec("Layers")!) : null;
        const speed = spec("Speed") ? parseRating(spec("Speed")!, SPEED_SCALE) : null;
        const control = spec("Control") ? parseRating(spec("Control")!, CONTROL_SCALE) : null;
        out.push({
          brand: "STIGA",
          model: cleanModel("STIGA", title.replace(/®/g, "")),
          aliases: [title],
          source_url: url,
          checked_at: page.fetchedAt,
          fields: {
            style: spec("Style") ? { value: parseStyle(spec("Style")!) } : null,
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
