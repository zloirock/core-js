import _Array$from from "@core-js/pure/actual/array/from";
var _Array$fromWritten;
// The var in inner does not shadow Array in outer. Calling outer patches the global Array.from.
// Until then, a missing method needs the ponyfill.
function outer() {
  function inner() {
    var Array = {};
  }
  Array.from = function () {}, _Array$fromWritten = true;
}
(!_Array$fromWritten ? {
  from: _Array$from.bind(Array)
} : Array).from([1, 2, 3]);