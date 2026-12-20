import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Object$values from "@core-js/pure/actual/object/values";
var _nativeglobalThis$Object = _globalThis.Object;
var _nativeObject$values = (_globalThis.Object || {}).values,
  _method;
// The wrapper can publish its exports on a local object or the global object.
// Only a replacement of Object should override the Object.values polyfill.
export function read(key) {
  (function (root, factory) {
    const api = factory();
    for (const i in api) (typeof exports === 'object' ? exports : root)[i] = api[i];
  })(_globalThis, () => ({
    [key]: {
      values() {
        return [99];
      }
    }
  }));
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