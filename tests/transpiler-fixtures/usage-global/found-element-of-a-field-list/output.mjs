import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.find-last";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// Giving away an element of a list held by a class field does not replace the elements of that
// list, so `at` gets the string version. A method that stores an array in the list
// makes the found element an array too, and `includes` stays generic.
class Names {
  list = ['ab', 'cd'];
  first(skip) {
    const found = this.list.find(it => it !== skip);
    return found.at(0);
  }
}
class Mixed {
  list = ['ab', 'cd'];
  change() {
    this.list[1] = [7];
  }
  first(skip) {
    const found = this.list.findLast(it => it !== skip);
    return found.includes(7);
  }
}
const mixed = new Mixed();
mixed.change();
use(new Names().first('x'), mixed.first('x'));