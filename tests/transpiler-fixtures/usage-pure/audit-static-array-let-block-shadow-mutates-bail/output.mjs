import _Array$from from "@core-js/pure/actual/array/from";
// The let binding covers only the inner block. Calling f patches the global Array.from.
// The read can also run before that patch exists.
function f() {
  {
    let Array = {};
  }
  Array.from = function () {};
}
(!("from" in Array) ? {
  from: _Array$from.bind(Array)
} : Array).from([1, 2, 3]);