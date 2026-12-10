import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// `var A = B; var B = A; class Sub extends A {}` forms a mutual alias cycle with no canonical
// class anchor. `aliasChainCanonicalRoot` must return null on cycle exit rather than the
// last-visited name (`A` or `B`): otherwise `Sub` would register under the name bucket `"A"` or
// `"B"`, and `Sub.items = "fromSub"` would widen the outer `class A` or `class B` static field.
class A {
  static items = [1, 2, 3];
  static getFirst() {
    var _ref;
    return _atMaybeArray(_ref = A.items).call(_ref, 0);
  }
}
class B {
  static items = [4, 5, 6];
  static hasFour() {
    var _ref2;
    return _includesMaybeArray(_ref2 = B.items).call(_ref2, 4);
  }
}
function run() {
  var A = B;
  var B = A;
  class Sub extends A {}
  Sub.items = "fromSub";
  return Sub;
}
A.getFirst();
B.hasFour();
run();