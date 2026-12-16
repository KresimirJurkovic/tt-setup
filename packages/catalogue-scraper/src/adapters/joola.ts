import { findLabel, htmlToLines, load } from "../lib/html.ts";
import { cleanModel, parseHandles, parseMm, parsePlies, parseSize, parseStyle, parseWeight, squash } from "../lib/normalize.ts";
import { collectionProducts, listCollections, optionValues, type ShopifyProduct } from "../lib/shopify.ts";
import type { Adapter, ScrapedBlade } from "../types.ts";

/**
 * joola.com (JOOLA's own shop, Shopify). Blades are spread over several "…blades…" collections.
 * Specs come from the spec list on the product page and "Label: value" lines in the description;
 * specs that only appear in running prose are not extracted (D-029: never guess).
 */
export const ORIGIN = "https://joola.com";

const isBladeCollection = (h: string) => /(^|-)blades?(-|$)/.test(h) && !/sealing|rubber|pickleball|service/.test(h);
export const isBladeProduct = (p: ShopifyProduct) =>
  !/pickleball|rubber|cleaner|service|set$|\btable$/i.test(p.product_type ?? "") &&
  !/sealing|varnish|\bset\b|pickleball|tennis table\b/i.test(p.title);

/** "Label: value" pairs of the product page's spec list (div.short-disc-meta li). */
export function pageSpecs(html: string): Record<string, string> {
  const $ = load(html);
  const out: Record<string, string> = {};
  $(".short-disc-meta li").each((_, li) => {
    const label = squash($(li).find("strong").first().text()).replace(/:$/, "").toLowerCase();
    const value = squash($(li).clone().find("strong").remove().end().text());
    if (label && value) out[label] = value;
  });
  return out;
}

export const joola: Adapter = {
  brand: "JOOLA",
  site: "joola.com",
  async scrape(ctx) {
    const collections = (await listCollections(ctx, ORIGIN)).filter(isBladeCollection);
    if (collections.length === 0) throw new Error("no blade collections found");
    const products = new Map<string, ShopifyProduct>();
    for (const c of collections) {
      for (const { product } of await collectionProducts(ctx, ORIGIN, c)) {
        if (isBladeProduct(product) && !products.has(product.handle)) products.set(product.handle, product);
      }
    }

    const out: ScrapedBlade[] = [];
    for (const p of products.values()) {
      const url = `${ORIGIN}/products/${p.handle}`;
      try {
        const page = await ctx.fetcher.get(url);
        const specs = pageSpecs(page.body);
        const body = htmlToLines(p.body_html ?? "");
        const get = (pageLabels: string[], bodyLabels: string[]) => {
          for (const l of pageLabels) if (specs[l]) return specs[l];
          return findLabel(body, bodyLabels);
        };
        const pliesText = get(["number of plies", "plies", "ply"], ["Number of Plies", "Plies", "Ply"]);
        const fibre = get(["fiber material", "fibre material", "fiber", "fibre"], ["Fiber Material", "Fibre Material", "Fiber", "Fibre"]);
        const weightText = get(["weight"], ["Weight", "Weight range"]);
        const sizeText = get(["blade dimensions", "head dimensions"], ["Head dimensions", "Blade Dimensions"]);
        const thicknessText = get(["blade thickness", "thickness"], ["Blade thickness", "Thickness"]);
        const styleText = get(["style", "playing style"], ["Style", "Playing style"]);
        const plies = pliesText ? parsePlies(pliesText, fibre ?? undefined) : null;
        const weight = weightText ? parseWeight(weightText) : null;
        const size = sizeText ? parseSize(sizeText) : null;
        const thickness = thicknessText ? parseMm(thicknessText) : null;
        const handles = parseHandles(optionValues(p, /handle/i));
        for (const u of handles.unmapped) ctx.note(`JOOLA ${p.title}: handle label '${u}' not mapped`);
        const known = new Set(["number of plies", "plies", "ply", "fiber material", "fibre material", "weight", "blade dimensions", "head dimensions", "blade thickness", "thickness", "blade series", "outer ply", "top layer", "fiber", "fibre", "style", "playing style"]);
        for (const l of Object.keys(specs)) if (!known.has(l)) ctx.note(`JOOLA ${p.title}: spec label '${l}' not used`);
        const title = squash(p.title);
        out.push({
          brand: "JOOLA",
          model: cleanModel("JOOLA", title),
          aliases: [title],
          source_url: url,
          checked_at: page.fetchedAt,
          fields: {
            style: styleText ? { value: parseStyle(styleText) } : null,
            plies: plies ? { value: plies } : null,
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
