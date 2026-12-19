// Top-level `await import(spec)` with a variable specifier has no static entry name,
// so entry detection skips it and leaves the dynamic import untouched.
const spec = 'core-js/actual/array/from';
await import(spec);
