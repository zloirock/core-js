import _includes from "@core-js/pure/actual/instance/includes";
// let declared inside a for-loop body BlockStatement: compound `+=` stays on
// the generic `instance/includes` helper rather than narrowing to string.
// Plain overwrite `x = "hi"` is covered by `audit-for-body-block-let-assign-straight-line`.
for (let i = 0; i < 1; i++) {
  let x: string | string[] = [] as string | string[];
  x += "hi";
  _includes(x).call(x, "h");
}