import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// Two polyfilled props (`from`, `of`) separated by a retained string-key sibling (`"z": z`) in an
// IIFE parameter default synthesize a caller-correct literal default instead of reaching removal ranges.
(function f({
  from,
  "z": z,
  of
} = (Array, {
  from: _Array$from,
  get "z"() {
    return Array["z"];
  },
  of: _Array$of
})) {
  return [from, of, z];
})();