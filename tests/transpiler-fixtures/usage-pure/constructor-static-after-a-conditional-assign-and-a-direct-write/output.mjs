import _Array$from from "@core-js/pure/actual/array/from";
import _Object$assign from "@core-js/pure/actual/object/assign";
// Writing target.other always runs, but Object.assign only patches Array
// when the flag is true. The direct read keeps the polyfill for false
// and currently misses the replacement for true.
export function read(flag) {
  (function (target) {
    target.other = 1;
    _Object$assign(flag ? target : {}, {
      from: () => 99
    });
  })(Array);
  return _Array$from([7]);
}