import _concatMaybeArray from "@core-js/pure/actual/array/instance/concat";
import _sliceMaybeArray from "@core-js/pure/actual/array/instance/slice";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// Functions declared below their callers take a list beside a type that redefines one of its
// methods. The redefining part is written first, so a call resolves to its signature: `slice` and
// `concat` hand back strings, and `at` and `includes` get the string versions, not the list's.
interface Cut {
  slice(): string;
}
function main(list, rows) {
  var _ref, _ref2;
  use(_atMaybeString(_ref = cut(list)).call(_ref, 0));
  use(_includesMaybeString(_ref2 = joined(rows)).call(_ref2, 'a'));
}
function cut(value: Cut & string[]) {
  return _sliceMaybeArray(value).call(value);
}
function joined(value: {
  concat(): string;
} & string[]) {
  return _concatMaybeArray(value).call(value);
}