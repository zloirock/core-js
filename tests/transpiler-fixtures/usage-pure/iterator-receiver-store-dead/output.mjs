import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
// Collapsing `.self?.` after storing `globalThis.window` drops the redundant hop and reads `(w = _globalThis.window).box`.
export function read(choice) {
  var _ref;
  const effects = [];
  _globalThis.box = [3, 4];
  let w;
  return _at(_ref = (w = _globalThis.window).box).call(_ref, 0);
}