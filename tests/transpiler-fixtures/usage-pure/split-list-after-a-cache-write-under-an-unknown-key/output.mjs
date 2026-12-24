import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// The unknown key belongs to a local cache and cannot replace a built-in method, so the list
// holds strings and `at` gets the string version.
const cache = {};
cache[key] = () => [[7]];
const names = 'ab,cd'.split(',');
function name(skip) {
  const found = _findMaybeArray(names).call(names, it => it !== skip);
  return _atMaybeString(found).call(found, 0);
}
use(name('x'));