import _Promise$all from "@core-js/pure/actual/promise/all";
// Extension of the `in`-true rescue: `"at" in (y = [Promise.all([1, 2])])` folds to
// `(y = [_Promise$all([1, 2])], true)` while keeping the rescued AssignmentExpression RHS
// exempt from the skip sweep so `Promise.all` still rewrites to `_Promise$all`.
let y;
const r = (y = [_Promise$all([1, 2])], true);