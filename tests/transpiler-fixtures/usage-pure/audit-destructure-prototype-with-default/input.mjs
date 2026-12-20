// Destructure with a default value on `.prototype`: `const { prototype: P = fallback } = Array`.
// Unwrapping the AssignmentPattern recovers `P` as `Array.prototype`, so `P.at(0)` narrows to
// the Array instance polyfill (`_atMaybeArray`).
const { prototype: P = { at() {} } } = Array;
P.at(0);
