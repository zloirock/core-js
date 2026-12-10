import _Array$from from "@core-js/pure/actual/array/from";
// `shouldInjectPolyfill` declines `Object.entries` (raw) while `Array.from` is still rewritten.
_Array$from([]);
Object.entries({});