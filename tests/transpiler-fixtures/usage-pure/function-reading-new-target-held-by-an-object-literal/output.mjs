import _Array$from from "@core-js/pure/actual/array/from";
// A function that reads `new.target` is held by an object literal as a method. Reading
// `new.target` hands nothing of the object out, so the argument `o.arr` of the neighbouring
// method is still followed to `Array`: `c.from` takes the `Array.from` helper.
export function main() {
  const f = function () {
    return new.target;
  };
  const o = {
    f,
    arr: Array,
    run(c) {
      return _Array$from([1]);
    }
  };
  o.f();
  return o.run(o.arr);
}