import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Object$values from "@core-js/pure/actual/object/values";
var _nativeglobalThis$Object = _globalThis.Object;
// The wrapper can replace Object with its factory result. Keep the
// replacement's method and still supply Object.values for unrelated keys.
export function read(key) {
  function make() {
    return {
      values() {
        return [99];
      }
    };
  }
  (function (root, factory) {
    root[key] = factory();
  })(_globalThis, make);
  let O;
  try {
    ({
      Object: O
    } = _globalThis);
  } finally {}
  return _Object$values.call.call(O != null && O === _nativeglobalThis$Object ? _Object$values : _values(O), O, {
    x: 7
  });
}