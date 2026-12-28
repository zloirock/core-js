import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _concatMaybeArray from "@core-js/pure/actual/array/instance/concat";
import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _sliceMaybeArray from "@core-js/pure/actual/array/instance/slice";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2, _ref3;
// Functions declared below their callers keep the types written on their parameters: a plain
// one, a leaf of a pattern and one behind an alias with a default. `at` gets the array version,
// `includes` the string version, and the build finishes in every parser.
type Lines = string[];
use(_atMaybeArray(_ref = tail(['a', 'b'])).call(_ref, 0));
use(_includesMaybeString(_ref2 = unpack({
  text: 'cd'
})).call(_ref2, 'c'));
use(_findLastMaybeArray(_ref3 = rest(['e', 'f'])).call(_ref3, it => it !== 'f'));
function tail(values: string[]) {
  return _sliceMaybeArray(values).call(values, 1);
}
function unpack({
  text
}: {
  text: string;
}) {
  return text;
}
function rest(lines: Lines = []) {
  return _concatMaybeArray(lines).call(lines, 'g');
}