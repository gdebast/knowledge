# Lab concepts

One file per concept, created by `/learn-analyze` (or by hand).

- `<name>.tsx` - React demo with `export default function Demo()`, shown in the
  lab app: `npm run dev`, then pick it in the left menu.
- `<name>.ts` - plain TypeScript, run it with `npx tsx src/concepts/<name>.ts`.

Playwright labs live next to this folder: `tests/` (E2E, `npm run pw`) and
`tests-ct/` (component tests, `npm run ct`). A demo here can be the page under
test of an E2E lab (`page.goto("/#<name>")`).

Follow the `// TRY:` comments: predict the result first, then run.
