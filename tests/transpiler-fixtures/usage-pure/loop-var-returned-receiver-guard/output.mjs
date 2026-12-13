import _Array$of from "@core-js/pure/actual/array/of";
// A returned argument can be a static receiver on one pass and a custom object on another.
// Calls remain in place; the guarded extraction preserves the shared var binding in closures.
// Only of is consumed: returning the second argument does not expose the Array namespace.
function receiver(label, value) {
  log(label);
  return value;
}
for (var _ref2 of [{
  w: receiver(1, Array)
}, {
  w: receiver(2, {
    of: custom
  })
}]) {
  var {
      w: _ref
    } = _ref2,
    of = _ref === Array ? _Array$of : _ref.of;
  use(of(7), () => of(8));
}