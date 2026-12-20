import _valuesMaybeArray from "@core-js/pure/actual/array/instance/values";
import _at from "@core-js/pure/actual/instance/at";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// Class method with computed `[Symbol.iterator]` key substitutes the pure `symbol/iterator` entry
// and narrows the array `.values()` call inside the body.
// `for-of` over a custom class iterator does not narrow element types, so `.at(0)` stays generic.
class Box {
  [_Symbol$iterator]() {
    var _ref;
    return _valuesMaybeArray(_ref = ['a', 'b', 'c']).call(_ref);
  }
}
const b = new Box();
for (const x of b) _at(x).call(x, 0);