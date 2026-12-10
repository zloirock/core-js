import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.values";
// Known Array literal emits only `es.array.values` (no `web.dom-collections.values`).
[].values();