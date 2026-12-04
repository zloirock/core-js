import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// The at call reads the array before an IIFE assigns a string to its binding.
let x = [];
_atMaybeArray(x).call(x, -1);
(() => {
  x = "hello";
})();