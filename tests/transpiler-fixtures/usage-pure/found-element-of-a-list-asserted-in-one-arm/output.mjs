import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _includes from "@core-js/pure/actual/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// The assertion on one arm describes the outside list and the other arm holds a string literal,
// so a returned element is a string and `at` gets the string version. With `any[]` on that
// arm the element can be an array, and `includes` stays generic.
declare function load(): unknown;
const names = flag ? load() as string[] : ['ab'];
const items = flag ? load() as any[] : ['ab'];
function readName(skip: string) {
  const found = _findMaybeArray(names).call(names, it => it !== skip)!;
  return _atMaybeString(found).call(found, 0);
}
function readItem(skip: string) {
  const found = _findLastMaybeArray(items).call(items, it => it !== skip)!;
  return _includes(found).call(found, 'a');
}
use(readName('x'), readItem('x'));