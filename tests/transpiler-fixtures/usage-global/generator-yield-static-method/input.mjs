// Yielding `Array.of(1)` inside a generator injects `es.array.of` independently of generator syntax.
function* g() { yield Array.of(1); }
