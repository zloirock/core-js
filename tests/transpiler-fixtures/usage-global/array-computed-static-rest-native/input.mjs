// A computed exclusion before a nested static and rest keeps the pure pattern native.
// Using `Array.of` keeps global static detection observable alongside the array-pattern protocol.
const [{ [Symbol.iterator]: iterator, Array: { of }, ...rest }] = [globalThis];
use(iterator, of, rest);
