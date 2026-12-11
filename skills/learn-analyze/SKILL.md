---
name: learn-analyze
description: Answer a question about a React / TypeScript / Playwright code base (components, hooks, types, E2E specs, Playwright component tests, fixtures, locators) while teaching the user. Every concept used in the answer is checked against the user's own knowledge notes (concept index), linked to the user's chapter when known, and turned into a runnable lab example (React demo, TS script or Playwright test) when unknown. Use when the user types /learn-analyze <question>, or asks to analyse/explain code or a test "with my knowledge repo" or "so I learn".
argument-hint: <question about the current repository>
---

# learn-analyze

The user is learning React, TypeScript and Playwright (E2E tests and component
testing). Answer their question about the
**current repository** (the "target repo"), and use the answer as a lesson
grounded in **their own notes** (the "knowledge repo").

## Paths

- `KNOWLEDGE_ROOT` = the root of the knowledge repo = two levels above this
  skill's **real** folder (this file is `KNOWLEDGE_ROOT/skills/learn-analyze/SKILL.md`).
  The skill is usually loaded through a junction/symlink in `~/.claude/skills/`,
  so the base directory you are given is NOT inside the repo: resolve it first
  (`realpath` before going up, otherwise `..` stays in `~/.claude`):

  ```
  py -c "import os,sys; print(os.path.normpath(os.path.join(os.path.realpath(sys.argv[1]), '..', '..')))" "<skill base directory>"
  ```

  (fall back to `python` / `python3` if `py` is missing). Use the printed path
  as `KNOWLEDGE_ROOT` everywhere below, with forward slashes.
- Notes: `KNOWLEDGE_ROOT/SoftwareEngineer/**/*.md` (Playwright notes:
  `SoftwareEngineer/Playwright/Playwright.md`)
- Concept index (generated, read-only): `KNOWLEDGE_ROOT/SoftwareEngineer/_index/concepts.md`
- Index generator: `KNOWLEDGE_ROOT/SoftwareEngineer/_index/build_index.py`
- Gaps log: `KNOWLEDGE_ROOT/SoftwareEngineer/_index/gaps.md`
- Lab project: `KNOWLEDGE_ROOT/SoftwareEngineer/_lab/`
  - `src/concepts/` - React demos (`.tsx`) and TypeScript scripts (`.ts`)
  - `tests/` - Playwright E2E labs (`playwright.config.ts`)
  - `tests-ct/` - Playwright component-testing labs (`playwright-ct.config.ts`)
- Lab template (bundled with this skill): `lab-template/` next to this file

If the resolved `KNOWLEDGE_ROOT` does not contain `SoftwareEngineer/_index/`,
the skill is not linked from the knowledge repo: stop and tell the user to
recreate the junction (see the knowledge repo's README.md, "One-time setup").

## Step 0 - Preconditions

1. Resolve `KNOWLEDGE_ROOT` (see *Paths*). Check that
   `KNOWLEDGE_ROOT/SoftwareEngineer/_index/concepts.md` is readable.
   If not, stop and tell the user to run `/add-dir <KNOWLEDGE_ROOT>` with the
   resolved path (or add it to `permissions.additionalDirectories` in this
   repo's `.claude/settings.local.json`).
2. Refresh the index so it matches the notes: run
   `py "KNOWLEDGE_ROOT/SoftwareEngineer/_index/build_index.py"`
   (fall back to `python` / `python3` if `py` is missing). Show any warning it
   prints. Never edit `concepts.md` by hand.
3. If `$ARGUMENTS` is empty, ask the user for their question and stop.

## Step 1 - Investigate the target repo

Answer the question from the actual code: find the files involved, follow
imports, props, hooks, state and data flow until you can explain the behaviour
precisely. Note `file:line` for every claim. Do not guess; if something cannot
be determined from the code, say so.

When the question touches tests, also read what decides how they run:
`playwright*.config.ts` (`testDir`, `testMatch`, `projects`, `webServer`, `use`,
`ctViteConfig`), custom fixtures (`test.extend`), page objects, and for
component tests `playwright/index.tsx` (`beforeMount` providers). Say which
runner a file belongs to - **E2E** (`@playwright/test`, `page.goto`) or
**component test** (`@playwright/experimental-ct-*`, `mount`) - because it
changes what `page` contains and what the test really exercises.

## Step 2 - List the concepts the answer depends on

Collect the React, TypeScript, JavaScript, Playwright and library concepts that
the user must understand to follow the answer (e.g. `useEffect` cleanup,
discriminated union, `forwardRef`, TanStack Query `useQuery`, generics with
`extends`, custom hook, context provider; for Playwright: locator strict mode,
`getByRole` / `getByTestId`, auto-waiting and web-first assertions
`await expect(locator).toBeVisible()`, fixtures and `test.extend`,
`beforeEach` / `test.step`, page object model, `page.route` mocking,
`storageState`, projects, tags/annotations, component-test `mount` and
`beforeMount` hooks, `toHaveScreenshot`). Keep it to the concepts that matter for this
answer, typically 3-12. Skip trivia (variables, `if`, basic JSX) unless the
question is about it.

## Step 3 - Classify each concept against the user's notes

For each concept:

1. Search `concepts.md` (Grep, case-insensitive) on the concept name, its API
   names and synonyms. Matches can be in the *Concept*, *Chapter*,
   *Keywords* or *aliases* (italic) columns.
2. For each candidate row, open the chapter at its line (Read with `offset` at
   that line, `limit` ~80) to see what the user actually wrote. A keyword match
   alone is not proof of knowledge.
3. Classify:
   - **Known** - the chapter explains the concept as used in the target code.
   - **Partial** - the chapter covers the basis, but the target code uses
     something the chapter does not explain (state precisely what is new).
   - **Unknown** - no chapter covers it.

   Playwright: the notes are written from the E2E angle (`page.goto`, fixtures,
   locators...). A component-test specific concept (`mount`, `beforeMount`,
   `ctViteConfig`, a locator rooted on the mounted component) is at best
   **Partial** when only its E2E counterpart is in `Playwright.md`.

## Step 4 - Write the answer

Structure:

### Answer
Explain the behaviour step by step, following the code, with `file:line`
links into the target repo. Tag every concept the first time it appears:

- Known: `useEffect cleanup` → [your notes: React.md L1151](<link>)
- Partial: same link + one or two sentences on the part that is new.
- Unknown: a short plain explanation + "→ lab: `<lab file>`".

When a concept is known, reuse the user's own wording/example from the chapter
when it helps ("as in your ProgressBar example...") rather than a generic
explanation.

Links to the notes use the resolved absolute `KNOWLEDGE_ROOT` with forward
slashes, e.g. `[React.md L1151](<KNOWLEDGE_ROOT>/SoftwareEngineer/React/React.md#L1151)`.

### Concepts
A table ending the answer:

| Concept | Status | Your notes | Lab | Where in target repo |
|---|---|---|---|---|

## Step 5 - Unknown concepts: lab example + gap entry

Do this for every **Unknown** concept (not for Known; for Partial only if the
new part cannot be explained in two sentences).

### 5a. Lab project
If `SoftwareEngineer/_lab/` does not exist, copy every file of `lab-template/`
into it (keeping the folder structure), then tell the user to run
`npm install` and `npx playwright install chromium` in `_lab` once. Do not run
them yourself unless asked.

If `_lab/` exists but a Playwright lab is needed and `_lab/playwright.config.ts`
is missing (lab created before Playwright support), upgrade it:
- copy only the template files that are missing in `_lab/`
  (`playwright.config.ts`, `playwright-ct.config.ts`, `playwright/`, `tests/`,
  `tests-ct/`, `.gitignore`); never overwrite an existing file;
- merge the template's Playwright `scripts` and `devDependencies` into
  `_lab/package.json`, and its extra `include` entries into `_lab/tsconfig.json`,
  keeping everything already there;
- tell the user to run `npm install` and `npx playwright install chromium`.

### 5b. Lab file
Create one file per concept, kebab-case name:

- React concept → `src/concepts/<name>.tsx`, `export default function Demo()`;
  the lab app lists it automatically (`npm run dev`).
- Pure TypeScript concept → `src/concepts/<name>.ts`, runnable with
  `npx tsx src/concepts/<name>.ts`; use `console.log` and type errors the user
  can trigger.
- Playwright E2E concept (locators, assertions, fixtures, hooks, routing,
  dialogs, frames...) → `tests/<name>.spec.ts`. Build the page under test with
  `page.setContent(html)` so the spec is self-contained. When the concept is
  about testing a React behaviour, also create a companion demo
  `src/concepts/<name>.tsx` and open it with `page.goto("/#<name>")` (the lab
  app selects demos by hash; `webServer` starts `npm run dev`).
  Run: `npx playwright test tests/<name>.spec.ts --ui`.
- Playwright component-test concept (`mount`, props/events of a mounted
  component, `beforeMount` hooks) → `tests-ct/<name>.spec.tsx`, mounting a small
  component defined in a sibling `tests-ct/<name>.component.tsx` (CT cannot
  mount a component declared in the spec file itself) or an existing
  `src/concepts/` demo. Run: `npm run ct -- tests-ct/<name>.spec.tsx --ui`.

Rules for the file:
- 15-40 lines of code, self-contained, no dependency on the target repo.
- Playwright labs: one `test.describe` per file, 1-3 short tests, web-first
  assertions (`await expect(locator)...`), no fixed `waitForTimeout`.
- Header comment: concept name, one-paragraph explanation, where it is used in
  the target repo (`repo-name/path:line`), and how to run it.
- Two or three `// TRY:` comments with small experiments, each with the
  question to answer ("what happens if you remove the cleanup? predict, then
  run"). At least one should break something on purpose. Playwright ideas:
  make a locator match two elements (strict mode violation), drop an `await`,
  replace a web-first assertion by `expect(await locator.isVisible())` and
  delay the element, lower `timeout` on an assertion.
- If the concept needs a library (e.g. `@tanstack/react-query`), tell the user
  which `npm install` to run in `_lab`; do not add it silently.
- If a lab file for the concept already exists, reuse it and do not overwrite
  it (the user may have edited it).

### 5c. Gaps log
Append a row to `SoftwareEngineer/_index/gaps.md` (create it from the header
below if missing; do not duplicate a concept that already has an open row -
add the new "seen in" location to it instead):

```
| Date | Concept | Seen in | Lab file | Suggested chapter | Status |
|---|---|---|---|---|---|
```

- *Suggested chapter*: the notes file and parent heading where a new chapter
  would fit (e.g. `React.md > Working with Refs and Portals`,
  `Playwright.md > Locators`, or a new `Playwright.md > Component testing`).
- *Status*: `open`.

## Step 6 - Close with next steps

End with a short list:
- lab files to try first (most important concept first);
- for each unknown concept: where to write the chapter, and the alias(es) to
  add to `SoftwareEngineer/_index/aliases.json` (the names used in the target
  code that the chapter title will not contain);
- reminder: after writing the chapter, run `build_index.py` and set the gap
  status to `done`.

## Rules

- Never write or edit chapters in the user's notes: writing them is how the
  user learns. Only `_lab/` (including `tests/`, `tests-ct/` and the
  Playwright config files) and `gaps.md` are written by this skill.
- Never modify the target repo.
- Be honest in the classification: when in doubt between Known and Partial,
  choose Partial and say what is missing.
