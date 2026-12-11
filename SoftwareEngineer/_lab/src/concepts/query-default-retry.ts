/**
 * Concept: TanStack Query retries a failed query 3 times by default
 *
 * When a queryFn rejects, a query observed by useQuery / useSuspenseQuery does
 * NOT fail at once: it retries 3 times with exponential backoff (1s, 2s, 4s),
 * so the error reaches your code (or an error boundary) after ~7 seconds.
 * Tests usually turn this off: new QueryClient({ defaultOptions: { queries: { retry: false } } }).
 * (QueryObserver below is what useQuery uses under the hood, without React.)
 *
 * Seen in: omp7_ui/apps/supply-planning/testing/components/SupplyPlanningTestingProvider.tsx:60
 *   (no queryClientConfig = default retries); the fix is used in
 *   pages/machine-overview/__stories__/machine-overview-page/MachineOverviewPage.story.tsx:31
 * Setup once: npm install @tanstack/react-query   (in _lab)
 * Run: npx tsx src/concepts/query-default-retry.ts
 */
import { QueryClient, QueryObserver } from '@tanstack/react-query';

const queryClient = new QueryClient();
// TRY 1: replace the line above with the one below. Predict the time, then run.
// const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

const start = Date.now();
let calls = 0;

const observer = new QueryObserver(queryClient, {
  queryKey: ['planning-view-configuration', 'BAD'],
  queryFn: async () => {
    calls += 1;
    console.log(`call ${calls} at ${Date.now() - start} ms`);
    throw { status: 404, error: { code: 'BUCKET_HORIZON_NOT_FOUND', message: 'Wrong id' } };
  },
  // TRY 2: add `retry: 1, retryDelay: 100` here. Per-query options win over defaultOptions.
});

const unsubscribe = observer.subscribe(result => {
  if (result.status === 'error') {
    console.log(`error after ${Date.now() - start} ms and ${calls} calls:`, result.error);
    unsubscribe();
  }
});
// TRY 3: a Playwright web-first assertion waits 5 s by default. Would it see the error with TRY 1 undone?
