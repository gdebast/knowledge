/**
 * Concept: returning a typed object literal without a variable
 *   (return-type annotation, inline `satisfies`, `as` and the arrow-function `({ ... })` gotcha)
 *
 * You do not need `const x: T = {...}; return x;`. Put the type on the FUNCTION
 * (`(): T => ...`) and TS checks the literal you return against T: missing
 * properties AND extra ones (the "excess property check") are errors.
 * `{...} satisfies T` does the same check on one expression (useful for `throw`).
 * `{...} as T` does NOT check for missing properties; it only says "trust me".
 * Arrow gotcha: `() => { status: 500 }` is a function BODY with a label, not an
 * object. Wrap the object in parentheses: `() => ({ status: 500 })`.
 *
 * Seen in: omp7_ui/apps/supply-planning/src/pages/capacity/__stories__/
 *   bucket-horizon-selection/BucketHorizonSelection.story.tsx:81
 * Run: npx tsx src/concepts/arrow-return-object-literal.ts   (types: npx tsc --noEmit)
 */
type ServerStatusError = { status: number; error: { code: string; message: string } };

// 1. Return-type annotation: the literal is checked, no variable needed.
function makeError(): ServerStatusError {
  return { status: 400, error: { code: 'BAD', message: 'Wrong id' } };
}

// 2. Same thing as an arrow function: note the ( ) around the object.
const makeErrorArrow = (): ServerStatusError => ({ status: 400, error: { code: 'BAD', message: 'Wrong id' } });

// 3. No function at all: check a single expression with satisfies.
try {
  throw { status: 400, error: { code: 'BAD', message: 'Wrong id' } } satisfies ServerStatusError;
} catch (e) {
  console.log('caught', e);
}

// 4. `as` compiles even though `error` is missing. Runtime: undefined.error -> crash.
const lie = { status: 400 } as ServerStatusError;

console.log(makeError(), makeErrorArrow(), lie.error?.code);

// TRY: remove the ( ) in makeErrorArrow. Predict the error, then run tsc.
// TRY: add `extra: 1` to the literal in makeError. Then do the same in `lie`. Which one fails, and why?
// TRY: in makeError, delete `message`. Then change `lie.error?.code` to `lie.error.code` and run tsx.
