import type { IdRegistry } from "../schema.ts";

export const REGISTRY_COMMENT =
  "Append-only blade IDs (D-010, D-029). Key: '<brand>|<normalised model>'. Never edit, renumber or reuse an ID.";

export const emptyRegistry = (): IdRegistry => ({ $comment: REGISTRY_COMMENT, next: 1, ids: {} });

export const formatId = (n: number) => `B-${String(n).padStart(4, "0")}`;

/** Gives every unknown key the next ID, in sorted key order so runs are reproducible. Mutates the registry. */
export function assignIds(registry: IdRegistry, keys: Iterable<string>): void {
  const fresh = [...new Set(keys)].filter((k) => !(k in registry.ids)).sort();
  for (const k of fresh) {
    registry.ids[k] = formatId(registry.next);
    registry.next++;
  }
}
