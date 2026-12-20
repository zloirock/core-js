import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Outer user `_ref2` and `_ref3` referenced inside nested functions stay untouched;
// inner temporary declarations skip those names.
var _ref2 = 5;
var _ref3 = 10;
function a() {
  var _ref;
  return _atMaybeArray(_ref = [1, 2, 3]).call(_ref, _ref2);
}
function b() {
  var _ref4;
  return _atMaybeArray(_ref4 = [4, 5, 6]).call(_ref4, _ref3);
}
a();
b();