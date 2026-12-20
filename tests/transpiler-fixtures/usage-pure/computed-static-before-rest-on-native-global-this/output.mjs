import _Promise$any from "@core-js/pure/actual/promise/any";
// Read the native global before the key effect. Copy the remaining
// properties after the effect and exclude the constructor.
const _ref = globalThis,
  any = ({} = _ref, effect(), _Promise$any),
  {
    Promise: _unused,
    ...rest
  } = _ref;
use(any, rest);