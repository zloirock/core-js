import _at from "@core-js/pure/actual/instance/at";
// Class decorator on a nested class inside `Outer.prototype.m()`: at runtime `this` is `Outer`'s `this`,
// but the provider conservatively stops the `this`-class-anchor walk at the nested `ClassDeclaration`
// boundary and emits safe generic `_at`.
declare function deco<T>(x: any): (target: T) => T;
class Outer {
  s: string = "hi";
  m() {
    var _ref;
    @deco(_at(_ref = this.s).call(_ref, 0))
    class Inner {
      f: number = 1;
    }
  }
}