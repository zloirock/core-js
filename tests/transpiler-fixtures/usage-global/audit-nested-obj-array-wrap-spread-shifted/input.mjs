// Spread-shifted array wrappers feeding object-nested destructuring inject `es.array.from-async`
// and `es.array.of` independently of spread syntax's `es.array.from`.
const [, { Array: { fromAsync } }] = [...[1], globalThis];
fromAsync([1]);
const [{ Array: { of } }] = [...[], globalThis];
of(2);
