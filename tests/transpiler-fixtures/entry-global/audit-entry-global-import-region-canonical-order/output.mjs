// Entry-global expansion sorts all emitted `core-js/modules/*` imports into canonical
// compat-data order: `core-js/actual/array/from` expands into multiple ordered modules.
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";