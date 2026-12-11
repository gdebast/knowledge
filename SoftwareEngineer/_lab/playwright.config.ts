// Playwright E2E labs: tests/<name>.spec.ts
// Run all:   npm run pw          (headless)
// Run one:   npx playwright test tests/<name>.spec.ts --ui
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  reporter: "list",
  use: {
    baseURL: "http://localhost:5173",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Starts the lab app so a spec can open a demo with page.goto("/#<demo-name>").
  webServer: {
    command: "npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: true,
  },
});
