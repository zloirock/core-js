import _sliceMaybeArray from "@core-js/pure/actual/array/instance/slice";
import _at from "@core-js/pure/actual/instance/at";
import _Object$freeze from "@core-js/pure/actual/object/freeze";
// A missing array selects the string fallback, so either receiver can reach at.
export function first(values) {
  var _ref;
  const items = values ? [1, 2] : null;
  const copy = items == null ? void 0 : _sliceMaybeArray(items).call(items);
  _Object$freeze(copy);
  return _at(_ref = copy ?? 'abc').call(_ref, 0);
}