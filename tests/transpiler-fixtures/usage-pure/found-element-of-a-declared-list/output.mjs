import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _includes from "@core-js/pure/actual/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// A returned element of a list with a written flat type is still a string, so `at` gets the
// string version although the function gives the element away. Elements of `any[]` can be
// arrays, and `includes` stays generic.
declare function load(): string[];
declare function loadAny(): any[];
const names: string[] = load();
const items = loadAny();
function readName(skip: string) {
  const found = _findMaybeArray(names).call(names, it => it !== skip)!;
  return _atMaybeString(found).call(found, 0);
}
function readItem(skip: string) {
  const found = _findLastMaybeArray(items).call(items, it => it !== skip)!;
  return _includes(found).call(found, 'a');
}
use(readName('x'), readItem('x'));