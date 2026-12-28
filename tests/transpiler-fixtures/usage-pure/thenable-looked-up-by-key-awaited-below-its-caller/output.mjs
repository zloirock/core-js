import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
// Functions declared below their callers take a list beside a type looked up by key. `Shapes['lazy']`
// carries `then`: what `await` gives is what `then` hands over, so `at` gets the version for any
// receiver. `Rows[number]` is the element of a list and brings no `then`: `includes` keeps the array
// version.
type Shapes = {
  lazy: {
    then(resolve: (value: string) => void): void;
  };
};
type Rows = {
  id: number;
}[];
async function main(list, rows) {
  var _ref, _ref2;
  use(_at(_ref = await looked(list)).call(_ref, 0));
  use(_includesMaybeArray(_ref2 = await counted(rows)).call(_ref2, 'a'));
}
async function looked(source: string[] & Shapes['lazy']) {
  return await source;
}
async function counted(source: string[] & Rows[number]) {
  return await source;
}