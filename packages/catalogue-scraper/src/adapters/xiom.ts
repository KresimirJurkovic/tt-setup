import { abs, findLabel, htmlToLines, load, sitemapLocs } from "../lib/html.ts";
import { cleanModel, parseHandles, parseMm, parsePlies, parseSize, parseStyle, parseWeight, squash } from "../lib/normalize.ts";
import type { Adapter, ScrapedBlade } from "../types.ts";

/**
 * xiom.eu (XIOM Europe, a Wix site). The blade overview doesn't link every blade, so every page in
 * the pages sitemap is read and kept when it has blade spec lines ("Number of Layers", or a
 * playing type plus a thickness and no sponge data).
 */
const ORIGIN = "https://www.xiom.eu";
export const SITEMAP_URL = `${ORIGIN}/sitemap.xml`;
export const BLADE_PAGE = `${ORIGIN}/blade`;
const NOT_PRODUCT = /\/(?:blade|bladeblk|rubber|fashion|etc|catalog|shop|datenschutz|impressum|offensive|allround|copy-of-home|shirt|shorts|tracksuit|bags|cases|ball|table|racket|side-tape|i-clean|i-bond|energy-glue|ballcaseroller|kopie-von-[\w-]+)$/;

export const xiom: Adapter = {
  brand: "XIOM",
  site: "xiom.eu",
  async scrape(ctx) {
    const index = await ctx.fetcher.get(SITEMAP_URL);
    const urls: string[] = [];
    const add = (u: string) => {
      const clean = u.replace(/[?#].*$/, "").replace(/\/$/, "");
      if (clean.startsWith(ORIGIN) && clean !== ORIGIN && !NOT_PRODUCT.test(clean) && !urls.includes(clean)) urls.push(clean);
    };
    for (const sm of sitemapLocs(index.body).filter((u) => /pages-sitemap/.test(u))) {
      for (const u of sitemapLocs((await ctx.fetcher.get(sm)).body)) add(u);
    }
    const overview = await ctx.fetcher.get(BLADE_PAGE);
    const $o = load(overview.body);
    $o("a[href]").each((_, a) => add(abs($o(a).attr("href")!, overview.url)));
    if (urls.length === 0) throw new Error("no pages found");

    const out: ScrapedBlade[] = [];
    for (const url of urls) {
      try {
        const page = await ctx.fetcher.get(url);
        const lines = htmlToLines(page.body);
        const get = (labels: string[]) => {
          const v = findLabel(lines, labels);
          return v && !/[:：]$/.test(v) ? v : null;
        };
        const layers = get(["Number of Layers", "Layers"]);
        const type = get(["Type"]);
        const thickness = get(["Thickness"]);
        const isBlade = !!layers || (!!type && parseStyle(type).classes.length > 0 && !!thickness && !get(["Sponge hardness", "Sponge thickness"]));
        if (!isBlade) continue;
        const title = squash(load(page.body)("title").first().text().split("|")[0] ?? "");
        if (!title) throw new Error("no page title");
        const weight = get(["Weight"]);
        const size = get(["Head Size", "Head", "Blade Size", "Length"]);
        const structure = get(["Structure"]);
        // "Structure" names the fibre on composite blades ("Axylium and X-Carbon"); on all-wood ones it's prose.
        const plies = layers ? parsePlies(layers, layers.includes("+") && structure ? structure : undefined) : null;
        const handles = parseHandles((get(["Grip", "Handle"]) ?? "").split(/[,/]/));
        for (const u of handles.unmapped) ctx.note(`XIOM ${title}: handle label '${u}' not mapped`);
        const w = weight ? parseWeight(weight) : null;
        const t = thickness ? parseMm(thickness) : null;
        const s = size ? parseSize(size) : null;
        out.push({
          brand: "XIOM",
          model: cleanModel("XIOM", title),
          aliases: [],
          source_url: url,
          checked_at: page.fetchedAt,
          fields: {
            style: type ? { value: parseStyle(type) } : null,
            plies: plies ? { value: plies } : null,
            weight_g: w !== null ? { value: w } : null,
            thickness_mm: t !== null ? { value: t } : null,
            blade_size_mm: s ? { value: s } : null,
            handles: handles.codes.length ? { value: handles.codes } : null,
            speed: null,
            control: null,
          },
        });
      } catch (e) {
        ctx.fail(url, (e as Error).message);
      }
    }
    return out;
  },
};
