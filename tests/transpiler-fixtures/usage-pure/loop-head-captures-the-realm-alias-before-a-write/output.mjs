import _valuesMaybeArray from "@core-js/pure/actual/array/instance/values";
import _globalThis from "@core-js/pure/actual/global-this";
// The iterable captures the original array holder. The write in the
// body cannot supply Object.values to the loop head.
let g = {
  Object: [1, 2]
};
for (const _ref of [g]) {
  const values = _valuesMaybeArray(_ref.Object);
  g = _globalThis;
  use(values);
}