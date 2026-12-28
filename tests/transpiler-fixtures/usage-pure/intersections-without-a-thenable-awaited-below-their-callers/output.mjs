import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// Functions declared below their callers take a list in an intersection that brings no `then`: with
// another list type, and with a `Pick` that leaves the `then` of its literal out. What `await` gives
// is the list itself, so `includes` and `at` get the array versions.
async function main(lines, rows) {
  var _ref, _ref2;
  use(_includesMaybeArray(_ref = await plain(lines)).call(_ref, 'a'));
  use(_atMaybeArray(_ref2 = await picked(rows)).call(_ref2, 0));
}
async function plain(source: string[] & readonly string[]) {
  return await source;
}
async function picked(source: string[] & Pick<{
  id: number;
  then(resolve: (value: string) => void): void;
}, 'id'>) {
  return await source;
}