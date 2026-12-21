import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// A var may redeclare a parameter. The native leaf must not become a conflicting let.
// Known calls can still supply at on the argument in pure mode.
function read({
  at,
  // core-js-disable-next-line
  x
}) {
  if (at) {
    var x = 1;
  }
  return [at.call([7], 0), x];
}
read((_ref => {
  return {
    at: _atMaybeArray(_ref),
    // core-js-disable-next-line
    get x() {
      return _ref.x;
    }
  };
})([3]));