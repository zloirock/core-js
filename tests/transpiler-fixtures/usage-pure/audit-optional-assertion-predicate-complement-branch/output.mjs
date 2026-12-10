import _at from "@core-js/pure/actual/instance/at";
// Optional-call assertion `obj.assertStr?.(input)` may skip the call when `obj.assertStr` is
// null/undefined without asserting, so the post-call `input` keeps its `string | number[]` union
// and `input.at(-1)` stays generic `_at`.
declare const obj: {
  assertStr?(x: unknown): asserts x is string;
};
declare const input: string | number[];
function f() {
  obj.assertStr?.(input);
  _at(input).call(input, -1);
}