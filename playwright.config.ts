import { defineConfig } from "@playwright/test";

// Runs in real Chrome against a production build of the fixed content in e2e/content (npm run test:browser builds it).
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 5,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: "http://127.0.0.1:4330", channel: "chrome", viewport: { width: 1280, height: 860 } },
  webServer: { command: "node scripts/serve-out.mjs 4330 out-test", url: "http://127.0.0.1:4330", reuseExistingServer: false },
});
