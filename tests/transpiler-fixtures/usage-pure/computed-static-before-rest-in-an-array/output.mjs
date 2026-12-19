import _globalThis from "@core-js/pure/actual/global-this";
import _Promise$all from "@core-js/pure/actual/promise/all";
// Array destructuring supplies the global object. The key effect must
// still precede the rest copy when the constructor is missing.
const [,] = [_globalThis];
const all = (effect(), _Promise$all);
const {
  Promise: _unused,
  ...rest
} = _globalThis;
use(all, rest);