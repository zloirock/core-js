import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
import _Symbol$for from "@core-js/pure/actual/symbol/for";
var _ref, _unused;
// Evaluate the computed key once even when there is no native
// Symbol constructor to destructure.
let at, register;
[,] = [_globalThis], {
  data: _ref = []
} = _globalThis, at = _at(_ref), {
  [(effect(), 'Symbol')]: _unused
} = _globalThis, register = _Symbol$for;
use(at, register);