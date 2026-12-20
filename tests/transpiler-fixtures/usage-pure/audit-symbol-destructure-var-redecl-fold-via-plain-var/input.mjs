// Plain `var { iterator } = Symbol` exercises the recompute path: the binding's own rewritten
// declarator must not count as a reassignment of itself, so `[][iterator]` folds to `_getIteratorMethod([])`
// (any real reassignment leaves `[][iterator]` raw).
var { iterator } = Symbol;
export const viaPlainVar = [][iterator];
