import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.keys";
// Known Array literal emits only `es.array.keys` (no `web.dom-collections.keys`).
[].keys();