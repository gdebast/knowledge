/*
 * Concept: ESLint rules scoped by file name (config `files` globs) + `eslint-disable` comments
 *
 * An ESLint config is a list of blocks. A block with `files: [glob]` only applies its rules to
 * files whose *name* matches the glob: ESLint never looks at what the file does. Shared configs
 * (`extends: ["plugin:storybook/recommended"]` in .eslintrc) bring such blocks with them, so a
 * rule can reach your file just because of its name. A `/* eslint-disable rule *\/` comment at
 * the top of the file switches that rule off for that file only.
 *
 * Seen in: omp7_ui/.eslintrc.json:8 (extends plugin:storybook/recommended, whose block targets
 *   "**\/*.story.tsx") -> apps/supply-planning/src/pages/capacity/__stories__/
 *   bucket-horizon-selection/BucketHorizonSelection.story.tsx ("should have a default export");
 *   siblings opt out on line 1, e.g. go-to-run-steps/GoToRunSteps.story.tsx:1.
 * Setup once: npm install -D eslint (in _lab). Run: npx tsx src/concepts/eslint-file-scoped-rules.ts
 */
import { Linter, type Rule } from "eslint";

// A tiny stand-in for storybook/default-exports: report when the file has no `export default`.
const defaultExports: Rule.RuleModule = {
  create(context) {
    let hasDefault = false;
    return {
      ExportDefaultDeclaration: () => void (hasDefault = true),
      "Program:exit": (node) => {
        if (!hasDefault) context.report({ node, message: "The file should have a default export." });
      },
    };
  },
};

const config: Linter.Config[] = [
  { plugins: { demo: { rules: { "default-exports": defaultExports } } } },
  // TRY: change the glob to "**/*.stories.js" (Storybook's real naming). Which files still fail?
  { files: ["**/*.story.js"], rules: { "demo/default-exports": "error" } },
];

const code = "export function MyStory() { return 42; }";
// TRY: add "export default {};" to `code`. Predict the output, then run.
const withDisable = "/* eslint-disable demo/default-exports */\n" + code;

const linter = new Linter({ configType: "flat" });
for (const [filename, source] of [
  ["MyStory.story.js", code], // same code...
  ["MyStory.js", code], // ...different name: no rule applies
  ["Disabled.story.js", withDisable],
  // TRY: misspell the rule name in the comment ("demo/default-export"). What does ESLint say?
]) {
  const messages = linter.verify(source, config, { filename });
  console.log(filename.padEnd(20), messages.length ? messages.map((m) => m.message) : "OK");
}
