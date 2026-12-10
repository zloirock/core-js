var _Array$from = require("@core-js/pure/actual/array/from");
var _at = require("@core-js/pure/actual/instance/at");
var _replaceAllMaybeString = require("@core-js/pure/actual/string/instance/replace-all");

// Vue SFC virtual id `Component.vue?vue&type=script&lang=cts`: unplugin lifts `lang=cts` to CJS
// (`require`) while Babel receives the same filename but does not infer CJS from the query string
// and keeps ESM (`import`, hence the `output-unplugin.mjs` sidecar).
const x = 1 as number;

_at(arr).call(arr, 0);
_replaceAllMaybeString(str).call(str, 'a', 'b');
_Array$from(it);