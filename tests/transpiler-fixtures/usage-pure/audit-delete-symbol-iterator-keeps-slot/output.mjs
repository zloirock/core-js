import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _globalThis from "@core-js/pure/actual/global-this";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// `delete` requires a member slot: `[Symbol.iterator]` swaps only its key instead of folding into
// a helper call, while reading the same property outside `delete` still folds.
const arr = [3, [1, 2]];
export const c1 = (() => {
  delete _globalThis[_Symbol$iterator];
  return 1;
})();
export const c2 = (() => {
  delete arr[_Symbol$iterator];
  return 1;
})();
// Negative: the same read outside `delete` folds to `get-iterator-method`.
export const c3 = _getIteratorMethod(_globalThis);
export const r = [c1, c2, typeof c3];