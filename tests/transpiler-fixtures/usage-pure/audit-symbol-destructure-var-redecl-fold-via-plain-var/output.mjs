import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// Plain `var { iterator } = Symbol` exercises the recompute path: the binding's own rewritten
// declarator must not count as a reassignment of itself, so `[][iterator]` folds to `_getIteratorMethod([])`
// (any real reassignment leaves `[][iterator]` raw).
var iterator = _Symbol$iterator;
export const viaPlainVar = _getIteratorMethod([]);