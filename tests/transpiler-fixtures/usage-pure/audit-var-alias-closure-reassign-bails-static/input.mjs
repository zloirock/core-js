// The closure reads A when it runs. The identity check selects the pure Array.from for Array and the live from
// method for the replacement.
let A = Array;
function f() {
  return A.from([1, 2, 3]);
}
A = Object;
