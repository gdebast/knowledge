/**
 * Concept: locating by a custom attribute (data-omp) - CSS attribute selector vs testIdAttribute
 *
 * `getByTestId("x")` only looks at `data-testid="x"` by default. Apps that use another
 * attribute (omp7_ui uses `data-omp`) have two options:
 *   1. a CSS attribute selector: `locator('[data-omp="planning-view-grid"]')`
 *      (works anywhere, the attribute name is part of the selector);
 *   2. tell Playwright which attribute is the "test id": `testIdAttribute: "data-omp"`
 *      in `use` (config or `test.use`), then `getByTestId("planning-view-grid")`.
 * Both can be chained on another locator to search only inside it.
 *
 * Seen in: omp7_ui/apps/supply-planning/node_modules/@omp/planning-view-ui/dist/index.js:3602
 * (PlanningViewGrid renders `data-omp="planning-view-grid"` + `data-omp-loading`), wrapped by
 * omp7_ui/apps/supply-planning/src/pages/capacity/tiles/CapacityPlanningViewTile/CapacityPlanningViewTile.tsx:71
 *
 * Run: npx playwright test tests/custom-attribute-locator.spec.ts --ui
 */
import { expect, test } from "@playwright/test";

const html = `
  <section role="region" aria-labelledby="t1" data-omp="planning-view-section">
    <h2 id="t1">Planning view</h2>
    <div data-omp="planning-view-grid" data-omp-loading="false">grid A</div>
  </section>
  <section role="region" aria-labelledby="t2">
    <h2 id="t2">Other tile</h2>
    <div data-omp="planning-view-grid" data-omp-loading="true">grid B</div>
  </section>`;

test.describe("custom attribute locators", () => {
  test.beforeEach(async ({ page }) => {
    await page.setContent(html);
  });

  test("CSS attribute selector, chained inside the tile", async ({ page }) => {
    const tile = page.getByRole("region", { name: "Planning view" });
    // TRY: replace `tile` by `page` - predict: strict mode violation (2 grids) on toHaveText
    const grid = tile.locator('[data-omp="planning-view-grid"]');
    await expect(grid).toHaveText("grid A");
    // Two attributes in one selector: the grid that has finished loading
    // TRY: change "false" to "true" - which grid is found now, and why does `tile` matter?
    await expect(page.locator('[data-omp="planning-view-grid"][data-omp-loading="false"]')).toHaveText("grid A");
  });

  test.describe("with testIdAttribute", () => {
    // TRY: comment out this line - predict what getByTestId finds (look at the error message)
    test.use({ testIdAttribute: "data-omp" });

    test("getByTestId reads data-omp", async ({ page }) => {
      const tile = page.getByTestId("planning-view-section");
      await expect(tile.getByTestId("planning-view-grid")).toHaveAttribute("data-omp-loading", "false");
    });
  });
});
