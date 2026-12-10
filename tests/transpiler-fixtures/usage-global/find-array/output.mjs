import "core-js/modules/es.array.find";
// Known Array literal emits only `es.array.find` (no `es.iterator.find`).
[].find(fn);