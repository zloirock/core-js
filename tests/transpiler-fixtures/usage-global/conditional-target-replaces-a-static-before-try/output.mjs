import "core-js/modules/es.object.values";
import "core-js/modules/es.global-this";
// The parameter receives Object itself. Reading it back from
// the global object must preserve the method installed here.
(function (target) {
  (target || {}).values = () => [99];
})(Object);
let o;
try {
  ({
    Object: o
  } = globalThis);
} finally {/* empty */}
export const r = o.values({
  a: 7
});