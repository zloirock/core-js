// The var in inner does not shadow Array in outer. Calling outer patches the global Array.from.
// Until then, a missing method needs the ponyfill.
function outer() {
  function inner() { var Array = {}; }
  Array.from = function () {};
}
Array.from([1, 2, 3]);
