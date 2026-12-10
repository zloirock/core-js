import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.of";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// `include` forces injection beyond targets across disjoint static (`Array.of`), instance,
// constructor, and `for-of` syntax channels while keeping unlisted `Object.groupBy` omitted.
export const viaStatic = Array.of(1, 2);
export const viaInstance = list.at(0);
export const viaConstructor = new Map(pairs);
for (const v of iterable) use(v);
export const notIncluded = Object.groupBy(items, keyFn);