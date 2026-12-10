import _at from "@core-js/pure/actual/instance/at";
import _entries from "@core-js/pure/actual/instance/entries";
import _includes from "@core-js/pure/actual/instance/includes";
// An exported function, an escaped function and a callback have unknown callers.
// Pure dispatches generically on each incoming receiver (`at`, `includes`, `entries`).
export function exposed(_ref) {
  let at = _at(_ref);
  return at;
}
function escaping(_ref2) {
  let includes = _includes(_ref2);
  return includes;
}
hand(escaping);
subscribe(_ref3 => {
  let entries = _entries(_ref3);
  return entries;
});