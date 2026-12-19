import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// Two consecutive polyfilled props (`from`, `of`) at the head beside a retained string-key sibling
// (`"z": z`) in an IIFE parameter default synthesize a caller-correct literal default instead of
// reaching per-prop removal ranges.
(function f({
  from,
  of,
  "z": z
} = (Array, {
  from: _Array$from,
  of: _Array$of,
  get "z"() {
    return Array["z"];
  }
})) {
  return [from, of, z];
})();