import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
// Previous statement ends without `;` before a rewrite starting with `(`.
// Both AST printers emit a terminating `;` so the rewritten expression does not
// fuse into a call on the preceding initializer.
const x = obj;
(_findLastMaybeArray(x) || 0).call(x, Boolean);