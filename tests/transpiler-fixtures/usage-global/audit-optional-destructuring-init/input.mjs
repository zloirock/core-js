// Destructuring `{ from }` from an optional-chain nullish-coalesced init (`obj?.constructor ?? Array`)
// injects `es.array.from`.
const { from } = obj?.constructor ?? Array;
