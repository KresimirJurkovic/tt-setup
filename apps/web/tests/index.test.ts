import { getContainerRenderer as preactRenderer } from "@astrojs/preact";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { describe, expect, it } from "vitest";
import IndexPage from "../src/pages/index.astro";

describe("home page (integration)", () => {
  it("renders the product name from @tt-setup/core", async () => {
    const renderers = await loadRenderers([preactRenderer()]);
    const container = await AstroContainer.create({ renderers });
    const html = await container.renderToString(IndexPage);
    expect(html).toContain("<title>tt-setup</title>");
    expect(html).toContain("<h1>tt-setup</h1>");
  });
});
