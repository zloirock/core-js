import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _JSON$parse from "@core-js/pure/actual/json/parse";
// Splitting the JSON pattern must leave a writable target. The selected owner may
// need the array values method or the Object static. The direct selection also
// needs a writable from slot, even when Array.from is missing.
const parse = _JSON$parse;
const g = flag ? _globalThis : {
  Object: [3]
};
const C = g.Object;
_values(C) ?? (C.values = fallback);
(flag ? _globalThis : {
  Array: other
}).Array.from ||= install;