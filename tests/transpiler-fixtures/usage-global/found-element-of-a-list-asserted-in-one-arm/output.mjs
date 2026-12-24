import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.find-last";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// The assertion on one arm describes the outside list and the other arm holds a string literal,
// so a returned element is a string and `at` gets the string version. With `any[]` on that
// arm the element can be an array, and `includes` stays generic.
declare function load(): unknown;
const names = flag ? load() as string[] : ['ab'];
const items = flag ? load() as any[] : ['ab'];
function readName(skip: string) {
  const found = names.find(it => it !== skip)!;
  return found.at(0);
}
function readItem(skip: string) {
  const found = items.findLast(it => it !== skip)!;
  return found.includes('a');
}
use(readName('x'), readItem('x'));