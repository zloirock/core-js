import _Array$from from "@core-js/pure/actual/array/from";
import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// A class static block's Array binding does not shadow the global in C.patch. The read
// sees that method's patch if it runs and uses the ponyfill when Array.from is absent.
// D's block patches only its local Object, so the global Object.groupBy substitutes directly.
class C {
  static {
    let Array = 1;
  }
  static patch() {
    Array.from = function () {
      return [];
    };
  }
}
export const a = (!("from" in Array) ? {
  from: _Array$from.bind(Array)
} : Array).from([1]);
class D {
  static {
    let Object = {
      groupBy: 1
    };
    Object.groupBy = 2;
  }
}
export const b = _Object$groupBy([], x => x);