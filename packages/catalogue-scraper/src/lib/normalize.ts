import type { Brand, HandleCode, StyleClass } from "../schema.ts";

/** A number written with "." or "," as decimal separator. */
const NUM = String.raw`\d+(?:[.,]\d+)?`;
const toNum = (s: string): number => Number(s.replace(",", "."));

/** Collapse whitespace (incl. NBSP) and trim. */
export const squash = (s: string): string => s.replace(/[\s\u00a0]+/g, " ").trim();

/**
 * "85 g ±5" → {min: 80, max: 90}; "80-90g" → {min: 80, max: 90}; "ca. 85 g" → 85.
 * A tolerance without a number ("approx. 82 g +/-") leaves the plain value.
 */
export function parseWeight(text: string): number | { min: number; max: number } | null {
  const t = squash(text);
  // "< 80 g" is a bound, not a value; our schema can't hold open ranges, so it stays unpublished.
  if (/^(?:[<>≤≥]|under|over|unter|über)/i.test(t)) return null;
  const tol = t.match(new RegExp(String.raw`(${NUM})\s*(?:g|grams?)?\s*\(?\s*(?:±|\+\s*-|\+\s*/\s*-)\s*(${NUM})`, "i"));
  if (tol) {
    const v = toNum(tol[1]!);
    const d = toNum(tol[2]!);
    return { min: round(v - d), max: round(v + d) };
  }
  const range = t.match(new RegExp(String.raw`(${NUM})\s*(?:g|grams?)?\s*[-–~]\s*(${NUM})`, "i"));
  if (range) {
    const a = toNum(range[1]!);
    const b = toNum(range[2]!);
    return { min: Math.min(a, b), max: Math.max(a, b) };
  }
  const single = t.match(new RegExp(NUM));
  return single ? toNum(single[0]) : null;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** "approx. 6,2 mm" → 6.2. */
export function parseMm(text: string): number | null {
  const m = squash(text).match(new RegExp(NUM));
  return m ? toNum(m[0]) : null;
}

/** "157 x 150 mm", "h 157, w 150 mm" → {height_mm: 157, width_mm: 150}. The larger number is the height. */
export function parseSize(text: string): { height_mm: number; width_mm: number } | null {
  const nums = [...squash(text).matchAll(new RegExp(NUM, "g"))].map((m) => toNum(m[0]));
  if (nums.length < 2) return null;
  const [a, b] = nums as [number, number];
  return { height_mm: Math.max(a, b), width_mm: Math.min(a, b) };
}

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
const NUMBER_WORDS_RE = /\b(one|two|three|four|five|six|seven|eight|nine)(?=[\s-]*(?:ply|plies|layers?|wood))/gi;

/**
 * "5-ply + 2 Super ALC" → {count: 7, composition: "5+2 Super ALC"}.
 * "7 (5+2)" → the bracketed split wins. A fibre name given separately is appended.
 */
export function parsePlies(
  published: string,
  fibre?: string,
): { count: number | null; composition: string; published: string } | null {
  const t = squash(published).replace(NUMBER_WORDS_RE, (w) => String(NUMBER_WORDS[w.toLowerCase()]));
  let a: number | undefined;
  let b: number | undefined;
  let rest = "";
  const split = t.match(/(\d+)(?:\s*(?:-?\s*ply|-?\s*plies|lagen|w)|[^+\d]{0,25})?\s*\+\s*(\d+)(.*)$/i);
  if (split) {
    a = Number(split[1]);
    b = Number(split[2]);
    rest = split[3] ?? "";
  } else {
    const one = t.match(/(\d+)/);
    if (!one) return null;
    a = Number(one[1]);
  }
  let material = squash(rest.replace(/^\s*\)?\s*/, "").replace(/^(?:-?\s*ply|plies|layers?)\b/i, ""));
  material = material.replace(/^[,;()\s]+/, "").replace(/\)$/, "").trim();
  if (fibre && fibre.trim()) material = squash(fibre);
  const base = b === undefined ? `${a}` : `${a}+${b}`;
  return {
    count: a + (b ?? 0),
    composition: material && b !== undefined ? `${base} ${material}` : base,
    published,
  };
}

const HANDLE_LABELS: Record<string, HandleCode> = {
  fl: "FL",
  flared: "FL",
  flare: "FL",
  flair: "FL",
  concave: "FL",
  konkav: "FL",
  "konkav small": "FL",
  flaired: "FL",
  "small flair": "FL",
  "concave-thin": "FL",
  "master/concave": "FL",
  "fl flared": "FL",
  "fl (flared)": "FL",
  "flared (fl)": "FL",
  st: "ST",
  straight: "ST",
  gerade: "ST",
  "classic/straight": "ST",
  "st (straight)": "ST",
  "straight (st)": "ST",
  "straight xl": "ST",
  an: "AN",
  anatomic: "AN",
  anatomical: "AN",
  anatomisch: "AN",
  "an (anatomic)": "AN",
  co: "CO",
  conic: "CO",
  konisch: "CO",
  cs: "CS",
  "c-pen": "CS",
  cpen: "CS",
  "chinese penhold": "CS",
  "chinese penhold (c-pen)": "CS",
  "chinese pen": "CS",
  "cs (chinese penhold)": "CS",
  jp: "JP",
  jpn: "JP",
  "j-pen": "JP",
  "japanese penhold": "JP",
  "japanese pen": "JP",
  "korean penhold": "KO",
  pen: "PH",
  penhold: "PH",
  "pen/penhold": "PH",
  penholder: "PH",
  penfolder: "PH",
};

/** Variant options that are about handedness, not handle shape: skipped without a note. */
const HANDEDNESS = new Set(["left hander", "right hander", "links", "rechts", "left", "right"]);

/** Maps published handle labels to codes. Unknown labels are returned, never guessed. */
export function parseHandles(labels: readonly string[]): { codes: HandleCode[]; unmapped: string[] } {
  const codes: HandleCode[] = [];
  const unmapped: string[] = [];
  for (const raw of labels) {
    const label = squash(raw);
    if (!label || HANDEDNESS.has(label.toLowerCase())) continue;
    const code = HANDLE_LABELS[label.toLowerCase()];
    if (code) {
      if (!codes.includes(code)) codes.push(code);
    } else if (!unmapped.includes(label)) unmapped.push(label);
  }
  return { codes, unmapped };
}

/** "OFF, OFF +" → classes [OFF, OFF+]; "Offensive" → [OFF]. Unknown wording gives no classes. */
export function parseStyle(published: string): { published: string; classes: StyleClass[] } {
  const classes: StyleClass[] = [];
  // "AR" is how DONIC and GEWO write allround (their pages label the same blade "ALL+" and "AR+").
  const re = /\b(off(?:ensive|ensiv)?|all(?:[- ]?round)?|ar|def(?:ensive|ensiv)?)\b\s*([+-])?/gi;
  for (const m of published.matchAll(re)) {
    const word = m[1]!.toLowerCase();
    const base = word.startsWith("off") ? "OFF" : word.startsWith("a") ? "ALL" : "DEF";
    // "All-Round": the "-" belongs to the word, not a modifier.
    const mod = m[2] ?? "";
    const cls = `${base}${mod}` as StyleClass;
    if (!classes.includes(cls)) classes.push(cls);
  }
  return { published, classes };
}

/** Keeps the published rating; `value` only when it's a plain number. */
export function parseRating(published: string, scale: string) {
  const p = squash(published);
  if (!p) return null;
  const plain = new RegExp(String.raw`^${NUM}$`).test(p);
  return { published: p, value: plain ? toNum(p) : null, scale };
}

const TYPE_WORDS = [
  "table tennis blade",
  "table tennis bat",
  "tischtennis-holz",
  "tischtennisholz",
  "holz",
  "blade",
];
const HANDLE_WORDS = ["konkav", "gerade", "anatomisch", "konisch", "concave", "flared", "straight"];
const BRAND_WORDS: Record<Brand, string[]> = {
  Butterfly: ["butterfly"],
  JOOLA: ["joola"],
  Nittaku: ["nittaku"],
  VICTAS: ["victas"],
  Tibhar: ["tibhar"],
  Yasaka: ["yasaka"],
  DONIC: ["donic"],
  STIGA: ["stiga"],
  andro: ["andro"],
  GEWO: ["gewo"],
  XIOM: ["xiom"],
};

const word = (w: string) => new RegExp(String.raw`(?<![\p{L}\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\p{L}\p{N}])`, "giu");

/** Removes the brand name, product-type words and handle words from a product title. Keeps diacritics. */
export function cleanModel(brand: Brand, title: string): string {
  let t = squash(title);
  for (const w of BRAND_WORDS[brand]) t = t.replace(word(w), " ");
  for (const w of TYPE_WORDS) t = t.replace(word(w), " ");
  for (const w of HANDLE_WORDS) t = t.replace(word(w), " ");
  return squash(t).replace(/^[-–|,:\s]+|[|,:\s–]+$/g, "");
}

/** Registry key: brand + model, case-insensitive, Unicode letters kept, "+"/"-" kept (ALL vs ALL+). */
export function modelKey(brand: Brand, model: string): string {
  const m = model
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+\-]+/gu, " ")
    .replace(/(^|\s)-+(?=\s|$)/g, " ");
  return `${brand.toLowerCase()}|${squash(m)}`;
}
