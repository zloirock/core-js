// Destructuring `Array.of` inside a generator injects `es.array.of` independently of generator syntax.
const gen = function*() { const { of } = Array; yield of(1); };
