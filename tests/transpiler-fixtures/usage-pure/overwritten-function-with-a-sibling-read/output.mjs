import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _at from "@core-js/pure/actual/instance/at";
// The name replaces the function binding before at is assigned.
// Both properties must come from the original function.
export function read() {
  function source() {/* empty */}
  source.at = 11;
  let at;
  const _ref = source;
  source = _nameMaybeFunction(_ref);
  at = _at(_ref);
  return at;
}