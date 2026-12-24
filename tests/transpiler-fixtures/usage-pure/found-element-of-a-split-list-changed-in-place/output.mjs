import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _sortMaybeArray from "@core-js/pure/actual/array/instance/sort";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _trimMaybeString from "@core-js/pure/actual/string/instance/trim";
var _ref;
// Sorting the list, adding a string and trimming an element leave only strings in it. A returned
// element is still a string, and `at` gets the string version.
const names = 'cd,ab'.split(',');
_sortMaybeArray(names).call(names);
_pushMaybeArray(names).call(names, 'ef');
names[0] = _trimMaybeString(_ref = names[0]).call(_ref);
function name(skip) {
  const found = _findMaybeArray(names).call(names, it => it !== skip);
  return _atMaybeString(found).call(found, 0);
}
use(name('x'));