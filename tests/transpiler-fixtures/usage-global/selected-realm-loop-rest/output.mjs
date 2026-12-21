import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.get-own-property-symbols";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// The selected constructor supplies from before the remaining getters run.
// The rest copy excludes Array without reading it again.
for (const {
  Array: {
    from
  },
  ...rest
} = user || globalThis; ready();) use(from, rest);