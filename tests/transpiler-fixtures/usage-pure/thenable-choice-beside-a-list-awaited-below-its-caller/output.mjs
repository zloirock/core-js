import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// Functions declared below their callers take a list beside a choice of types. Every member of
// the choice carries `then`, or is `null`: what `await` gives is what `then` hands over, not the
// list, so `at` and `includes` get the versions for any receiver.
type Lazy = {
  then(resolve: (value: string) => void): void;
};
type Tagged = {
  then(resolve: (value: string) => void): void;
  tag: 1;
};
async function main(list, rows) {
  var _ref, _ref2;
  use(_at(_ref = await either(list)).call(_ref, 0));
  use(_includes(_ref2 = await optional(rows)).call(_ref2, 'a'));
}
async function either(source: string[] & (Lazy | Tagged)) {
  return await source;
}
async function optional(source: string[] & (Lazy | null)) {
  return await source;
}