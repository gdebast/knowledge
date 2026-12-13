/**
 * Concept: accessible name + the ARIA listbox pattern (button -> listbox -> option).
 *
 * getByRole(role, { name }) matches the *accessible name*, not the visible text.
 * The name is computed in priority order: aria-labelledby > aria-label > text
 * content (for roles that allow it, like button and option) > title.
 * So a <button aria-label="toggle select">Bucket horizon: Weekly</button> is
 * named "toggle select". `name` is a case-insensitive substring match unless
 * you pass exact: true (or a RegExp). Hidden elements are skipped.
 *
 * Seen in: omp7_ui/node_modules/@omp/chain/dist/select-input-CPvBj1KD.js:58-66
 *   (chain <SelectInput>, used by BucketHorizonSelector.tsx:65)
 * Run: npx playwright test tests/accessible-name-listbox.spec.ts --ui
 */
import { expect, test } from "@playwright/test";

const html = `
  <div data-omp="bucket-horizon-selector">
    <button aria-label="toggle select" aria-expanded="false">Bucket horizon: Weekly</button>
    <div role="listbox" hidden>
      <div role="option" aria-selected="false">10 Days</div>
      <div role="option" aria-selected="true">Weekly</div>
      <div role="option" aria-disabled="true">BAD</div>
    </div>
  </div>
  <button aria-label="toggle select">Group by: Machine</button>
  <script>
    const btn = document.querySelector("[data-omp] button");
    btn.onclick = () => {
      const list = btn.nextElementSibling;
      list.hidden = !list.hidden;
      btn.setAttribute("aria-expanded", String(!list.hidden));
    };
  </script>`;

test.describe("accessible name & listbox", () => {
  test.beforeEach(async ({ page }) => page.setContent(html));

  test("aria-label wins over the text content", async ({ page }) => {
    // TRY: use { name: "Bucket horizon" } instead. Predict: found? Then run.
    const trigger = page
      .getByRole("button", { name: "toggle select" })
      .filter({ hasText: "Bucket horizon" });
    // TRY: delete the .filter(...) -> strict mode violation (2 buttons share the name).
    await expect(trigger).toHaveText("Bucket horizon: Weekly");
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(
      page.getByRole("option", { name: "Weekly", exact: true }),
    ).toHaveAttribute("aria-selected", "true");
  });

  test("hidden options are not in the accessibility tree", async ({ page }) => {
    await expect(page.getByRole("option")).toHaveCount(0);
    // TRY: page.getByRole("option", { includeHidden: true }) - how many now?
    await page.getByRole("button", { name: "toggle select" }).first().click();
    await expect(page.getByRole("option", { name: "a",exact:true })).toHaveCount(0);
    // TRY: count getByRole("option", { name: "a" }). Predict which ones match, then add exact: true.
  });
});
