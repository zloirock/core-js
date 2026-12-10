import "core-js/modules/es.array.flat-map";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat-map";
// Known Array literal emits only `es.array.flat-map` (no `es.iterator.flat-map`).
[].flatMap(fn);