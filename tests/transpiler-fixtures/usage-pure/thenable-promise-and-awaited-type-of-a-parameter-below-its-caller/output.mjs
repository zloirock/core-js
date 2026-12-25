import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// Functions declared below their callers take a literal with `then` beside a promise, awaited, and
// a named thenable beside a list under `Awaited`. Neither value is the list the type starts with, so
// `at` and `includes` get the versions for any receiver.
interface Lazy {
  then(resolve: (value: string) => void): void;
}
async function main(promise, text) {
  var _ref, _ref2;
  use(_at(_ref = await pending(promise)).call(_ref, 0));
  use(_includes(_ref2 = settled(text)).call(_ref2, 'a'));
}
async function pending(source: Promise<string[]> & {
  then(resolve: (value: string) => void): void;
}) {
  return await source;
}
function settled(source: Awaited<string[] & Lazy>) {
  return source;
}