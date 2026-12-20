import _Promise$any from "@core-js/pure/actual/promise/any";
// Read the native global once before binding Promise.any.
// The rest copy excludes Promise even when there is no computed key.
const _ref = globalThis,
  any = ({} = _ref, _Promise$any),
  {
    Promise: _unused,
    ...rest
  } = _ref;
use(any, rest);