/**
 * Concept: web-first assertion timeout (expect timeout) vs test timeout
 *
 * `await expect(locator).toBeVisible()` does not check once: it re-checks the
 * locator until it passes or until the *expect timeout* runs out (5 s by default).
 * "Appears after some time" therefore only works if "some time" < that timeout.
 * Change it per assertion with `{ timeout: ms }`, or for all assertions with
 * `expect: { timeout: ms }` in playwright.config.ts. Separately, the *test timeout*
 * (`timeout` in the config, 30 s by default, 10 s in omp7_ui's CT config) bounds the
 * whole test: a 15 s assertion timeout is useless inside a 10 s test.
 *
 * Seen in: omp7_ui/apps/supply-planning/src/pages/capacity/__stories__/bucket-horizon-selection/BucketHorizonSelection.spec.tsx:45
 *   (heading appears ~7 s after the click, after TanStack Query's 3 retries) with
 *   omp7_ui/apps/supply-planning/playwright-ct.config.ts:19 (timeout: 10 s, no expect.timeout => 5 s)
 * Run: npx playwright test tests/assertion-timeout.spec.ts --ui
 */
import { expect, test } from '@playwright/test';

const htmlWithDelay = (delayMs: number) => `
  <section aria-label="Planning View"></section>
  <script>
    setTimeout(() => {
      document.querySelector('section').innerHTML = '<h2>Incorrect bucket horizon</h2>';
    }, ${delayMs});
  </script>`;

test.describe('assertion timeout', () => {
  test('heading appearing after 3 s: within the default 5 s', async ({ page }) => {
    await page.setContent(htmlWithDelay(3000));
    const heading = page.getByRole('region', { name: 'Planning View' }).getByRole('heading', { name: 'Incorrect bucket horizon' });
    await expect(heading).toBeVisible();
    // TRY 1: change 3000 to 7000 (1 s + 2 s + 4 s retries). Predict the error message, then run.
    // TRY 2: keep 7000 and pass `{ timeout: 10_000 }` to toBeVisible(). Passes? Now add
    //        `test.setTimeout(8_000)` as the first line of the test. Which timeout wins, and what does the error say?
    // TRY 3: replace the assertion by `expect(await heading.isVisible()).toBe(true)`. Why does it fail even with 3000?
  });
});
