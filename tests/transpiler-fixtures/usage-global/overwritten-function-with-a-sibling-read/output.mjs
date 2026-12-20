import "core-js/modules/es.array.at";
import "core-js/modules/es.function.name";
import "core-js/modules/es.string.at";
// The name replaces the function binding before at is assigned.
// Both properties must come from the original function.
export function read() {
  function source() {/* empty */}
  source.at = 11;
  let at;
  ({
    name: source,
    at
  } = source);
  return at;
}