import { describe, expect, it } from "vitest";
import { PRODUCT_NAME } from "./index.ts";

describe("@tt-setup/core", () => {
  it("is importable", () => {
    expect(PRODUCT_NAME).toBe("tt-setup");
  });
});
