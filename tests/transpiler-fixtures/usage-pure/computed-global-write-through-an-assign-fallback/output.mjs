import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Object$assign from "@core-js/pure/actual/object/assign";
import _Object$values from "@core-js/pure/actual/object/values";
var _nativeglobalThis$Object = _globalThis.Object;
var _nativeObject$values = (_globalThis.Object || {}).values,
  _method;
// Object.assign can publish a replacement on the global object through
// a fallback target. Other keys must leave the Object.values polyfill available.
export function read(key) {
  function install(root, lib) {
    _Object$assign(root || {}, lib);
  }
  install(_globalThis, {
    [key]: {
      values() {
        return [99];
      }
    }
  });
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