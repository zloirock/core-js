import _Array$from from "@core-js/pure/actual/array/from";
// The closure reads A when it runs. The identity check selects the pure Array.from for Array and the live from
// method for the replacement.
let A = Array;
function f() {
  return (A === Array ? _Array$from : A.from.bind(A))([1, 2, 3]);
}
A = Object;