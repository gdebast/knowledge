/*
 * Concept: Error boundary (catch a render error, report it, and reset)
 *
 * An error boundary is a component that catches an error thrown while rendering its children
 * and shows a fallback instead. The parent that renders the boundary never sees the error as a
 * value: it only finds out if the boundary calls back (onError). After an error, the boundary
 * keeps showing the fallback until it is reset, for example by remounting it with a new `key`
 * (or `resetKeys` in the react-error-boundary library). With useSuspenseQuery, a failed fetch is
 * thrown the same way, so it ends up in the nearest boundary.
 * Seen in: omp7_ui/apps/supply-planning/src/pages/capacity/tiles/CapacityPlanningViewTile/CapacityPlanningViewTile.tsx:50-57
 * Run: npm run dev in _lab, then pick "error-boundary-reset".
 */
import { Component, useState, type ReactNode } from 'react';

type BoundaryProps = { children: ReactNode; onError: (error: Error) => void };
class Boundary extends Component<BoundaryProps, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { this.props.onError(error); }
  render() { return this.state.error ? <p>Fallback: {this.state.error.message}</p> : this.props.children; }
}

function Grid({ horizon }: { horizon: string }) {
  if (horizon === 'H-bad') throw new Error(`Bucket horizon ${horizon} not found`);
  return <p>Grid for {horizon}</p>;
}

export default function Demo() {
  const [horizon, setHorizon] = useState('H-week');
  const [disabledIds, setDisabledIds] = useState<string[]>([]);
  return (
    <>
      <select value={horizon} onChange={e => setHorizon(e.target.value)}>
        {['H-week', 'H-month', 'H-bad'].map(id => (
          <option key={id} value={id} disabled={disabledIds.includes(id)}>{id}</option>
        ))}
      </select>
      {/* TRY 1: remove key={horizon}. Pick H-bad, then H-week. Predict: does the grid come back? */}
      <Boundary key={horizon} onError={() => setDisabledIds(ids => (ids.includes(horizon) ? ids : [...ids, horizon]))}>
        <Grid horizon={horizon} />
      </Boundary>
      {/* TRY 2: remove onError. The parent still shows the fallback, but can it disable H-bad now? */}
      {/* TRY 3: move <Grid> outside the Boundary. What happens to the whole Demo on H-bad? */}
    </>
  );
}
