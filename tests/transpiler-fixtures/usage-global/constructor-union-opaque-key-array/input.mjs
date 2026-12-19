// An opaque runtime key `externalKey()` on a `Object | Array` constructor union conservatively
// loads both constructors' static modules in usage-global.
let C = Object;
if ([1].length) C = Array;
const key = externalKey();
export const result = typeof C[key];
