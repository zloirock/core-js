import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Object$values from "@core-js/pure/actual/object/values";
// Keep at on the array branch. On the global branch the nested receiver
// is the Object.values function, whose at property is absent.
export function read(flag) {
  let g = {
    Object: {
      values: [10, 20]
    }
  };
  try {
    if (flag) g = _globalThis;
  } catch {}
  const _ref = g.Object,
    at = _atMaybeArray(_ref === Object ? _Object$values : _values(_ref));
  return flag ? typeof at : at.call([10, 20], -1);
}