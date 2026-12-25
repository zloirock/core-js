import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Functions declared below their callers take a parameter typed as a builtin beside a literal with
// `then`: a collection and a list. What `await` gives is what `then` hands over, not the builtin, so
// `at` and `includes` get the versions for any receiver.
async function main(map, list) {
  use((await keyed(map)).at(0));
  use((await listed(list)).includes('a'));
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