import _at from "@core-js/pure/actual/instance/at";
// Optional-call assertion `obj.assertStr?.(input)` guards whether `obj.assertStr` is present
// (not whether `obj` is null): when the method is absent the call is skipped and the assertion
// never runs, so `input.at(0)` stays generic `_at`.
declare const obj: {
  assertStr?(x: unknown): asserts x is string;
};
function take(input: unknown) {
  obj.assertStr?.(input);
  return _at(input).call(input, 0);
}