/*
 * Concept: Lost update (two read-modify-write saves of a whole document from the same snapshot)
 *
 * When a client saves a *whole* document (PUT the full page config), each save is built from the
 * copy the client last read. If two saves start from the same snapshot (e.g. two useCallbacks that
 * closed over the same `pageConfig` prop, before the refetch after the first save arrives), the
 * second PUT does not contain the first change: the server keeps only the last one.
 * Seen in: omp7_ui/apps/supply-planning/src/components/ProductLocationDetails/hooks/
 *   use-product-location-details-page-config/useProductLocationDetailsPageConfig.tsx:27-63
 *   (whole-item PUT, no optimistic update, refetch only in onSettled), used by the column-widths
 *   save in CapacityPage.tsx:166-177 and, in the plan, by the bucket-horizon save.
 * Run: npx tsx src/concepts/lost-update-whole-document-put.ts
 */

type Widget = {
  id: string;
  type: "PlanningView";
  bucketHorizonId?: string;
  columnWidths?: Record<string, number>;
};
type Page = { widgets: Widget[] };

let server: Page = { widgets: [] }; // a "Local" page saved before the planning-view widget existed

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
async function put(page: Page) {
  await delay(10);
  server = structuredClone(page);
}

// Same logic as handleWidgetConfigChange: copy the snapshot, replace or push the widget, PUT the whole page.
function save(snapshot: Page, update: Widget) {
  const widgets = structuredClone(snapshot.widgets);
  const index = widgets.findIndex((w) => w.id === update.id);
  if (index === -1) widgets.push(update);
  else widgets[index] = { ...widgets[index], ...update };
  return put({ widgets });
}

const snapshot = structuredClone(server); // what both callbacks closed over
Promise.all([
  save(snapshot, {
    id: "DefaultMachinePlanningView",
    type: "PlanningView",
    bucketHorizonId: "Weekly",
  }),
  save(snapshot, {
    id: "DefaultPlanningView",
    type: "PlanningView",
    columnWidths: { col1: 120 },
  }),
]).then(() => console.log(JSON.stringify(server, null, 2))); // which change survived?

// TRY 1: predict, then run. Is 'Weekly' still on the server? Why not?
// TRY 2: give both saves the SAME id. Does that fix it? (No: still two snapshots → still one winner.)
// TRY 3: make the second save read the latest server state (`save(structuredClone(server), ...)`)
//        after `await`-ing the first one. Now both survive: what is the cost of serializing saves?
