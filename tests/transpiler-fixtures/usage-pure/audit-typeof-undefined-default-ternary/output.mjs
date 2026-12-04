import _at from "@core-js/pure/actual/instance/at";
// Only undefined selects the array default. Other arguments reach at unchanged, so the lookup stays generic.
function fn(_ref) {
  var arr = typeof _ref === 'undefined' ? [1, 2, 3] : _ref;
  return _at(arr).call(arr, 0);
}
export { fn };