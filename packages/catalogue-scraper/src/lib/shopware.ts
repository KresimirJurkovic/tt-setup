import { abs, load } from "./html.ts";
import { squash } from "./normalize.ts";
import type { AdapterContext } from "../types.ts";

/** Shopware 6 storefronts (DONIC, GEWO): listing pages with ?p=N, detail pages with a properties table. */
export const listingPageUrl = (base: string, page: number) => `${base}${base.includes("?") ? "&" : "?"}p=${page}`;

export interface ListingProduct {
  url: string;
  title: string;
  /** The listing page the product was found on, and when it was fetched. */
  listingUrl: string;
  fetchedAt: string;
}

export async function listingProductUrls(ctx: AdapterContext, base: string): Promise<string[]> {
  return (await listingProducts(ctx, base)).map((p) => p.url);
}

export async function listingProducts(ctx: AdapterContext, base: string): Promise<ListingProduct[]> {
  const found: ListingProduct[] = [];
  for (let page = 1; page < 30; page++) {
    const res = await ctx.fetcher.get(listingPageUrl(base, page));
    const $ = load(res.body);
    const before = found.length;
    $("a.product-name").each((_, a) => {
      const href = $(a).attr("href");
      if (!href) return;
      const u = abs(href, res.url);
      if (!found.some((f) => f.url === u)) found.push({ url: u, title: squash($(a).attr("title") ?? $(a).text()), listingUrl: res.url, fetchedAt: res.fetchedAt });
    });
    const urls = found;
    const pages = $("a[href*='?p='], input[name='p']")
      .toArray()
      .map((el) => Number($(el).attr("value") ?? new URL(abs($(el).attr("href")!, res.url)).searchParams.get("p")))
      .filter((n) => Number.isFinite(n));
    const last = Math.max(page, ...pages);
    if (urls.length === before || page >= last) break;
  }
  return found;
}

/** Options of a listing filter group (e.g. "Griffform"): label and the id used as ?properties=<id>. */
export function listingFilterOptions(html: string, group: RegExp): { label: string; id: string }[] {
  const $ = load(html);
  const out: { label: string; id: string }[] = [];
  $(".filter-multi-select-properties").each((_, g) => {
    const title = squash($(g).find("button").first().text());
    if (!group.test(title)) return;
    $(g)
      .find("input[data-label]")
      .each((_, i) => {
        const label = squash($(i).attr("data-label") ?? "");
        const id = $(i).attr("value") ?? "";
        if (label && id) out.push({ label, id });
      });
  });
  return out;
}

export interface ShopwareDetail {
  name: string;
  /** Property label (lower case, without colon) → value. */
  props: Record<string, string>;
  /** Variant group title (e.g. "Handles", "Griffform") → option labels. */
  options: Record<string, string[]>;
}

export function parseDetail(html: string): ShopwareDetail {
  const $ = load(html);
  const name = squash($("h1.product-detail-name").first().text());
  const props: Record<string, string> = {};
  $(".product-detail-properties tr, tr.properties-row").each((_, tr) => {
    const label = squash($(tr).find("th").first().text()).replace(/[:：]\s*$/, "").toLowerCase();
    const value = squash($(tr).find("td").first().text());
    if (label && value) props[label] = value;
  });
  const options: Record<string, string[]> = {};
  $(".product-detail-configurator-group").each((_, g) => {
    const title = squash($(g).find(".product-detail-configurator-group-title").first().text()).replace(/^Select\s+/i, "");
    const labels = $(g)
      .find(".product-detail-configurator-option-label")
      .toArray()
      .map((l) => squash($(l).attr("title") ?? $(l).text()))
      .filter(Boolean);
    if (title) options[title] = labels;
  });
  return { name, props, options };
}
