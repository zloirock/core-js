import _Array$from from "@core-js/pure/actual/array/from";
// The class has an ancestor from another module, so its static methods can be called from there
// too. The visible call hands `list` the constructor through an inherited static field. The read
// takes the `Array.from` helper only when its argument is `Array`.
import Base from './base.mjs';
class Parent {
  static source = {
    ctor: Array
  };
}
class Child extends Parent {}
class C extends Base {
  static list(source) {
    return (source === Array ? _Array$from : source.from.bind(source))([1]);
  }
}
new C();
export const list = C.list(Child.source.ctor);