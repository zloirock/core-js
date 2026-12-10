// `shouldInjectPolyfill` declines `Object.entries` (raw) while `Array.from` is still rewritten.
Array.from([]);
Object.entries({});
