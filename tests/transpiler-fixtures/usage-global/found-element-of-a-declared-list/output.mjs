import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.find-last";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// A returned element of a list with a written flat type is still a string, so `at` gets the
// string version although the function gives the element away. Elements of `any[]` can be
// arrays, and `includes` stays generic.
declare function load(): string[];
declare function loadAny(): any[];
const names: string[] = load();
const items = loadAny();
function readName(skip: string) {
  const found = names.find(it => it !== skip)!;
  return found.at(0);
}
function readItem(skip: string) {
  const found = items.findLast(it => it !== skip)!;
  return found.includes('a');
}
use(readName('x'), readItem('x'));