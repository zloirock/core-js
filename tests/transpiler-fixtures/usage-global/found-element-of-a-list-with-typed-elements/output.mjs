import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.find-last";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
import "core-js/modules/es.string.trim";
import "core-js/modules/web.dom-collections.iterator";
// The type of an element says that it is a string even where the literal does not spell one. Reading
// the list or a found element elsewhere does not change that, and `at` gets the string version. A
// function that stores an array keeps `includes` generic.
function firstName(first: string) {
  const names = [first, first.trim(), 'cd'];
  for (const it of names) console.log(it);
  const found = names.find(it => it.length > 1)!;
  return found.at(0);
}
class Codes {
  list = [prefix, 'ef'];
  first() {
    const found = this.list.find(it => it)!;
    return found.at(-1);
  }
}
const prefix = 'gh';
function change(list: any[]) {
  list[0] = [7];
}
function cell(first: string) {
  const cells = [first, 'cd'];
  change(cells);
  const found = cells.findLast(it => it)!;
  return found.includes('7');
}
use(firstName('ab'), new Codes().first(), cell('ab'));