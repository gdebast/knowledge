/*
 * Concept: passing a function reference vs wrapping it in a forwarding arrow function
 *
 * `const f = (x) => g(x)` is a "forwarding wrapper": it adds nothing if g already has the
 * signature the caller expects, so you can pass `g` itself. A wrapper only adds value when
 * it CHANGES something: drops/reorders arguments, converts a value, adds logic (logging,
 * analytics, validation), or adapts a different signature. Each wrapper is also a NEW
 * function object, so `f === g` is false (matters for useCallback/useEffect deps, memo).
 *
 * Seen in: omp7_ui/apps/supply-planning/src/components/BucketHorizonSelector/BucketHorizonSelector.tsx:47-55
 *   (onChange only forwards to onSelectedBucketHorizonIdChange, which has the same type
 *   as chain Select's onChange: (value: string | null) => void).
 * Run: npx tsx src/concepts/forwarding-wrapper.ts
 */
type OnChange = (value: string | null) => void;

// A "library" component that calls back with ONE argument, like chain's Select.
function fakeSelect(onChange: OnChange) {
  onChange("Weekly");
}

const parentSetter: OnChange = value => console.log("parent got:", value);

// 1. Forwarding wrapper vs direct reference: same behaviour.
const wrapper: OnChange = newValue => parentSetter(newValue);
fakeSelect(wrapper);
fakeSelect(parentSetter);
console.log("same function object?", wrapper === parentSetter); // false: new identity

// 2. When a wrapper DOES add value: the caller passes MORE arguments than you want.
//    Array.map calls back with (value, index, array); parseInt takes (string, radix).
console.log(["10", "10", "10"].map(parseInt)); // surprise! index is used as radix
console.log(["10", "10", "10"].map(s => parseInt(s))); // wrapper drops the extra args

// TRY 1: change OnChange to (value: string | null, label: string) => void and make
//        fakeSelect pass a label. Does `fakeSelect(parentSetter)` still compile? Why?
//        (Hint: TS lets a function with FEWER parameters be used where more are passed.)
// TRY 2: make parentSetter expect a number: (value: number) => void. Predict which
//        line errors: the direct pass, the wrapper, or both? Then run `npx tsc --noEmit`.
// TRY 3: give the wrapper real value: convert "" to null before forwarding.


function print(str:string, index?:number) : string
{
  return `${str}, ${index}`;
}

console.log(["10", "10", "10"].map(print)); // [ '10, 0', '10, 1', '10, 2' ]
console.log(["10", "10", "10"].map(s => print(s))); // [ '10, undefined', '10, undefined', '10, undefined' ]