/*
 * Concept: selecting ONE test to run (CLI `file:line`, `-g`, `test.only`, `-c <config>`)
 *
 * Playwright filters tests in three ways:
 *  - positional args are regexes matched against the file path; append `:<line>` to keep
 *    only the test(s) declared on that line (the line of `test(`), e.g. `run-single-test.spec.ts:27`;
 *  - `-g "<text>"` keeps tests whose title (describe + test title) matches;
 *  - `test.only(...)` in the code skips every other test (`forbidOnly` in CI makes it an error).
 * `-c <file>` picks the config when it is not `playwright.config.ts` (e.g. a CT config).
 *
 * Seen in: omp7_ui/apps/supply-planning/src/pages/capacity/__stories__/bucket-horizon-selection/
 *          BucketHorizonSelection.spec.tsx:13 (2nd test), runner config playwright-ct.config.ts
 *
 * Run (from _lab):
 *   npx playwright test tests/run-single-test.spec.ts:27        -> only "second test"
 *   npx playwright test -g "second" tests/run-single-test.spec.ts
 *   npx playwright test tests/run-single-test.spec.ts --list    -> see what WOULD run, with lines
 */
import { test, expect } from '@playwright/test';

test.describe('run a single test', () => {
  test('first test', async ({ page }) => {
    await page.setContent('<h1>first</h1>');
    await expect(page.getByRole('heading')).toHaveText('first');
  });

  test('second test', async ({ page }) => {
    await page.setContent('<h1>second</h1>');
    await expect(page.getByRole('heading')).toHaveText('second');
  });

  // TRY: run with `:28` (a line INSIDE the second test). Predict: does it still run? (it does not:
  //      the line must be the one where `test(` is written; `--list` shows the exact lines).
  // TRY: run with `-g "test"` instead of `-g "second"`. Predict how many run, then check with --list.
  // TRY: change the first to `test.only(...)` and run the whole file, then run with `--forbid-only`.
  //      Which one fails, and why would CI want that?
});
