import _globalThis from "@core-js/pure/actual/global-this";
import _Promise$all from "@core-js/pure/actual/promise/all";
var _unused;
// Run the key and bind the static before copying into the member target.
// A second pass must not import the excluded Promise constructor.
let all;
const box = {};
flag && (effect(), all = _Promise$all, {
  Promise: _unused,
  ...box.rest
} = _globalThis, 0);
use(all, box.rest);