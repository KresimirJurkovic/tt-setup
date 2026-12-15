import { defineConfig, devices } from "@playwright/test";

const PORT = 4321;
// Optional: point at a locally installed Chrome instead of Playwright's own download.
const executablePath = process.env["PW_CHROME_PATH"];

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env["CI"],
  retries: process.env["CI"] ? 1 : 0,
  reporter: process.env["CI"] ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    // Most visitors arrive on a phone from a chat link, so every e2e test also runs on a mobile viewport.
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    // --ignore-lock keeps the preview server in the foreground so Playwright can manage it.
    command: `pnpm build && pnpm preview --port ${PORT} --ignore-lock`,
    port: PORT,
    reuseExistingServer: !process.env["CI"],
  },
});
