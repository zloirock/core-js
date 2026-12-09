import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// let declared inside a for-loop body BlockStatement. each iteration creates a
// fresh binding, and the per-iteration straight-line check reaches the plain
// overwrite `x = "hi"` through the block's `.body` array (compound `+=` is
// covered by `audit-for-body-block-let-compound-bails`). includes is
// array+string ambiguous so the narrow is driven by flow, not the method.
for (let i = 0; i < 1; i++) {
  let x: string | string[] = [];
  x = "hi";
  _includesMaybeString(x).call(x, "h");
}