# Playwright E2E labs

One `<name>.spec.ts` per concept, created by `/learn-analyze` (or by hand).

- The page is built with `page.setContent(html)`, or a lab demo is opened with
  `page.goto("/#<demo-name>")` (the dev server is started for you).
- Run one: `npx playwright test tests/<name>.spec.ts --ui`
- Run all: `npm run pw`

First time only: `npm install` then `npx playwright install chromium`.
Follow the `// TRY:` comments: predict the result first, then run.
