import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// Qualified `typeof NS2.w`: the first overload takes `unknown`, so a string argument matches it
// first and returns `number[]`, narrowing `.at(0)` to `array/instance/at`.
declare namespace NS2 {
  function w(x: unknown): number[];
  function w(x: string): string;
}
declare const call: typeof NS2.w;
_atMaybeArray(_ref = call('ab')).call(_ref, 0);