import _Array$from from "@core-js/pure/actual/array/from";
// A spread AFTER a matched namespace key can redefine it at runtime, so super-static
// resolution through that key must bail and stay native: `A` (trailing spread) leaves
// `super.of` native, `B` (leading spread only, explicit key wins) rewrites `super.from`
// to `_Array$from`, and `C` (leading + trailing spread) still bails on `super.fromAsync`.
const afterNS = {
  Array: Array,
  ...someLib
};
class A extends afterNS.Array {
  static foo() {
    return super.of(1);
  }
}
const beforeNS = {
  ...someLib,
  Array: Array
};
class B extends beforeNS.Array {
  static bar() {
    return _Array$from.call(this, [1]);
  }
}
const bothNS = {
  ...someLib,
  Array: Array,
  ...otherLib
};
class C extends bothNS.Array {
  static baz() {
    return super.fromAsync([1]);
  }
}
A.foo();
B.bar();
C.baz();