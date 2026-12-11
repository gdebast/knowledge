/**
 * Concept: asserting that an element is disabled (toBeDisabled / toBeEnabled / toHaveAttribute)
 *
 * A native <button disabled> and an ARIA widget marked aria-disabled="true"
 * (e.g. role="option" in a listbox, as downshift renders it) are both
 * "disabled" for Playwright's web-first assertion `toBeDisabled()`.
 * `toHaveAttribute('aria-disabled', 'true')` checks the raw attribute instead:
 * stricter, and useful when you want to know exactly how the widget marks it.
 * Like every web-first assertion it retries until the timeout (5 s by default).
 *
 * Seen in: omp7_ui/apps/supply-planning/src/domain/BucketHorizonSelection/components/BucketHorizonSelector.tsx:56
 *   (disabledOptions), target spec pages/capacity/__stories__/bucket-horizon-selection/BucketHorizonSelection.spec.tsx:35
 * Run: npx playwright test tests/disabled-option-assertion.spec.ts --ui
 */
import { expect, test } from '@playwright/test';

const html = `
  <div role="listbox" aria-label="Bucket horizon">
    <div role="option">Weekly</div>
    <div role="option" id="bad">BAD</div>
  </div>
  <script>
    // simulates onError -> disableBucketHorizonId arriving later (after a failed request)
    setTimeout(() => document.getElementById('bad').setAttribute('aria-disabled', 'true'), 1000);
  </script>`;

test.describe('disabled option', () => {
  test('option becomes disabled after the error', async ({ page }) => {
    await page.setContent(html);
    const badOption = page.getByRole('option', { name: 'BAD' });
    await expect(badOption).toBeDisabled();
    await expect(badOption).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByRole('option', { name: 'Weekly' })).toBeEnabled();
    // TRY 1: replace the setTimeout delay by 7000 (the default retry time of TanStack Query). What fails, and why?
    // TRY 2: add `{ timeout: 500 }` to toBeDisabled(). Predict, then run.
    // TRY 3: replace the first assertion by `expect(await badOption.isDisabled()).toBe(true)`. Why does it fail?
  });
});
