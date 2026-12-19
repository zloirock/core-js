import _Array$of from "@core-js/pure/actual/array/of";
import _Reflect from "@core-js/pure/actual/reflect";
// A replaced invoker observes the original arguments. A known function parameter does not
// authorize synthesizing the values passed to the user replacement of Reflect.apply.
function read([{
  of
} = {
  of: _Array$of
}]) {
  return of;
}
_Reflect.apply = (fn, receiver, args) => args[0][0] === Array;
_Reflect.apply(read, null, [[Array]]);