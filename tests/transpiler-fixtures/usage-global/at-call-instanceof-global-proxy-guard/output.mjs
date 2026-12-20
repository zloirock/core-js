import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.global-this";
// `instanceof globalThis.Array` and `instanceof window.Array` narrow multi-family `.at` and `.includes` to Array only.
function fn(x) {
  if (x instanceof globalThis.Array) x.at(0);
  if (x instanceof window.Array) x.includes(1);
}