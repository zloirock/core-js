import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Object$values from "@core-js/pure/actual/object/values";
var _nativeglobalThis$Object = _globalThis.Object;
// The computed write reaches the stored global object. Use the Object.values
// polyfill for other keys and keep the replacement's method for Object.
export function read(key) {
  const box = {
    root: _globalThis
  };
  (function (root) {
    root[key] = {
      values() {
        return [99];
      }
    };
  })(box.root);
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