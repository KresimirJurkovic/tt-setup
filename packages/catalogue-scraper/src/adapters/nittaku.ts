import { findLabel, htmlToLines } from "../lib/html.ts";
import { cleanModel, parseHandles, parseMm, parsePlies, parseRating, parseSize, parseStyle, parseWeight, squash } from "../lib/normalize.ts";
import { collectionProducts, listCollections, optionValues, type ShopifyProduct } from "../lib/shopify.ts";
import type { Adapter, Found, ScrapedBlade } from "../types.ts";

/**
 * nittaku.tt: Nittaku's official German/European distributor shop (Shopify), English storefront.
 * Specs are "Label: value" lines in the product description, with varying labels.
 */
export const ROOT = "https://nittaku.tt";
/** English storefront. Collection handles must be the canonical (German) ones: translated handles return no products in products.json. */
export const ORIGIN = `${ROOT}/en`;
const LABELS = {
  style: ["Playing style", "Playing type", "Game type", "Type"],
  speed: ["Speed", "Tempo"],
  plies: ["Veneer layers", "Veneer construction", "Veneer structure", "Veneer plies", "Construction", "Wood plies", "Plies"],
  thickness: ["Blade thickness", "Thickness", "Wood thickness", "Sheet thickness"],
  size: ["Dimensions", "Blade size", "Sheet size", "Leaf size"],
  weight: ["Weight"],
};
const SPEED_SCALE = "nittaku.tt speed wording (descriptive, no numeric scale)";
const STYLE_IN_TITLE = /\s((?:OFF|ALL|DEF)[+-]?(?:\s*\/\s*(?:OFF|ALL|DEF)[+-]?)*)$/;

const isBladeCollection = (h: string) => /h(?:oe|ö|o)lz|blade/.test(h) && !/belag|belaege|kantenband/.test(h);
const isBlade = (p: ShopifyProduct) =>
  /^nittaku\b/i.test(p.title) && /h(?:ö|oe)lzer|blades?/i.test(p.product_type ?? "") && !/schläger-set|racket set/i.test(p.title);

export const nittaku: Adapter = {
  brand: "Nittaku",
  site: "nittaku.tt (official Nittaku distributor for Germany/Europe)",
  async scrape(ctx) {
    const collections = (await listCollections(ctx, ROOT)).filter(isBladeCollection);
    if (collections.length === 0) throw new Error("no blade collections found");
    const products = new Map<string, { product: ShopifyProduct; url: string; fetchedAt: string }>();
    for (const c of collections) {
      for (const item of await collectionProducts(ctx, ORIGIN, c)) {
        if (isBlade(item.product) && !products.has(item.product.handle)) products.set(item.product.handle, item);
      }
    }
    const out: ScrapedBlade[] = [];
    for (const { product: p, url, fetchedAt } of products.values()) {
      const page = `${ORIGIN}/products/${p.handle}`;
      try {
        const lines = htmlToLines(p.body_html ?? "");
        const src = { source_url: url, checked_at: fetchedAt };
        const label = (names: string[]) => {
          const v = findLabel(lines, names);
          // A value that is itself a label ("Speed:" followed by "Hardness:") means the value is missing.
          return v && !/[:：]$/.test(v) ? v : null;
        };
        const found = <T>(text: string | null, fn: (s: string) => T | null): Found<T> | null => {
          if (!text) return null;
          const v = fn(text);
          return v === null ? null : { value: v, ...src };
        };
        const title = squash(p.title);
        let style = found(label(LABELS.style), (s) => {
          const st = parseStyle(s);
          return st.classes.length ? st : null;
        });
        const titleStyle = title.match(STYLE_IN_TITLE);
        if (!style && titleStyle) style = { value: parseStyle(titleStyle[1]!), source_url: page, checked_at: fetchedAt };
        const handles = parseHandles(optionValues(p, /handle|griff|title/i));
        for (const u of handles.unmapped) ctx.note(`Nittaku ${title}: handle label '${u}' not mapped`);
        let model = cleanModel("Nittaku", title);
        const dash = model.split(/\s[–-]\s/);
        if (dash.length > 1 && dash[0]) model = dash[0];
        out.push({
          brand: "Nittaku",
          model,
          aliases: [title],
          source_url: page,
          checked_at: fetchedAt,
          fields: {
            style,
            plies: found(label(LABELS.plies), (s) => parsePlies(s)),
            weight_g: found(label(LABELS.weight), parseWeight),
            thickness_mm: found(label(LABELS.thickness), parseMm),
            blade_size_mm: found(label(LABELS.size), parseSize),
            handles: handles.codes.length ? { value: handles.codes, ...src } : null,
            speed: found(label(LABELS.speed), (s) => parseRating(s, SPEED_SCALE)),
            control: null,
          },
        });
      } catch (e) {
        ctx.fail(page, (e as Error).message);
      }
    }
    return out;
  },
};
