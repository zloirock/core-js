import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.array.push";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Static `Array.of` inside a spread argument keeps `es.array.of` observable alongside spread's `es.array.from`.
const effects = [];
let r;
const out = [];
const o = {
  make() {
    effects.push("callee");
    return Array;
  }
};
out.push(...o.make().of(3));
r = out;
export { r, effects };