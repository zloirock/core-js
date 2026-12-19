import _globalThis from "@core-js/pure/actual/global-this";
import _Promise$all from "@core-js/pure/actual/promise/all";
// A computed string still names a static. Exclude the constructor
// from the rest without destructuring it when it is absent.
const all = _Promise$all,
  {
    Promise: _unused,
    ...rest
  } = _globalThis;
use(all, rest);