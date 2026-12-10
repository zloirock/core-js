import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
// Storing into a setter-backed `box.w = globalThis.window` runs the setter once without invoking the throwing getter.
export function read(choice) {
  var _ref;
  const effects = [];
  _globalThis.box = [3];
  const box = {
    get w() {
      throw new Error("getter");
    },
    set w(value) {
      _pushMaybeArray(effects).call(effects, "write");
    }
  };
  return _at(_ref = function (value) {
    return null == value ? null.self : value;
  }(box.w = _globalThis.window)[_pushMaybeArray(effects).call(effects, "key"), "box"]).call(_ref, 0);
}