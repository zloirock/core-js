import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// A function-local alias named `Symbol` must not shadow the real global outside its scope:
// the outer well-known-symbol read still folds.
function globalNamedAlias() {
  const Symbol = _Symbol$iterator;
  return _getIteratorMethod([]);
}
export const viaGlobalNamedAlias = globalNamedAlias();
export const viaRealGlobal = _getIteratorMethod([1, 2]);