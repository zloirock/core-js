import _Array$from from "@core-js/pure/actual/array/from";
// An object method reads `new.target`. It is called as a method and is no ancestor of a class,
// so the argument `o.arr` of the neighbouring method is still followed to `Array`: `c.from`
// takes the `Array.from` helper.
export function main() {
  const o = {
    f() {
      return new.target;
    },
    arr: Array,
    run(c) {
      return _Array$from([1]);
    }
  };
  o.f();
  return o.run(o.arr);
}