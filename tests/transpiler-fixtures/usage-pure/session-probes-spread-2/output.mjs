import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Reading element `0` from an array literal spreading a nested array literal (`[...[[1]]]`)
// narrows `.at(0)` to `array/instance/at`; destructuring `{ 0: { at } }` captures `[1]` and extracts `at`.
{
  const v = [...[[1]]][0];
  _atMaybeArray(v).call(v, 0);
}
{
  const _ref = [1];
  const {
    0: {}
  } = [...[_ref]];
  const at = _atMaybeArray(_ref);
}