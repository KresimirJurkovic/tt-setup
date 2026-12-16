import { z } from "zod";
import type { AdapterContext } from "../types.ts";

export const ShopifyProduct = z.object({
  id: z.number(),
  title: z.string(),
  handle: z.string(),
  body_html: z.string().nullable(),
  product_type: z.string().nullable(),
  vendor: z.string().nullish(),
  tags: z.array(z.string()),
  options: z.array(z.object({ name: z.string(), values: z.array(z.string()) })),
});
export type ShopifyProduct = z.infer<typeof ShopifyProduct>;

export const collectionsUrl = (origin: string, page = 1) => `${origin}/collections.json?limit=250&page=${page}`;
export const collectionProductsUrl = (origin: string, handle: string, page = 1) =>
  `${origin}/collections/${handle}/products.json?limit=250&page=${page}`;

/** All collection handles of a Shopify store (public collections.json). */
export async function listCollections(ctx: AdapterContext, origin: string): Promise<string[]> {
  const handles: string[] = [];
  for (let page = 1; page < 10; page++) {
    const res = await ctx.fetcher.get(collectionsUrl(origin, page));
    const cols = z.object({ collections: z.array(z.object({ handle: z.string() })) }).parse(JSON.parse(res.body)).collections;
    handles.push(...cols.map((c) => c.handle));
    if (cols.length < 250) break;
  }
  return handles;
}

/** Products of one collection, with the URL and time each page was fetched. */
export async function collectionProducts(
  ctx: AdapterContext,
  origin: string,
  handle: string,
): Promise<{ product: ShopifyProduct; url: string; fetchedAt: string }[]> {
  const out: { product: ShopifyProduct; url: string; fetchedAt: string }[] = [];
  for (let page = 1; page < 20; page++) {
    const url = collectionProductsUrl(origin, handle, page);
    const res = await ctx.fetcher.get(url);
    const raw = z.object({ products: z.array(z.unknown()) }).parse(JSON.parse(res.body)).products;
    for (const r of raw) {
      const p = ShopifyProduct.safeParse(r);
      if (p.success) out.push({ product: p.data, url, fetchedAt: res.fetchedAt });
      else ctx.fail(url, `unexpected product shape: ${p.error.message.slice(0, 200)}`);
    }
    if (raw.length < 250) break;
  }
  return out;
}

/** Values of the product option called like `name` (e.g. "Handle", "Handle shape"). */
export const optionValues = (p: ShopifyProduct, name: RegExp) => p.options.find((o) => name.test(o.name))?.values ?? [];
