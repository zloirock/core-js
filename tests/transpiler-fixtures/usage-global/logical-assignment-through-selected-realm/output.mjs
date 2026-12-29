import "core-js/modules/es.object.to-string";
import "core-js/modules/es.object.values";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.values";
import "core-js/modules/es.global-this";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.values";
// Splitting the JSON pattern must leave a writable target. The selected owner may
// need the array values method or the Object static. The direct selection also
// needs a writable from slot, even when Array.from is missing.
const {
    parse
  } = JSON,
  g = flag ? globalThis : {
    Object: [3]
  },
  C = g.Object;
C.values ??= fallback;
(flag ? globalThis : {
  Array: other
}).Array.from ||= install;