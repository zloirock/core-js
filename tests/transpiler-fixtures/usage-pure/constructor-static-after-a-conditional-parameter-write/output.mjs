import _Array$from from "@core-js/pure/actual/array/from";
// The false branch needs the Array.from polyfill. The direct read
// currently uses it even when the true branch replaces Array.from.
export function read(flag) {
  (function (target) {
    (flag ? target : {}).from = () => 99;
  })(Array);
  return _Array$from([7]);
}