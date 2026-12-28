import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// An object method reads `new.target`. It is called as a method and is no ancestor of a class,
// so the argument `o.arr` of the neighbouring method is still followed to `Array`: the modules
// of `Array.from` are added.
export function main() {
  const o = {
    f() {
      return new.target;
    },
    arr: Array,
    run(c) {
      return c.from([1]);
    }
  };
  o.f();
  return o.run(o.arr);
}