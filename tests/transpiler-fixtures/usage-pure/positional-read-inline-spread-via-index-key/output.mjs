import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Positional destructuring off inline `[...[[1]]]` narrows slot `0` to `Array` so `{ at }` rewrites to `array/instance/at`.
const _ref = [1];
const {
  0: {}
} = [...[_ref]];
const viaIndexKey = _atMaybeArray(_ref);
export { viaIndexKey };