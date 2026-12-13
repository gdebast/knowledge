/*
 * Concept: Component vs element (`Loading` vs `<Loading />` vs `Loading()`)
 *
 * A component is a function: `Loading` is that function itself (a value of type
 * ComponentType / FunctionComponent). `<Loading />` creates an element: a small object that
 * says "React, call Loading for me, with these props". A component must RETURN a ReactNode
 * (element, string, number, null...) - a function is not a ReactNode, so `return Loading;`
 * is a type error and React would render nothing (with a console warning).
 * Calling `Loading()` yourself also "works", but it is not React rendering it: its hooks run
 * as if they belonged to the CALLER (so they follow the caller's `if`s), it gets no own state
 * or error boundary, and whatever you pass is taken as the whole props object.
 *
 * Seen in: omp7_ui/apps/supply-planning/src/pages/capacity/tiles/CapacityPlanningViewTile/
 *   components/PlanningViewErrorFallback/PlanningViewErrorFallback.tsx:10,12
 * Run: npm run dev in _lab, then pick "component-vs-element".
 */
import { useState, type ComponentType, type ReactNode } from "react";

function Loading() {
  return <p>Loading...</p>;
}

function Counter({ start }: { start: number }) {
  const [count, setCount] = useState(start); // a hook: belongs to whoever "renders" Counter
  return <button onClick={() => setCount((c) => c + 1)}>count: {count}</button>;
}

// Like react-error-boundary's FallbackComponent prop: it wants a component (the function).
function Slot({ Fallback }: { Fallback: ComponentType }) {
  return <Fallback />;
}

function Fallback(): ReactNode {
  return <Loading />; // TRY: replace with `return Loading;` - read the TS error. Same chain as in omp7?
}

export default function Demo() {
  const [isShown, setIsShown] = useState(true);
  return (
    <>
      <Slot Fallback={Fallback} />{" "}
      {/* TRY: pass `Fallback={<Fallback />}` - why is it refused? */}
      <Counter start={5} />
      {/* TRY: replace the line below by `{isShown && Counter({ start: 1 })}`, click "toggle" twice.
          Predict first: whose hook list changes size? Check the console. */}
      {isShown && <Counter start={1} />}
      <button onClick={() => setIsShown((s) => !s)}>toggle</button>
    </>
  );
}
