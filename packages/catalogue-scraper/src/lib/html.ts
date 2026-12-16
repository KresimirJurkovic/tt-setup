import * as cheerio from "cheerio";
import { squash } from "./normalize.ts";

const BLOCK = "p,div,li,tr,td,th,dt,dd,br,h1,h2,h3,h4,h5,h6,section,article,ul,ol,table,span.line";

/** Visible text as non-empty lines, one per block element. */
export function htmlToLines(html: string): string[] {
  const $ = cheerio.load(html);
  $("script,style,noscript,svg,template").remove();
  $(BLOCK).each((_, el) => {
    $(el).prepend("\n").append("\n");
  });
  return $.root()
    .text()
    .split("\n")
    .map(squash)
    .filter((l) => l.length > 0);
}

/**
 * Finds "Label: value" in text lines, where the value is either on the same line
 * or on the next line. Labels are matched case-insensitively at the start of a line.
 */
export function findLabel(lines: readonly string[], labels: readonly string[]): string | null {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    for (const label of labels) {
      const re = new RegExp(`^${escape(label)}\\s*[:：]?\\s*(.*)$`, "i");
      const m = line.match(re);
      if (!m) continue;
      const rest = m[1]!.trim();
      // Require the colon or an exact line match, so "Speed" doesn't match "Speedy blade".
      const exact = line.length === label.length || /^[^:：]*[:：]/.test(line.slice(0, label.length + 2));
      if (!exact) continue;
      if (rest) return rest;
      const next = lines[i + 1];
      if (next !== undefined) return next;
    }
  }
  return null;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const load = cheerio.load;

/** Absolute URL for an href on a page. */
export const abs = (href: string, base: string) => new URL(href, base).toString();

/** Extracts the JSON of a Next.js pages-router page. */
export function nextData(html: string): unknown {
  const $ = cheerio.load(html);
  const raw = $("script#__NEXT_DATA__").text();
  if (!raw) throw new Error("no __NEXT_DATA__ on page");
  return JSON.parse(raw);
}

/** <loc> entries of a sitemap. */
export function sitemapLocs(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]!.replace(/&amp;/g, "&"));
}
