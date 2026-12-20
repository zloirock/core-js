import _Array$from from "@core-js/pure/actual/array/from";
import _Promise from "@core-js/pure/actual/promise";
import _Promise$all from "@core-js/pure/actual/promise/all";
// Capture the guarded Array and its static sibling together.
// A second pass must not import a constructor for the unused read.
export function read(cond, custom) {
  const r = cond ? window : {
    Array: custom,
    Promise: _Promise
  };
  r;
  const {
      Array: _ref
    } = r,
    from = _ref === Array ? _Array$from : _ref.from,
    {
      Promise: _unused
    } = r,
    all = _Promise$all;
  return [from, all];
}