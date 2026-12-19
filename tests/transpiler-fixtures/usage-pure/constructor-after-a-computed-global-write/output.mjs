import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Object$values from "@core-js/pure/actual/object/values";
var _nativeglobalThis$Object = _globalThis.Object;
// The final assignment captures Object after the computed write.
// Use the polyfill only when it captures the original constructor.
export function read(key) {
  _globalThis[key] = {
    values() {
      return [99];
    }
  };
  let O;
  try {
    ({
      items: O
    } = _globalThis);
  } finally {
    ({
      Object: O
    } = _globalThis);
  }
  return _Object$values.call.call(O != null && O === _nativeglobalThis$Object ? _Object$values : _values(O), O, {
    x: 7
  });
}