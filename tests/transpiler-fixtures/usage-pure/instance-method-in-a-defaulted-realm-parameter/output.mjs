import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
// The argument can supply its own array. A conditional realm default
// must leave the instance method available on the supplied receiver.
let g = {
  Object: [1, 2]
};
try {
  if (flag) g = _globalThis;
} catch {}
export function read(_ref = g) {
  let at = _at(_ref.Object);
  return at.call([1, 2], -1);
}