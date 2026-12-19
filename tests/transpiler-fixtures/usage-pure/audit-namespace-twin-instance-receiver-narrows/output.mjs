import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// The outer arr is an array. The string-valued arr belongs to the namespace.
var arr = [1, 2, 3];
namespace N {
  var arr = 'hello';
}
_atMaybeArray(arr).call(arr, 0);