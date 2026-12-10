// A symbol claim before a nested `Array.of` static keeps `es.array.of` observable alongside
// array-pattern's `es.array.from` and object rest.
const [{ [Symbol.iterator]: iterator, Array: { of }, ...rest }] = [globalThis];
export { iterator, of, rest };
