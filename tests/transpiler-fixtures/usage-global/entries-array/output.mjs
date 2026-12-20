import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.entries";
// Known Array literal emits only `es.array.entries` (no `web.dom-collections.entries`).
[].entries();