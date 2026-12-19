import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
// Keep the array iterator method and the adjacent default. On the global
// branch the missing Object.values polyfill leaves values undefined on IE 11.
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
    values = _values(_ref),
    {
      extra = 1
    } = _ref;
  return flag ? [typeof values, extra] : [values.call([10, 20]).next().value, extra];
}