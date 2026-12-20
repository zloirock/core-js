import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.get-own-property-symbols";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// The exclusion and the static binding share the loop initializer.
// Keep the binding visible in the loop after destructuring is lowered.
for (const {
  Array: {
    from
  },
  ...rest
} = globalThis; keepGoing();) use(from, rest);