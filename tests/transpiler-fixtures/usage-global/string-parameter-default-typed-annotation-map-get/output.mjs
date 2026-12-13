import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A closed call passing `Map#get()` (`string[] | undefined`) keeps the string default live,
// so `Pick<string[], "at"> = "abc"` injects both `es.array.at` and `es.string.at`.
function read({
  at
}: Pick<string[], 'at'> = 'abc') {
  return at;
}
export function run(x: Map<string, string[]>) {
  return read(x.get('x'));
}