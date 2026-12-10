// `Object.create([1, 2])` inherits `Array.prototype`, so `C.includes(1)` narrows to
// `_includesMaybeArray` alongside the `_Object$create` static rewrite.
const C = Object.create([1, 2]);
C.includes(1);
