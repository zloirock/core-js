import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
// Optional `(w = globalThis.window)?.self?.box` preserves the null guard on `w` while collapsing `.self?.`.
export function read(choice) {
  var _ref;
  const effects = [];
  _globalThis.box = [3, 4];
  let w;
  return null == (w = _globalThis.window) ? void 0 : _at(_ref = w.box).call(_ref, 0);
}