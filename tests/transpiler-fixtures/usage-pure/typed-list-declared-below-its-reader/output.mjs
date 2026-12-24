import _concatMaybeArray from "@core-js/pure/actual/array/instance/concat";
import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// A function can read typed lists declared below it. The written types describe them all the same:
// `at` gets the string version, `concat` and `includes` the array ones.
function read(text: string) {
  var _ref, _ref2;
  const name = _findMaybeArray(_ref = data.names).call(_ref, it => it !== text)!;
  return [_atMaybeString(name).call(name, 0), _includesMaybeArray(_ref2 = _concatMaybeArray(titles).call(titles, text)).call(_ref2, 'a')];
}
const data: {
  names: string[];
} = JSON.parse('{ "names": ["ab", "cd"] }');
const {
  titles
}: {
  titles: string[];
} = JSON.parse('{ "titles": ["ef"] }');
use(read('ab'));