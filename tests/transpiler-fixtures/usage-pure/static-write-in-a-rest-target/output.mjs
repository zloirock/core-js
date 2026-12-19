import _globalThis from "@core-js/pure/actual/global-this";
import _Promise$all from "@core-js/pure/actual/promise/all";
var _unused;
// Write the static before the rest copy. A second pass must recognize
// the exclusion without importing the constructor.
let all, rest;
effect(), all = _Promise$all, {
  Promise: _unused,
  ...rest
} = _globalThis;
use(all, rest);