import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// A function that reads `new.target` is held by an object literal as a method. Reading
// `new.target` hands nothing of the object out, so the argument `o.arr` of the neighbouring
// method is still followed to `Array`: the modules of `Array.from` are added.
export function main() {
  const f = function () {
    return new.target;
  };
  const o = {
    f,
    arr: Array,
    run(c) {
      return c.from([1]);
    }
  };
  o.f();
  return o.run(o.arr);
}