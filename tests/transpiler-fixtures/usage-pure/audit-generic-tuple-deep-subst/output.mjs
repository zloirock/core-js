import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _globalThis from "@core-js/pure/actual/global-this";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Generator yielding a tuple `[T, T[]]` instantiated with `G<string>`: deep type-param
// substitution resolves both `first` (`string` -> `_atMaybeString`) and `list` (`string[]` ->
// `_includesMaybeArray`, with element `list[0]` -> `_atMaybeString`).
type G<T> = Generator<[T, T[]]>;
function* gen(): G<string> {
  yield ['a', ['b', 'c']];
}
for (const [first, list] of gen()) {
  var _ref;
  _globalThis.__first = _atMaybeString(first).call(first, 0);
  _globalThis.__has = _includesMaybeArray(list).call(list, 'b');
  _globalThis.__elem = _atMaybeString(_ref = list[0]).call(_ref, 0);
  break;
}