import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
import _Promise$all from "@core-js/pure/actual/promise/all";
var _ref, _ref2, _unused;
// A second pass must not add a constructor import for a static
// already supplied by its own entry.
let at, all;
({
  box: _ref
} = {
  box: _globalThis
}), {
  data: _ref2 = []
} = _ref, at = _at(_ref2), {
  Promise: _unused
} = _ref, all = _Promise$all;
use(at, all);