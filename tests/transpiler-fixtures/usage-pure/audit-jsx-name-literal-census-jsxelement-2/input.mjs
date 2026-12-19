// A JSX namespaced attribute (`z:NsAttr`) does not reference the enclosing function `NsAttr`,
// so the closed-caller census still extracts `let values = _Object$values` into the body.
function NsAttr({ values, ...rest } = Object) {
  return [values, rest];
}
export const elements = [<Other z:NsAttr={1} />];
