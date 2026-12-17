import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
import _Promise$all from "@core-js/pure/actual/promise/all";
var _ref, _unused;
// The nested default and the static share a realm receiver.
// Reading the static must work when Promise is absent.
let at, all;
[,] = [_globalThis], {
  data: _ref = []
} = _globalThis, at = _at(_ref), {
  Promise: _unused
} = _globalThis, all = _Promise$all;
use(at, all);