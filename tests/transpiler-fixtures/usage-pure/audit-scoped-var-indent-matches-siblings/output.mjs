import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _at from "@core-js/pure/actual/instance/at";
// Optional-chain `.flat?.().at` inside a nested block places `var _ref;` at the start of the
// inner `if` block (note: unplugin's structural AST comparator checks block placement, while
// exact source indentation is covered by formatting/unit checks).
function probe(arr) {
  if (arr) {
    var _ref;
    const head = new (null == (_ref = _flatMaybeArray(arr)) ? void 0 : _at(_ref.call(arr)))(0);
    return head;
  }
  return null;
}
export { probe };