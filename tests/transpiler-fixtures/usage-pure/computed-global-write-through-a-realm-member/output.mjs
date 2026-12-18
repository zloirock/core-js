import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Object$values from "@core-js/pure/actual/object/values";
var _nativeglobalThis$Object = _globalThis.Object;
// In a browser window the wrapper can replace Object through its argument.
// Keep its method and supply Object.values when the write hits another key.
export function read(key) {
  (function (root) {
    root[key] = {
      values() {
        return [99];
      }
    };
  })(_globalThis.window);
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