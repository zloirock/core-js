import _Array$from from "@core-js/pure/actual/array/from";
// Extension of the `in`-true rescue: `"at" in (y = Array.from([1, 2]))` folds to
// `(y = _Array$from([1, 2]), true)` while keeping the rescued AssignmentExpression RHS exempt
// from the skip sweep so `Array.from` still rewrites to `_Array$from`.
let y;
const x = (y = _Array$from([1, 2]), true);