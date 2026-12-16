import { load } from "../lib/html.ts";
import { cleanModel, parseMm, parsePlies, parseRating, parseStyle, parseWeight, squash } from "../lib/normalize.ts";
import type { HandleCode } from "../schema.ts";
import type { Adapter, FoundFields, ScrapedBlade } from "../types.ts";

/**
 * butterflyonline.com (Butterfly North America) publishes one spec table for all blades,
 * with a shakehand and a penhold table. The shop runs on another host, so the table is the source.
 */
export const SPEC_URL = "https://butterflyonline.com/butterfly-blade-specifications/";

const SPEED_SCALE =
  "Butterfly 'Reaction property' (quantified base speed of the blade; higher = faster; no maximum published)";

/** Handle suffixes Butterfly puts in some names ("Kumpuru FL", "Viscaria CS"). */
const NAME_HANDLE: Record<string, HandleCode> = { FL: "FL", ST: "ST", AN: "AN", CS: "CS" };

export const butterfly: Adapter = {
  brand: "Butterfly",
  site: "butterflyonline.com",
  async scrape(ctx) {
    const page = await ctx.fetcher.get(SPEC_URL);
    const $ = load(page.body);
    const out: ScrapedBlade[] = [];
    const tables = $("table").toArray();
    if (tables.length === 0) throw new Error("no spec tables on the page");

    for (const table of tables) {
      const headers = $(table)
        .find("tr")
        .first()
        .find("th,td")
        .toArray()
        .map((c) => squash($(c).text()).toLowerCase());
      const col = (pred: (h: string) => boolean) => headers.findIndex(pred);
      const idx = {
        name: col((h) => h === "blade"),
        style: col((h) => h.startsWith("playing style")),
        plies: col((h) => h === "plies"),
        reaction: col((h) => h.startsWith("reaction")),
        weight: col((h) => h.startsWith("weight")),
        height: col((h) => h.startsWith("head height")),
        width: col((h) => h.startsWith("head width")),
        thickness: col((h) => h.startsWith("head thickness")),
        material: col((h) => h === "material"),
      };
      if (idx.name < 0 || idx.plies < 0) throw new Error(`unexpected table header: ${headers.join(" | ")}`);
      // Per-handle dimension columns ("AN Handle Dims (mm)") exist only in the shakehand table.
      const handleCols = headers
        .map((h, i) => ({ code: h.match(/^([a-z]{2}) handle dims/)?.[1]?.toUpperCase(), i }))
        .filter((x): x is { code: string; i: number } => !!x.code);
      const isPenholdTable = handleCols.length === 0;

      $(table)
        .find("tr")
        .slice(1)
        .each((_, tr) => {
          const cells = $(tr)
            .find("td")
            .toArray()
            .map((c) => squash($(c).text()));
          const cell = (i: number) => (i >= 0 ? (cells[i] ?? "") : "");
          const title = cell(idx.name);
          if (!title) return;
          try {
            let model = cleanModel("Butterfly", title);
            const handles: HandleCode[] = [];
            const suffix = model.match(/\s(FL|ST|AN|CS)$/);
            if (suffix) {
              handles.push(NAME_HANDLE[suffix[1]!]!);
              model = model.slice(0, -suffix[0].length).trim();
            }
            if (!suffix) {
              for (const h of handleCols) {
                if (!cell(h.i)) continue;
                if (h.code in NAME_HANDLE) handles.push(NAME_HANDLE[h.code]!);
                else ctx.note(`Butterfly ${title}: handle column '${h.code}' has no published meaning, not mapped`);
              }
              if (isPenholdTable) handles.push("PH");
            }
            const material = cell(idx.material);
            const pliesText = cell(idx.plies);
            const plies = pliesText ? parsePlies(pliesText) : null;
            if (plies && plies.composition.match(/^\d+\+\d+$/) && material && !/all wood/i.test(material)) {
              plies.composition = `${plies.composition} ${material}`;
            }
            const height = parseMm(cell(idx.height));
            const width = parseMm(cell(idx.width));
            const styleText = cell(idx.style);
            const weight = parseWeight(cell(idx.weight));
            const thickness = parseMm(cell(idx.thickness));
            const speed = parseRating(cell(idx.reaction), SPEED_SCALE);
            const fields: FoundFields = {
              style: styleText ? { value: parseStyle(styleText) } : null,
              plies: plies ? { value: plies } : null,
              weight_g: weight !== null ? { value: weight } : null,
              thickness_mm: thickness !== null ? { value: thickness } : null,
              blade_size_mm:
                height !== null && width !== null
                  ? { value: { height_mm: Math.max(height, width), width_mm: Math.min(height, width) } }
                  : null,
              handles: handles.length ? { value: handles } : null,
              speed: speed ? { value: speed } : null,
              control: null,
            };
            out.push({
              brand: "Butterfly",
              model,
              aliases: [title],
              source_url: SPEC_URL,
              checked_at: page.fetchedAt,
              fields,
            });
          } catch (e) {
            ctx.fail(SPEC_URL, `row '${title}': ${(e as Error).message}`);
          }
        });
    }
    return out;
  },
};
