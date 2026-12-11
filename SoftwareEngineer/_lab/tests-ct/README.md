# Playwright component-testing labs

One `<name>.spec.tsx` per concept, created by `/learn-analyze` (or by hand).
The mounted component lives in a separate file (`<name>.component.tsx` or a
`src/concepts/` demo): Playwright CT cannot mount a component declared inside
the spec file.

- Run one: `npm run ct -- tests-ct/<name>.spec.tsx --ui`
- Run all: `npm run ct`
- Global providers / CSS: `playwright/index.tsx` (`beforeMount`).

First time only: `npm install` then `npx playwright install chromium`.
