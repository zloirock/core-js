import _globalThis from "@core-js/pure/actual/global-this";
import _Promise$all from "@core-js/pure/actual/promise/all";
// Exclude Promise from the rest without destructuring an absent host constructor.
// The static comes from its own import in pure mode.
const all = _Promise$all,
  {
    Promise: _unused,
    ...rest
  } = _globalThis;
use(all, rest);