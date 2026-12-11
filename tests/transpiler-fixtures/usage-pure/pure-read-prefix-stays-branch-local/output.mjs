import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// An undecided selection keeps the prefixed Array receiver branch-local and preserves its
// observable member-read prefix on the selected arm; either arm supplies the Array.from polyfill.
export function read(flag) {
  const {
    from
  } = flag ? {
    from: _Array$from
  } : (_globalThis.marker, {
    from: _Array$from
  });
  return from;
}