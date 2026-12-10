import _Object$values from "@core-js/pure/actual/object/values";
// A JSX namespaced attribute (`z:NsAttr`) does not reference the enclosing function `NsAttr`,
// so the closed-caller census still extracts `let values = _Object$values` into the body.
function NsAttr({
  values: _unused,
  ...rest
} = Object) {
  let values = _Object$values;
  return [values, rest];
}
export const elements = [<Other z:NsAttr={1} />];