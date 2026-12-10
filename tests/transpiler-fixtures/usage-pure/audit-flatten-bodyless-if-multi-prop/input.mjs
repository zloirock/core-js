// Nested-proxy destructure with multiple polyfillable props inside an unbraced `if` body:
// both emitters keep the pattern intact and replace the RHS with a mirrored literal, so the
// single `var` declaration stays gated inside the `if`.
if (cond) var { Array: { from }, Object: { fromEntries } } = globalThis;
