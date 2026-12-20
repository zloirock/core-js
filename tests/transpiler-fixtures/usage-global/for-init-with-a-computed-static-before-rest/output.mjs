import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.get-own-property-symbols";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// Retain the key effect in the native pattern before copying the rest.
for (let {
  Array: {
    [(effect(), 'from')]: from
  },
  ...rest
} = globalThis; test();) {
  use(from, rest);
}