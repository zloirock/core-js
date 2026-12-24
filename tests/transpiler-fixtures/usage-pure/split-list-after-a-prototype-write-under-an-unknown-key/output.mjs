import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _at from "@core-js/pure/actual/instance/at";
// The unknown key can be `split`, so the list can hold anything after this write and `at` stays
// generic.
String.prototype[key] = () => [[7]];
const names = 'ab,cd'.split(',');
function name(skip) {
  const found = _findMaybeArray(names).call(names, it => it !== skip);
  return _at(found).call(found, 0);
}
use(name('x'));