import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _includes from "@core-js/pure/actual/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Giving away an element of a list held by a class field does not replace the elements of that
// list, so `at` gets the string version. A method that stores an array in the list
// makes the found element an array too, and `includes` stays generic.
class Names {
  list = ['ab', 'cd'];
  first(skip) {
    var _ref;
    const found = _findMaybeArray(_ref = this.list).call(_ref, it => it !== skip);
    return _atMaybeString(found).call(found, 0);
  }
}
class Mixed {
  list = ['ab', 'cd'];
  change() {
    this.list[1] = [7];
  }
  first(skip) {
    var _ref2;
    const found = _findLastMaybeArray(_ref2 = this.list).call(_ref2, it => it !== skip);
    return _includes(found).call(found, 7);
  }
}
const mixed = new Mixed();
mixed.change();
use(new Names().first('x'), mixed.first('x'));