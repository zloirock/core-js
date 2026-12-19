import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// Destructuring `{ from }` from an optional-chain nullish-coalesced init (`obj?.constructor ?? Array`)
// injects `es.array.from`.
const {
  from
} = obj?.constructor ?? Array;