import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.values";
import "core-js/modules/es.global-this";
// Object.assign writes on the selected global object's constructor.
(function (root) {
  Object.assign((root || {}).Object, {
    values: () => [99]
  });
})(globalThis);
let o;
try {
  ({
    Object: o
  } = globalThis);
} finally {/* empty */}
export const r = o.values({
  a: 7
});