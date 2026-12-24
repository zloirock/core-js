import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _JSON$stringify from "@core-js/pure/actual/json/stringify";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// A guard, a serialized copy, a field of a local object and an outside function that receives one
// element only read the list, and nothing else in the module can write to it, so `at` gets the
// string version and the array one is not needed.
const names = ['ab', 'cd'];
const box = {
  list: names,
  title: 'names'
};
use(names && names.length, _JSON$stringify(names, null, 2), box.title + box.list.length);
names.forEach(name => use(name));
export function first(size) {
  const found = _findMaybeArray(names).call(names, it => it.length === size);
  return _atMaybeString(found).call(found, 0);
}