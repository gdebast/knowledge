/**
 * Concept: discovering roles & names - ariaSnapshot() and the Inspector's "Pick locator".
 *
 * Instead of guessing a role/name, ask Playwright what it sees:
 *  - `await locator.ariaSnapshot()` returns the accessibility tree under the
 *    locator as YAML: one line per element, `- role "name"`.
 *  - `await expect(locator).toMatchAriaSnapshot(yaml)` asserts on it (partial match:
 *    you may omit children/attributes).
 *  - `await page.pause()` opens the Inspector: click "Pick locator", hover the
 *    element, and it proposes the best getByRole(...) for it.
 *
 * Seen in: omp7_ui/apps/supply-planning/src/pages/capacity/__stories__/
 *   bucket-horizon-selection/BucketHorizonSelection.spec.tsx:8 (page.pause)
 * Run: npx playwright test tests/aria-snapshot-discovery.spec.ts --ui
 *   (console.log output: "Console"/"Attachments" tab in UI mode)
 */
import { expect, test } from "@playwright/test";

test.describe("aria snapshot", () => {
  test("print and assert the accessibility tree", async ({ page }) => {
    await page.setContent(`
      <main>
        <button aria-label="toggle select">Bucket horizon: Weekly</button>
        <ul role="listbox"><li role="option">10 Days</li><li role="option">Weekly</li></ul>
      </main>`);
    const root = page.getByRole("main");

    console.log(await root.ariaSnapshot()); // read the role and the "name" on each line

    await expect(root).toMatchAriaSnapshot(`
      - button "toggle select"
      - listbox:
        - option "10 Days"
        - option "Weekly"
    `);
    // TRY: change "toggle select" to "Bucket horizon: Weekly" in the YAML. Predict, run, read the diff.
    // TRY: remove aria-label from the button. What name does the snapshot print now?
    // TRY: add `await page.pause();` here, run with --headed, use "Pick locator" on an option.
  });
});
