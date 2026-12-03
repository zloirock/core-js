import _Array$from from "@core-js/pure/actual/array/from";
import _Object$hasOwn from "@core-js/pure/actual/object/has-own";
class Base extends Array {
  static read() {
    return (this === Base && !_Object$hasOwn(Base, "from") ? {
      from: _Array$from.bind(this)
    } : this).from([1])[0];
  }
}
class Derived extends Base {
  static from() {
    return [9];
  }
}
export const result = [Base.read(), Derived.read()];