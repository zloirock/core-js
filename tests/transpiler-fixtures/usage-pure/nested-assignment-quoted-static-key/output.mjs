import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// The guarded branch reads the quoted key from the supplied receiver.
export function read(input, touch) {
  var _ref;
  const sources = {
    known: Array,
    selected: input || Array
  };
  let first, second;
  sources, {
    known: {}
  } = sources, touch(), first = _Array$of, {
    selected: _ref
  } = sources, second = _ref === Array ? _Array$from : _ref['from'];
  return [first(1), second([2])];
}