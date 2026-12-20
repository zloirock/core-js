import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Object$values from "@core-js/pure/actual/object/values";
// Keep the array iterator and the adjacent default. The global branch
// selects Object.values before reading the defaulted property.
export function read(flag) {
  let g = {
    Object: [10, 20]
  };
  try {
    if (flag) g = _globalThis;
  } catch {}
  const {
      Object: _ref
    } = g,
    values = _ref === Object ? _Object$values : _values(_ref),
    {
      extra = 1
    } = _ref;
  return flag ? [typeof values, extra] : [values.call([10, 20]).next().value, extra];
}