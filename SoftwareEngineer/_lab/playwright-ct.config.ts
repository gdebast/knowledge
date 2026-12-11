// Playwright component-testing labs: tests-ct/<name>.spec.tsx
// Run one:   npm run ct -- tests-ct/<name>.spec.tsx --ui
import { defineConfig, devices } from "@playwright/experimental-ct-react";
import react from "@vitejs/plugin-react";

export default defineConfig({
  testDir: "./tests-ct",
  reporter: "list",
  use: {
    ctPort: 3100,
    ctViteConfig: { plugins: [react()] },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
