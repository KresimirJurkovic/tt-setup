import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CatalogueSchema, IdRegistrySchema } from "../src/schema.ts";
import { modelKey } from "../src/lib/normalize.ts";

const dataDir = fileURLToPath(new URL("../../../data/", import.meta.url));
const read = (name: string) => JSON.parse(readFileSync(dataDir + name, "utf8")) as unknown;

describe.runIf(existsSync(dataDir + "blades.json"))("committed catalogue (data/)", () => {
  const catalogue = CatalogueSchema.parse(read("blades.json"));
  const registry = IdRegistrySchema.parse(read("id_registry.json"));

  it("every blade's id is the one the registry gives its brand + model", () => {
    for (const b of catalogue.blades) expect(registry.ids[modelKey(b.brand, b.model)], b.model).toBe(b.id);
  });

  it("the registry never hands out an id twice and 'next' is past every id", () => {
    const ids = Object.values(registry.ids);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(Number(id.slice(2))).toBeLessThan(registry.next);
  });

  it("every registered blade is in the catalogue (blades are never removed, only marked discontinued)", () => {
    const inCatalogue = new Set(catalogue.blades.map((b) => b.id));
    for (const id of Object.values(registry.ids)) expect(inCatalogue.has(id), id).toBe(true);
  });
});
