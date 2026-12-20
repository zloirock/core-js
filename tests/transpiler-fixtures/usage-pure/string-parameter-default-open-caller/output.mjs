import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// String parameter defaults on open callers still accept non-string arguments.
// Global injects both array and string modules; pure uses generic instance dispatch.
export function plain(_ref = 'abc') {
  let at = _at(_ref);
  return at;
}
export function nested(_ref2 = {
  row: 'abc'
}) {
  let includes = _includes(_ref2.row);
  return includes;
}