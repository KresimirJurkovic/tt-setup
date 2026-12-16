import { abs, load } from "../lib/html.ts";
import { cleanModel, parseHandles, parseMm, parsePlies, parseSize, parseStyle, parseWeight, squash } from "../lib/normalize.ts";
import type { Adapter, Found, ScrapedBlade } from "../types.ts";

/**
 * andro.de (Drupal), English. Blades are crawled from /en/blades and from each blade family page
 * (found in the breadcrumb), following product tiles only. A blade page has the "blades_*" spec icons.
 */
const ORIGIN = "https://www.andro.de";
export const START = `${ORIGIN}/en/blades`;
const STYLE_IN_TITLE = /\s((?:OFF|ALL|DEF)[+-]?(?:\s*\/\s*[A-Z])?)$/;

export const andro: Adapter = {
  brand: "andro",
  site: "andro.de/en",
  async scrape(ctx) {
    const queue: string[] = [START];
    const seen = new Set<string>(queue);
    const out: ScrapedBlade[] = [];
    while (queue.length) {
      const url = queue.shift()!;
      try {
        const page = await ctx.fetcher.get(url);
        const $ = load(page.body);
        const crumbs = $(".breadcrumbs li")
          .toArray()
          .map((li) => ({ text: squash($(li).text()), href: $(li).find("a").attr("href") }));
        if (url !== START && crumbs[1]?.text.toLowerCase() !== "blades") continue; // rubbers, apparel…
        const enqueue = (href: string | undefined) => {
          if (!href) return;
          const u = abs(href, page.url).replace(/[?#].*$/, "");
          if (!u.startsWith(`${ORIGIN}/en/`) || seen.has(u)) return;
          seen.add(u);
          queue.push(u);
        };
        $("a.product-tile__image").each((_, a) => enqueue($(a).attr("href")));
        // The family page (e.g. /en/treiber) lists siblings that may be missing from /en/blades.
        if (crumbs.length >= 4) enqueue(crumbs[2]?.href);

        const title = squash($(".product__title").first().text());
        const icons = new Map<string, string>();
        $(".technology-slider__slider-wrapper--desktop .technology-slider__item, .technology-slider__item-wrapper .technology-slider__item").each(
          (_, item) => {
            const icon = $(item).find("img").attr("src")?.match(/blades_([\w-]+)\.svg/)?.[1];
            if (!icon || icons.has(icon)) return;
            const h4 = $(item).find(".technology-slider__item-title");
            h4.find("br").replaceWith("\n");
            icons.set(icon, h4.text().split("\n").map(squash).filter(Boolean).join("\n"));
          },
        );
        if (!title || icons.size === 0) continue; // a family or overview page, not a blade
        const known = new Set(["weight", "dimension", "layers", "handle-dimension", "thickness"]);
        for (const k of icons.keys()) if (!known.has(k)) ctx.note(`andro ${title}: spec icon '${k}' not used`);
        const found = <T>(v: T | null): Found<T> | null => (v === null ? null : { value: v });
        const layers = icons.get("layers")?.split("\n") ?? [];
        const plies = layers[0] ? parsePlies(layers.join(" ")) : null;
        const thickness = icons.get("thickness")?.split("\n")[0];
        const handleText = squash($(".product__shape").first().text());
        const handles = parseHandles(handleText.split("|"));
        for (const u of handles.unmapped) ctx.note(`andro ${title}: handle label '${u}' not mapped`);
        const style = title.match(STYLE_IN_TITLE);
        out.push({
          brand: "andro",
          model: cleanModel("andro", title),
          aliases: [],
          source_url: url,
          checked_at: page.fetchedAt,
          fields: {
            style: style ? { value: parseStyle(style[1]!) } : null,
            plies: found(plies),
            weight_g: found(icons.has("weight") ? parseWeight(icons.get("weight")!) : null),
            thickness_mm: found(thickness ? parseMm(thickness) : null),
            blade_size_mm: found(icons.has("dimension") ? parseSize(icons.get("dimension")!) : null),
            handles: handles.codes.length ? { value: handles.codes } : null,
            speed: null,
            control: null,
          },
        });
      } catch (e) {
        if (url === START) throw e;
        ctx.fail(url, (e as Error).message);
      }
    }
    return out;
  },
};
