import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/web.self";
// `instanceof self.Array` and `instanceof global.Array` narrow multi-family `.at` and `.includes` to Array only.
function fn(x) {
  if (x instanceof self.Array) x.at(0);
  if (x instanceof global.Array) x.includes(1);
}