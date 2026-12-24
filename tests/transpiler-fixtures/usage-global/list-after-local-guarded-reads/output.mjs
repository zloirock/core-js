import "core-js/modules/es.array.find";
import "core-js/modules/es.json.stringify";
import "core-js/modules/es.string.at";
// A guard, a serialized copy, a field of a local object and an outside function that receives one
// element only read the list, and nothing else in the module can write to it, so `at` gets the
// string version and the array one is not needed.
const names = ['ab', 'cd'];
const box = {
  list: names,
  title: 'names'
};
use(names && names.length, JSON.stringify(names, null, 2), box.title + box.list.length);
names.forEach(name => use(name));
export function first(size) {
  const found = names.find(it => it.length === size);
  return found.at(0);
}