// An opaque runtime key `externalKey()` on an `Array | Object` constructor union conservatively
// loads both constructors' static modules in usage-global.
let C = Array;
if ([1].length) C = Object;
const key = externalKey();
export const result = typeof C[key];
