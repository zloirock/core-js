import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.object.values";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.values";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The loop captures the array holder before the body changes g.
// Global mode currently also loads the unnecessary Object.values.
let g = {
  Object: [1, 2]
};
for (const {
  Object: {
    values
  }
} of [g]) {
  g = globalThis;
  use(values);
}