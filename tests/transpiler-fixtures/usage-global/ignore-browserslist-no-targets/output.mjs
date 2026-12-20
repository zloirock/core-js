import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// With lookup disabled and no explicit targets, include Array.from even if the host supports it.
Array.from(x);