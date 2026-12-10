// A local binding shadowing `globalThis` stays verbatim in the optional chain (no `_globalThis`
// import) while still narrowing its array methods to `_flatMaybeArray` and `_includesMaybeArray`.
const globalThis = [1, 2];
globalThis.flat?.().includes(1);
