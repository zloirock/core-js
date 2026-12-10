import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
// Mutating `globalThis.self` prevents `.self?.` collapse and preserves the optional check on `(w = _globalThis.window).self`.
export function read(choice) {
  var _ref, _ref2;
  const effects = [];
  _globalThis.self = choice ? {
    box: [7]
  } : null;
  let w;
  return null == (_ref = (w = _globalThis.window).self) ? void 0 : _at(_ref2 = _ref.box).call(_ref2, 0);
}