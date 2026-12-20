import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _at from "@core-js/pure/actual/instance/at";
// Single-line function body followed by an indented sibling: places `var _ref;` inside `probe`'s
// own block without crossing into `nextLine`.
function probe(arr) {
  var _ref;
  return new (null == (_ref = _flatMaybeArray(arr)) ? void 0 : _at(_ref.call(arr)))(0);
}
function nextLine() {}
export { probe, nextLine };