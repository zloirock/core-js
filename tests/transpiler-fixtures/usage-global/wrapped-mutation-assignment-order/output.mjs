import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The first call and the right-hand side read the original method.
// Only the call after the assignment sees the replacement.
export const before = Array.from([1]);
(Array.from as any) = decorate(Array.from);
export const after = Array.from([2]);