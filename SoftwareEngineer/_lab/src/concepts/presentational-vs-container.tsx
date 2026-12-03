/*
 * Presentational vs container component (where business state belongs)
 *
 * A *presentational* component only renders what it receives through props
 * (value, onChange, disabledIds...). It knows nothing about where the data
 * comes from, so it can be reused anywhere. A *container* component (or a
 * custom hook used by it) owns the business rules: it fetches, decides and
 * passes plain props down. Pushing a business rule into the presentational
 * component forces every user of it to feed that rule.
 *
 * Seen in: omp7_ui/apps/supply-planning/src/components/BucketHorizonSelector/BucketHorizonSelector.tsx:9-14
 * (presentational) and ProductLocationDetailsBoxPlanningView.tsx:74,107-117 (container rule).
 * Run: npm run dev in _lab, pick "presentational-vs-container".
 */
import { useEffect, useState } from 'react';

type PickerProps = { value: string; onChange: (v: string) => void; disabledIds: string[] };

// Presentational: no business knowledge, only props.
function Picker({ value, onChange, disabledIds }: PickerProps) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}>
      {['Daily', 'Weekly', 'Monthly'].map(id => (
        <option key={id} value={id} disabled={disabledIds.includes(id)}>{id}</option>
      ))}
    </select>
  );
}

// Business rule grouped in a custom hook, used by the container.
function useFailedIds(selected: string, hasFailed: boolean) {
  const [failedIds, setFailedIds] = useState<string[]>([]);
  useEffect(() => {
    if (hasFailed) setFailedIds(ids => (ids.includes(selected) ? ids : [...ids, selected]));
  }, [selected, hasFailed]);
  return failedIds;
}

export default function Demo() {
  const [selected, setSelected] = useState('Weekly');
  const hasFailed = selected === 'Daily'; // pretend the server answers 404 for Daily
  const failedIds = useFailedIds(selected, hasFailed);
  return (
    <div>
      <Picker value={selected} onChange={setSelected} disabledIds={failedIds} />
      {/* A second Picker reuses the component with a different rule: nothing disabled. */}
      <Picker value={selected} onChange={setSelected} disabledIds={[]} />
      <p>{hasFailed ? 'Error: horizon not found' : `Showing ${selected}`}</p>
    </div>
  );
}

// TRY 1: move useFailedIds *inside* Picker (add a hasFailed prop). What must the
//        second Picker now receive? Predict, then do it. Is Picker still "dumb"?
// TRY 2: render the first Picker as {selected !== 'Monthly' && <Picker .../>} with the
//        state inside Picker. Select Daily, then Monthly, then Weekly: is Daily still
//        disabled? Why (state lifetime = component lifetime)?
// TRY 3: in Picker, put the moved useState *after* an `if (!value) return null;`.
//        What does the linter / React say? (rules of hooks)
