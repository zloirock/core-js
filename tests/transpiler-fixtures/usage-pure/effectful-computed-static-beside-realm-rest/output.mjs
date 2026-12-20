import _globalThis from "@core-js/pure/actual/global-this";
import _Promise$all from "@core-js/pure/actual/promise/all";
// Run the key effect before copying the rest, even when Promise is absent.
// Native rest may read the excluded constructor after the effect.
const all = (effect(), _Promise$all),
  {
    Promise: _unused,
    ...rest
  } = _globalThis;
use(all, rest);