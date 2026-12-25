import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// Functions declared below their callers take a literal with `then` beside a promise, awaited, and
// a named thenable beside a list under `Awaited`. Neither value is the list the type starts with, so
// `at` and `includes` get the versions for any receiver.
interface Lazy {
  then(resolve: (value: string) => void): void;
}
async function main(promise, text) {
  use((await pending(promise)).at(0));
  use(settled(text).includes('a'));
}
async function pending(source: Promise<string[]> & {
  then(resolve: (value: string) => void): void;
}) {
  return await source;
}
function settled(source: Awaited<string[] & Lazy>) {
  return source;
}