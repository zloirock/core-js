import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// Functions declared below their callers take a parameter typed as a builtin beside a literal with
// `then`: a collection and a list. What `await` gives is what `then` hands over, not the builtin, so
// `at` and `includes` get the versions for any receiver.
async function main(map, list) {
  var _ref, _ref2;
  use(_at(_ref = await keyed(map)).call(_ref, 0));
  use(_includes(_ref2 = await listed(list)).call(_ref2, 'a'));
}
async function keyed(source: Map<string, number> & {
  then(resolve: (value: string) => void): void;
}) {
  return await source;
}
async function listed(source: string[] & {
  then(resolve: (value: string) => void): void;
}) {
  return await source;
}