import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The class has an ancestor from another module, so its static methods can be called from there
// too. The visible call hands `list` the constructor through an inherited static field, and the read
// adds the modules of `Array.from`. Known limit: a constructor read off an inherited field does not
// count as handed over, so the modules of the other `Array` statics are not added.
import Base from './base.mjs';
class Parent {
  static source = {
    ctor: Array
  };
}
class Child extends Parent {}
class C extends Base {
  static list(source) {
    return source.from([1]);
  }
}
new C();
export const list = C.list(Child.source.ctor);