import { z } from "zod";
import { cleanModel, parseHandles, parsePlies, parseRating, parseStyle, parseWeight, squash } from "../lib/normalize.ts";
import type { Adapter, ScrapedBlade } from "../types.ts";

/** tibhar.info is a WordPress/WooCommerce site; its public REST API exposes the spec fields (ACF). */
const BLADES_CATEGORY = 21; // "Hölzer"
export const listUrl = (page: number) =>
  `https://tibhar.info/wp-json/wp/v2/product?product_cat=${BLADES_CATEGORY}&per_page=100&page=${page}&_fields=id,slug,status,link,title,acf`;
const itemUrl = (id: number) => `https://tibhar.info/wp-json/wp/v2/product/${id}`;

const TEMPO_SCALE = "Tibhar 'Tempo' (as published on tibhar.info, with +/- steps; no maximum published)";
const CONTROL_SCALE = "Tibhar 'Kontrolle' (as published on tibhar.info, with +/- steps; no maximum published)";

const Product = z.object({
  id: z.number(),
  status: z.string(),
  link: z.url(),
  title: z.object({ rendered: z.string() }),
  acf: z
    .object({
      tempo: z.string().optional(),
      kontrolle: z.string().optional(),
      gewicht: z.string().optional(),
      furniere: z.string().optional(),
      griffformen: z.string().optional(),
      strategie: z.string().optional(),
    })
    .or(z.array(z.unknown()).transform(() => ({}) as Record<string, string | undefined>)),
});

const decode = (s: string) =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, "&").replace(/<[^>]+>/g, "");

export const tibhar: Adapter = {
  brand: "Tibhar",
  site: "tibhar.info",
  async scrape(ctx) {
    const out: ScrapedBlade[] = [];
    for (let page = 1; page < 20; page++) {
      const url = listUrl(page);
      let res;
      try {
        res = await ctx.fetcher.get(url);
      } catch (e) {
        if (page > 1) break; // WordPress answers 400 past the last page
        throw e;
      }
      const items = z.array(z.unknown()).parse(JSON.parse(res.body));
      if (items.length === 0) break;
      for (const raw of items) {
        const parsed = Product.safeParse(raw);
        if (!parsed.success) {
          ctx.fail(url, `unexpected product shape: ${parsed.error.message.slice(0, 200)}`);
          continue;
        }
        const p = parsed.data;
        if (p.status !== "publish") continue;
        const acf = p.acf as Record<string, string | undefined>;
        const title = squash(decode(p.title.rendered));
        const src = { source_url: itemUrl(p.id), checked_at: res.fetchedAt };
        const handleLabels = (acf.griffformen ?? "").split(/<br\s*\/?>|\r?\n|,/i).map(squash);
        const handles = parseHandles(handleLabels);
        for (const u of handles.unmapped) ctx.note(`Tibhar ${title}: handle label '${u}' not mapped`);
        const weight = acf.gewicht ? parseWeight(acf.gewicht) : null;
        const plies = acf.furniere ? parsePlies(squash(acf.furniere)) : null;
        const speed = acf.tempo ? parseRating(acf.tempo, TEMPO_SCALE) : null;
        const control = acf.kontrolle ? parseRating(acf.kontrolle, CONTROL_SCALE) : null;
        out.push({
          brand: "Tibhar",
          model: cleanModel("Tibhar", title),
          aliases: [title],
          source_url: p.link,
          checked_at: res.fetchedAt,
          fields: {
            style: acf.strategie?.trim() ? { value: parseStyle(squash(acf.strategie)), ...src } : null,
            plies: plies ? { value: plies, ...src } : null,
            weight_g: weight !== null ? { value: weight, ...src } : null,
            thickness_mm: null,
            blade_size_mm: null,
            handles: handles.codes.length ? { value: handles.codes, ...src } : null,
            speed: speed ? { value: speed, ...src } : null,
            control: control ? { value: control, ...src } : null,
          },
        });
      }
      if (items.length < 100) break;
    }
    return out;
  },
};
