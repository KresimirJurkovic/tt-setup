import { abs, load } from "../lib/html.ts";
import { cleanModel, parseHandles, parseMm, parseSize, parseStyle, parseWeight, squash } from "../lib/normalize.ts";
import type { Adapter, ScrapedBlade } from "../types.ts";

/** victas.com, European English section (/en_gb/). Blades = category 14; its sub-category 17 holds complete bats. */
const ORIGIN = "https://www.victas.com";
export const listUrl = (cat: number, page: number) =>
  page === 1 ? `${ORIGIN}/en_gb/products/?cat=${cat}` : `${ORIGIN}/en_gb/products/?cat=${cat}&page=${page}`;
export const detailUrl = (id: string) => `${ORIGIN}/en_gb/products/detail.html?id=${id}`;
const BLADES = 14;
const BATS = 17;

async function listIds(ctx: Parameters<Adapter["scrape"]>[0], cat: number): Promise<string[]> {
  const ids: string[] = [];
  for (let page = 1; page < 30; page++) {
    const res = await ctx.fetcher.get(listUrl(cat, page));
    const $ = load(res.body);
    const before = ids.length;
    $("a[href*='detail.html?id=']").each((_, a) => {
      const id = new URL(abs($(a).attr("href")!, res.url)).searchParams.get("id");
      if (id && !ids.includes(id)) ids.push(id);
    });
    const hasNext = $(`a[href*='page=${page + 1}']`).length > 0;
    if (!hasNext || ids.length === before) break;
  }
  return ids;
}

/** th → td pairs of every table on the detail page (spec table and "Product Features" table). */
function specPairs(html: string): Record<string, string> {
  const $ = load(html);
  const out: Record<string, string> = {};
  $("main th").each((_, th) => {
    const label = squash($(th).text()).toLowerCase();
    const td = $(th).next("td");
    if (label && td.length) out[label] = squash(td.text());
  });
  return out;
}

export const victas: Adapter = {
  brand: "VICTAS",
  site: "victas.com/en_gb",
  async scrape(ctx) {
    const bladeIds = await listIds(ctx, BLADES);
    if (bladeIds.length === 0) throw new Error("no products in the blades category");
    const batIds = new Set(await listIds(ctx, BATS));
    const out: ScrapedBlade[] = [];
    for (const id of bladeIds.filter((i) => !batIds.has(i))) {
      const url = detailUrl(id);
      try {
        const page = await ctx.fetcher.get(url);
        const $ = load(page.body);
        const title = squash($("h1").first().text()) || squash($("title").text().split("|")[0] ?? "");
        if (!title) throw new Error("no product name");
        const s = specPairs(page.body);
        const known = new Set(["feeling", "blade thickness", "blade size", "grip size", "weight (contents)", "weight", "handle", "types of blades", "country of manufacture"]);
        for (const l of Object.keys(s)) if (!known.has(l)) ctx.note(`VICTAS ${title}: spec label '${l}' not used`);
        const handles = parseHandles((s["handle"] ?? s["types of blades"] ?? "").split(/[,/]/));
        for (const u of handles.unmapped) ctx.note(`VICTAS ${title}: handle label '${u}' not mapped`);
        const weightText = s["weight (contents)"] ?? s["weight"];
        const weight = weightText ? parseWeight(weightText) : null;
        const thickness = s["blade thickness"] ? parseMm(s["blade thickness"]) : null;
        const size = s["blade size"] ? parseSize(s["blade size"]) : null;
        out.push({
          brand: "VICTAS",
          model: cleanModel("VICTAS", title),
          aliases: [],
          source_url: url,
          checked_at: page.fetchedAt,
          fields: {
            style: s["feeling"] ? { value: parseStyle(s["feeling"]) } : null,
            plies: null,
            weight_g: weight !== null ? { value: weight } : null,
            thickness_mm: thickness !== null ? { value: thickness } : null,
            blade_size_mm: size ? { value: size } : null,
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
