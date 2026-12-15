/**
 * Concept: type space vs value space (type erasure), and `throw` of any value
 *
 * A `type` alias (and an `interface`) exists only for the compiler: tsc deletes
 * it, so at runtime there is nothing to call `new` on or to use with `instanceof`.
 * `new ServerStatusError()` is error TS2693 "only refers to a type, but is being
 * used as a value here". A `class` is both a type AND a value (a constructor function).
 * JS lets you `throw` ANY value (object literal, string, class instance), and
 * TS types it as `unknown` in `catch`. Because typing is structural, a class
 * instance that has the right fields also satisfies the type, without `implements`.
 *
 * Seen in: omp7_ui/apps/supply-planning/src/pages/capacity/__stories__/
 *   bucket-horizon-selection/BucketHorizonSelection.story.tsx:81-101 (type),
 *   packages/api/sepv-reader-api/src/errors/WebApiError.ts:1 (the real class)
 * Run: npx tsx src/concepts/type-vs-value-throw.ts   (types: npx tsc --noEmit)
 */
type ServerStatusError = { status: number; error: { code: string; message: string } };

class WebApiError extends Error {
  constructor(public status: number, public error: unknown) {
    super(JSON.stringify({ status, error }));
  }
}

function isServerStatusError(e: unknown): e is ServerStatusError {
  return typeof e === 'object' && e !== null && 'status' in e && e.status === 404;
}

const thrownValues: unknown[] = [
  { status: 404, error: { code: 'NOT_FOUND', message: 'plain object' } } satisfies ServerStatusError,
  new WebApiError(404, { code: 'NOT_FOUND', message: 'class instance' }),
  'just a string',
];

console.log(isServerStatusError(new WebApiError(404, { code: 'NOT_FOUND', message: 'class instance' }))); // true

for (const value of thrownValues) {
  try {
    throw value;
  } catch (e) {
    console.log(isServerStatusError(e), e instanceof WebApiError, e instanceof Error);
  }
}

// TRY 1: uncomment. Predict the error, then run `npx tsc --noEmit`.
// throw new ServerStatusError();
// TRY 2: uncomment. Why is this an error too? (hint: what is left of the type after compile?)
// console.log(thrownValues[0] instanceof ServerStatusError);
// TRY 3: change `status: 404` to `status: 500` in the plain object. Which line prints false now,
//        and what would that mean for onPlanningViewRenderingError?
