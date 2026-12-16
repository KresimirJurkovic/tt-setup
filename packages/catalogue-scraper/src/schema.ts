import { z } from "zod";

/** The 11 brands in scope, with their canonical names (D-029). */
export const BRANDS = [
  "Butterfly",
  "JOOLA",
  "Nittaku",
  "VICTAS",
  "Tibhar",
  "Yasaka",
  "DONIC",
  "STIGA",
  "andro",
  "GEWO",
  "XIOM",
] as const;
export const BrandSchema = z.enum(BRANDS);
export type Brand = z.infer<typeof BrandSchema>;

/** Normalised handle codes. Labels we can't map stay out and are reported in coverage.md. */
export const HANDLE_CODES = {
  FL: "flared / concave",
  ST: "straight",
  AN: "anatomic",
  CO: "conic",
  CS: "Chinese penhold",
  JP: "Japanese penhold",
  KO: "Korean penhold",
  PH: "penhold, type not specified by the brand",
} as const;
export type HandleCode = keyof typeof HANDLE_CODES;
export const HandleCodeSchema = z.enum(Object.keys(HANDLE_CODES) as [HandleCode, ...HandleCode[]]);

export const StyleClassSchema = z.enum(["DEF-", "DEF", "DEF+", "ALL-", "ALL", "ALL+", "OFF-", "OFF", "OFF+"]);
export type StyleClass = z.infer<typeof StyleClassSchema>;

const isoDateTime = z.iso.datetime();
const url = z.url();

/** Every value carries where and when it was read. A null value means "checked there, not published". */
export const sourced = <T extends z.ZodType>(value: T) =>
  z.strictObject({
    value: value.nullable(),
    source_url: url,
    checked_at: isoDateTime,
  });

export const RangeSchema = z
  .strictObject({ min: z.number().positive(), max: z.number().positive() })
  .refine((r) => r.min <= r.max, "min must be <= max");

export const StyleSchema = z.strictObject({
  /** Exactly as the brand writes it, e.g. "Offensive" or "OFF, OFF +". */
  published: z.string().min(1),
  /** Recognised classes in that text; empty when the brand uses words we don't map. */
  classes: z.array(StyleClassSchema),
});

export const PliesSchema = z.strictObject({
  /** Total number of layers including fibre layers, when the brand states or implies it. */
  count: z.number().int().positive().nullable(),
  /** Normalised composition, e.g. "5+2 ALC", "7", "5+2". */
  composition: z.string().min(1),
  published: z.string().min(1),
});

export const SizeSchema = z.strictObject({
  height_mm: z.number().positive(),
  width_mm: z.number().positive(),
});

export const RatingSchema = z.strictObject({
  /** As published, e.g. "9+", "8.3", "93". Never converted between brands (D-029). */
  published: z.string().min(1),
  /** Numeric part when the published value is a plain number, else null. */
  value: z.number().nullable(),
  /** What the number means, in the brand's own terms. */
  scale: z.string().min(1),
});

export const BladeFieldsSchema = z.strictObject({
  style: sourced(StyleSchema),
  plies: sourced(PliesSchema),
  weight_g: sourced(z.union([z.number().positive(), RangeSchema])),
  thickness_mm: sourced(z.number().positive()),
  blade_size_mm: sourced(SizeSchema),
  handles: sourced(z.array(HandleCodeSchema).min(1)),
  speed: sourced(RatingSchema),
  control: sourced(RatingSchema),
});
export type BladeFields = z.infer<typeof BladeFieldsSchema>;
export type FieldName = keyof BladeFields;
export const FIELD_NAMES = Object.keys(BladeFieldsSchema.shape) as FieldName[];

export const BladeIdSchema = z.string().regex(/^B-\d{4,}$/);

export const BladeSchema = z.strictObject({
  id: BladeIdSchema,
  brand: BrandSchema,
  model: z.string().min(1),
  aliases: z.array(z.string().min(1)),
  status: z.enum(["current", "discontinued"]),
  /** Product pages this record was built from. */
  source_urls: z.array(url).min(1),
  first_seen: isoDateTime,
  last_seen: isoDateTime,
  fields: BladeFieldsSchema,
});
export type Blade = z.infer<typeof BladeSchema>;

export const CatalogueSchema = z
  .strictObject({
    $comment: z.string(),
    generated_at: isoDateTime,
    blades: z.array(BladeSchema),
  })
  .superRefine((c, ctx) => {
    const seen = new Set<string>();
    for (const b of c.blades) {
      if (seen.has(b.id)) ctx.addIssue({ code: "custom", message: `duplicate id ${b.id}` });
      seen.add(b.id);
    }
  });
export type Catalogue = z.infer<typeof CatalogueSchema>;

export const IdRegistrySchema = z.strictObject({
  $comment: z.string(),
  next: z.number().int().positive(),
  /** key = "<brand>|<normalised model>", value = id. Append only (D-010). */
  ids: z.record(z.string(), BladeIdSchema),
});
export type IdRegistry = z.infer<typeof IdRegistrySchema>;
