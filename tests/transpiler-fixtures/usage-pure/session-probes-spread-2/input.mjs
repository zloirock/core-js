// Reading element `0` from an array literal spreading a nested array literal (`[...[[1]]]`)
// narrows `.at(0)` to `array/instance/at`; destructuring `{ 0: { at } }` captures `[1]` and extracts `at`.
{
  const v = [...[[1]]][0];
  v.at(0);
}
{
  const { 0: { at } } = [...[[1]]];
}
