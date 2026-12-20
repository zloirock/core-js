import _Array$of from "@core-js/pure/actual/array/of";
// Different calls can return different receivers for the same nested loop slot.
// Each call runs once; a guarded static keeps the custom receiver and per-iteration binding.
function first() {
  log(1);
  return Array;
}
function second() {
  log(2);
  return {
    of: custom
  };
}
for (const _ref2 of [{
  w: first()
}, {
  w: second()
}]) {
  const {
      w: _ref
    } = _ref2,
    of = _ref === Array ? _Array$of : _ref.of;
  use(of(7), () => of(8));
}