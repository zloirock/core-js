import _Object$keys from "@core-js/pure/actual/object/keys";
// An intrinsic JSX tag `<span />` in a parameter default does not self-reference `function span`,
// so the closed-caller census still extracts `let keys = _Object$keys` into the body.
export const intrinsicInParamDefault = function span({
  keys: _unused,
  ...rest
} = Object, cb = () => <span x={1} />) {
  let keys = _Object$keys;
  return [keys, rest, cb];
}();