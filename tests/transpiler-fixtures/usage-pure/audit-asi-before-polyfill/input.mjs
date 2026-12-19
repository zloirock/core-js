// Previous statement ends without `;` before a rewrite starting with `(`.
// Both AST printers emit a terminating `;` so the rewritten expression does not
// fuse into a call on the preceding initializer.
const x = obj
x.findLast(Boolean)
