import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _Array$of from "@core-js/pure/actual/array/of";
// A nested instance leaf in a bodyless `if`/`do` slot resolves through its hop without the wrapper,
// while a static leaf under `globalThis` mirrors its own pure helper directly.
const arr = [3, [1, 2]];
export const b1 = (() => {
  if (cond) var m = _flatMaybeArray(arr);
  return typeof m;
})();
export const b2 = (() => {
  let i = 0;
  do var m = _flatMaybeArray(arr); while (i++ < 0);
  return typeof m;
})();
export const b3 = (() => {
  if (cond) var {
    Array: {
      of: o
    }
  } = {
    Array: {
      of: _Array$of
    }
  };
  return typeof o;
})();
export const r = [b1, b2, b3];