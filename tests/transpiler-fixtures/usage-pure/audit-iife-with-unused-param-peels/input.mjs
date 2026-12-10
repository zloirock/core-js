// A parameterized IIFE `(x => arr)(99)` whose return expression does not reference its
// parameter still peels safely to `arr`, narrowing `peeled.at(0)` to `_atMaybeArray`.
const arr = [1, 2, 3];
const peeled = (x => arr)(99);
peeled.at(0);
