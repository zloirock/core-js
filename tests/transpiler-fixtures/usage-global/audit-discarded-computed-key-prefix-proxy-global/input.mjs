// Usage-global resolves polyfills past pure proxy-global sequence prefixes in computed keys;
// `Array.of` keeps the static row observable independently of spread syntax's `es.array.from`.
let n = 0;
const arr = [[1]];
const instanceKey = arr[(globalThis, 'includes')](1);
const staticKey = Array[(globalThis.self, 'of')](1, 2);
const symbolKey = [...arr[(globalThis, Symbol.iterator)]()];
const mixedSe = arr[(n++, globalThis, 'at')](0);
export { instanceKey, staticKey, symbolKey, mixedSe, n };
