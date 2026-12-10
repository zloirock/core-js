// An intrinsic JSX tag `<span />` in a parameter default does not self-reference `function span`,
// so the closed-caller census still extracts `let keys = _Object$keys` into the body.
export const intrinsicInParamDefault = (function span({ keys, ...rest } = Object, cb = () => <span x={1} />) {
  return [keys, rest, cb];
})();
