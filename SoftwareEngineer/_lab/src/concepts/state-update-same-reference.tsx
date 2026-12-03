/*
 * Concept: returning the same reference from a state updater (bail-out) + accumulating state
 *
 * State survives re-renders, so a list in useState grows across many effect runs. When an
 * updater function returns the EXACT same object/array it received, React sees no change
 * (it compares with Object.is, like ===) and skips the re-render. Returning a new array,
 * even with the same content, always counts as a change.
 *
 * Seen in: omp7_ui/apps/supply-planning/src/components/ProductLocationDetails/components/
 *   ProductLocationDetailsBoxPlanningView/ProductLocationDetailsBoxPlanningView.tsx:107-117
 * Run: npm run dev in _lab, then pick "state-update-same-reference".
 */
import { useEffect, useRef, useState } from 'react';

const INVALID = ['Quarterly', 'Yearly']; // pretend the server answers 404 for these

export default function Demo() {
  const [selected, setSelected] = useState('Weekly');
  const [disabled, setDisabled] = useState<string[]>([]);
  const renders = useRef(0);
  renders.current += 1;

  useEffect(() => {
    if (!INVALID.includes(selected)) return;
    // TRY 1: replace the ternary with `[...current, selected]`. Re-pick Quarterly via "force".
    //   Predict: does the list get duplicates? Does the render count still change?
    setDisabled(current => (current.includes(selected) ? current : [...current, selected]));
  }, [selected]);

  // TRY 2: change the "force" button to call setDisabled(c => [...c]). Same content, new array:
  //   does the render count go up? Then try setDisabled(c => c). What is the difference?
  return (
    <div>
      {['Weekly', 'Quarterly', 'Yearly'].map(h => (
        <button key={h} disabled={disabled.includes(h)} onClick={() => setSelected(h)}>{h}</button>
      ))}
      <button onClick={() => setDisabled(c => c)}>force (same array)</button>
      <p>selected: {selected} | disabled: [{disabled.join(', ')}] | renders: {renders.current}</p>
      {/* TRY 3: pick Quarterly then Yearly then Weekly. How many values are in the list now, and why? */}
    </div>
  );
}
