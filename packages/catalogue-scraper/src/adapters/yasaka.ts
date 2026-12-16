import { z } from "zod";
import { nextData } from "../lib/html.ts";
import { cleanModel, parseHandles, parseMm, parsePlies, parseRating, parseStyle, parseWeight, squash } from "../lib/normalize.ts";
import type { Adapter, Found, ScrapedBlade } from "../types.ts";

/** yasaka.se redirects to yasakatabletennis.com, Yasaka's official European site (a Next.js shop). */
const ORIGIN = "https://yasakatabletennis.com";
export const CATEGORY_URL = `${ORIGIN}/category/blades`;
export const PRODUCTS_URL = `${ORIGIN}/products`;
export const productUrl = (slug: string) => `${ORIGIN}/products/${slug}`;

const ListProduct = z.object({
  slug: z.string(),
  title: z.string(),
  tags: z.array(z.string()).default([]),
  attributes: z.record(z.string(), z.string()).nullish(),
});
const Listing = z.object({
  props: z.object({ pageProps: z.object({ view: z.object({ category: z.object({ products: z.array(ListProduct) }) }) }) }),
});
const RatingItem = z.object({ key: z.string(), value: z.string().nullish(), min: z.number().nullish(), max: z.number().nullish() });
const Product = z.object({
  slug: z.string(),
  title: z.string(),
  attributes: z.record(z.string(), z.string()).nullish(),
  categories: z.array(z.object({ slug: z.string() })).default([]),
  variant_options: z.array(z.object({ name: z.string(), values: z.array(z.string()) })).default([]),
  attribute_groups: z.array(z.object({ key: z.string(), items: z.array(RatingItem) })).default([]),
});
const ProductPage = z.object({ props: z.object({ pageProps: z.object({ view: z.object({ product: Product }) }) }) });

const scale = (min: number | null | undefined, max: number | null | undefined, what: string) =>
  min != null && max != null ? `Yasaka ${what} ${min}–${max} (range as published)` : `Yasaka ${what} (no range published)`;

export const yasaka: Adapter = {
  brand: "Yasaka",
  site: "yasakatabletennis.com (yasaka.se redirects there)",
  async scrape(ctx) {
    const category = await ctx.fetcher.get(CATEGORY_URL);
    const inCategory = Listing.parse(nextData(category.body)).props.pageProps.view.category.products;
    const all = await ctx.fetcher.get(PRODUCTS_URL);
    const allProducts = Listing.parse(nextData(all.body)).props.pageProps.view.category.products;

    const listingAttrs = new Map<string, { attrs: Record<string, string>; url: string; at: string }>();
    const slugs: string[] = [];
    for (const [list, page] of [
      [inCategory, category],
      [allProducts.filter((p) => p.tags.includes("Blades")), all],
    ] as const) {
      for (const p of list) {
        if (!slugs.includes(p.slug)) slugs.push(p.slug);
        if (p.attributes && !listingAttrs.has(p.slug))
          listingAttrs.set(p.slug, { attrs: p.attributes, url: page.url, at: page.fetchedAt });
      }
    }

    const out: ScrapedBlade[] = [];
    for (const slug of slugs) {
      const url = productUrl(slug);
      try {
        const page = await ctx.fetcher.get(url);
        const p = ProductPage.parse(nextData(page.body)).props.pageProps.view.product;
        if (!p.categories.some((c) => c.slug === "blades")) {
          ctx.note(`Yasaka ${p.title}: listed with blades but its page has no blades category; kept`);
        }
        const own = p.attributes ?? {};
        const listed = listingAttrs.get(slug);
        /** Product page first, listing data as fallback (with the listing as source). */
        const attr = (name: string): Found<string> | null => {
          const v = own[name]?.trim();
          if (v) return { value: v };
          const l = listed?.attrs[name]?.trim();
          return l ? { value: l, source_url: listed!.url, checked_at: listed!.at } : null;
        };
        const map = <T>(f: Found<string> | null, fn: (s: string) => T | null): Found<T> | null => {
          if (!f) return null;
          const v = fn(f.value);
          return v === null ? null : { ...f, value: v };
        };
        const ratings = p.attribute_groups.find((g) => g.key === "ratings")?.items ?? [];
        const rating = (key: "speed" | "control", label: string) => {
          const item = ratings.find((i) => i.key === key);
          const raw = item?.value ?? own[label];
          return raw ? parseRating(raw, scale(item?.min, item?.max, label)) : null;
        };
        const handleLabels = p.variant_options.find((o) => /handle/i.test(o.name))?.values ?? [];
        const handles = parseHandles(handleLabels);
        for (const u of handles.unmapped) ctx.note(`Yasaka ${p.title}: handle label '${u}' not mapped`);
        const speed = rating("speed", "Speed");
        const control = rating("control", "Control");
        const title = squash(p.title);
        out.push({
          brand: "Yasaka",
          model: cleanModel("Yasaka", title),
          aliases: [title],
          source_url: url,
          checked_at: page.fetchedAt,
          fields: {
            style: map(attr("Blade style"), (s) => parseStyle(s)),
            plies: map(attr("Composition"), (s) => parsePlies(s)),
            weight_g: map(attr("Weight"), parseWeight),
            thickness_mm: map(attr("Thickness"), parseMm),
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
