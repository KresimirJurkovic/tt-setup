import type { Fetcher } from "./lib/fetcher.ts";
import type { BladeFields, Brand, FieldName } from "./schema.ts";

type ValueOf<F extends FieldName> = NonNullable<BladeFields[F]["value"]>;

/** A value found by an adapter. Source defaults to the blade's product page. */
export interface Found<T> {
  value: T;
  source_url?: string;
  checked_at?: string;
}

export type FoundFields = { [F in FieldName]?: Found<ValueOf<F>> | null };

/** One blade as one adapter read it from one page (handle variants may still be separate). */
export interface ScrapedBlade {
  brand: Brand;
  /** Model name as published (diacritics kept), brand and product-type words removed. */
  model: string;
  /** Other names seen for the same blade, e.g. the full page title. */
  aliases?: string[];
  source_url: string;
  checked_at: string;
  fields: FoundFields;
}

export interface Failure {
  url: string;
  reason: string;
}

export interface AdapterContext {
  fetcher: Fetcher;
  /** Record a page that could not be read or parsed; the run continues. */
  fail(url: string, reason: string): void;
  /** Record something worth a human look (unmapped handle label, value conflict...). */
  note(message: string): void;
}

export interface Adapter {
  brand: Brand;
  /** Official site(s) used, for the report. */
  site: string;
  scrape(ctx: AdapterContext): Promise<ScrapedBlade[]>;
}

export interface BrandResult {
  brand: Brand;
  site: string;
  /** false when the adapter threw: its blades are left untouched, not marked discontinued. */
  ok: boolean;
  error?: string;
  blades: ScrapedBlade[];
  failures: Failure[];
  notes: string[];
  requests: number;
}
