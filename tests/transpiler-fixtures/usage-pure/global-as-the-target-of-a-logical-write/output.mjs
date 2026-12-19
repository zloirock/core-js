import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Object$values from "@core-js/pure/actual/object/values";
var _nativeglobalThis$Object = _globalThis.Object;
var _nativeObject$values = (_globalThis.Object || {}).values,
  _method;
// A truthy flag sends the write to the global object. Compare the captured
// Object with the original before choosing the Object.values polyfill.
export function read(key, pick) {
  (function (root) {
    (pick && root)[key] = {
      values() {
        return [99];
      }
    };
  })(_globalThis);
  let o;
  try {
    ({
      Object: o
    } = _globalThis);
  } finally {}
  return _Object$values.call.call(o != null && o === _nativeglobalThis$Object ? (_method = o.values) === _nativeObject$values ? _Object$values : _method : _values(o), o, {
    x: 7
  });
}