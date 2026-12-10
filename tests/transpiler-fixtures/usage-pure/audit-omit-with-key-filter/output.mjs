import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// `Omit<T, K>` is treated as a structure-preserving wrapper (accepted precision limit: key removal
// is ignored). Reading omitted key `w.a.at(0)` still resolves to `number[]` (`_atMaybeArray`).
type T = {
  a: number[];
  b: string[];
};
type Without = Omit<T, 'a'>;
declare const w: Without;
// @ts-expect-error the member read is the probe, and the right answer is a type without it
_atMaybeArray(_ref = w.a).call(_ref, 0);