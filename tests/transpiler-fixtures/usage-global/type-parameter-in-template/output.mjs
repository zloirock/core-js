import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
// The template argument binds T, so the array default cannot rule out
// string includes. Both receiver families must remain available.
declare function pick<T extends string = 'a'>(s: `pre-${T}`): T extends 'a' ? number[] : string;
export const result = pick('pre-b').includes('x');