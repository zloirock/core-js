// Outer user `_ref2` and `_ref3` referenced inside nested functions stay untouched;
// inner temporary declarations skip those names.
var _ref2 = 5;
var _ref3 = 10;
function a() {
  return [1, 2, 3].at(_ref2);
}
function b() {
  return [4, 5, 6].at(_ref3);
}
a();
b();
