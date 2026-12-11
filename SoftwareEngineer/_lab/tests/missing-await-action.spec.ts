/**
 * Concept: forgetting `await` on a Playwright action (floating promise)
 *
 * `locator.click()` returns a Promise. Without `await`, the test goes to the
 * next line at once, while the click still waits (auto-waiting) in the background.
 * A following web-first assertion often hides the bug because it retries, but:
 * - the order of actions is no longer guaranteed by your code,
 * - if the click fails (element never appears), the error is not reported on
 *   that line, or the test ends first and Playwright complains about it later.
 * Rule: await every action (`click`, `fill`, `press`...) and every `expect(locator)`.
 * The ESLint rule `@typescript-eslint/no-floating-promises` catches it.
 *
 * Seen in: omp7_ui/apps/supply-planning/src/pages/capacity/__stories__/bucket-horizon-selection/BucketHorizonSelection.spec.tsx:24,26,40,42
 * Run: npx playwright test tests/missing-await-action.spec.ts --ui
 */
import { expect, test } from '@playwright/test';

const html = `
  <button onclick="setTimeout(() => document.getElementById('list').hidden = false, 500)">toggle select</button>
  <ul id="list" role="listbox" hidden>
    <li role="option" onclick="document.querySelector('button').textContent = 'BAD'">BAD</li>
  </ul>`;

test.describe('missing await on actions', () => {
  test('select an option', async ({ page }) => {
    await page.setContent(html);
    const toggle = page.getByRole('button');
    await toggle.click();
    await page.getByRole('option', { name: 'BAD' }).click();
    await expect(toggle).toHaveText('BAD');
    // TRY 1: remove both `await` before click(). Does it still pass? Why (which line keeps the test alive)?
    // TRY 2: without the awaits, also rename the option to 'GOOD' in the html. Where is the failure reported now?
    // TRY 3: without the awaits, delete the expect line. What happens when the test function returns?
  });
});
