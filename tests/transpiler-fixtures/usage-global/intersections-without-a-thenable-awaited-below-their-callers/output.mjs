import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
// Functions declared below their callers take a list in an intersection that brings no `then`: with
// another list type, and with a `Pick` that leaves the `then` of its literal out. What `await` gives
// is the list itself, so `includes` and `at` get the array versions.
async function main(lines, rows) {
  use((await plain(lines)).includes('a'));
  use((await picked(rows)).at(0));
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