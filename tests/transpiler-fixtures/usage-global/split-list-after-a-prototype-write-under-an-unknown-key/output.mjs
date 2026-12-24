import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.find";
import "core-js/modules/es.string.at";
// The unknown key can be `split`, so the list can hold anything after this write and `at` stays
// generic.
String.prototype[key] = () => [[7]];
const names = 'ab,cd'.split(',');
function name(skip) {
  const found = names.find(it => it !== skip);
  return found.at(0);
}
use(name('x'));