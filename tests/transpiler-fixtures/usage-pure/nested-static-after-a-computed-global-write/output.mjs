import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Object$values from "@core-js/pure/actual/object/values";
var _nativeglobalThis$Object = _globalThis.Object;
// The nested binding can select the original Object, its replacement or
// a local object. Only the original constructor needs the static polyfill.
export function read(key, pick) {
  var _ref;
  _globalThis[key] = {
    values() {
      return [99];
    }
  };
  let g = {
    Object: {
      values() {
        return [42];
      }
    }
  };
  try {
    if (pick) g = _globalThis;
  } catch {}
  const target = {};
  ({
    Object: _ref
  } = g);
  ({} = _ref), target.fn = _ref != null && _ref === _nativeglobalThis$Object ? _Object$values : _values(_ref);
  return target.fn({
    x: 7
  });
}