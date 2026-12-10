import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// `for (const X of ...)` shadows globals inside the loop body: neither `es.map.*` nor `es.array.of` is injected.
for (const Map of items) {
  Map.groupBy([], x => x);
}
for (const Array of items) {
  Array.of(1);
}