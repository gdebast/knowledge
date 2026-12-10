/*
 * Concept: JSX boolean attribute shorthand (a prop written without a value is `true`)
 *
 * In JSX, `<Comp flag />` is exactly the same as `<Comp flag={true} />`. This comes from
 * HTML (`<input disabled>`). It is NOT the same as leaving the prop out: an omitted prop is
 * `undefined` (falsy). To pass `false` you must write `flag={false}` (or omit it, if the
 * prop is optional). TypeScript accepts the shorthand only if the prop type allows `true`.
 *
 * Seen in: omp7_ui/apps/supply-planning/src/pages/capacity/CapacityPage.tsx:119
 *   (`isConfigurationEnabled` with no value -> true) vs :88 (`isConfigurationEnabled={false}`).
 * Run: npm run dev in _lab, then pick "jsx-boolean-shorthand".
 */

type BadgeProps = {
  label: string;
  isHighlighted: boolean; // required
  isMuted?: boolean; // optional -> may be undefined
};

function Badge({ label, isHighlighted, isMuted }: BadgeProps) {
  return (
    <li>
      {label}: isHighlighted = {String(isHighlighted)}, isMuted = {String(isMuted)}
    </li>
  );
}

export default function Demo() {
  return (
    <ul>
      <Badge label="shorthand" isHighlighted isMuted />
      <Badge label="explicit" isHighlighted={true} isMuted={false} />
      <Badge label="omitted optional" isHighlighted={false} />
      {/* TRY 1: remove `isHighlighted` from the line above. Predict: runtime value? TS error? */}
      {/* TRY 2: change `isMuted?: boolean` to `isMuted?: false`. Which line now fails to compile, and why? */}
      {/* TRY 3: write `<Badge label="str" isHighlighted="false" />`. Predict the TS error, then
          cast it with `as any` and see what is displayed (hint: "false" is a truthy string). */}
    </ul>
  );
}
