// @ts-check
import { defineConfig } from "astro/config";
import preact from "@astrojs/preact";

// Static output: deployed to GitHub Pages (D-025).
// SITE_ORIGIN and SITE_BASE are set by the deploy workflow from GitHub Pages' own settings,
// so the same build works on <user>.github.io/tt-setup and later on a custom domain.
// Locally both default to the root, so dev, preview and tests need no extra config.
// Any internal link must use import.meta.env.BASE_URL, never a hard-coded "/".
export default defineConfig({
  site: process.env["SITE_ORIGIN"] ?? "https://tt-setup.com",
  base: process.env["SITE_BASE"] || "/",
  integrations: [preact()],
});
